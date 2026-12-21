import { NextRequest, NextResponse } from 'next/server';
import { ActionType, Prisma, TransactionSource } from '@prisma/client';
import { db } from '@/lib/db';
import { createProductSchema, readJsonWithLimit, serializeDecimalProduct } from '@/lib/validation';
import { logAuditEvent, requireAuth, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

/**
 * GET /api/inventory
 * Retrieves authenticated user's active (non-deleted) products.
 */
export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`inv:read:${auth.session.userId}`, 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get('q') || '').trim().slice(0, 120);
    const category = (searchParams.get('category') || '').trim().slice(0, 60) || undefined;

    const products = await db.product.findMany({
      where: {
        ownerId: auth.session.userId,
        deletedAt: null,
        AND: [
          query ? { name: { contains: query, mode: 'insensitive' } } : {},
          category ? { category } : {},
        ],
      },
      select: {
        id: true,
        name: true,
        category: true,
        currentStock: true,
        unit: true,
        pricePerUnit: true,
        isDemo: true,
        updatedAt: true,
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            actionType: true,
            source: true,
            quantityChanged: true,
            rawTranscript: true,
            createdAt: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const serialized = products.map((p) => serializeDecimalProduct(p));
    return NextResponse.json({ success: true, count: serialized.length, data: serialized });
  } catch (error) {
    return safeErrorResponse('GET /api/inventory', error);
  }
}

/**
 * POST /api/inventory
 * Always creates a brand-new product (never resurrects soft-deleted histories)
 * and rejects case-variant duplicates among active items.
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`inv:write:${auth.session.userId}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const bodyRead = await readJsonWithLimit(request, 16_384);
    if (!bodyRead.ok) {
      return NextResponse.json(
        { success: false, error: bodyRead.status === 413 ? 'Payload too large.' : 'Invalid JSON payload.' },
        { status: bodyRead.status }
      );
    }
    const parsed = createProductSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid product payload.',
        },
        { status: 400 }
      );
    }

    const { name, category, currentStock, unit, pricePerUnit, note } = parsed.data;

    // Check active items case-insensitively without touching archived soft-deleted rows
    const existingActive = await db.product.findFirst({
      where: {
        ownerId: auth.session.userId,
        deletedAt: null,
        name: { equals: name, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (existingActive) {
      return NextResponse.json(
        { success: false, error: 'An active product with this name already exists in your inventory.' },
        { status: 409 }
      );
    }

    const product = await db.product.create({
      data: {
        ownerId: auth.session.userId,
        name,
        category,
        currentStock,
        unit,
        pricePerUnit,
        isDemo: false,
        ...(currentStock > 0 && {
          transactions: {
            create: {
              actorId: auth.session.userId,
              actionType: ActionType.RESTOCK,
              source: TransactionSource.MANUAL,
              quantityChanged: currentStock,
              rawTranscript: note
                ? `[manual note] ${note}`
                : `Initial stock setup: ${currentStock} ${unit} of ${name}`,
            },
          },
        }),
      },
      select: {
        id: true,
        name: true,
        category: true,
        currentStock: true,
        unit: true,
        pricePerUnit: true,
        isDemo: true,
        updatedAt: true,
      },
    });

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'PRODUCT_CREATE',
      targetType: 'Product',
      targetId: product.id,
      metadata: { category, unit, initialStock: currentStock },
      request,
    });

    return NextResponse.json(
      { success: true, data: serializeDecimalProduct(product) },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'An active product with this name already exists in your inventory.' },
        { status: 409 }
      );
    }
    return safeErrorResponse('POST /api/inventory', error);
  }
}
