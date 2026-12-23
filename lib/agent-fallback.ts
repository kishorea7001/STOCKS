import {
  AgentHighlight,
  AgentInventoryItem,
  AgentProposedAction,
  AgentResponsePayload,
} from './agent-types';

const WORD_NUMBERS: Record<string, number> = {
  zero: 0,
  one: 1,
  ek: 1,
  two: 2,
  do: 2,
  three: 3,
  teen: 3,
  four: 4,
  char: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  six: 6,
  chhah: 6,
  cheh: 6,
  seven: 7,
  saat: 7,
  eight: 8,
  aath: 8,
  nine: 9,
  nau: 9,
  ten: 10,
  das: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  bees: 20,
  twentyfive: 25,
  thirty: 30,
  forty: 40,
  fifty: 50,
  pachas: 50,
  hundred: 100,
  sau: 100,
  half: 0.5,
  aadha: 0.5,
  adho: 0.5,
  quarter: 0.25,
  paav: 0.25,
  pau: 0.25,
  dedh: 1.5,
  dhai: 2.5,
};

const HINGLISH_SYNONYMS: Array<{ terms: string[]; keywords: string[] }> = [
  { terms: ['rice', 'basmati'], keywords: ['chawal', 'rice', 'basmati'] },
  { terms: ['sugar'], keywords: ['cheeni', 'shakkar', 'sugar'] },
  { terms: ['oil', 'mustard', 'sunflower', 'ghee'], keywords: ['tel', 'oil', 'ghee', 'mustard'] },
  { terms: ['milk', 'dairy'], keywords: ['doodh', 'milk', 'toned'] },
  { terms: ['tea'], keywords: ['chai', 'patti', 'tea'] },
  { terms: ['soap', 'bathing'], keywords: ['sabun', 'soap', 'bathing'] },
  { terms: ['biscuit', 'marie'], keywords: ['biscuit', 'biscuits', 'marie'] },
  { terms: ['dal', 'toor', 'pulse'], keywords: ['daal', 'dal', 'toor'] },
  { terms: ['wheat', 'flour', 'atta'], keywords: ['atta', 'flour', 'gehu', 'wheat'] },
  { terms: ['detergent', 'washing'], keywords: ['detergent', 'surf', 'washing'] },
];

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function findMatchingItem(
  fragment: string,
  catalog: AgentInventoryItem[]
): AgentInventoryItem | undefined {
  const lower = fragment.toLowerCase();

  // 1. Exact full-name containment (longest first so specific names win)
  const sorted = [...catalog].sort((a, b) => b.name.length - a.name.length);
  for (const item of sorted) {
    if (lower.includes(item.name.toLowerCase())) {
      return item;
    }
  }

  // 2. Meaningful token overlap + Hinglish synonym matching
  let bestItem: AgentInventoryItem | undefined;
  let bestScore = 0;

  for (const item of catalog) {
    const itemLower = item.name.toLowerCase();
    const tokens = itemLower
      .split(/[\s\-—()/,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3);

    let score = 0;
    for (const token of tokens) {
      if (lower.includes(token)) {
        score += 2;
      }
    }

    for (const synGroup of HINGLISH_SYNONYMS) {
      const itemBelongs = synGroup.terms.some((t) => itemLower.includes(t));
      if (itemBelongs && synGroup.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower))) {
        score += 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore > 0 ? bestItem : undefined;
}

function extractQuantityFromText(segment: string): number | null {
  const numMatch = segment.match(/(\d+(?:\.\d{1,3})?)/);
  if (numMatch) {
    const val = Number(numMatch[1]);
    if (Number.isFinite(val) && val > 0 && val <= 100_000) {
      return val;
    }
  }

  const lower = segment.toLowerCase();
  for (const [word, value] of Object.entries(WORD_NUMBERS)) {
    if (value > 0 && new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
      return value;
    }
  }

  return null;
}

/**
 * Deterministic bilingual English/Hinglish local inventory agent.
 * Used in Demo Shopkeeper mode (client-side) and as safe fallback when GEMINI_API_KEY is unset.
 */
export function runLocalInventoryAgent(
  rawMessage: string,
  catalog: AgentInventoryItem[]
): AgentResponsePayload {
  const message = rawMessage.trim().slice(0, 1000);
  const lower = message.toLowerCase();

  if (catalog.length === 0) {
    return {
      reply:
        'Your inventory ledger currently has no items. Add a product first, or ask me like: "Add new item Basmati Rice price 120 stock 25".',
      proposedActions: [],
      mode: 'local',
    };
  }

  // 1. Create new product command
  const createMatch = message.match(
    /^(?:add|create)\s+(?:a\s+)?(?:new\s+)?(?:item|product|card)\s+(.+)$/i
  );
  if (createMatch) {
    let rest = createMatch[1].trim();
    let unitPrice = 50;
    let stockCount = 10;
    let category = catalog[0]?.category || 'Grains';

    const priceMatch = rest.match(/(?:price|rate|at|₹|rs\.?)\s*(\d+(?:\.\d{1,2})?)/i);
    if (priceMatch) {
      unitPrice = Number(priceMatch[1]);
      rest = rest.replace(priceMatch[0], ' ');
    }
    const stockMatch = rest.match(/(?:stock|qty|quantity|count|units?)\s*(\d+(?:\.\d{1,3})?)/i);
    if (stockMatch) {
      stockCount = Number(stockMatch[1]);
      rest = rest.replace(stockMatch[0], ' ');
    }
    const catMatch = rest.match(/(?:category|in)\s+([A-Za-z &]+)/i);
    if (catMatch) {
      category = catMatch[1].trim().slice(0, 50);
      rest = rest.replace(catMatch[0], ' ');
    }

    const cleanName = rest.replace(/[,.;]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (cleanName.length >= 2) {
      return {
        reply: `I prepared a new inventory card for "${cleanName}" (${stockCount} units at ${formatInr(unitPrice)} each). Review and click Apply Changes to save it.`,
        proposedActions: [
          {
            id: `act-create-${Date.now()}`,
            type: 'CREATE_ITEM',
            name: cleanName,
            category,
            stockCount,
            unitPrice,
            reorderThreshold: Math.max(5, Math.round(stockCount * 0.3)),
            supplier: 'Direct Vendor',
            unit: 'units',
          },
        ],
        mode: 'local',
      };
    }
  }

  // 2. Rename command: "rename X to Y"
  const renameMatch = message.match(/rename\s+(.+?)\s+(?:to|as)\s+(.+)$/i);
  if (renameMatch) {
    const target = findMatchingItem(renameMatch[1], catalog);
    const newName = renameMatch[2].trim().replace(/^["']|["']$/g, '').slice(0, 120);
    if (target && newName.length >= 2) {
      return {
        reply: `Ready to rename "${target.name}" to "${newName}". Click Apply Changes to update your ledger.`,
        proposedActions: [
          {
            id: `act-edit-${target.id}`,
            type: 'EDIT_ITEM',
            productId: target.id,
            productName: target.name,
            newName,
          },
        ],
        mode: 'local',
      };
    }
  }

  // 3. Price update command: "set X price to 120" / "change price of X to 120"
  const priceEditMatch = message.match(
    /(?:set|change|update)\s+(?:the\s+)?(?:price\s+of\s+)?(.+?)\s+(?:price\s+)?(?:to|=)\s*₹?\s*(\d+(?:\.\d{1,2})?)/i
  );
  if (priceEditMatch && /price|rate|₹|rs/i.test(message)) {
    const target = findMatchingItem(priceEditMatch[1], catalog);
    const nextPrice = Number(priceEditMatch[2]);
    if (target && Number.isFinite(nextPrice) && nextPrice >= 0) {
      return {
        reply: `Ready to update "${target.name}" price from ${formatInr(target.unitPrice)} to ${formatInr(nextPrice)}.`,
        proposedActions: [
          {
            id: `act-price-${target.id}`,
            type: 'EDIT_ITEM',
            productId: target.id,
            productName: target.name,
            newPrice: nextPrice,
          },
        ],
        mode: 'local',
      };
    }
  }

  // 4. Low-stock watchlist or restock planning query
  const isLowStockQuery =
    /(low\s*stock|watchlist|running\s*low|shortage|reorder|restock\s*(plan|all)|kam\s*stock|khatam)/i.test(
      lower
    );
  const wantsSpecificAdjust = extractQuantityFromText(lower) !== null;

  if (isLowStockQuery && !wantsSpecificAdjust) {
    const lowItems = catalog.filter((item) => item.stockCount <= item.reorderThreshold);
    if (lowItems.length === 0) {
      return {
        reply: `All ${catalog.length} inventory items are safely above their reorder thresholds right now.`,
        highlights: [
          { label: 'Catalog Health', value: '100% stocked', tone: 'normal' },
          { label: 'Low Stock Items', value: '0', tone: 'normal' },
        ],
        proposedActions: [],
        mode: 'local',
      };
    }

    const actions: AgentProposedAction[] = lowItems.map((item) => {
      const targetLevel = Math.max(item.reorderThreshold * 2, item.stockCount + 10);
      const qty = Math.max(1, Number((targetLevel - item.stockCount).toFixed(2)));
      return {
        id: `act-restock-${item.id}`,
        type: 'ADJUST_STOCK',
        productId: item.id,
        productName: item.name,
        direction: 'RESTOCK',
        quantity: qty,
        unit: item.unit,
        currentStock: item.stockCount,
        projectedStock: Number((item.stockCount + qty).toFixed(3)),
      };
    });

    const estimatedCost = actions.reduce((sum, act) => {
      if (act.type !== 'ADJUST_STOCK') return sum;
      const item = lowItems.find((i) => i.id === act.productId);
      return sum + act.quantity * (item?.unitPrice ?? 0);
    }, 0);

    return {
      reply: `${lowItems.length} item${lowItems.length === 1 ? ' is' : 's are'} currently at or below threshold. I prepared a replenishment batch targeting 2x reorder buffer (estimated purchase value ${formatInr(estimatedCost)}).`,
      highlights: [
        ...lowItems.slice(0, 4).map((item) => ({
          label: item.name,
          value: `${item.stockCount} / ${item.reorderThreshold} min`,
          tone: 'warning' as const,
        })),
        { label: 'Est. Restock Cost', value: formatInr(estimatedCost), tone: 'normal' },
      ],
      proposedActions: actions,
      mode: 'local',
    };
  }

  // 5. Valuation / summary / analytics query
  if (
    /(total\s*(stock\s*)?value|valuation|summary|overview|report|how\s*many\s*items|kitna\s*maal|categories)/i.test(
      lower
    ) &&
    !wantsSpecificAdjust
  ) {
    const totalUnits = catalog.reduce((sum, item) => sum + item.stockCount, 0);
    const totalValue = catalog.reduce((sum, item) => sum + item.stockCount * item.unitPrice, 0);
    const lowCount = catalog.filter((item) => item.stockCount <= item.reorderThreshold).length;
    const categoryTotals = new Map<string, number>();
    for (const item of catalog) {
      categoryTotals.set(
        item.category,
        (categoryTotals.get(item.category) ?? 0) + item.stockCount * item.unitPrice
      );
    }
    const topCategory = Array.from(categoryTotals.entries()).sort((a, b) => b[1] - a[1])[0];

    const highlights: AgentHighlight[] = [
      { label: 'Total Items', value: String(catalog.length), tone: 'normal' },
      { label: 'Total Units', value: String(totalUnits), tone: 'normal' },
      { label: 'Inventory Value', value: formatInr(totalValue), tone: 'normal' },
      {
        label: 'Low Stock Alerts',
        value: String(lowCount),
        tone: lowCount > 0 ? 'warning' : 'normal',
      },
    ];

    return {
      reply: `Your catalog holds ${totalUnits} total units across ${catalog.length} items valued at ${formatInr(totalValue)}.${topCategory ? ` Highest-value category: ${topCategory[0]} (${formatInr(topCategory[1])}).` : ''}`,
      highlights,
      proposedActions: [],
      mode: 'local',
    };
  }

  // 6. Stock adjustment clauses (English, Hindi, Hinglish)
  const segments = message
    .split(/[,.;\n]|(?:\band\b)|(?:\baur\b)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const actions: AgentProposedAction[] = [];
  const unmatchedSegments: string[] = [];

  for (const segment of segments) {
    const isRestock = /\b(add|added|restock|restocked|aaya|le aaya|daala|kharida|received|plus|increase|jod|bhar)\b/i.test(
      segment
    );
    const isSale = /\b(sold|sale|becha|bech|diya|nikala|sell|minus|reduce|deduct|remove|bika|hua)\b/i.test(
      segment
    );
    const matchedItem = findMatchingItem(segment, catalog);
    const qty = extractQuantityFromText(segment);

    if (matchedItem && qty !== null && (isRestock || isSale)) {
      const direction: 'SALE' | 'RESTOCK' = isRestock ? 'RESTOCK' : 'SALE';
      const projectedStock =
        direction === 'SALE'
          ? Math.max(0, Number((matchedItem.stockCount - qty).toFixed(3)))
          : Number((matchedItem.stockCount + qty).toFixed(3));

      actions.push({
        id: `act-${matchedItem.id}-${actions.length}`,
        type: 'ADJUST_STOCK',
        productId: matchedItem.id,
        productName: matchedItem.name,
        direction,
        quantity: qty,
        unit: matchedItem.unit,
        currentStock: matchedItem.stockCount,
        projectedStock,
      });
    } else if (qty !== null || isRestock || isSale) {
      unmatchedSegments.push(segment);
    }
  }

  if (actions.length > 0) {
    const summaryText = actions
      .map((a) =>
        a.type === 'ADJUST_STOCK'
          ? `${a.direction === 'RESTOCK' ? '+' : '-'}${a.quantity} on ${a.productName}`
          : a.type === 'EDIT_ITEM'
          ? a.productName
          : a.name
      )
      .join(', ');
    const extraNote =
      unmatchedSegments.length > 0
        ? ` Could not match: "${unmatchedSegments.join('; ')}".`
        : '';

    return {
      reply: `Prepared ${actions.length} stock update${actions.length === 1 ? '' : 's'} (${summaryText}). Confirm below to apply to your ledger.${extraNote}`,
      proposedActions: actions,
      mode: 'local',
    };
  }

  // 7. Single-item Q&A lookup: "how much sugar", "rice stock", "milk price"
  const lookupItem = findMatchingItem(message, catalog);
  if (lookupItem) {
    const isLow = lookupItem.stockCount <= lookupItem.reorderThreshold;
    return {
      reply: `${lookupItem.name} (${lookupItem.category}) currently has ${lookupItem.stockCount} ${lookupItem.unit || 'units'} in stock at ${formatInr(lookupItem.unitPrice)} each.${lookupItem.supplier ? ` Supplier: ${lookupItem.supplier}.` : ''}`,
      highlights: [
        {
          label: 'Current Stock',
          value: `${lookupItem.stockCount} ${lookupItem.unit || 'units'}`,
          tone: isLow ? 'warning' : 'normal',
        },
        { label: 'Unit Price', value: formatInr(lookupItem.unitPrice), tone: 'normal' },
        {
          label: 'Reorder Min',
          value: String(lookupItem.reorderThreshold),
          tone: isLow ? 'warning' : 'normal',
        },
      ],
      proposedActions: [],
      mode: 'local',
    };
  }

  // 8. Default guidance
  return {
    reply:
      'I can check stock levels, spot low-stock items, calculate inventory value, rename or reprice cards, and prepare Hinglish/English stock updates. Try: "What is low stock?", "Add 15 to Basmati Rice", or "Aaj 4 Toned Milk sell hua".',
    proposedActions: [],
    mode: 'local',
  };
}
