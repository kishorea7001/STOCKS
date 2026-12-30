import { z } from 'zod';

const COMMON_WEAK_PASSWORDS = new Set([
  'password123',
  'password1234',
  'password12345',
  '1234567890',
  '123456789a',
  'qwerty1234',
  'qwerty12345',
  'admin12345',
  'welcome123',
  'letmein123',
  'changeme123',
  'talkstock123',
  'inventory123',
]);

function hasMaxDecimals(value: number, maxDecimals: number): boolean {
  const factor = 10 ** maxDecimals;
  return Math.abs(value * factor - Math.round(value * factor)) < 1e-6;
}

const strictStockNumber = z
  .union([
    z
      .number()
      .finite()
      .min(0)
      .max(1_000_000)
      .refine((n) => hasMaxDecimals(n, 3), 'At most 3 decimal places allowed.'),
    z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,3})?$/, 'Must be a valid non-negative number (max 3 decimals).')
      .transform(Number),
  ])
  .refine((n) => Number.isFinite(n) && n >= 0 && n <= 1_000_000, {
    message: 'Value must be between 0 and 1,000,000',
  });

const strictPriceNumber = z
  .union([
    z
      .number()
      .finite()
      .min(0)
      .max(1_000_000)
      .refine((n) => hasMaxDecimals(n, 2), 'Price allows at most 2 decimal places.'),
    z
      .string()
      .trim()
      .regex(/^\d+(?:\.\d{1,2})?$/, 'Price must be a valid non-negative amount (max 2 decimals).')
      .transform(Number),
  ])
  .refine((n) => Number.isFinite(n) && n >= 0 && n <= 1_000_000, {
    message: 'Price must be between 0 and 1,000,000',
  });

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
    email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(160),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters.')
      .max(128)
      .regex(/[A-Za-z]/, 'Password must include a letter.')
      .regex(/\d/, 'Password must include a number.')
      .refine((pw) => !COMMON_WEAK_PASSWORDS.has(pw.toLowerCase()), {
        message: 'This password is too common. Choose a stronger password.',
      }),
    inviteCode: z.string().trim().max(128).optional(),
  })
  .strict()
  .refine(
    (data) => {
      const localPart = data.email.split('@')[0]?.toLowerCase() ?? '';
      return localPart.length < 4 || !data.password.toLowerCase().includes(localPart);
    },
    {
      message: 'Password must not contain your email username.',
      path: ['password'],
    }
  );

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(160),
    password: z.string().min(1, 'Password is required.').max(128),
  })
  .strict();

export const createProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Product name is required.').max(120),
    category: z.string().trim().min(1, 'Category is required.').max(60),
    unit: z.string().trim().min(1, 'Unit is required.').max(30),
    currentStock: strictStockNumber.optional().default(0),
    pricePerUnit: strictPriceNumber.optional().default(0),
    note: z.string().trim().max(300).optional(),
  })
  .strict();

export const patchProductSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(60).optional(),
    unit: z.string().trim().min(1).max(30).optional(),
    currentStock: z
      .number()
      .finite()
      .min(0)
      .max(1_000_000)
      .refine((n) => hasMaxDecimals(n, 3), 'currentStock allows at most 3 decimal places.')
      .optional(),
    stockDelta: z
      .number()
      .finite()
      .min(-100_000)
      .max(100_000)
      .refine((n) => n !== 0, 'stockDelta must be non-zero.')
      .refine((n) => hasMaxDecimals(n, 3), 'stockDelta allows at most 3 decimal places.')
      .optional(),
    pricePerUnit: z
      .number()
      .finite()
      .min(0)
      .max(1_000_000)
      .refine((n) => hasMaxDecimals(n, 2), 'pricePerUnit allows at most 2 decimal places.')
      .optional(),
    note: z.string().trim().max(300).optional(),
    rawTranscript: z.string().trim().max(300).optional(),
  })
  .strict()
  .refine(
    (data) => !(data.currentStock !== undefined && data.stockDelta !== undefined),
    { message: 'Provide either currentStock or stockDelta, not both.' }
  );

export const confirmInventorySchema = z
  .object({
    transcript: z.string().trim().max(500).optional().default(''),
    changes: z
      .array(
        z
          .object({
            productId: z.string().uuid('Invalid product ID format.'),
            action: z.enum(['SALE', 'RESTOCK']),
            quantity: z
              .number()
              .finite()
              .positive()
              .max(100_000)
              .refine((n) => hasMaxDecimals(n, 3), 'Quantity allows at most 3 decimal places.'),
          })
          .strict()
      )
      .min(1, 'At least one inventory change is required.')
      .max(50, 'Cannot process more than 50 changes at once.'),
  })
  .strict();

export const llmOutputSchema = z.object({
  transcript: z.string().max(1000).optional(),
  proposedChanges: z
    .array(
      z.object({
        productId: z.string().max(100).optional(),
        productName: z.string().max(160).optional(),
        action: z.enum(['SALE', 'RESTOCK']).or(z.string().max(20)).optional(),
        quantity: z
          .union([
            z
              .number()
              .finite()
              .positive()
              .max(100_000)
              .refine((n) => hasMaxDecimals(n, 3)),
            z
              .string()
              .trim()
              .regex(/^\d+(?:\.\d{1,3})?$/)
              .transform(Number)
              .refine((n) => Number.isFinite(n) && n > 0 && n <= 100_000),
          ])
          .optional(),
        unit: z.string().max(40).optional(),
        confidence: z.number().finite().min(0).max(1).optional(),
      })
    )
    .max(50)
    .optional(),
  unrecognizedItems: z.array(z.string().max(160)).max(30).optional(),
});

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/opus',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/x-aac',
]);

export const MAX_AUDIO_BYTES = 5 * 1024 * 1024; // 5 MB
export const MIN_AUDIO_BYTES = 400;
export const MAX_TEXT_COMMAND_CHARS = 1000;

export const agentRequestSchema = z
  .object({
    message: z
      .string()
      .trim()
      .max(MAX_TEXT_COMMAND_CHARS, `Message must be ${MAX_TEXT_COMMAND_CHARS} characters or fewer.`)
      .optional()
      .default(''),
    audioBase64: z.string().optional(),
    mimeType: z.string().trim().max(80).optional(),
    history: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(1000),
          })
          .strict()
      )
      .max(12)
      .optional()
      .default([]),
    catalog: z
      .array(
        z
          .object({
            id: z.string().trim().min(1).max(100),
            name: z.string().trim().min(1).max(120),
            category: z.string().trim().min(1).max(60),
            stockCount: z.number().finite().min(0).max(1_000_000),
            reorderThreshold: z.number().finite().min(0).max(1_000_000),
            unitPrice: z.number().finite().min(0).max(1_000_000),
            unit: z.string().trim().max(30).optional(),
            supplier: z.string().trim().max(120).optional(),
          })
          .strict()
      )
      .max(200)
      .optional(),
    recentTransactions: z
      .array(
        z
          .object({
            productId: z.string().trim().max(100).optional(),
            productName: z.string().trim().min(1).max(120),
            actionType: z.string().trim().min(1).max(30),
            quantityChanged: z.number().finite(),
            unit: z.string().trim().max(30).optional(),
            rawTranscript: z.string().trim().max(300).optional(),
            createdAt: z.string().trim().max(64),
          })
          .strict()
      )
      .max(40)
      .optional(),
  })
  .strict();

export const COPILOT_LANGUAGES = [
  'Hinglish',
  'Telugu',
  'Hindi',
  'Tenglish',
  'English',
] as const;

export const COPILOT_TONES = ['concise', 'detailed'] as const;

export const storeProfilePatchSchema = z
  .object({
    shopName: z.string().trim().min(1, 'Shop name is required.').max(80).optional(),
    ownerName: z.string().trim().min(1, 'Owner name is required.').max(80).optional(),
    preferredLanguage: z.enum(COPILOT_LANGUAGES).optional(),
    lowStockThresholdDefault: z
      .number()
      .finite()
      .min(0, 'Threshold must be 0 or greater.')
      .max(100_000)
      .optional(),
    tonePreference: z.enum(COPILOT_TONES).optional(),
  })
  .strict();

export const storeProfileInputSchema = storeProfilePatchSchema
  .extend({
    id: z.string().trim().max(120).optional(),
    updatedAt: z.string().trim().max(64).optional(),
  })
  .strict();

export const agentChatRequestSchema = z
  .object({
    message: z
      .string()
      .trim()
      .max(MAX_TEXT_COMMAND_CHARS, `Message must be ${MAX_TEXT_COMMAND_CHARS} characters or fewer.`)
      .optional()
      .default(''),
    audioBase64: z.string().optional(),
    mimeType: z.string().trim().max(80).optional(),
    history: z
      .array(
        z
          .object({
            role: z.enum(['user', 'assistant']),
            content: z.string().trim().min(1).max(1500),
          })
          .strict()
      )
      .max(14)
      .optional()
      .default([]),
    storeProfile: storeProfileInputSchema.optional(),
    catalog: z
      .array(
        z
          .object({
            id: z.string().trim().min(1).max(100),
            name: z.string().trim().min(1).max(120),
            category: z.string().trim().min(1).max(60),
            stockCount: z.number().finite().min(0).max(1_000_000),
            reorderThreshold: z.number().finite().min(0).max(1_000_000),
            unitPrice: z.number().finite().min(0).max(1_000_000),
            unit: z.string().trim().max(30).optional(),
            supplier: z.string().trim().max(120).optional(),
          })
          .strict()
      )
      .max(200)
      .optional(),
    recentTransactions: z
      .array(
        z
          .object({
            productId: z.string().trim().max(100).optional(),
            productName: z.string().trim().min(1).max(120),
            actionType: z.string().trim().min(1).max(30),
            quantityChanged: z.number().finite(),
            unit: z.string().trim().max(30).optional(),
            rawTranscript: z.string().trim().max(300).optional(),
            createdAt: z.string().trim().max(64),
          })
          .strict()
      )
      .max(40)
      .optional(),
  })
  .strict();

const STRICT_BASE64_REGEX = /^[A-Za-z0-9+/]+={0,2}$/;

export function isValidBase64(value: string): boolean {
  if (!value || value.length % 4 !== 0) return false;
  return STRICT_BASE64_REGEX.test(value);
}

/**
 * Verifies real audio file magic bytes instead of trusting client Content-Type headers.
 */
export function matchesAudioMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;

  // WebM / Matroska (EBML header)
  const isWebm =
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3;

  // OGG container
  const isOgg = buffer.subarray(0, 4).toString('ascii') === 'OggS';

  // WAV (RIFF....WAVE)
  const isWav =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE';

  // MP3 (ID3 tag or MPEG audio frame sync)
  const isMp3 =
    buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0);

  // MP4 / M4A ISO Base Media File Format
  const isMp4 = buffer.subarray(4, 8).toString('ascii') === 'ftyp';

  return isWebm || isOgg || isWav || isMp3 || isMp4;
}

/**
 * Reads a Request body stream enforcing a strict maximum byte limit
 * even when Content-Length is omitted (defeats Transfer-Encoding: chunked OOM DoS).
 */
export async function readRequestBodyWithLimit(
  request: Request,
  maxBytes: number
): Promise<{ ok: true; buffer: Buffer } | { ok: false }> {
  if (!request.body) {
    return { ok: true, buffer: Buffer.alloc(0) };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return { ok: false };
        }
        chunks.push(value);
      }
    }
    return { ok: true, buffer: Buffer.concat(chunks, totalBytes) };
  } catch {
    return { ok: false };
  }
}

/**
 * Safely parses JSON from a Request with a strict byte cap (prevents oversized JSON OOM DoS).
 */
export async function readJsonWithLimit(
  request: Request,
  maxBytes = 64_000
): Promise<{ ok: true; data: unknown } | { ok: false; status: 400 | 413 }> {
  const lenHeader = request.headers.get('content-length');
  if (lenHeader) {
    const len = Number(lenHeader);
    if (Number.isFinite(len) && len > maxBytes) {
      return { ok: false, status: 413 };
    }
  }
  const body = await readRequestBodyWithLimit(request, maxBytes);
  if (!body.ok) {
    return { ok: false, status: 413 };
  }
  try {
    return { ok: true, data: JSON.parse(body.buffer.toString('utf8')) };
  } catch {
    return { ok: false, status: 400 };
  }
}

/**
 * Converts Prisma Decimal / numeric fields to clean JS numbers for JSON responses.
 */
export function serializeDecimalProduct<
  T extends {
    currentStock: unknown;
    pricePerUnit: unknown;
    transactions?: Array<{ quantityChanged: unknown } & Record<string, unknown>>;
  },
>(product: T) {
  return {
    ...product,
    currentStock: Number(product.currentStock),
    pricePerUnit: Number(product.pricePerUnit),
    ...(product.transactions && {
      transactions: product.transactions.map((tx) => ({
        ...tx,
        quantityChanged: Number(tx.quantityChanged),
      })),
    }),
  };
}
