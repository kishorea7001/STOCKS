import { NextRequest, NextResponse } from 'next/server';
import { ActionType, Prisma, TransactionSource } from '@prisma/client';
import { db } from '@/lib/db';
import { patchProductSchema, readJsonWithLimit, serializeDecimalProduct } from '@/lib/validation';
import { logAuditEvent, requireAuth, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

type RouteContext = {
  params: Promise<{ id: string }>;
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * GET /api/inventory/[id]
 */
export async function GET(request: NextRequest, context: RouteContext) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`inv:read:${auth.session.userId}`, 120, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    const product = await db.product.findFirst({
      where: { id, ownerId: auth.session.userId, deletedAt: null },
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
          take: 25,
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
    });

    if (!product) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: serializeDecimalProduct(product) });
  } catch (error) {
    return safeErrorResponse('GET /api/inventory/[id]', error);
  }
}

/**
 * PATCH /api/inventory/[id]
 * Atomically locks the product row inside a transaction with fixed-point Decimal math
 * and server-assigned TransactionSource (prevents audit log spoofing & float drift).
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`inv:write:${auth.session.userId}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    const bodyRead = await readJsonWithLimit(request, 16_384);
    if (!bodyRead.ok) {
      return NextResponse.json(
        { success: false, error: bodyRead.status === 413 ? 'Payload too large.' : 'Invalid JSON payload.' },
        { status: bodyRead.status }
      );
    }
    const parsed = patchProductSchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid update payload.',
        },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // If renaming, reject case-variant collision with another active item
    if (input.name !== undefined) {
      const conflict = await db.product.findFirst({
        where: {
          ownerId: auth.session.userId,
          deletedAt: null,
          id: { not: id },
          name: { equals: input.name, mode: 'insensitive' },
        },
        select: { id: true },
      });
      if (conflict) {
        return NextResponse.json(
          { success: false, error: 'An active product with this name already exists.' },
          { status: 409 }
        );
      }
    }

    const updatedProduct = await db.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{ id: string; currentStock: Prisma.Decimal; unit: string }>
      >`
        SELECT "id", "currentStock", "unit"
        FROM "Product"
        WHERE "id" = ${id} AND "ownerId" = ${auth.session.userId} AND "deletedAt" IS NULL
        FOR UPDATE
      `;

      const existing = rows[0];
      if (!existing) return null;

      const currentStockNum = Number(existing.currentStock);
      let nextStock: number | undefined;
      let quantityDiff = 0;

      if (input.stockDelta !== undefined) {
        nextStock = Math.max(0, Number((currentStockNum + input.stockDelta).toFixed(3)));
        quantityDiff = Number((nextStock - currentStockNum).toFixed(3));
      } else if (input.currentStock !== undefined) {
        nextStock = Number(input.currentStock.toFixed(3));
        quantityDiff = Number((nextStock - currentStockNum).toFixed(3));
      }

      const safeUserNote = (input.note ?? input.rawTranscript)?.trim();
      const ledgerLabel = safeUserNote
        ? `[user note] ${safeUserNote.slice(0, 260)}`
        : `Manual adjustment: ${quantityDiff > 0 ? '+' : ''}${quantityDiff} ${existing.unit}`;

      return tx.product.update({
        where: { id },
        data: {
          ...(input.name !== undefined && { name: input.name }),
          ...(input.category !== undefined && { category: input.category }),
          ...(input.unit !== undefined && { unit: input.unit }),
          ...(input.pricePerUnit !== undefined && {
            pricePerUnit: Number(input.pricePerUnit.toFixed(2)),
          }),
          ...(nextStock !== undefined && { currentStock: nextStock }),
          ...(quantityDiff !== 0 && {
            transactions: {
              create: {
                actorId: auth.session.userId,
                actionType: quantityDiff > 0 ? ActionType.RESTOCK : ActionType.ADJUSTMENT,
                source: TransactionSource.MANUAL,
                quantityChanged: quantityDiff,
                rawTranscript: ledgerLabel,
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
      });
    });

    if (!updatedProduct) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'PRODUCT_UPDATE',
      targetType: 'Product',
      targetId: id,
      metadata: {
        updatedFields: Object.keys(input)
          .filter((k) => k !== 'rawTranscript' && k !== 'note')
          .join(','),
      },
      request,
    });

    return NextResponse.json({ success: true, data: serializeDecimalProduct(updatedProduct) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'An active product with this name already exists.' },
        { status: 409 }
      );
    }
    return safeErrorResponse('PATCH /api/inventory/[id]', error);
  }
}

/**
 * DELETE /api/inventory/[id]
 * Soft-deletes a product so immutable TransactionLog history is retained.
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`inv:write:${auth.session.userId}`, 60, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ success: false, error: 'Invalid product ID.' }, { status: 400 });
    }

    const result = await db.product.updateMany({
      where: {
        id,
        ownerId: auth.session.userId,
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    if (result.count === 0) {
      return NextResponse.json({ success: false, error: 'Product not found' }, { status: 404 });
    }

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'PRODUCT_SOFT_DELETE',
      targetType: 'Product',
      targetId: id,
      request,
    });

    return NextResponse.json({
      success: true,
      id,
      message: 'Product removed from active inventory (audit log preserved).',
    });
  } catch (error) {
    return safeErrorResponse('DELETE /api/inventory/[id]', error);
  }
}
