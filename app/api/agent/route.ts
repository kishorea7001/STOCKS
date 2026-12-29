import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { runServerInventoryAgent } from '@/lib/ai-agent';
import {
  AgentChatTurn,
  AgentInventoryItem,
  CopilotTransactionSummary,
} from '@/lib/agent-types';
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MAX_TEXT_COMMAND_CHARS,
  MIN_AUDIO_BYTES,
  agentRequestSchema,
  isValidBase64,
  matchesAudioMagicBytes,
  readRequestBodyWithLimit,
} from '@/lib/validation';
import {
  getClientIp,
  getSessionFromRequest,
  hashIp,
  logAuditEvent,
  safeErrorResponse,
  verifySameOrigin,
} from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

const MAX_AGENT_BODY_BYTES = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 96_000;

/**
 * POST /api/agent
 * Multimodal Tool-Calling AI Store Assistant endpoint (max 5 steps, per-tool timeouts, user-scoped).
 * Supports text AND voice audio (`application/json` with `audioBase64` + `mimeType`, or `multipart/form-data` with `audio` File).
 */
export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { success: false, error: 'Cross-origin request rejected.' },
      { status: 403 }
    );
  }

  try {
    const session = await getSessionFromRequest(request).catch(() => null);
    const rateKey = session
      ? `ai:agent:user:${session.userId}`
      : `ai:agent:sandbox:${hashIp(getClientIp(request))}`;
    const limit = session ? 30 : 15;

    const rl = await checkRateLimitAsync(rateKey, limit, 60_000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const contentTypeHeader = request.headers.get('content-type') || '';
    const contentType = contentTypeHeader.toLowerCase();

    const bodyRead = await readRequestBodyWithLimit(request, MAX_AGENT_BODY_BYTES);
    if (!bodyRead.ok) {
      return NextResponse.json(
        {
          success: false,
          error: 'Payload too large. Maximum audio size is 5 MB.',
        },
        { status: 413 }
      );
    }

    let messageText = '';
    let history: AgentChatTurn[] = [];
    let audioBuffer: Buffer | undefined;
    let normalizedMime: string | undefined;
    let catalog: AgentInventoryItem[] = [];
    let recentTransactions: CopilotTransactionSummary[] = [];

    if (contentType.includes('multipart/form-data')) {
      const boundedRequest = new Request(request.url, {
        method: 'POST',
        headers: { 'Content-Type': contentTypeHeader },
        body: new Uint8Array(bodyRead.buffer),
      });
      const formData = await boundedRequest.formData();
      const file = formData.get('audio');
      const textVal = formData.get('text') ?? formData.get('message');
      if (typeof textVal === 'string') {
        messageText = textVal.trim().slice(0, MAX_TEXT_COMMAND_CHARS);
      }

      if (file instanceof File && file.size > 0) {
        if (file.size < MIN_AUDIO_BYTES) {
          return NextResponse.json(
            { success: false, error: 'Audio recording is too short or invalid.' },
            { status: 400 }
          );
        }
        if (file.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { success: false, error: 'Audio file exceeds the 5 MB limit.' },
            { status: 413 }
          );
        }
        const mime = (file.type || '').split(';')[0].trim().toLowerCase();
        if (!ALLOWED_AUDIO_MIME_TYPES.has(mime)) {
          return NextResponse.json(
            { success: false, error: 'Unsupported audio MIME type.' },
            { status: 415 }
          );
        }
        const buf = Buffer.from(await file.arrayBuffer());
        if (!matchesAudioMagicBytes(buf)) {
          return NextResponse.json(
            { success: false, error: 'Invalid audio file signature.' },
            { status: 400 }
          );
        }
        audioBuffer = buf;
        normalizedMime = mime;
      }
    } else if (contentType.includes('application/json')) {
      let jsonBody: unknown;
      try {
        jsonBody = JSON.parse(bodyRead.buffer.toString('utf8'));
      } catch {
        return NextResponse.json(
          { success: false, error: 'Invalid JSON payload.' },
          { status: 400 }
        );
      }

      const parsed = agentRequestSchema.safeParse(jsonBody);
      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: parsed.error.issues[0]?.message || 'Invalid chat request.',
          },
          { status: 400 }
        );
      }

      messageText = parsed.data.message.trim();
      history = parsed.data.history;
      catalog = parsed.data.catalog ?? [];
      recentTransactions = parsed.data.recentTransactions ?? [];

      if (parsed.data.audioBase64 && parsed.data.audioBase64.trim().length > 0) {
        const cleanBase64 = parsed.data.audioBase64.trim();
        const maxBase64Chars = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 16;
        if (cleanBase64.length > maxBase64Chars) {
          return NextResponse.json(
            { success: false, error: 'Audio payload exceeds 5 MB limit.' },
            { status: 413 }
          );
        }
        if (!isValidBase64(cleanBase64)) {
          return NextResponse.json(
            { success: false, error: 'Malformed base64 audio payload.' },
            { status: 400 }
          );
        }
        const mime = (parsed.data.mimeType || '').split(';')[0].trim().toLowerCase();
        if (!ALLOWED_AUDIO_MIME_TYPES.has(mime)) {
          return NextResponse.json(
            { success: false, error: 'Unsupported audio MIME type.' },
            { status: 415 }
          );
        }
        const buf = Buffer.from(cleanBase64, 'base64');
        if (buf.length < MIN_AUDIO_BYTES) {
          return NextResponse.json(
            { success: false, error: 'Audio recording is too short or empty.' },
            { status: 400 }
          );
        }
        if (!matchesAudioMagicBytes(buf)) {
          return NextResponse.json(
            { success: false, error: 'Invalid audio file signature.' },
            { status: 400 }
          );
        }
        audioBuffer = buf;
        normalizedMime = mime;
      }
    } else {
      return NextResponse.json(
        {
          success: false,
          error: 'Unsupported content type. Send application/json or multipart/form-data.',
        },
        { status: 415 }
      );
    }

    if (!audioBuffer && messageText.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Provide a message or voice recording.' },
        { status: 400 }
      );
    }

    if (session) {
      const [dbProducts, dbLogs] = await Promise.all([
        db.product.findMany({
          where: {
            ownerId: session.userId,
            deletedAt: null,
          },
          select: {
            id: true,
            name: true,
            category: true,
            currentStock: true,
            unit: true,
            pricePerUnit: true,
          },
          orderBy: { name: 'asc' },
        }),
        db.transactionLog.findMany({
          where: {
            product: { ownerId: session.userId },
          },
          orderBy: { createdAt: 'desc' },
          take: 30,
          select: {
            productId: true,
            actionType: true,
            quantityChanged: true,
            rawTranscript: true,
            createdAt: true,
            product: { select: { name: true, unit: true } },
          },
        }),
      ]);

      catalog = dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: Number(p.currentStock),
        reorderThreshold: 10,
        unitPrice: Number(p.pricePerUnit),
        unit: p.unit,
      }));

      recentTransactions = dbLogs.map((l) => ({
        productId: l.productId,
        productName: l.product.name,
        actionType: l.actionType,
        quantityChanged: Number(l.quantityChanged),
        unit: l.product.unit,
        rawTranscript: l.rawTranscript,
        createdAt: l.createdAt.toISOString(),
      }));
    } else if (catalog.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Authentication or active catalog context required.' },
        { status: 401 }
      );
    }

    const result = await runServerInventoryAgent({
      message: messageText,
      audioBuffer,
      mimeType: normalizedMime,
      history,
      catalog,
      recentTransactions,
      ownerId: session?.userId,
    });

    if (session) {
      await logAuditEvent({
        actorId: session.userId,
        action: 'AI_AGENT_CHAT',
        targetType: 'AI',
        metadata: {
          mode: result.mode,
          hasAudio: Boolean(audioBuffer),
          proposedCount: result.proposedActions.length,
        },
        request,
      });
    }

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (error) {
    return safeErrorResponse('POST /api/agent', error);
  }
}
