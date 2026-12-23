import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { DEFAULT_STORE_PROFILE, StoreProfileData } from '@/lib/agent-types';
import { readJsonWithLimit, storeProfilePatchSchema } from '@/lib/validation';
import { logAuditEvent, requireAuth, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

function serializeProfile(row: {
  id: string;
  shopName: string;
  ownerName: string;
  preferredLanguage: string;
  lowStockThresholdDefault: number;
  tonePreference: string;
  updatedAt: Date;
}): StoreProfileData {
  const validLang =
    row.preferredLanguage === 'Telugu' ||
    row.preferredLanguage === 'Hindi' ||
    row.preferredLanguage === 'Tenglish' ||
    row.preferredLanguage === 'English' ||
    row.preferredLanguage === 'Hinglish'
      ? row.preferredLanguage
      : 'Hinglish';

  const validTone = row.tonePreference === 'detailed' ? 'detailed' : 'concise';

  return {
    id: row.id,
    shopName: row.shopName,
    ownerName: row.ownerName,
    preferredLanguage: validLang,
    lowStockThresholdDefault: row.lowStockThresholdDefault,
    tonePreference: validTone,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * GET /api/store-profile
 * Fetches or auto-initializes the authenticated shopkeeper's StoreProfile.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`profile:read:${auth.session.userId}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const existing = await db.storeProfile.findUnique({
      where: { ownerId: auth.session.userId },
    });

    if (existing) {
      return NextResponse.json({
        success: true,
        data: serializeProfile(existing),
      });
    }

    const created = await db.storeProfile.create({
      data: {
        ownerId: auth.session.userId,
        shopName: DEFAULT_STORE_PROFILE.shopName,
        ownerName: auth.session.name || DEFAULT_STORE_PROFILE.ownerName,
        preferredLanguage: DEFAULT_STORE_PROFILE.preferredLanguage,
        lowStockThresholdDefault: DEFAULT_STORE_PROFILE.lowStockThresholdDefault,
        tonePreference: DEFAULT_STORE_PROFILE.tonePreference,
      },
    });

    return NextResponse.json({
      success: true,
      data: serializeProfile(created),
    });
  } catch (error) {
    return safeErrorResponse('GET /api/store-profile', error);
  }
}

/**
 * PATCH /api/store-profile
 * Updates the authenticated shopkeeper's personalization preferences.
 */
export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`profile:write:${auth.session.userId}`, 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const bodyRead = await readJsonWithLimit(request, 8_192);
    if (!bodyRead.ok) {
      return NextResponse.json(
        {
          success: false,
          error: bodyRead.status === 413 ? 'Payload too large.' : 'Invalid JSON payload.',
        },
        { status: bodyRead.status }
      );
    }

    const parsed = storeProfilePatchSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid store profile update.',
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updated = await db.storeProfile.upsert({
      where: { ownerId: auth.session.userId },
      update: {
        ...(data.shopName !== undefined ? { shopName: data.shopName } : {}),
        ...(data.ownerName !== undefined ? { ownerName: data.ownerName } : {}),
        ...(data.preferredLanguage !== undefined
          ? { preferredLanguage: data.preferredLanguage }
          : {}),
        ...(data.lowStockThresholdDefault !== undefined
          ? { lowStockThresholdDefault: data.lowStockThresholdDefault }
          : {}),
        ...(data.tonePreference !== undefined ? { tonePreference: data.tonePreference } : {}),
      },
      create: {
        ownerId: auth.session.userId,
        shopName: data.shopName ?? DEFAULT_STORE_PROFILE.shopName,
        ownerName: data.ownerName ?? (auth.session.name || DEFAULT_STORE_PROFILE.ownerName),
        preferredLanguage: data.preferredLanguage ?? DEFAULT_STORE_PROFILE.preferredLanguage,
        lowStockThresholdDefault:
          data.lowStockThresholdDefault ?? DEFAULT_STORE_PROFILE.lowStockThresholdDefault,
        tonePreference: data.tonePreference ?? DEFAULT_STORE_PROFILE.tonePreference,
      },
    });

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'STORE_PROFILE_UPDATE',
      targetType: 'StoreProfile',
      targetId: updated.id,
      metadata: {
        preferredLanguage: updated.preferredLanguage,
        lowStockThresholdDefault: updated.lowStockThresholdDefault,
        tonePreference: updated.tonePreference,
      },
      request,
    });

    return NextResponse.json({
      success: true,
      data: serializeProfile(updated),
    });
  } catch (error) {
    return safeErrorResponse('PATCH /api/store-profile', error);
  }
}
