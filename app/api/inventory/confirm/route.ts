import { NextRequest, NextResponse } from 'next/server';
import { ActionType, Prisma, TransactionSource } from '@prisma/client';
import { db } from '@/lib/db';
import { confirmInventorySchema, readJsonWithLimit, serializeDecimalProduct } from '@/lib/validation';
import { logAuditEvent, requireAuth, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

class BusinessValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BusinessValidationError';
  }
}

function isDeadlockError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
    return true;
  }
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === '40P01'
  );
}

/**
 * POST /api/inventory/confirm
 * Atomically executes validated batch inventory updates with:
 * - Duplicate productId aggregation (blocks lock amplification)
 * - Lexicographically sorted row locking (prevents PostgreSQL 40P01 deadlocks)
 * - Bounded deadlock retry
 * - Server-assigned TransactionSource (prevents audit-source forging)
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const rl = await checkRateLimitAsync(`inv:confirm:${auth.session.userId}`, 30, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const bodyRead = await readJsonWithLimit(request, 64_000);
    if (!bodyRead.ok) {
      return NextResponse.json(
        { success: false, error: bodyRead.status === 413 ? 'Payload too large.' : 'Invalid JSON payload.' },
        { status: bodyRead.status }
      );
    }
    const parsed = confirmInventorySchema.safeParse(bodyRead.data);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Invalid confirmation payload.',
        },
        { status: 400 }
      );
    }

    const { transcript, changes } = parsed.data;

    // Aggregate duplicate productIds into a single signed net delta per SKU
    const netByProduct = new Map<string, number>();
    for (const item of changes) {
      const signed = item.action === 'SALE' ? -item.quantity : item.quantity;
      const prev = netByProduct.get(item.productId) ?? 0;
      netByProduct.set(item.productId, Number((prev + signed).toFixed(3)));
    }

    // Sort product IDs lexicographically to guarantee consistent lock acquisition order
    const orderedChanges = Array.from(netByProduct.entries())
      .filter(([, delta]) => delta !== 0)
      .sort(([a], [b]) => a.localeCompare(b));

    if (orderedChanges.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Submitted changes cancel out to zero.' },
        { status: 400 }
      );
    }

    const runTx = async () =>
      db.$transaction(async (tx) => {
        const processedChanges: Array<{
          product: {
            id: string;
            name: string;
            unit: string;
            previousStock: number;
            currentStock: number;
          };
          action: 'SALE' | 'RESTOCK';
          quantity: number;
        }> = [];

        const userNote = transcript ? `[batch note] ${transcript.slice(0, 400)}` : undefined;

        for (const [productId, signedDelta] of orderedChanges) {
          const rows = await tx.$queryRaw<
            Array<{ id: string; name: string; unit: string; currentStock: Prisma.Decimal }>
          >`
            SELECT "id", "name", "unit", "currentStock"
            FROM "Product"
            WHERE "id" = ${productId} AND "ownerId" = ${auth.session.userId} AND "deletedAt" IS NULL
            FOR UPDATE
          `;

          const product = rows[0];
          if (!product) {
            throw new BusinessValidationError('One or more requested products were not found.');
          }

          const currentStock = Number(product.currentStock);
          const action: 'SALE' | 'RESTOCK' = signedDelta < 0 ? 'SALE' : 'RESTOCK';
          const qty = Math.abs(signedDelta);

          if (action === 'SALE' && currentStock < qty) {
            throw new BusinessValidationError(
              `Insufficient stock for "${product.name}". Available: ${currentStock} ${product.unit}, requested: ${qty} ${product.unit}.`
            );
          }

          const newStock = Number((currentStock + signedDelta).toFixed(3));
          if (newStock > 1_000_000) {
            throw new BusinessValidationError(
              `Resulting stock for "${product.name}" exceeds the maximum allowed limit (1,000,000).`
            );
          }

          const updatedProduct = await tx.product.update({
            where: { id: product.id },
            data: { currentStock: newStock },
            select: { id: true, name: true, unit: true, currentStock: true },
          });

          await tx.transactionLog.create({
            data: {
              productId: product.id,
              actorId: auth.session.userId,
              actionType: action === 'SALE' ? ActionType.SALE : ActionType.RESTOCK,
              source: TransactionSource.API,
              quantityChanged: signedDelta,
              rawTranscript:
                userNote ??
                `Batch ${action.toLowerCase()} of ${qty} ${product.unit} ${product.name}`,
            },
          });

          processedChanges.push({
            product: {
              id: updatedProduct.id,
              name: updatedProduct.name,
              unit: updatedProduct.unit,
              previousStock: currentStock,
              currentStock: Number(updatedProduct.currentStock),
            },
            action,
            quantity: qty,
          });
        }

        const updatedInventory = await tx.product.findMany({
          where: { ownerId: auth.session.userId, deletedAt: null },
          orderBy: { name: 'asc' },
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

        return {
          processedChanges,
          updatedInventory: updatedInventory.map((p) => serializeDecimalProduct(p)),
        };
      });

    let transactionResult;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        transactionResult = await runTx();
        break;
      } catch (err) {
        if (isDeadlockError(err) && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    if (!transactionResult) {
      throw new Error('Transaction did not complete.');
    }

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'INVENTORY_BATCH_CONFIRM',
      targetType: 'Product',
      metadata: { count: transactionResult.processedChanges.length },
      request,
    });

    return NextResponse.json(
      {
        success: true,
        summary: {
          totalProcessed: transactionResult.processedChanges.length,
          message: `Successfully executed ${transactionResult.processedChanges.length} inventory updates.`,
          changes: transactionResult.processedChanges,
        },
        inventory: transactionResult.updatedInventory,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof BusinessValidationError) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return safeErrorResponse('POST /api/inventory/confirm', error);
  }
}
