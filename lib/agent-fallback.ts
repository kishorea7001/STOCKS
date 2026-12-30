import {
  AgentChatTurn,
  AgentHighlight,
  AgentInventoryItem,
  AgentProposedAction,
  AgentResponsePayload,
  CopilotIntent,
  CopilotProposedChange,
  CopilotTransactionSummary,
  DEFAULT_STORE_PROFILE,
  StoreProfileData,
} from './agent-types';

const WORD_NUMBERS: Record<string, number> = {
  zero: 0,
  one: 1,
  ek: 1,
  oka: 1,
  okati: 1,
  two: 2,
  do: 2,
  rendu: 2,
  three: 3,
  teen: 3,
  moodu: 3,
  four: 4,
  char: 4,
  naalugu: 4,
  five: 5,
  paanch: 5,
  panch: 5,
  aidu: 5,
  six: 6,
  chhah: 6,
  cheh: 6,
  aaru: 6,
  seven: 7,
  saat: 7,
  edu: 7,
  eight: 8,
  aath: 8,
  enimidi: 8,
  nine: 9,
  nau: 9,
  tommidi: 9,
  ten: 10,
  das: 10,
  padi: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  bees: 20,
  iravai: 20,
  twentyfive: 25,
  thirty: 30,
  forty: 40,
  fifty: 50,
  pachas: 50,
  yabhai: 50,
  hundred: 100,
  sau: 100,
  vanda: 100,
  half: 0.5,
  aadha: 0.5,
  adho: 0.5,
  ara: 0.5,
  quarter: 0.25,
  paav: 0.25,
  pau: 0.25,
  paavu: 0.25,
  dedh: 1.5,
  dhai: 2.5,
};

const MULTILINGUAL_SYNONYMS: Array<{ terms: string[]; keywords: string[] }> = [
  { terms: ['rice', 'basmati'], keywords: ['chawal', 'rice', 'basmati', 'biyyam'] },
  { terms: ['sugar'], keywords: ['cheeni', 'shakkar', 'sugar', 'panchadara', 'chakkera'] },
  { terms: ['oil', 'mustard', 'sunflower', 'ghee'], keywords: ['tel', 'oil', 'ghee', 'mustard', 'noone', 'nune'] },
  { terms: ['milk', 'dairy'], keywords: ['doodh', 'milk', 'toned', 'paalu', 'palu'] },
  { terms: ['tea'], keywords: ['chai', 'patti', 'tea', 'teapodi'] },
  { terms: ['soap', 'bathing'], keywords: ['sabun', 'soap', 'bathing', 'sabbu'] },
  { terms: ['biscuit', 'marie'], keywords: ['biscuit', 'biscuits', 'marie'] },
  { terms: ['dal', 'toor', 'pulse'], keywords: ['daal', 'dal', 'toor', 'pappu', 'kandi'] },
  { terms: ['wheat', 'flour', 'atta'], keywords: ['atta', 'flour', 'gehu', 'wheat', 'pindi', 'godhuma'] },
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
  'today',
  'last',
  'when',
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

function isSameCalendarDay(isoDate: string, refDate: Date): boolean {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const row = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) row[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = row[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return row[b.length];
}

function tokensMatchFuzzy(queryToken: string, catalogToken: string): 'exact' | 'fuzzy' | null {
  if (queryToken === catalogToken) return 'exact';
  if (queryToken.length < 3 || catalogToken.length < 3) return null;
  if (
    queryToken.length >= 4 &&
    catalogToken.length >= 4 &&
    (queryToken.startsWith(catalogToken) || catalogToken.startsWith(queryToken)) &&
    Math.abs(queryToken.length - catalogToken.length) <= 3
  ) {
    return 'fuzzy';
  }
  const maxDist = Math.max(queryToken.length, catalogToken.length) >= 7 ? 2 : 1;
  if (
    Math.min(queryToken.length, catalogToken.length) >= 4 &&
    Math.abs(queryToken.length - catalogToken.length) <= maxDist &&
    levenshteinDistance(queryToken, catalogToken) <= maxDist
  ) {
    return 'fuzzy';
  }
  return null;
}

const CATEGORY_RULES: Array<{ category: string; pattern: RegExp }> = [
  {
    category: 'Packaging',
    pattern:
      /\b(roll|rolls|foil|sheet|sheets|wrap|cover|covers|pouch|pouches|container|containers|plate|plates|cup|cups|spoon|spoons|tissue|napkin|paper|packaging|tape|parcel|carry\s*bag|polythene|tiffin)\b/i,
  },
  {
    category: 'Spices',
    pattern:
      /\b(masala|spice|spices|turmeric|haldi|chilli|chili|mirchi|pepper|cumin|jeera|coriander|dhania|salt|namak|cardamom|elaichi|clove|laung|cinnamon|garam|saffron|kesar|pasupu|karam|uppu)\b/i,
  },
  {
    category: 'Oils',
    pattern: /\b(oil|ghee|mustard|sunflower|groundnut|sesame|olive|coconut\s*oil|vanaspati|butter|tel|noone|nune|neyyi)\b/i,
  },
  {
    category: 'Dairy',
    pattern: /\b(milk|curd|dahi|paneer|cheese|cream|dairy|lassi|buttermilk|yogurt|doodh|paalu|palu|perugu)\b/i,
  },
  {
    category: 'Beverages',
    pattern:
      /\b(tea|chai|coffee|juice|drink|drinks|soda|cola|pepsi|coke|sprite|water|beverage|beverages|horlicks|boost|bournvita|squash|syrup|sharbat|patti)\b/i,
  },
  {
    category: 'Bakery',
    pattern:
      /\b(biscuit|biscuits|cookie|cookies|bread|rusk|cake|bun|toast|namkeen|chips|mixture|snack|snacks|bakery|chocolate|candy|wafer|khari|puff)\b/i,
  },
  {
    category: 'Care',
    pattern:
      /\b(soap|shampoo|detergent|surf|washing|paste|toothpaste|brush|toothbrush|wash|handwash|sanitizer|lotion|powder|harpic|lizol|phenyl|cleaner|sabun|sabbu|care)\b/i,
  },
  {
    category: 'Grains',
    pattern:
      /\b(rice|basmati|sona|masoori|wheat|atta|flour|maida|dal|daal|toor|moong|chana|urad|sugar|jaggery|gur|rava|sooji|poha|oats|grain|grains|pulse|pulses|rajma|chawal|biyyam|cheeni|pappu)\b/i,
  },
];

function inferItemCategory(itemName: string, catalog: AgentInventoryItem[]): string {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(itemName)) {
      const existingMatch = catalog.find(
        (c) => c.category.toLowerCase() === rule.category.toLowerCase()
      );
      return existingMatch?.category ?? rule.category;
    }
  }
  return 'General';
}

function extractExplicitPrice(text: string): number | null {
  const patterns: RegExp[] = [
    /(?:each\s+worth|worth|costing|priced\s+(?:at|@)|unit\s+price(?:\s+is)?|price(?:\s+is)?|rate(?:\s+is)?|@)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)/i,
    /(?:₹|rs\.?|inr)\s*(\d+(?:\.\d{1,2})?)/i,
    /\b(\d+(?:\.\d{1,2})?)\s*(?:\/-|₹|rs\.?|rupees?|rupaye|inr)\b/i,
    /\b(?:for|at)\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)\s*(?:each|per\s+\w+|rs\.?|rupees?|rupaye|inr|\/-)\b/i,
    /\b(\d+(?:\.\d{1,2})?)\s+(?:each|per\s+(?:unit|pc|piece|pkt|packet|kg|g|l|ltr|liter|litre|bottle|box|bag|roll|item))\b/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      const val = Number(m[1]);
      if (Number.isFinite(val) && val > 0 && val <= 1_000_000) {
        return Number(val.toFixed(2));
      }
    }
  }
  return null;
}

function extractRequestedUnit(text: string): string {
  const m = text.match(
    /\b\d+(?:\.\d{1,3})?\s*(kg|kgs|kilo|kilos|g|gm|gms|gram|grams|l|ltr|liter|liters|litre|litres|ml|packets?|pkts?|pcs|pieces?|bags?|bottles?|boxes?|jars?|rolls?|units?)\b/i
  );
  if (!m) return 'units';
  const raw = m[1].toLowerCase();
  if (/^(kg|kgs|kilo|kilos)$/.test(raw)) return 'kg';
  if (/^(g|gm|gms|gram|grams)$/.test(raw)) return 'g';
  if (/^(l|ltr|liter|liters|litre|litres)$/.test(raw)) return 'L';
  if (raw === 'ml') return 'ml';
  if (/^(pkt|pkts|packet|packets)$/.test(raw)) return 'packets';
  if (/^(pc|pcs|piece|pieces)$/.test(raw)) return 'pcs';
  return raw;
}

function extractTargetItemPhrase(segment: string): string {
  const cleaned = segment
    // Strip trailing/inline price phrases like "each worth ₹480", "worth 480 rupees", "priced at Rs 480", "480/- each", "at 120 per kg"
    .replace(
      /\b(?:each\s+(?:worth|costing|at|for|price[d]?)|worth|costing|priced\s+(?:at|@)?|unit\s+price(?:\s+is)?|price(?:\s+(?:is|per\s+\w+))?|rate(?:\s+(?:is|per\s+\w+))?)\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d{1,2})?(?:\s*(?:₹|rs\.?|rupees?|rupaye|inr|\/-|each|only|per\s+\w+))*/gi,
      ' '
    )
    .replace(
      /(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?(?:\s*(?:each|only|per\s+\w+|\/-))*/gi,
      ' '
    )
    .replace(
      /\b\d+(?:\.\d{1,2})?\s*(?:\/-|₹|rs\.?|rupees?|rupaye|inr)(?:\s*(?:each|only|per\s+\w+))*/gi,
      ' '
    )
    .replace(
      /\b(?:for|at|@)\s*\d+(?:\.\d{1,2})?\s*(?:each|per\s+\w+|only)?\b/gi,
      ' '
    )
    .replace(
      /\b\d+(?:\.\d{1,2})?\s+(?:each|per\s+(?:unit|pc|piece|pkt|packet|kg|g|l|ltr|liter|litre|bottle|box|bag|roll|item))\b/gi,
      ' '
    )
    // Strip leading order/stock quantity + unit + "of" while keeping product dimensions like "14 inch", "10 inch", "6 inch", "cm", "mm"
    .replace(
      /\b(?:order|ordered|purchase|buy|mangao|mangwa|restock|restocked|add|added|reduce|reduced|sell|sold|mark|received|stock)\s+\d+(?:\.\d{1,3})?(?!\d|\s*(?:inch|inches|cm|mm|ply|watt|w|volt|v)\b)\s*(?:kg|kgs|kilo|kilos|g|gm|gms|gram|grams|l|ltr|liter|liters|litre|litres|ml|units?|packets?|pkts?|pcs|pieces?|bags?|bottles?|boxes?|jars?|rolls?)?\s*(?:of\b)?/gi,
      ' '
    )
    .replace(
      /\b\d+(?:\.\d{1,3})?\s*(?:units?|packets?|pkts?|pcs|pieces?|bags?|bottles?|boxes?|jars?|rolls?|liters?|litres?|ltr|kilos?)(?:\s+of\b)?/gi,
      ' '
    )
    // Strip leftover verbs, pricing filler, polite words, and Hinglish/Tenglish connectors
    .replace(
      /\b(please|pls|plz|kindly|can\s+you|could\s+you|i\s+want\s+to|i\s+need\s+to|order|ordered|purchase|buy|mangao|mangwa|restock|restocked|add|added|reduce|reduced|sell|sold|sale|becha|bech|diya|nikala|minus|plus|mark|aaya|kharida|jod|bhar|daala|le\s+aaya|techamu|kalupu|ammanu|thiyyi|create|new\s+item|new\s+product|each|worth|costing|priced|price|rate|per|unit|units|piece|pieces|rupees?|rupaye|rs|inr|only|approx|around|about|roughly|total|into\s+inventory|to\s+inventory|in\s+stock|to\s+stock|of|from|to|by|for|with|at|as|the|a|an|me|my|ji|garu|anna|bhai|bhaiya|sir|boss|ka|ki|ke|ko|mein|me|lo|hua|hain|hai)\b/gi,
      ' '
    )
    .replace(/["'`“”‘’]+/g, ' ')
    .replace(/[,.;:!?/\\|]+/g, ' ')
    .replace(/^\s*[-—–]+\s*|\s*[-—–]+\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned || segment.trim();
}

function findMatchingItems(
  fragment: string,
  catalog: AgentInventoryItem[]
): AgentInventoryItem[] {
  const lower = fragment.toLowerCase();
  const targetPhrase = extractTargetItemPhrase(fragment).toLowerCase();
  const queryNumbers: string[] = targetPhrase.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
  const queryDims: string[] =
    targetPhrase.match(/\b\d+(?:\.\d+)?\s*(?:inch|inches|cm|mm|ml|kg|g|l|ltr|oz|pack)\b/gi) ??
    [];
  const queryTokens = targetPhrase
    .split(/[\s\-—()/,]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const scored: Array<{ item: AgentInventoryItem; score: number }> = [];

  for (const item of catalog) {
    const itemLower = item.name.toLowerCase();
    const itemNumbers: string[] = itemLower.match(/\b\d+(?:\.\d+)?\b/g) ?? [];

    // Strict variant/dimension guard: e.g. "10 inch Masala roll" / "14 inch esuru roll" must NEVER match "6 inch Masala roll"
    if (queryNumbers.length > 0 && itemNumbers.length > 0) {
      const hasExactNumberMatch = queryNumbers.every((n) => itemNumbers.includes(n));
      if (!hasExactNumberMatch) {
        continue;
      }
    } else if (queryDims.length > 0 && itemNumbers.length === 0) {
      // Query explicitly specifies a dimension (e.g. "10 inch Masala roll") whereas catalog item has none ("Masala roll")
      continue;
    }

    let score = 0;

    if (lower.includes(itemLower) || targetPhrase.includes(itemLower)) {
      score += 12;
    }

    const tokens = itemLower
      .split(/[\s\-—()/,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 3 && !STOP_WORDS.has(t));

    let matchedTokenCount = 0;
    for (const token of tokens) {
      if (targetPhrase.includes(token)) {
        score += 3;
        matchedTokenCount += 1;
      } else if (
        queryTokens.some((qt) => tokensMatchFuzzy(qt, token) === 'fuzzy')
      ) {
        score += 2;
        matchedTokenCount += 1;
      }
    }

    if (tokens.length >= 2 && matchedTokenCount === tokens.length) {
      score += 4;
    }

    for (const synGroup of MULTILINGUAL_SYNONYMS) {
      const itemBelongs = synGroup.terms.some((t) => itemLower.includes(t));
      if (
        itemBelongs &&
        synGroup.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(targetPhrase))
      ) {
        score += 3;
      }
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).map((entry) => entry.item);
}

export function findBestCatalogMatch(
  fragment: string,
  catalog: AgentInventoryItem[]
): AgentInventoryItem | undefined {
  return findMatchingItems(fragment, catalog)[0];
}

function findMatchingItem(
  fragment: string,
  catalog: AgentInventoryItem[]
): AgentInventoryItem | undefined {
  return findBestCatalogMatch(fragment, catalog);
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

function toProposedChanges(actions: AgentProposedAction[]): CopilotProposedChange[] {
  return actions
    .filter(
      (a): a is Extract<AgentProposedAction, { type: 'ADJUST_STOCK' }> =>
        a.type === 'ADJUST_STOCK'
    )
    .map((a) => ({
      productId: a.productId,
      productName: a.productName,
      action: a.direction,
      quantity: a.quantity,
      unit: a.unit || 'units',
      currentStock: a.currentStock,
      newProjectedStock: a.projectedStock,
    }));
}

function getGreetingPrefix(profile: StoreProfileData): string {
  const owner = profile.ownerName?.trim() || 'Shopkeeper';
  if (profile.preferredLanguage === 'Telugu' || profile.preferredLanguage === 'Tenglish') {
    return `${owner} garu,`;
  }
  if (profile.preferredLanguage === 'Hindi' || profile.preferredLanguage === 'Hinglish') {
    return `${owner} ji,`;
  }
  return `${owner},`;
}

function buildResult(
  partial: Omit<AgentResponsePayload, 'mode' | 'proposedChanges'> & {
    detectedIntent?: CopilotIntent;
    referencedIds?: string[];
    followUpSuggestions?: string[];
  }
): AgentResponsePayload {
  return {
    ...partial,
    proposedChanges: toProposedChanges(partial.proposedActions),
    mode: 'local',
  };
}

export interface LocalAgentOptions {
  storeProfile?: StoreProfileData;
  recentTransactions?: CopilotTransactionSummary[];
}

/**
 * Personalized bilingual/multilingual local inventory Copilot fallback.
 * Grounded in StoreProfile preferences, live Product catalog, and TransactionLog history.
 */
export function runLocalInventoryAgent(
  rawMessage: string,
  catalog: AgentInventoryItem[],
  history: AgentChatTurn[] = [],
  options: LocalAgentOptions = {}
): AgentResponsePayload {
  const profile = options.storeProfile ?? DEFAULT_STORE_PROFILE;
  const transactions = options.recentTransactions ?? [];
  const greeting = getGreetingPrefix(profile);

  const message = rawMessage.trim().slice(0, 1000);
  const lower = message.toLowerCase();
  const isHindiTone =
    profile.preferredLanguage === 'Hindi' ||
    profile.preferredLanguage === 'Hinglish' ||
    /\b(hai|hain|kitna|kitne|kaun|kaunsa|batao|dikhao|mera|meri|mere|kya|aur|hua|karo|samaan|maal)\b/i.test(
      lower
    );
  const isTeluguTone =
    profile.preferredLanguage === 'Telugu' ||
    profile.preferredLanguage === 'Tenglish' ||
    /\b(entha|enni|cheppandi|chupinchandi|undi|unnayi|ammanu|techamu|konaledu|stock lo)\b/i.test(
      lower
    );

  const thresholdFor = (item: AgentInventoryItem) =>
    item.reorderThreshold > 0 ? item.reorderThreshold : profile.lowStockThresholdDefault;

  const totalUnits = catalog.reduce((sum, item) => sum + item.stockCount, 0);
  const totalValue = catalog.reduce((sum, item) => sum + itemLineValue(item), 0);
  const lowItems = catalog.filter((item) => item.stockCount <= thresholdFor(item));

  if (catalog.length === 0) {
    return buildResult({
      reply: `${greeting} ${profile.shopName} currently has no products in the catalog. Add a product first or say "Add new item Basmati Rice price 95 stock 25".`,
      detectedIntent: 'SUMMARY',
      followUpSuggestions: ['Add new item Sugar price 50 stock 20'],
      proposedActions: [],
    });
  }

  // 0. Multi-turn completion: user is replying with the unit price for a newly requested item
  const lastAssistantTurn = [...history].reverse().find((h) => h.role === 'assistant');
  if (lastAssistantTurn) {
    const pendingPricePrompt = lastAssistantTurn.content.match(
      /price per unit(?:\s*\(in\s*₹\))?\s+for\s+"([^"]+)"\s*\((\d+(?:\.\d{1,3})?)\s*units?\)/i
    );
    if (
      pendingPricePrompt &&
      !/\b(cancel|skip|no|stop|forget|nevermind)\b/i.test(lower)
    ) {
      const quotedPriceMatch = message.match(
        /^\s*(?:it'?s|is|price(?:\s*is)?|rate(?:\s*is)?|at|set(?:\s*(?:price|it))?\s*(?:to)?|₹|rs\.?)?\s*₹?\s*(\d+(?:\.\d{1,2})?)(?:\s*(?:₹|rs\.?|rupees?|inr|per\s*unit|each|\/-))?\s*[.!]*$/i
      ) ?? message.match(/(?:₹|rs\.?|price|rate|at)\s*(\d+(?:\.\d{1,2})?)/i);

      if (quotedPriceMatch) {
        const parsedPrice = Number(quotedPriceMatch[1]);
        const pendingItemName = pendingPricePrompt[1].trim();
        const pendingQty = Number(pendingPricePrompt[2]) || 1;

        if (Number.isFinite(parsedPrice) && parsedPrice >= 0 && parsedPrice <= 1_000_000) {
          return buildResult({
            reply: `${greeting} set price for "${pendingItemName}" (${pendingQty} units) to ${formatInr(parsedPrice)}. Review and click Approve & Update Stock below to add it to ${profile.shopName}.`,
            detectedIntent: 'STOCK_ACTION',
            followUpSuggestions: ['List all items & values', 'What items are low in stock?'],
            proposedActions: [
              {
                id: `act-create-priced-${Date.now()}`,
                type: 'CREATE_ITEM',
                name: pendingItemName,
                category: inferItemCategory(pendingItemName, catalog),
                stockCount: pendingQty,
                unitPrice: Number(parsedPrice.toFixed(2)),
                reorderThreshold: profile.lowStockThresholdDefault,
                supplier: 'Direct Vendor',
                unit: 'units',
              },
            ],
          });
        }
      }
    }
  }

  // 1. Conversational greetings / small talk / help
  if (
    /^(?:hi|hello|hey|namaste|namaskaram|hii+|good\s*(?:morning|afternoon|evening)|how\s*are\s*you|who\s*are\s*you|what\s*can\s*you\s*do|help)\b[?!.\s]*$/i.test(
      lower
    ) ||
    /\b(thank\s*you|thanks|shukriya|dhanyavaad|dhanyavadamulu)\b/i.test(lower)
  ) {
    if (/\b(thank\s*you|thanks|shukriya|dhanyavaad|dhanyavadamulu)\b/i.test(lower)) {
      return buildResult({
        reply: isTeluguTone
          ? `${greeting} meeku eppudu kavali ante appudu stock check cheyadaniki nenu ikkade unnanu!`
          : isHindiTone
          ? `${greeting} aapka swagat hai! ${profile.shopName} ka stock jab bhi check ya update karna ho, bas boliye.`
          : `You're welcome, ${profile.ownerName}! I'm always ready to help manage ${profile.shopName}.`,
        detectedIntent: 'QA',
        followUpSuggestions: ['What items are low in stock?', 'List all items & values'],
        proposedActions: [],
      });
    }

    const intro = isTeluguTone
      ? `Namaskaram ${profile.ownerName} garu! Nenu ${profile.shopName} Copilot. Prastutam ${catalog.length} items (${totalUnits} units, viluva ${formatInr(totalValue)}) unnayi${lowItems.length > 0 ? `, andulo ${lowItems.length} low stock lo unnayi` : ''}.`
      : isHindiTone
      ? `Namaste ${profile.ownerName} ji! Main ${profile.shopName} ka AI Copilot hoon. Abhi store mein ${catalog.length} items (${totalUnits} units, total keemat ${formatInr(totalValue)}) hain${lowItems.length > 0 ? `, aur ${lowItems.length} items low stock mein hain` : ''}.`
      : `Hello ${profile.ownerName}! Welcome back to ${profile.shopName}. You have ${catalog.length} items (${totalUnits} units worth ${formatInr(totalValue)})${lowItems.length > 0 ? ` and ${lowItems.length} low-stock alerts` : ''}.`;

    return buildResult({
      reply: intro,
      detectedIntent: 'SUMMARY',
      highlights: [
        { label: profile.shopName, value: `${catalog.length} items`, tone: 'normal' },
        { label: 'Total Value', value: formatInr(totalValue), tone: 'normal' },
        {
          label: 'Low Stock',
          value: String(lowItems.length),
          tone: lowItems.length > 0 ? 'warning' : 'normal',
        },
      ],
      followUpSuggestions: [
        'What items are low in stock?',
        'How much revenue did I make today?',
      ],
      proposedActions: [],
    });
  }

  // 2. Transaction History / Revenue / Top Sold Today / Last Restock Queries
  const asksTransactions =
    /\b(sold\s*(most|today)|top\s*selling|revenue|sales?\s*today|earnings|how\s*much\s*did\s*i\s*(sell|make)|last\s*restock|when\s*did\s*i\s*(restock|add|sell)|recent\s*(activity|sales|transactions|history)|aaj\s*(kya|kitna)\s*(bika|becha|kamaya)|eroju\s*sales)\b/i.test(
      lower
    );

  if (asksTransactions) {
    if (transactions.length === 0) {
      return buildResult({
        reply: `${greeting} I don't have any recorded sales or restock transactions for ${profile.shopName} yet. Once you confirm stock updates or record voice entries, I'll track daily sales and restock dates automatically.`,
        detectedIntent: 'QA',
        followUpSuggestions: ['List all items & values', 'What items are low in stock?'],
        proposedActions: [],
      });
    }

    const now = new Date();
    const todayTx = transactions.filter((tx) => isSameCalendarDay(tx.createdAt, now));
    const sourceTx = todayTx.length > 0 ? todayTx : transactions;
    const priceById = new Map(catalog.map((c) => [c.id, c.unitPrice]));
    const priceByName = new Map(catalog.map((c) => [c.name.toLowerCase(), c.unitPrice]));

    // Last restock query for specific item ("When did I last restock oil?")
    if (/last\s*restock|when\s*did\s*i\s*(restock|add|receive)/i.test(lower)) {
      const targetItem = findMatchingItem(message, catalog);
      const restocks = transactions.filter((t) => {
        const isRes = t.actionType === 'RESTOCK' || t.quantityChanged > 0;
        if (!isRes) return false;
        if (!targetItem) return true;
        return (
          t.productId === targetItem.id ||
          t.productName.toLowerCase() === targetItem.name.toLowerCase()
        );
      });

      if (restocks.length === 0) {
        return buildResult({
          reply: targetItem
            ? `${greeting} there is no restock entry recorded recently for ${targetItem.name}.`
            : `${greeting} no restock transactions appear in the last ${transactions.length} entries.`,
          detectedIntent: 'QA',
          referencedIds: targetItem ? [targetItem.id] : [],
          followUpSuggestions: targetItem
            ? [`Add 10 to ${targetItem.name}`, 'What items are low in stock?']
            : ['What items are low in stock?'],
          proposedActions: [],
        });
      }

      const latest = restocks[0];
      const formattedDate = new Date(latest.createdAt).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
      return buildResult({
        reply: `${greeting} the last restock for ${latest.productName} was +${Math.abs(latest.quantityChanged)} ${latest.unit || 'units'} on ${formattedDate}.`,
        detectedIntent: 'QA',
        referencedIds: latest.productId ? [latest.productId] : [],
        followUpSuggestions: ['List recent transactions', 'What items are low in stock?'],
        proposedActions: [],
      });
    }

    // Revenue & top-sold calculation
    const soldTotals = new Map<string, { name: string; qty: number; rev: number; unit: string }>();
    let totalRev = 0;

    for (const tx of sourceTx) {
      if (tx.actionType !== 'SALE' && tx.quantityChanged >= 0) continue;
      const qty = Math.abs(tx.quantityChanged);
      const unitPrice =
        (tx.productId ? priceById.get(tx.productId) : undefined) ??
        priceByName.get(tx.productName.toLowerCase()) ??
        0;
      const rev = qty * unitPrice;
      totalRev += rev;

      const key = tx.productName.toLowerCase();
      const prev = soldTotals.get(key) ?? {
        name: tx.productName,
        qty: 0,
        rev: 0,
        unit: tx.unit || 'units',
      };
      prev.qty += qty;
      prev.rev += rev;
      soldTotals.set(key, prev);
    }

    const ranked = Array.from(soldTotals.values()).sort((a, b) => b.qty - a.qty);
    const timeframeLabel = todayTx.length > 0 ? 'today' : `across your last ${transactions.length} transactions`;

    if (ranked.length === 0) {
      const latest = transactions[0];
      return buildResult({
        reply: `${greeting} no sales have been logged ${timeframeLabel}. Most recent activity: ${latest.actionType} on ${latest.productName} (${latest.quantityChanged > 0 ? '+' : ''}${latest.quantityChanged}).`,
        detectedIntent: 'QA',
        followUpSuggestions: ['What items are low in stock?', 'List all items & values'],
        proposedActions: [],
      });
    }

    const top = ranked[0];
    const summaryLines = ranked
      .slice(0, 4)
      .map(
        (r, i) =>
          `${i + 1}. ${r.name}: ${Number(r.qty.toFixed(2))} ${r.unit} (${formatInr(r.rev)})`
      )
      .join('\n');

    return buildResult({
      reply: `${greeting} ${timeframeLabel}, estimated sales revenue is ${formatInr(totalRev)} and your top-selling item is ${top.name} (${Number(top.qty.toFixed(2))} ${top.unit}, ${formatInr(top.rev)}).\n\n${summaryLines}`,
      detectedIntent: 'SUMMARY',
      highlights: [
        {
          label: todayTx.length > 0 ? "Today's Sales" : 'Recent Sales',
          value: formatInr(totalRev),
          tone: 'normal',
        },
        {
          label: 'Top Seller',
          value: `${top.name.split(' ')[0]} (${Number(top.qty.toFixed(2))})`,
          tone: 'normal',
        },
      ],
      followUpSuggestions: ['What items are low in stock?', 'List all items & values'],
      proposedActions: [],
    });
  }

  // 3. Create new product command
  const createMatch = message.match(
    /^(?:add|create)\s+(?:a\s+)?(?:new\s+)?(?:item|product|card)\s+(.+)$/i
  );
  if (createMatch) {
    let rest = createMatch[1].trim();
    const unitPrice: number | null = extractExplicitPrice(rest);
    let stockCount = 10;
    let category = '';

    rest = rest
      .replace(
        /\b(?:each\s+(?:worth|costing|at|for|price[d]?)|worth|costing|priced\s+(?:at|@)?|price(?:\s+is)?|rate(?:\s+is)?|at|@)\s*(?:₹|rs\.?|inr)?\s*\d+(?:\.\d{1,2})?(?:\s*(?:₹|rs\.?|rupees?|rupaye|inr|\/-|each|per\s+\w+))*/gi,
        ' '
      )
      .replace(/(?:₹|rs\.?|inr)\s*\d+(?:\.\d{1,2})?(?:\s*(?:each|per\s+\w+|\/-))*/gi, ' ');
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

    const cleanName = extractTargetItemPhrase(rest).slice(0, 120);
    if (!category) category = inferItemCategory(cleanName, catalog);
    if (cleanName.length >= 2) {
      if (unitPrice === null) {
        return buildResult({
          reply: `${greeting} what is the price per unit (in ₹) for "${cleanName}" (${stockCount} units)?`,
          detectedIntent: 'QA',
          followUpSuggestions: [],
          proposedActions: [],
        });
      }

      return buildResult({
        reply: `${greeting} I prepared a new inventory card for "${cleanName}" (${stockCount} units at ${formatInr(unitPrice)} each). Approve below to save it to ${profile.shopName}.`,
        detectedIntent: 'STOCK_ACTION',
        proposedActions: [
          {
            id: `act-create-${Date.now()}`,
            type: 'CREATE_ITEM',
            name: cleanName,
            category,
            stockCount,
            unitPrice,
            reorderThreshold: profile.lowStockThresholdDefault,
            supplier: 'Direct Vendor',
            unit: extractRequestedUnit(createMatch[1]),
          },
        ],
      });
    }
  }

  // 4. Rename or reprice commands
  const renameMatch = message.match(/rename\s+(.+?)\s+(?:to|as)\s+(.+)$/i);
  if (renameMatch) {
    const target = findMatchingItem(renameMatch[1], catalog);
    const newName = renameMatch[2].trim().replace(/^["']|["']$/g, '').slice(0, 120);
    if (target && newName.length >= 2) {
      return buildResult({
        reply: `${greeting} ready to rename "${target.name}" to "${newName}". Click Apply Changes below to confirm.`,
        detectedIntent: 'STOCK_ACTION',
        referencedIds: [target.id],
        proposedActions: [
          {
            id: `act-edit-${target.id}`,
            type: 'EDIT_ITEM',
            productId: target.id,
            productName: target.name,
            newName,
          },
        ],
      });
    }
  }

  const priceEditMatch = message.match(
    /(?:set|change|update)\s+(?:the\s+)?(?:price\s+of\s+)?(.+?)\s+(?:price\s+)?(?:to|=)\s*₹?\s*(\d+(?:\.\d{1,2})?)/i
  );
  if (priceEditMatch && /price|rate|₹|rs/i.test(message)) {
    const target = findMatchingItem(priceEditMatch[1], catalog);
    const nextPrice = Number(priceEditMatch[2]);
    if (target && Number.isFinite(nextPrice) && nextPrice >= 0) {
      return buildResult({
        reply: `${greeting} ready to update "${target.name}" price from ${formatInr(target.unitPrice)} to ${formatInr(nextPrice)}. Confirm below to apply.`,
        detectedIntent: 'STOCK_ACTION',
        referencedIds: [target.id],
        proposedActions: [
          {
            id: `act-price-${target.id}`,
            type: 'EDIT_ITEM',
            productId: target.id,
            productName: target.name,
            newPrice: nextPrice,
          },
        ],
      });
    }
  }

  // Exact stock set: "set Basmati Rice stock to 60", "update sugar quantity to 25", "rice ka stock 40 kardo"
  const stockSetMatch =
    message.match(
      /(?:set|change|update|make)\s+(?:the\s+)?(?:stock|qty|quantity|count)?\s*(?:of|for)?\s*(.+?)\s+(?:stock|qty|quantity|count)\s*(?:to|at|=)\s*(\d+(?:\.\d{1,3})?)(?:\s*(?:units?|pcs?|packets?|kg|g|l|ltr|bottles?|bags?|bars?))?$/i
    ) ||
    message.match(
      /(?:set|change|update|make)\s+(?:the\s+)?(?:stock|qty|quantity|count)\s+(?:of|for)\s+(.+?)\s+(?:to|at|=)\s*(\d+(?:\.\d{1,3})?)(?:\s*(?:units?|pcs?|packets?|kg|g|l|ltr|bottles?|bags?|bars?))?$/i
    ) ||
    message.match(
      /(.+?)\s+(?:ka|ki|ke)\s+(?:stock|qty|quantity|count)\s+(\d+(?:\.\d{1,3})?)\s*(?:kar\s*do|kardo|kar\s*de|set\s*karo|rakho)/i
    );

  if (stockSetMatch && !/price|rate|₹|rs\b/i.test(message)) {
    const target = findMatchingItem(stockSetMatch[1], catalog);
    const desiredStock = Number(stockSetMatch[2]);
    if (target && Number.isFinite(desiredStock) && desiredStock >= 0) {
      const diff = Number((desiredStock - target.stockCount).toFixed(3));
      if (Math.abs(diff) < 0.0001) {
        return buildResult({
          reply: `${greeting} "${target.name}" is already at ${target.stockCount} ${target.unit || 'units'}. No stock update needed.`,
          detectedIntent: 'QA',
          referencedIds: [target.id],
          proposedActions: [],
        });
      }

      const direction: 'RESTOCK' | 'SALE' = diff > 0 ? 'RESTOCK' : 'SALE';
      const quantity = Math.abs(diff);
      return buildResult({
        reply: `${greeting} prepared an update to set "${target.name}" stock from ${target.stockCount} to ${desiredStock} ${target.unit || 'units'} (${direction === 'RESTOCK' ? '+' : '−'}${quantity}). Review and approve below.`,
        detectedIntent: 'STOCK_ACTION',
        referencedIds: [target.id],
        highlights: [
          {
            label: target.name,
            value: `${target.stockCount} → ${desiredStock} ${target.unit || 'units'}`,
            tone: desiredStock <= thresholdFor(target) ? 'warning' : 'normal',
          },
        ],
        proposedActions: [
          {
            id: `act-set-stock-${target.id}`,
            type: 'ADJUST_STOCK',
            productId: target.id,
            productName: target.name,
            direction,
            quantity,
            unit: target.unit || 'units',
            currentStock: target.stockCount,
            projectedStock: desiredStock,
          },
        ],
      });
    }
  }

  // 5. Explicit stock edit / order / Hinglish / Tenglish / Hindi / English commands
  const wantsRestockAll = /\brestock\s*(all|low|every)\b/i.test(lower);
  const isExternalOrderPhrase = /\b(order|ordered|purchase|buy|mangao|mangwa)\b/i.test(lower);
  const hasExplicitActionVerb =
    /\b(add|added|restock|restocked|mark|order|ordered|purchase|buy|mangao|mangwa|aaya|le aaya|daala|kharida|received|plus|increase|jod|bhar|sold|sale|becha|bech|diya|nikala|sell|minus|reduce|deduct|remove|bika|ammanu|techamu|kudichanu|kalupu|thiyyi)\b/i.test(
      lower
    );

  if (wantsRestockAll) {
    if (lowItems.length === 0) {
      return buildResult({
        reply: `${greeting} all ${catalog.length} items are safely above threshold — no restock batch needed right now.`,
        detectedIntent: 'LOW_STOCK_ALERT',
        proposedActions: [],
      });
    }

    const actions: AgentProposedAction[] = lowItems.map((item) => {
      const thresh = thresholdFor(item);
      const targetLevel = Math.max(thresh * 2, item.stockCount + 10);
      const qty = Math.max(1, Number((targetLevel - item.stockCount).toFixed(2)));
      return {
        id: `act-restock-${item.id}`,
        type: 'ADJUST_STOCK',
        productId: item.id,
        productName: item.name,
        direction: 'RESTOCK',
        quantity: qty,
        unit: item.unit || 'units',
        currentStock: item.stockCount,
        projectedStock: Number((item.stockCount + qty).toFixed(3)),
      };
    });

    const estimatedCost = actions.reduce((sum, act) => {
      if (act.type !== 'ADJUST_STOCK') return sum;
      const item = lowItems.find((i) => i.id === act.productId);
      return sum + act.quantity * (item?.unitPrice ?? 0);
    }, 0);

    return buildResult({
      reply: `${greeting} I prepared a replenishment batch for all ${lowItems.length} low-stock item${lowItems.length === 1 ? '' : 's'} (est. ${formatInr(estimatedCost)}). Review the confirmation card and approve when ready.`,
      detectedIntent: 'STOCK_ACTION',
      referencedIds: lowItems.map((i) => i.id),
      highlights: [
        ...lowItems.slice(0, 4).map((item) => ({
          label: item.name,
          value: `${item.stockCount} / ${thresholdFor(item)} min`,
          tone: 'warning' as const,
        })),
        { label: 'Est. Cost', value: formatInr(estimatedCost), tone: 'normal' },
      ],
      followUpSuggestions: ['List all items & values'],
      proposedActions: actions,
    });
  }

  if (hasExplicitActionVerb && extractQuantityFromText(lower) !== null) {
    const segments = message
      .split(/[,.;\n]|(?:\band\b)|(?:\baur\b)|(?:\bmariyu\b)/i)
      .map((s) => s.trim())
      .filter(Boolean);

    const actions: AgentProposedAction[] = [];
    const unmatchedSegments: string[] = [];

    for (const segment of segments) {
      const isRestock =
        /\b(add|added|restock|restocked|order|ordered|purchase|buy|mangao|mangwa|aaya|le aaya|daala|kharida|received|plus|increase|jod|bhar|techamu|kalupu)\b/i.test(
          segment
        );
      const isSale =
        /\b(sold|sale|becha|bech|diya|nikala|sell|minus|reduce|deduct|remove|bika|hua|ammanu|thiyyi)\b/i.test(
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
          unit: matchedItem.unit || 'units',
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
            ? `${a.direction === 'RESTOCK' ? '+' : '-'}${a.quantity} ${a.unit || ''} ${a.productName}`.trim()
            : a.type === 'EDIT_ITEM'
            ? a.productName
            : a.name
        )
        .join(', ');
      const extraNote =
        unmatchedSegments.length > 0
          ? ` Could not match: "${unmatchedSegments.join('; ')}".`
          : '';

      const orderNote = isExternalOrderPhrase
        ? ' Note: TalkStock updates store inventory rather than placing automated supplier orders.'
        : '';

      return buildResult({
        reply: `${greeting} prepared ${actions.length} proposed update${actions.length === 1 ? '' : 's'} (${summaryText}) for confirmation.${orderNote}${extraNote}`,
        detectedIntent: 'STOCK_ACTION',
        referencedIds: actions
          .map((a) => ('productId' in a ? a.productId : ''))
          .filter(Boolean),
        followUpSuggestions: ['What items are low in stock?', 'How much revenue did I make today?'],
        proposedActions: actions,
      });
    }

    if (unmatchedSegments.length > 0) {
      const explicitPrice = extractExplicitPrice(message);
      const qtyUnitMatch = message.match(
        /(\d+(?:\.\d{1,3})?)\s*(?:units?|packets?|pkts?|pcs|pieces?|bags?|kg|kilos?|liters?|litres?|ltr|bottles?|boxes?|jars?|rolls?)\b/i
      );
      const requestedQty = qtyUnitMatch
        ? Number(qtyUnitMatch[1])
        : extractQuantityFromText(lower) ?? 5;
      const requestedUnit = extractRequestedUnit(message);

      const cleanedTarget = extractTargetItemPhrase(message).slice(0, 80);
      const hasPositiveAddOrOrderVerb =
        isExternalOrderPhrase ||
        /\b(add|added|restock|restocked|create|new|aaya|kharida|jod|bhar|techamu|kalupu)\b/i.test(
          lower
        );

      if (hasPositiveAddOrOrderVerb && cleanedTarget.length >= 2) {
        const orderNotice = isExternalOrderPhrase
          ? ' (and TalkStock cannot place automated external vendor orders directly)'
          : '';

        if (explicitPrice === null) {
          return buildResult({
            reply: `${greeting} "${cleanedTarget}" is not in ${profile.shopName}'s catalog yet${orderNotice}. To add these ${requestedQty} ${requestedUnit} as a new item, what is the price per unit (in ₹) for "${cleanedTarget}" (${requestedQty} ${requestedUnit})?`,
            detectedIntent: 'QA',
            followUpSuggestions: [],
            proposedActions: [],
          });
        }

        return buildResult({
          reply: `${greeting} "${cleanedTarget}" is not in ${profile.shopName}'s catalog yet${orderNotice}. Approve below to add ${requestedQty} ${requestedUnit} at ${formatInr(explicitPrice)} each.`,
          detectedIntent: 'STOCK_ACTION',
          followUpSuggestions: ['List all items & values', 'What items are low in stock?'],
          proposedActions: [
            {
              id: `act-create-order-${Date.now()}`,
              type: 'CREATE_ITEM',
              name: cleanedTarget,
              category: inferItemCategory(cleanedTarget, catalog),
              stockCount: requestedQty,
              unitPrice: explicitPrice,
              reorderThreshold: profile.lowStockThresholdDefault,
              supplier: 'Direct Vendor',
              unit: requestedUnit,
            },
          ],
        });
      }

      return buildResult({
        reply: `${greeting} I understood "${unmatchedSegments.join('; ')}", but couldn't match an item in ${profile.shopName}'s catalog (${catalog.map((c) => c.name).slice(0, 5).join(', ')}). Which item did you mean?`,
        detectedIntent: 'QA',
        followUpSuggestions: ['List all items & values'],
        proposedActions: [],
      });
    }
  }

  // 6. Full list of items + prices/values
  const wantsItemList =
    /(list|all\s*items|every\s*item|full\s*catalog|what\s*(?:do\s*we|items\s*do\s*(?:we|i))\s*have|each\s*item|show\s*(?:me\s*)?(?:all|the\s*items|products|prices)|inventory\s*list|their\s*value|sabhi\s*items|samaan\s*ki\s*list|anni\s*items)/i.test(
      lower
    );

  if (wantsItemList) {
    const sorted = [...catalog].sort((a, b) => itemLineValue(b) - itemLineValue(a));
    const lines = sorted.map((item, idx) => {
      const val = itemLineValue(item);
      const lowTag = item.stockCount <= thresholdFor(item) ? ' [LOW]' : '';
      return `${idx + 1}. ${item.name} — ${item.stockCount} ${item.unit || 'units'} × ${formatInr(item.unitPrice)} = ${formatInr(val)}${lowTag}`;
    });

    return buildResult({
      reply: `${greeting} here are all ${catalog.length} items in ${profile.shopName} sorted by value:\n\n${lines.join('\n')}\n\nTotal: ${totalUnits} units worth ${formatInr(totalValue)}.`,
      detectedIntent: 'SUMMARY',
      referencedIds: sorted.map((i) => i.id),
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
      followUpSuggestions: ['What items are low in stock?', 'Which item is most expensive?'],
      proposedActions: [],
    });
  }

  // 7. Rankings / Superlatives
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
      return buildResult({
        reply: `${greeting} ${target.name} has the lowest unit price at ${formatInr(target.unitPrice)} (${target.stockCount} ${target.unit || 'units'} left).`,
        detectedIntent: 'QA',
        referencedIds: [target.id],
        proposedActions: [],
      });
    }

    if (/most\s*expensive|highest\s*price|costliest|priciest|mehnga/i.test(lower)) {
      const target = byPriceDesc[0];
      return buildResult({
        reply: `${greeting} ${target.name} has the highest unit price at ${formatInr(target.unitPrice)} (${target.stockCount} ${target.unit || 'units'} in stock, value ${formatInr(itemLineValue(target))}).`,
        detectedIntent: 'QA',
        referencedIds: [target.id],
        highlights: byPriceDesc
          .slice(0, 3)
          .map((i) => ({ label: i.name, value: formatInr(i.unitPrice), tone: 'normal' })),
        proposedActions: [],
      });
    }

    if (/lowest\s*value|least\s*value/i.test(lower)) {
      const target = byValDesc[byValDesc.length - 1];
      return buildResult({
        reply: `${greeting} ${target.name} holds the lowest stock value at ${formatInr(itemLineValue(target))}.`,
        detectedIntent: 'QA',
        referencedIds: [target.id],
        proposedActions: [],
      });
    }

    if (/highest\s*value|most\s*valuable|top\s*value/i.test(lower)) {
      const target = byValDesc[0];
      return buildResult({
        reply: `${greeting} ${target.name} has the highest stock value at ${formatInr(itemLineValue(target))} (${target.stockCount} × ${formatInr(target.unitPrice)}).`,
        detectedIntent: 'QA',
        referencedIds: [target.id],
        highlights: byValDesc
          .slice(0, 4)
          .map((i) => ({ label: i.name, value: formatInr(itemLineValue(i)), tone: 'normal' })),
        proposedActions: [],
      });
    }

    if (/lowest\s*stock|least\s*stock/i.test(lower)) {
      const target = byStockDesc[byStockDesc.length - 1];
      return buildResult({
        reply: `${greeting} ${target.name} has the lowest stock at ${target.stockCount} ${target.unit || 'units'} (threshold ${thresholdFor(target)}).`,
        detectedIntent: 'LOW_STOCK_ALERT',
        referencedIds: [target.id],
        followUpSuggestions: [`Restock 10 ${target.name}`],
        proposedActions: [],
      });
    }

    const target = byStockDesc[0];
    return buildResult({
      reply: `${greeting} ${target.name} has the highest stock quantity with ${target.stockCount} ${target.unit || 'units'} (worth ${formatInr(itemLineValue(target))}).`,
      detectedIntent: 'QA',
      referencedIds: [target.id],
      proposedActions: [],
    });
  }

  // 8. Low-stock watchlist query
  if (
    /(low\s*(?:in\s+|on\s+)?stock|watchlist|running\s*low|shortage|reorder|out\s*of\s*stock|kam\s*stock|khatam|alert|takkuva)/i.test(
      lower
    )
  ) {
    if (lowItems.length === 0) {
      return buildResult({
        reply: `${greeting} all ${catalog.length} items in ${profile.shopName} are above their reorder minimums right now.`,
        detectedIntent: 'LOW_STOCK_ALERT',
        highlights: [
          { label: 'Catalog Health', value: '100% stocked', tone: 'normal' },
          { label: 'Low Stock Items', value: '0', tone: 'normal' },
        ],
        proposedActions: [],
      });
    }

    const lines = lowItems.map(
      (i) =>
        `• ${i.name}: ${i.stockCount} ${i.unit || 'units'} left (min ${thresholdFor(i)}) — ${formatInr(i.unitPrice)}`
    );

    return buildResult({
      reply: `${greeting} ${lowItems.length} item${lowItems.length === 1 ? ' is' : 's are'} running low right now:\n\n${lines.join('\n')}`,
      detectedIntent: 'LOW_STOCK_ALERT',
      referencedIds: lowItems.map((i) => i.id),
      highlights: lowItems.slice(0, 4).map((item) => ({
        label: item.name,
        value: `${item.stockCount} / ${thresholdFor(item)} min`,
        tone: 'warning' as const,
      })),
      followUpSuggestions: ['Restock all low stock items', 'List all items & values'],
      proposedActions: [],
    });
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
    return buildResult({
      reply: `${greeting} ${mentionedCategory} has ${catItems.length} item${catItems.length === 1 ? '' : 's'} totaling ${formatInr(catVal)}:\n\n${catLines.join('\n')}`,
      detectedIntent: 'QA',
      referencedIds: catItems.map((i) => i.id),
      proposedActions: [],
    });
  }

  if (/\b(categor(?:y|ies)|suppliers?|vendors?)\b/i.test(lower)) {
    if (/\b(suppliers?|vendors?)\b/i.test(lower)) {
      const supLines = catalog.map(
        (i) => `• ${i.name} — supplied by ${i.supplier || 'Direct Vendor'} (${formatInr(i.unitPrice)})`
      );
      return buildResult({
        reply: `${greeting} here are your items and their suppliers:\n\n${supLines.join('\n')}`,
        detectedIntent: 'QA',
        proposedActions: [],
      });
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

    return buildResult({
      reply: `${greeting} ${profile.shopName}'s ${catalog.length} items span ${catBreakdown.length} categories:\n\n${catText}`,
      detectedIntent: 'SUMMARY',
      highlights: catBreakdown.slice(0, 4).map((c) => ({
        label: c.cat,
        value: formatInr(c.value),
        tone: 'normal',
      })),
      proposedActions: [],
    });
  }

  // 10. Total valuation / summary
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

    return buildResult({
      reply: `${greeting} ${profile.shopName} holds ${totalUnits} units across ${catalog.length} items worth ${formatInr(totalValue)}.${topCategory ? ` Top category: ${topCategory.cat} (${formatInr(topCategory.value)}).` : ''}${lowItems.length > 0 ? ` ${lowItems.length} item(s) are low in stock.` : ''}`,
      detectedIntent: 'SUMMARY',
      highlights,
      followUpSuggestions: ['List all items & values', 'What items are low in stock?'],
      proposedActions: [],
    });
  }

  // 11. Item lookup or pronoun follow-up
  const matchedItems = findMatchingItems(message, catalog);
  if (matchedItems.length === 1) {
    const item = matchedItems[0];
    const thresh = thresholdFor(item);
    const isLow = item.stockCount <= thresh;
    return buildResult({
      reply: `${greeting} ${item.name} (${item.category}): ${item.stockCount} ${item.unit || 'units'} in stock at ${formatInr(item.unitPrice)} each (total value ${formatInr(itemLineValue(item))}). Min threshold: ${thresh}.${item.supplier ? ` Supplier: ${item.supplier}.` : ''}${isLow ? ' Currently low in stock.' : ''}`,
      detectedIntent: isLow ? 'LOW_STOCK_ALERT' : 'QA',
      referencedIds: [item.id],
      highlights: [
        {
          label: 'Stock',
          value: `${item.stockCount} ${item.unit || 'units'}`,
          tone: isLow ? 'warning' : 'normal',
        },
        { label: 'Unit Price', value: formatInr(item.unitPrice), tone: 'normal' },
        { label: 'Line Value', value: formatInr(itemLineValue(item)), tone: 'normal' },
        { label: 'Reorder Min', value: String(thresh), tone: isLow ? 'warning' : 'normal' },
      ],
      followUpSuggestions: [`Restock 10 ${item.name}`, `Reduce ${item.name} by 2`],
      proposedActions: [],
    });
  }

  if (matchedItems.length > 1) {
    const lines = matchedItems
      .slice(0, 6)
      .map(
        (item) =>
          `• ${item.name}: ${item.stockCount} × ${formatInr(item.unitPrice)} = ${formatInr(itemLineValue(item))}`
      );
    return buildResult({
      reply: `${greeting} here is the breakdown for those ${Math.min(matchedItems.length, 6)} matching items:\n\n${lines.join('\n')}`,
      detectedIntent: 'QA',
      referencedIds: matchedItems.slice(0, 6).map((i) => i.id),
      proposedActions: [],
    });
  }

  const lastAssistantMsg = [...history].reverse().find((h) => h.role === 'assistant');
  if (lastAssistantMsg && /\b(it|its|that|this|price|value|supplier|stock)\b/i.test(lower)) {
    const prevMatched = findMatchingItem(lastAssistantMsg.content, catalog);
    if (prevMatched) {
      return buildResult({
        reply: `${greeting} for ${prevMatched.name}: stock is ${prevMatched.stockCount} ${prevMatched.unit || 'units'}, price is ${formatInr(prevMatched.unitPrice)}, value is ${formatInr(itemLineValue(prevMatched))}, reorder min is ${thresholdFor(prevMatched)}.`,
        detectedIntent: 'QA',
        referencedIds: [prevMatched.id],
        proposedActions: [],
      });
    }
  }

  return buildResult({
    reply: `${greeting} ${profile.shopName} has ${catalog.length} items (${totalUnits} units worth ${formatInr(totalValue)}, ${lowItems.length} low stock). Ask about any item, today's sales, or tell me to reduce/restock stock.`,
    detectedIntent: 'QA',
    followUpSuggestions: [
      'List all items & values',
      'What items are low in stock?',
      'How much revenue did I make today?',
    ],
    proposedActions: [],
  });
}
