import {
  AgentChatTurn,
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

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'are',
  'with',
  'what',
  'give',
  'show',
  'list',
  'tell',
  'all',
  'items',
  'item',
  'value',
  'stock',
  'their',
  'how',
  'much',
  'many',
]);

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function itemLineValue(item: AgentInventoryItem): number {
  return Number((item.stockCount * item.unitPrice).toFixed(2));
}

function findMatchingItems(
  fragment: string,
  catalog: AgentInventoryItem[]
): AgentInventoryItem[] {
  const lower = fragment.toLowerCase();
  const scored: Array<{ item: AgentInventoryItem; score: number }> = [];

  for (const item of catalog) {
    const itemLower = item.name.toLowerCase();
    let score = 0;

    if (lower.includes(itemLower)) {
      score += 10;
    }

    const tokens = itemLower
      .split(/[\s\-—()/,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

    for (const token of tokens) {
      if (lower.includes(token)) {
        score += 2;
      }
    }

    for (const synGroup of HINGLISH_SYNONYMS) {
      const itemBelongs = synGroup.terms.some((t) => itemLower.includes(t));
      if (
        itemBelongs &&
        synGroup.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower))
      ) {
        score += 2;
      }
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).map((entry) => entry.item);
}

function findMatchingItem(
  fragment: string,
  catalog: AgentInventoryItem[]
): AgentInventoryItem | undefined {
  return findMatchingItems(fragment, catalog)[0];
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
 * Rich conversational bilingual English/Hinglish local inventory agent.
 * Handles full item/value breakdowns, rankings, categories, suppliers,
 * greetings, low-stock checks, and explicit inventory action proposals.
 */
export function runLocalInventoryAgent(
  rawMessage: string,
  catalog: AgentInventoryItem[],
  history: AgentChatTurn[] = []
): AgentResponsePayload {
  const message = rawMessage.trim().slice(0, 1000);
  const lower = message.toLowerCase();
  const isHindiTone = /\b(hai|hain|kitna|kitne|kaun|kaunsa|batao|dikhao|mera|meri|mere|kya|aur|hua|karo|samaan|maal)\b/i.test(
    lower
  );

  const totalUnits = catalog.reduce((sum, item) => sum + item.stockCount, 0);
  const totalValue = catalog.reduce((sum, item) => sum + itemLineValue(item), 0);
  const lowItems = catalog.filter((item) => item.stockCount <= item.reorderThreshold);

  if (catalog.length === 0) {
    return {
      reply:
        'Your inventory ledger currently has no items. Add a product first, or ask me like: "Add new item Basmati Rice price 120 stock 25".',
      proposedActions: [],
      mode: 'local',
    };
  }

  // 1. Conversational greetings / small talk / help
  if (
    /^(?:hi|hello|hey|namaste|hii+|good\s*(?:morning|afternoon|evening)|how\s*are\s*you|who\s*are\s*you|what\s*can\s*you\s*do|help)\b[?!.\s]*$/i.test(
      lower
    ) ||
    /\b(thank\s*you|thanks|shukriya|dhanyavaad)\b/i.test(lower)
  ) {
    if (/\b(thank\s*you|thanks|shukriya|dhanyavaad)\b/i.test(lower)) {
      return {
        reply: isHindiTone
          ? 'Aapka swagat hai! Jab bhi stock check karna ho ya update karna ho, bas bataiye.'
          : "You're welcome! Let me know anytime you want to check stock, calculate value, or update any item.",
        proposedActions: [],
        mode: 'local',
      };
    }

    return {
      reply: isHindiTone
        ? `Namaste! Main aapka TalkStock AI Assistant hoon. Abhi aapke paas ${catalog.length} items (${totalUnits} total units) hain jinki kul keemat ${formatInr(totalValue)} hai${lowItems.length > 0 ? `, aur ${lowItems.length} items low stock mein hain` : ''}. Aap mujhse item list, price, low stock, ya Hinglish stock update pooch sakte hain.`
        : `Hi! I'm your TalkStock AI Assistant. Right now you have ${catalog.length} items (${totalUnits} units) worth ${formatInr(totalValue)}${lowItems.length > 0 ? `, with ${lowItems.length} below reorder minimum` : ''}. Ask me anything—for example: "Give me the list of items and their value", "Which item is worth the most?", or "Aaj 4 Milk sell hua".`,
      highlights: [
        { label: 'Items', value: String(catalog.length), tone: 'normal' },
        { label: 'Total Value', value: formatInr(totalValue), tone: 'normal' },
        {
          label: 'Low Stock',
          value: String(lowItems.length),
          tone: lowItems.length > 0 ? 'warning' : 'normal',
        },
      ],
      proposedActions: [],
      mode: 'local',
    };
  }

  // 2. Create new product command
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

  // 3. Rename command: "rename X to Y"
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

  // 4. Price update command: "set X price to 120" / "change price of X to 120"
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

  // 5. Explicit stock edit / Hinglish or English sell/add clauses
  const wantsRestockAll = /\brestock\s*(all|low|every)\b/i.test(lower);
  const hasExplicitActionVerb = /\b(add|added|restock|restocked|aaya|le aaya|daala|kharida|plus|increase|jod|bhar|sold|sale|becha|bech|diya|nikala|sell|minus|reduce|deduct|remove|bika)\b/i.test(
    lower
  );

  if (wantsRestockAll) {
    if (lowItems.length === 0) {
      return {
        reply: `All ${catalog.length} items are already above their reorder thresholds—no restocking needed right now.`,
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
      reply: `I prepared a restock batch for all ${lowItems.length} low-stock item${lowItems.length === 1 ? '' : 's'} (targeting 2× reorder minimum, estimated purchase cost ${formatInr(estimatedCost)}). Review below and click Apply Changes.`,
      highlights: [
        ...lowItems.slice(0, 4).map((item) => ({
          label: item.name,
          value: `${item.stockCount} / ${item.reorderThreshold} min`,
          tone: 'warning' as const,
        })),
        { label: 'Est. Cost', value: formatInr(estimatedCost), tone: 'normal' },
      ],
      proposedActions: actions,
      mode: 'local',
    };
  }

  if (hasExplicitActionVerb && extractQuantityFromText(lower) !== null) {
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

    if (unmatchedSegments.length > 0) {
      return {
        reply: `I understood your stock update ("${unmatchedSegments.join('; ')}"), but couldn't match any item in your current catalog (${catalog.map((c) => c.name).slice(0, 5).join(', ')}). Check the item name and try again.`,
        proposedActions: [],
        mode: 'local',
      };
    }
  }

  // 6. Full list of items + prices/values (exact fix for "give me the list of items and their value")
  const wantsItemList =
    /(list|all\s*items|every\s*item|full\s*catalog|what\s*(?:do\s*we|items\s*do\s*(?:we|i))\s*have|each\s*item|show\s*(?:me\s*)?(?:all|the\s*items|products|prices)|inventory\s*list|their\s*value|sabhi\s*items|samaan\s*ki\s*list)/i.test(
      lower
    );

  if (wantsItemList) {
    const sorted = [...catalog].sort((a, b) => itemLineValue(b) - itemLineValue(a));
    const lines = sorted.map((item, idx) => {
      const val = itemLineValue(item);
      const lowTag = item.stockCount <= item.reorderThreshold ? ' [LOW]' : '';
      return `${idx + 1}. ${item.name} — ${item.stockCount} ${item.unit || 'units'} × ${formatInr(item.unitPrice)} = ${formatInr(val)}${lowTag}`;
    });

    return {
      reply: `Here are all ${catalog.length} items sorted by total stock value:\n\n${lines.join('\n')}\n\nTotal: ${totalUnits} units worth ${formatInr(totalValue)}.`,
      highlights: [
        { label: 'Items', value: String(catalog.length), tone: 'normal' },
        { label: 'Total Units', value: String(totalUnits), tone: 'normal' },
        { label: 'Grand Total', value: formatInr(totalValue), tone: 'normal' },
        {
          label: 'Top Item',
          value: `${sorted[0].name.split(' ')[0]} (${formatInr(itemLineValue(sorted[0]))})`,
          tone: 'normal',
        },
      ],
      proposedActions: [],
      mode: 'local',
    };
  }

  // 7. Rankings / Superlatives ("most expensive", "cheapest", "highest value", "lowest stock", "highest stock")
  if (
    /(most\s*expensive|highest\s*price|costliest|priciest|cheapest|lowest\s*price|highest\s*value|most\s*valuable|lowest\s*value|highest\s*stock|most\s*stock|lowest\s*stock|least\s*stock|sabse\s*(?:mehnga|sasta|zyada|kam))/i.test(
      lower
    )
  ) {
    const byPriceDesc = [...catalog].sort((a, b) => b.unitPrice - a.unitPrice);
    const byValDesc = [...catalog].sort((a, b) => itemLineValue(b) - itemLineValue(a));
    const byStockDesc = [...catalog].sort((a, b) => b.stockCount - a.stockCount);

    if (/cheapest|lowest\s*price|sasta/i.test(lower)) {
      const target = byPriceDesc[byPriceDesc.length - 1];
      return {
        reply: `${target.name} has the lowest unit price at ${formatInr(target.unitPrice)} (${target.stockCount} in stock, worth ${formatInr(itemLineValue(target))}).`,
        highlights: byPriceDesc
          .slice(-3)
          .reverse()
          .map((i) => ({ label: i.name, value: formatInr(i.unitPrice), tone: 'normal' })),
        proposedActions: [],
        mode: 'local',
      };
    }

    if (/most\s*expensive|highest\s*price|costliest|priciest|mehnga/i.test(lower)) {
      const target = byPriceDesc[0];
      return {
        reply: `${target.name} has the highest unit price at ${formatInr(target.unitPrice)} (${target.stockCount} in stock, total value ${formatInr(itemLineValue(target))}).`,
        highlights: byPriceDesc
          .slice(0, 3)
          .map((i) => ({ label: i.name, value: formatInr(i.unitPrice), tone: 'normal' })),
        proposedActions: [],
        mode: 'local',
      };
    }

    if (/lowest\s*value|least\s*value/i.test(lower)) {
      const target = byValDesc[byValDesc.length - 1];
      return {
        reply: `${target.name} holds the lowest total stock value at ${formatInr(itemLineValue(target))} (${target.stockCount} × ${formatInr(target.unitPrice)}).`,
        proposedActions: [],
        mode: 'local',
      };
    }

    if (/highest\s*value|most\s*valuable|top\s*value/i.test(lower)) {
      const target = byValDesc[0];
      return {
        reply: `${target.name} accounts for the highest stock value at ${formatInr(itemLineValue(target))} (${target.stockCount} × ${formatInr(target.unitPrice)}).`,
        highlights: byValDesc
          .slice(0, 4)
          .map((i) => ({ label: i.name, value: formatInr(itemLineValue(i)), tone: 'normal' })),
        proposedActions: [],
        mode: 'local',
      };
    }

    if (/lowest\s*stock|least\s*stock/i.test(lower)) {
      const target = byStockDesc[byStockDesc.length - 1];
      return {
        reply: `${target.name} currently has the lowest quantity at ${target.stockCount} ${target.unit || 'units'} (reorder minimum: ${target.reorderThreshold}).`,
        proposedActions: [],
        mode: 'local',
      };
    }

    const target = byStockDesc[0];
    return {
      reply: `${target.name} has the highest quantity in stock with ${target.stockCount} ${target.unit || 'units'} (worth ${formatInr(itemLineValue(target))}).`,
      proposedActions: [],
      mode: 'local',
    };
  }

  // 8. Low-stock watchlist query
  if (
    /(low\s*(?:in\s+|on\s+)?stock|watchlist|running\s*low|shortage|reorder|out\s*of\s*stock|kam\s*stock|khatam|alert)/i.test(
      lower
    )
  ) {
    if (lowItems.length === 0) {
      return {
        reply: `Great news — all ${catalog.length} items are safely above their reorder minimums.`,
        highlights: [
          { label: 'Catalog Health', value: '100% stocked', tone: 'normal' },
          { label: 'Low Stock Items', value: '0', tone: 'normal' },
        ],
        proposedActions: [],
        mode: 'local',
      };
    }

    const lines = lowItems.map(
      (i) =>
        `• ${i.name}: ${i.stockCount} left (min ${i.reorderThreshold}) — ₹${i.unitPrice}/unit`
    );

    return {
      reply: `${lowItems.length} item${lowItems.length === 1 ? ' is' : 's are'} running low right now:\n\n${lines.join('\n')}\n\nSay "Restock all low stock items" if you want me to prepare a replenishment batch.`,
      highlights: lowItems.slice(0, 4).map((item) => ({
        label: item.name,
        value: `${item.stockCount} / ${item.reorderThreshold} min`,
        tone: 'warning' as const,
      })),
      proposedActions: [],
      mode: 'local',
    };
  }

  // 9. Category or Supplier breakdown query
  const categoriesMap = new Map<string, AgentInventoryItem[]>();
  for (const item of catalog) {
    const arr = categoriesMap.get(item.category) ?? [];
    arr.push(item);
    categoriesMap.set(item.category, arr);
  }

  const mentionedCategory = Array.from(categoriesMap.keys()).find((cat) =>
    lower.includes(cat.toLowerCase())
  );
  if (mentionedCategory) {
    const catItems = categoriesMap.get(mentionedCategory) ?? [];
    const catVal = catItems.reduce((s, i) => s + itemLineValue(i), 0);
    const catLines = catItems.map(
      (i) => `• ${i.name}: ${i.stockCount} × ${formatInr(i.unitPrice)} = ${formatInr(itemLineValue(i))}`
    );
    return {
      reply: `${mentionedCategory} has ${catItems.length} item${catItems.length === 1 ? '' : 's'} totaling ${formatInr(catVal)}:\n\n${catLines.join('\n')}`,
      proposedActions: [],
      mode: 'local',
    };
  }

  if (/\b(categor(?:y|ies)|suppliers?|vendors?)\b/i.test(lower)) {
    if (/\b(suppliers?|vendors?)\b/i.test(lower)) {
      const supLines = catalog.map(
        (i) => `• ${i.name} — supplied by ${i.supplier || 'Direct Vendor'} (${formatInr(i.unitPrice)})`
      );
      return {
        reply: `Here are your items and their suppliers:\n\n${supLines.join('\n')}`,
        proposedActions: [],
        mode: 'local',
      };
    }

    const catBreakdown = Array.from(categoriesMap.entries())
      .map(([cat, list]) => ({
        cat,
        count: list.length,
        units: list.reduce((s, i) => s + i.stockCount, 0),
        value: list.reduce((s, i) => s + itemLineValue(i), 0),
      }))
      .sort((a, b) => b.value - a.value);

    const catText = catBreakdown
      .map((c) => `• ${c.cat}: ${c.count} items, ${c.units} units (${formatInr(c.value)})`)
      .join('\n');

    return {
      reply: `Your ${catalog.length} items span ${catBreakdown.length} categories:\n\n${catText}`,
      highlights: catBreakdown.slice(0, 4).map((c) => ({
        label: c.cat,
        value: formatInr(c.value),
        tone: 'normal',
      })),
      proposedActions: [],
      mode: 'local',
    };
  }

  // 10. Total valuation / summary / overview / count query
  if (
    /(total|valuation|worth|summary|overview|report|how\s*many\s*items|kitna\s*maal|value)/i.test(
      lower
    )
  ) {
    const byCat = Array.from(categoriesMap.entries())
      .map(([cat, list]) => ({
        cat,
        value: list.reduce((s, i) => s + itemLineValue(i), 0),
      }))
      .sort((a, b) => b.value - a.value);
    const topCategory = byCat[0];

    const highlights: AgentHighlight[] = [
      { label: 'Total Items', value: String(catalog.length), tone: 'normal' },
      { label: 'Total Units', value: String(totalUnits), tone: 'normal' },
      { label: 'Inventory Value', value: formatInr(totalValue), tone: 'normal' },
      {
        label: 'Low Stock Alerts',
        value: String(lowItems.length),
        tone: lowItems.length > 0 ? 'warning' : 'normal',
      },
    ];

    return {
      reply: `Your inventory currently holds ${totalUnits} total units across ${catalog.length} items with a combined value of ${formatInr(totalValue)}.${topCategory ? ` Top category by value is ${topCategory.cat} (${formatInr(topCategory.value)}).` : ''}${lowItems.length > 0 ? ` Note: ${lowItems.length} items are currently at low stock.` : ''}`,
      highlights,
      proposedActions: [],
      mode: 'local',
    };
  }

  // 11. Follow-up context check ("second one", "more details", "what about them", "price", etc.)
  const matchedItems = findMatchingItems(message, catalog);
  if (matchedItems.length === 1) {
    const item = matchedItems[0];
    const isLow = item.stockCount <= item.reorderThreshold;
    return {
      reply: `${item.name} (${item.category}): ${item.stockCount} ${item.unit || 'units'} in stock at ${formatInr(item.unitPrice)} per unit (total line value: ${formatInr(itemLineValue(item))}). Reorder minimum is ${item.reorderThreshold}.${item.supplier ? ` Supplier: ${item.supplier}.` : ''}${isLow ? ' Currently below reorder threshold.' : ''}`,
      highlights: [
        {
          label: 'Stock',
          value: `${item.stockCount} ${item.unit || 'units'}`,
          tone: isLow ? 'warning' : 'normal',
        },
        { label: 'Unit Price', value: formatInr(item.unitPrice), tone: 'normal' },
        { label: 'Line Value', value: formatInr(itemLineValue(item)), tone: 'normal' },
        {
          label: 'Reorder Min',
          value: String(item.reorderThreshold),
          tone: isLow ? 'warning' : 'normal',
        },
      ],
      proposedActions: [],
      mode: 'local',
    };
  }

  if (matchedItems.length > 1) {
    const lines = matchedItems
      .slice(0, 6)
      .map(
        (item) =>
          `• ${item.name}: ${item.stockCount} × ${formatInr(item.unitPrice)} = ${formatInr(itemLineValue(item))}`
      );
    return {
      reply: `Here is the breakdown for those ${Math.min(matchedItems.length, 6)} matching items:\n\n${lines.join('\n')}`,
      proposedActions: [],
      mode: 'local',
    };
  }

  // Check if previous turn was about an item and the user asks a follow-up pronoun question
  const lastAssistantMsg = [...history].reverse().find((h) => h.role === 'assistant');
  if (lastAssistantMsg && /\b(it|its|that|this|price|value|supplier|stock)\b/i.test(lower)) {
    const prevMatched = findMatchingItem(lastAssistantMsg.content, catalog);
    if (prevMatched) {
      return {
        reply: `For ${prevMatched.name}: current stock is ${prevMatched.stockCount} ${prevMatched.unit || 'units'}, unit price is ${formatInr(prevMatched.unitPrice)}, total value is ${formatInr(itemLineValue(prevMatched))}, reorder min is ${prevMatched.reorderThreshold}, supplier is ${prevMatched.supplier || 'Direct Vendor'}.`,
        proposedActions: [],
        mode: 'local',
      };
    }
  }

  // 12. Smart fallback showing live store facts + helpful prompts
  return {
    reply: `You currently have ${catalog.length} inventory items totaling ${totalUnits} units worth ${formatInr(totalValue)} (${lowItems.length} low-stock). Ask me specifically about any item, say "List all items and their value", "Which item is most expensive?", or give an update like "Add 10 to Basmati Rice".`,
    proposedActions: [],
    mode: 'local',
  };
}
