import { NextRequest, NextResponse } from 'next/server';
import { ActionType, TransactionSource, UserRole } from '@prisma/client';
import { db } from '@/lib/db';
import { serializeDecimalProduct } from '@/lib/validation';
import { logAuditEvent, requireAuth, requireRole, safeErrorResponse } from '@/lib/security';
import { checkRateLimitAsync, rateLimitResponse } from '@/lib/rate-limit';

const defaultProducts = [
  {
    name: 'Basmati Rice',
    category: 'Grains & Staples',
    currentStock: 50.0,
    unit: 'kg',
    pricePerUnit: 95.0,
    initialTranscript: 'Demo reset baseline: 50 kg of Basmati Rice.',
  },
  {
    name: 'Refined Sugar',
    category: 'Grains & Staples',
    currentStock: 40.0,
    unit: 'kg',
    pricePerUnit: 44.0,
    initialTranscript: 'Demo reset baseline: 40 kg of Refined Sugar.',
  },
  {
    name: 'Sunflower Cooking Oil',
    category: 'Oils & Ghee',
    currentStock: 30.0,
    unit: 'liters',
    pricePerUnit: 140.0,
    initialTranscript: 'Demo reset baseline: 30 liters of Sunflower Cooking Oil.',
  },
  {
    name: 'Toned Milk Packets',
    category: 'Dairy',
    currentStock: 25.0,
    unit: 'packets',
    pricePerUnit: 28.0,
    initialTranscript: 'Demo reset baseline: 25 packets of Toned Milk.',
  },
  {
    name: 'Premium Tea Powder',
    category: 'Beverages',
    currentStock: 15.5,
    unit: 'kg',
    pricePerUnit: 450.0,
    initialTranscript: 'Demo reset baseline: 15.5 kg of Premium Tea Powder.',
  },
  {
    name: 'Bathing Soap',
    category: 'Personal Care',
    currentStock: 60.0,
    unit: 'pieces',
    pricePerUnit: 35.0,
    initialTranscript: 'Demo reset baseline: 60 Bathing Soap bars.',
  },
  {
    name: 'Marie Biscuits',
    category: 'Snacks & Bakery',
    currentStock: 45.0,
    unit: 'packets',
    pricePerUnit: 20.0,
    initialTranscript: 'Demo reset baseline: 45 packets of Marie Biscuits.',
  },
  {
    name: 'Toor Dal',
    category: 'Pulses',
    currentStock: 35.5,
    unit: 'kg',
    pricePerUnit: 165.0,
    initialTranscript: 'Demo reset baseline: 35.5 kg of Toor Dal.',
  },
  {
    name: 'Whole Wheat Flour (Atta)',
    category: 'Grains & Staples',
    currentStock: 80.0,
    unit: 'kg',
    pricePerUnit: 42.0,
    initialTranscript: 'Demo reset baseline: 80 kg of Whole Wheat Flour (Atta).',
  },
  {
    name: 'Washing Detergent Powder',
    category: 'Household',
    currentStock: 20.0,
    unit: 'packets',
    pricePerUnit: 110.0,
    initialTranscript: 'Demo reset baseline: 20 packets of Washing Detergent Powder.',
  },
];

/**
 * POST /api/inventory/reset
 * Protected demo-baseline reset:
 * - Disabled in production unless ENABLE_DEMO_RESET=true
 * - Requires authenticated OWNER/ADMIN session + explicit `x-confirm-reset` header
 * - Scoped strictly to caller's account and active demo rows (preserves custom products & archives)
 */
export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_RESET !== 'true') {
    return NextResponse.json(
      { success: false, error: 'Demo reset is disabled in production.' },
      { status: 403 }
    );
  }

  const auth = await requireAuth(request);
  if (!auth.ok) return auth.response;

  const roleDenied = requireRole(auth.session, [UserRole.OWNER, UserRole.ADMIN]);
  if (roleDenied) return roleDenied;

  if (request.headers.get('x-confirm-reset') !== 'RESET_DEMO_DATA') {
    return NextResponse.json(
      { success: false, error: 'Explicit reset confirmation header is required.' },
      { status: 400 }
    );
  }

  const rl = await checkRateLimitAsync(`inv:reset:${auth.session.userId}`, 3, 60_000);
  if (!rl.allowed) return rateLimitResponse(rl);

  try {
    const refreshedInventory = await db.$transaction(async (tx) => {
      for (const item of defaultProducts) {
        const { initialTranscript, ...data } = item;
        const existingActive = await tx.product.findFirst({
          where: {
            ownerId: auth.session.userId,
            deletedAt: null,
            name: { equals: data.name, mode: 'insensitive' },
          },
          select: { id: true, currentStock: true },
        });

        if (existingActive) {
          const diff = Number((data.currentStock - Number(existingActive.currentStock)).toFixed(3));
          await tx.product.update({
            where: { id: existingActive.id },
            data: {
              category: data.category,
              unit: data.unit,
              pricePerUnit: data.pricePerUnit,
              currentStock: data.currentStock,
              isDemo: true,
              ...(diff !== 0 && {
                transactions: {
                  create: {
                    actorId: auth.session.userId,
                    actionType: ActionType.ADJUSTMENT,
                    source: TransactionSource.SYSTEM_RESET,
                    quantityChanged: diff,
                    rawTranscript: initialTranscript,
                  },
                },
              }),
            },
          });
        } else {
          await tx.product.create({
            data: {
              ...data,
              ownerId: auth.session.userId,
              isDemo: true,
              transactions: {
                create: {
                  actorId: auth.session.userId,
                  actionType: ActionType.RESTOCK,
                  source: TransactionSource.SYSTEM_RESET,
                  quantityChanged: data.currentStock,
                  rawTranscript: initialTranscript,
                },
              },
            },
          });
        }
      }

      const items = await tx.product.findMany({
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

      return items.map((p) => serializeDecimalProduct(p));
    });

    await logAuditEvent({
      actorId: auth.session.userId,
      action: 'DEMO_RESET',
      targetType: 'Product',
      metadata: { preservedCustomProducts: true, demoCount: defaultProducts.length },
      request,
    });

    return NextResponse.json({
      success: true,
      message: 'Demo baseline products restored. Custom products and audit history were preserved.',
      inventory: refreshedInventory,
    });
  } catch (error) {
    return safeErrorResponse('POST /api/inventory/reset', error);
  }
}
