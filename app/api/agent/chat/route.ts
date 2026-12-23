import { NextRequest, NextResponse } from 'next/server';
import { AgentMessageRole } from '@prisma/client';
import { db } from '@/lib/db';
import { runPersonalizedCopilot } from '@/lib/copilot';
import {
  AgentInventoryItem,
  AgentProposedAction,
  CopilotTransactionSummary,
  DEFAULT_STORE_PROFILE,
  StoreProfileData,
} from '@/lib/agent-types';
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MIN_AUDIO_BYTES,
  agentChatRequestSchema,
  isValidBase64,
  matchesAudioMagicBytes,
  readJsonWithLimit,
} from '@/lib/validation';
import {
  getClientIp,
  getSessionFromRequest,
  hashIp,
  logAuditEvent,
  requireAuth,
  safeErrorResponse,
  verifySameOrigin,
} from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

const MAX_CHAT_BODY_BYTES = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 96_000;

function mapDbProfile(
  row: {
    id: string;
    shopName: string;
    ownerName: string;
    preferredLanguage: string;
    lowStockThresholdDefault: number;
    tonePreference: string;
    updatedAt: Date;
  }
): StoreProfileData {
  const validLang =
    row.preferredLanguage === 'Telugu' ||
    row.preferredLanguage === 'Hindi' ||
    row.preferredLanguage === 'Tenglish' ||
    row.preferredLanguage === 'English' ||
    row.preferredLanguage === 'Hinglish'
      ? row.preferredLanguage
      : 'Hinglish';

  return {
    id: row.id,
    shopName: row.shopName,
    ownerName: row.ownerName,
    preferredLanguage: validLang,
    lowStockThresholdDefault: row.lowStockThresholdDefault,
    tonePreference: row.tonePreference === 'detailed' ? 'detailed' : 'concise',
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * GET /api/agent/chat
 * Fetches authenticated owner's StoreProfile and persisted AgentMessage history.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`copilot:read:${auth.session.userId}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    let profileRow = await db.storeProfile.findUnique({
      where: { ownerId: auth.session.userId },
    });

    if (!profileRow) {
      profileRow = await db.storeProfile.create({
        data: {
          ownerId: auth.session.userId,
          shopName: DEFAULT_STORE_PROFILE.shopName,
          ownerName: auth.session.name || DEFAULT_STORE_PROFILE.ownerName,
          preferredLanguage: DEFAULT_STORE_PROFILE.preferredLanguage,
          lowStockThresholdDefault: DEFAULT_STORE_PROFILE.lowStockThresholdDefault,
          tonePreference: DEFAULT_STORE_PROFILE.tonePreference,
        },
      });
    }

    const recentMessages = await db.agentMessage.findMany({
      where: { ownerId: auth.session.userId },
      orderBy: { createdAt: 'desc' },
      take: 40,
      select: {
        id: true,
        role: true,
        content: true,
        language: true,
        detectedIntent: true,
        proposedActionJson: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        storeProfile: mapDbProfile(profileRow),
        messages: recentMessages.reverse().map((m) => {
          let proposedActions: AgentProposedAction[] = [];
          if (m.proposedActionJson) {
            try {
              const parsed = JSON.parse(m.proposedActionJson) as AgentProposedAction[];
              if (Array.isArray(parsed)) proposedActions = parsed;
            } catch {
              proposedActions = [];
            }
          }
          return {
            id: m.id,
            role: m.role === AgentMessageRole.USER ? 'user' : 'assistant',
            content: m.content,
            language: m.language ?? undefined,
            detectedIntent: m.detectedIntent ?? undefined,
            proposedActions,
            createdAt: m.createdAt.toISOString(),
          };
        }),
      },
    });
  } catch (error) {
    return safeErrorResponse('GET /api/agent/chat', error);
  }
}

/**
 * DELETE /api/agent/chat
 * Clears authenticated owner's Copilot conversation history.
 */
export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`copilot:clear:${auth.session.userId}`, 20, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    await db.agentMessage.deleteMany({
      where: { ownerId: auth.session.userId },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return safeErrorResponse('DELETE /api/agent/chat', error);
  }
}

/**
 * POST /api/agent/chat
 * Personalized AI Store Copilot endpoint accepting text and/or audioBase64 + mimeType.
 * - Strictly same-origin verified
 * - Hydrates live StoreProfile + all Product rows + last 30 TransactionLog entries from Prisma
 * - Persists USER + ASSISTANT turns to AgentMessage for authenticated shopkeepers
 * - Never mutates inventory directly; returns validated proposedChanges for Human-in-the-Loop approval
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
      ? `copilot:chat:${session.userId}`
      : `copilot:sandbox:${hashIp(getClientIp(request))}`;
    const rl = await checkRateLimitAsync(rateKey, session ? 30 : 15, 60_000);
    if (!rl.allowed) return rateLimitResponse(rl);

    const bodyRead = await readJsonWithLimit(request, MAX_CHAT_BODY_BYTES);
    if (!bodyRead.ok) {
      return NextResponse.json(
        {
          success: false,
          error:
            bodyRead.status === 413
              ? 'Payload too large. Maximum audio size is 5 MB.'
              : 'Invalid JSON payload.',
        },
        { status: bodyRead.status }
      );
    }

    const parsed = agentChatRequestSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid Copilot request payload.',
        },
        { status: 400 }
      );
    }

    let audioBuffer: Buffer | undefined;
    let normalizedMime: string | undefined;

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
      normalizedMime = (parsed.data.mimeType || '').split(';')[0].trim().toLowerCase();
      if (!ALLOWED_AUDIO_MIME_TYPES.has(normalizedMime)) {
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
    }

    const userText = parsed.data.message.trim();
    if (!audioBuffer && userText.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Provide a message or voice recording.' },
        { status: 400 }
      );
    }

    let storeProfile: StoreProfileData = {
      ...DEFAULT_STORE_PROFILE,
      ...(parsed.data.storeProfile ?? {}),
    };
    let catalog: AgentInventoryItem[] = parsed.data.catalog ?? [];
    let recentTransactions: CopilotTransactionSummary[] = parsed.data.recentTransactions ?? [];

    if (session) {
      // 1. Hydrate StoreProfile (auto-provisioning defaults for this shopkeeper if new)
      let profileRow = await db.storeProfile.findUnique({
        where: { ownerId: session.userId },
      });
      if (!profileRow) {
        profileRow = await db.storeProfile.create({
          data: {
            ownerId: session.userId,
            shopName: storeProfile.shopName,
            ownerName: session.name || storeProfile.ownerName,
            preferredLanguage: storeProfile.preferredLanguage,
            lowStockThresholdDefault: storeProfile.lowStockThresholdDefault,
            tonePreference: storeProfile.tonePreference,
          },
        });
      }
      storeProfile = mapDbProfile(profileRow);

      // 2. Hydrate live Products from PostgreSQL (source of truth for authenticated shopkeepers)
      const dbProducts = await db.product.findMany({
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
      });

      catalog = dbProducts.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: Number(p.currentStock),
        reorderThreshold: storeProfile.lowStockThresholdDefault,
        unitPrice: Number(p.pricePerUnit),
        unit: p.unit,
      }));

      // 3. Hydrate last 30 TransactionLog records scoped strictly to this owner
      const dbLogs = await db.transactionLog.findMany({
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
          product: {
            select: { name: true, unit: true },
          },
        },
      });

      recentTransactions = dbLogs.map((log) => ({
        productId: log.productId,
        productName: log.product.name,
        actionType: log.actionType,
        quantityChanged: Number(log.quantityChanged),
        unit: log.product.unit,
        rawTranscript: log.rawTranscript,
        createdAt: log.createdAt.toISOString(),
      }));
    } else if (catalog.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Authentication or active catalog context required.' },
        { status: 401 }
      );
    }

    const result = await runPersonalizedCopilot({
      message: userText,
      audioBuffer,
      mimeType: normalizedMime,
      history: parsed.data.history,
      storeProfile,
      catalog,
      recentTransactions,
    });

    const recordedUserContent = (userText || result.transcript || 'Voice note').slice(0, 1000);

    if (session) {
      await db.agentMessage.createMany({
        data: [
          {
            ownerId: session.userId,
            role: AgentMessageRole.USER,
            content: recordedUserContent,
            language: storeProfile.preferredLanguage,
          },
          {
            ownerId: session.userId,
            role: AgentMessageRole.ASSISTANT,
            content: result.reply.slice(0, 4000),
            language: storeProfile.preferredLanguage,
            detectedIntent: result.detectedIntent ?? 'QA',
            proposedActionJson:
              result.proposedActions.length > 0
                ? JSON.stringify(result.proposedActions).slice(0, 8000)
                : null,
          },
        ],
      });

      await logAuditEvent({
        actorId: session.userId,
        action: 'COPILOT_CHAT',
        targetType: 'AI',
        metadata: {
          mode: result.mode,
          intent: result.detectedIntent ?? 'QA',
          hasAudio: Boolean(audioBuffer),
          proposedCount: result.proposedChanges?.length ?? 0,
        },
        request,
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: result,
        // Top-level structured fields matching Copilot responseSchema contract
        reply: result.reply,
        transcript: result.transcript,
        detectedIntent: result.detectedIntent ?? 'QA',
        referencedSkus: result.referencedIds ?? [],
        proposedChanges: result.proposedChanges ?? [],
        followUpSuggestions: result.followUpSuggestions ?? [],
        storeProfile: result.storeProfile,
      },
      { status: 200 }
    );
  } catch (error) {
    return safeErrorResponse('POST /api/agent/chat', error);
  }
}
