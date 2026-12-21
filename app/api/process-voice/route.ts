import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { processVoiceOrText } from '@/lib/ai';
import {
  ALLOWED_AUDIO_MIME_TYPES,
  MAX_AUDIO_BYTES,
  MAX_TEXT_COMMAND_CHARS,
  MIN_AUDIO_BYTES,
  isValidBase64,
  matchesAudioMagicBytes,
  readRequestBodyWithLimit,
} from '@/lib/validation';
import { logAuditEvent, requireAuth, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

const MAX_REQUEST_BYTES = Math.ceil(MAX_AUDIO_BYTES * 1.4) + 64_000;

/**
 * POST /api/process-voice
 * Server-side read-only preview endpoint with:
 * - Auth + distributed/eviction-safe rate limiting
 * - Streaming body-size enforcement (defeats Transfer-Encoding: chunked OOM DoS)
 * - Strict base64 validation + mandatory magic-byte verification on ALL audio payloads
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`ai:voice:${auth.session.userId}`, 15, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
      return NextResponse.json(
        { error: 'Payload too large. Maximum audio size is 5 MB.' },
        { status: 413 }
      );
    }
  }

  try {
    const contentTypeHeader = request.headers.get('content-type') || '';
    const contentType = contentTypeHeader.toLowerCase();

    // Enforce hard byte cap while streaming, even if Content-Length is omitted
    const bodyRead = await readRequestBodyWithLimit(request, MAX_REQUEST_BYTES);
    if (!bodyRead.ok) {
      return NextResponse.json(
        { error: 'Payload too large. Maximum audio size is 5 MB.' },
        { status: 413 }
      );
    }

    const boundedRequest = new Request(request.url, {
      method: 'POST',
      headers: { 'Content-Type': contentTypeHeader },
      body: new Uint8Array(bodyRead.buffer),
    });

    let audioBuffer: Buffer | undefined;
    let mimeType: string | undefined;
    let rawText: string | undefined;

    if (contentType.includes('multipart/form-data')) {
      const formData = await boundedRequest.formData();
      const file = formData.get('audio');
      const textFromForm = formData.get('text');

      if (file instanceof File && file.size > 0) {
        if (file.size < MIN_AUDIO_BYTES) {
          return NextResponse.json(
            { error: 'Audio recording is too short or invalid.' },
            { status: 400 }
          );
        }
        if (file.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: 'Audio file exceeds the 5 MB limit.' },
            { status: 413 }
          );
        }
        const normalizedMime = (file.type || '').split(';')[0].trim().toLowerCase();
        if (!ALLOWED_AUDIO_MIME_TYPES.has(normalizedMime)) {
          return NextResponse.json(
            { error: 'Unsupported audio MIME type.' },
            { status: 415 }
          );
        }
        const arrayBuf = await file.arrayBuffer();
        const buf = Buffer.from(arrayBuf);
        if (!matchesAudioMagicBytes(buf)) {
          return NextResponse.json(
            { error: 'Invalid audio file signature.' },
            { status: 400 }
          );
        }
        audioBuffer = buf;
        mimeType = normalizedMime;
      }

      if (typeof textFromForm === 'string' && textFromForm.trim().length > 0) {
        rawText = textFromForm.trim();
      }
    } else if (contentType.includes('application/json')) {
      const jsonBody = (await boundedRequest.json().catch(() => null)) as {
        text?: unknown;
        audioBase64?: unknown;
        mimeType?: unknown;
      } | null;

      if (!jsonBody || typeof jsonBody !== 'object') {
        return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
      }

      if (typeof jsonBody.text === 'string' && jsonBody.text.trim().length > 0) {
        rawText = jsonBody.text.trim();
      }

      if (typeof jsonBody.audioBase64 === 'string' && jsonBody.audioBase64.length > 0) {
        const cleanBase64 = jsonBody.audioBase64.trim();
        const maxBase64Chars = Math.ceil((MAX_AUDIO_BYTES * 4) / 3) + 16;
        if (cleanBase64.length > maxBase64Chars) {
          return NextResponse.json(
            { error: 'Audio payload exceeds the 5 MB limit.' },
            { status: 413 }
          );
        }
        if (!isValidBase64(cleanBase64)) {
          return NextResponse.json(
            { error: 'Malformed base64 audio payload.' },
            { status: 400 }
          );
        }
        const normalizedMime =
          typeof jsonBody.mimeType === 'string'
            ? jsonBody.mimeType.split(';')[0].trim().toLowerCase()
            : '';
        if (!ALLOWED_AUDIO_MIME_TYPES.has(normalizedMime)) {
          return NextResponse.json(
            { error: 'Unsupported audio MIME type.' },
            { status: 415 }
          );
        }
        const buf = Buffer.from(cleanBase64, 'base64');
        if (buf.length < MIN_AUDIO_BYTES) {
          return NextResponse.json(
            { error: 'Audio recording is too short or invalid.' },
            { status: 400 }
          );
        }
        if (buf.length > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: 'Audio file exceeds the 5 MB limit.' },
            { status: 413 }
          );
        }
        // Always verify magic bytes—never exempt short audio clips even when paired with text
        if (!matchesAudioMagicBytes(buf)) {
          return NextResponse.json(
            { error: 'Invalid audio file signature.' },
            { status: 400 }
          );
        }
        audioBuffer = buf;
        mimeType = normalizedMime;
      }
    } else {
      return NextResponse.json(
        {
          error:
            'Unsupported content type. Send multipart/form-data (with audio file or text) or application/json.',
        },
        { status: 415 }
      );
    }

    if (rawText && rawText.length > MAX_TEXT_COMMAND_CHARS) {
      return NextResponse.json(
        { error: `Text command must be ${MAX_TEXT_COMMAND_CHARS} characters or fewer.` },
        { status: 400 }
      );
    }

    if (!audioBuffer && !rawText) {
      return NextResponse.json(
        { error: 'No audio file or text payload provided.' },
        { status: 400 }
      );
    }

    const catalogRows = await db.product.findMany({
      where: {
        ownerId: auth.session.userId,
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

    if (catalogRows.length === 0) {
      return NextResponse.json(
        { error: 'Catalog is empty. Add products before processing voice commands.' },
        { status: 400 }
      );
    }

    const catalog = catalogRows.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      currentStock: Number(p.currentStock),
      unit: p.unit,
      pricePerUnit: Number(p.pricePerUnit),
    }));

    const result = await processVoiceOrText({
      audioBuffer,
      mimeType,
      text: rawText,
      catalog,
    });

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'VOICE_PREVIEW',
      targetType: 'AI',
      metadata: {
        inputMode: audioBuffer ? 'audio' : 'text',
        proposedCount: result.proposedChanges.length,
      },
      request,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return safeErrorResponse('POST /api/process-voice', error);
  }
}
