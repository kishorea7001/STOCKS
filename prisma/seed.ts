import { PrismaClient, ActionType, TransactionSource, UserRole } from '@prisma/client';
import { hashPassword } from '../lib/security';

const prisma = new PrismaClient();

export const DEMO_PRODUCTS = [
  {
    name: 'Basmati Rice',
    category: 'Grains & Staples',
    currentStock: 50.0,
    unit: 'kg',
    pricePerUnit: 95.0,
    initialTranscript: 'Initial inventory intake: 50 kg of Basmati Rice received.',
  },
  {
    name: 'Refined Sugar',
    category: 'Grains & Staples',
    currentStock: 40.0,
    unit: 'kg',
    pricePerUnit: 44.0,
    initialTranscript: 'Initial inventory intake: 40 kg of Refined Sugar received.',
  },
  {
    name: 'Sunflower Cooking Oil',
    category: 'Oils & Ghee',
    currentStock: 30.0,
    unit: 'liters',
    pricePerUnit: 140.0,
    initialTranscript: 'Initial inventory intake: 30 liters of Sunflower Cooking Oil received.',
  },
  {
    name: 'Toned Milk Packets',
    category: 'Dairy',
    currentStock: 25.0,
    unit: 'packets',
    pricePerUnit: 28.0,
    initialTranscript: 'Morning delivery: 25 packets of Toned Milk received.',
  },
  {
    name: 'Premium Tea Powder',
    category: 'Beverages',
    currentStock: 15.5,
    unit: 'kg',
    pricePerUnit: 450.0,
    initialTranscript: 'Stock replenishment: 15.5 kg of Premium Tea Powder.',
  },
  {
    name: 'Bathing Soap',
    category: 'Personal Care',
    currentStock: 60.0,
    unit: 'pieces',
    pricePerUnit: 35.0,
    initialTranscript: 'Received fresh carton of 60 Bathing Soap bars.',
  },
  {
    name: 'Marie Biscuits',
    category: 'Snacks & Bakery',
    currentStock: 45.0,
    unit: 'packets',
    pricePerUnit: 20.0,
    initialTranscript: 'Initial stock intake: 45 packets of Marie Biscuits.',
  },
  {
    name: 'Toor Dal',
    category: 'Pulses',
    currentStock: 35.5,
    unit: 'kg',
    pricePerUnit: 165.0,
    initialTranscript: 'Intake: 35.5 kg of premium Toor Dal.',
  },
  {
    name: 'Whole Wheat Flour (Atta)',
    category: 'Grains & Staples',
    currentStock: 80.0,
    unit: 'kg',
    pricePerUnit: 42.0,
    initialTranscript: 'Warehouse shipment: 80 kg of Whole Wheat Flour (Atta).',
  },
  {
    name: 'Washing Detergent Powder',
    category: 'Household',
    currentStock: 20.0,
    unit: 'packets',
    pricePerUnit: 110.0,
    initialTranscript: 'Stock delivery: 20 packets of Washing Detergent Powder.',
  },
];

async function main() {
  const email = process.env.SEED_DEMO_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_DEMO_PASSWORD;

  if (!email || !password || password.length < 10) {
    throw new Error(
      'Set SEED_DEMO_EMAIL and SEED_DEMO_PASSWORD (min 10 chars) in your environment before seeding. No hardcoded default credentials are permitted.'
    );
  }

  console.log('Seeding TalkStock inventory database safely...');

  const passwordHash = await hashPassword(password);

  const owner = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: 'Store Owner',
      passwordHash,
      role: UserRole.OWNER,
    },
  });

  // Check active items case-insensitively without resurrecting archived soft-deleted histories
  for (const item of DEMO_PRODUCTS) {
    const { initialTranscript, ...productData } = item;
    const existing = await prisma.product.findFirst({
      where: {
        ownerId: owner.id,
        deletedAt: null,
        name: { equals: productData.name, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (!existing) {
      await prisma.product.create({
        data: {
          ...productData,
          ownerId: owner.id,
          isDemo: true,
          transactions: {
            create: {
              actorId: owner.id,
              actionType: ActionType.RESTOCK,
              source: TransactionSource.SEED,
              quantityChanged: productData.currentStock,
              rawTranscript: initialTranscript,
            },
          },
        },
      });
      console.log(`✓ Seeded product: ${productData.name} (${productData.currentStock} ${productData.unit})`);
    } else {
      console.log(`• Skipped existing product: ${productData.name}`);
    }
  }

  await prisma.auditLog.create({
    data: {
      actorId: owner.id,
      action: 'DATABASE_SEED',
      targetType: 'Product',
      metadata: JSON.stringify({ count: DEMO_PRODUCTS.length }),
    },
  });

  console.log(`\nSeed completed safely for ${email}.`);
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
