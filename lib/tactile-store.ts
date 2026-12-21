export interface TactileInventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  stockCount: number;
  reorderThreshold: number;
  unitPrice: number;
  lastUpdated: string;
  supplier: string;
}

export type ActivityType = 'RESTOCK' | 'ADJUST' | 'EDIT' | 'CREATE' | 'DELETE' | 'RESET';

export interface ActivityEntry {
  id: string;
  itemId: string;
  itemName: string;
  sku: string;
  type: ActivityType;
  delta?: number;
  previousCount?: number;
  nextCount?: number;
  note: string;
  timestamp: string;
}

export const TACTILE_ITEMS_KEY = 'tactile-inventory-items-v1';
export const TACTILE_LOG_KEY = 'tactile-inventory-log-v1';

export const TACTILE_CATEGORIES = [
  'Grains',
  'Oils',
  'Beverages',
  'Pulses',
  'Care',
  'Bakery',
  'Spices',
  'Dairy',
] as const;

export const INITIAL_TACTILE_ITEMS: TactileInventoryItem[] = [
  {
    id: 'inv-01',
    name: 'Basmati Rice — Reserve',
    sku: 'SKU-GRN-01',
    category: 'Grains',
    stockCount: 42,
    reorderThreshold: 20,
    unitPrice: 95.0,
    lastUpdated: '2026-12-21T08:15:00.000Z',
    supplier: 'Dehradun Grain Mills',
  },
  {
    id: 'inv-02',
    name: 'Cold-Pressed Sunflower Oil',
    sku: 'SKU-OIL-02',
    category: 'Oils',
    stockCount: 8,
    reorderThreshold: 15,
    unitPrice: 165.0,
    lastUpdated: '2026-12-21T09:40:00.000Z',
    supplier: 'Saffron Valley Farms',
  },
  {
    id: 'inv-03',
    name: 'Assam Single-Origin Tea',
    sku: 'SKU-BEV-03',
    category: 'Beverages',
    stockCount: 6,
    reorderThreshold: 12,
    unitPrice: 440.0,
    lastUpdated: '2026-12-20T17:10:00.000Z',
    supplier: 'Upper Brahmaputra Estate',
  },
  {
    id: 'inv-04',
    name: 'Unbleached Cane Sugar',
    sku: 'SKU-GRN-04',
    category: 'Grains',
    stockCount: 34,
    reorderThreshold: 15,
    unitPrice: 52.0,
    lastUpdated: '2026-12-20T14:22:00.000Z',
    supplier: 'Kolhapur Co-op',
  },
  {
    id: 'inv-05',
    name: 'Stone-Ground Wheat Atta',
    sku: 'SKU-GRN-05',
    category: 'Grains',
    stockCount: 55,
    reorderThreshold: 25,
    unitPrice: 48.0,
    lastUpdated: '2026-12-19T16:05:00.000Z',
    supplier: 'Narmada Flour House',
  },
  {
    id: 'inv-06',
    name: 'Organic Toor Dal',
    sku: 'SKU-PLS-06',
    category: 'Pulses',
    stockCount: 9,
    reorderThreshold: 14,
    unitPrice: 172.0,
    lastUpdated: '2026-12-21T07:50:00.000Z',
    supplier: 'Deccan Pulses Collective',
  },
  {
    id: 'inv-07',
    name: 'Artisan Bathing Soap',
    sku: 'SKU-PRC-07',
    category: 'Care',
    stockCount: 48,
    reorderThreshold: 18,
    unitPrice: 42.0,
    lastUpdated: '2026-12-18T11:30:00.000Z',
    supplier: 'Mysore Botanical Works',
  },
  {
    id: 'inv-08',
    name: 'Butter Marie Biscuits',
    sku: 'SKU-SNK-08',
    category: 'Bakery',
    stockCount: 29,
    reorderThreshold: 12,
    unitPrice: 25.0,
    lastUpdated: '2026-12-20T10:12:00.000Z',
    supplier: 'Old Town Bakehouse',
  },
];

export const INITIAL_TACTILE_LOG: ActivityEntry[] = [
  {
    id: 'log-01',
    itemId: 'inv-01',
    itemName: 'Basmati Rice — Reserve',
    sku: 'SKU-GRN-01',
    type: 'RESTOCK',
    delta: 20,
    previousCount: 22,
    nextCount: 42,
    note: 'Morning delivery received from Dehradun Grain Mills.',
    timestamp: '2026-12-21T08:15:00.000Z',
  },
  {
    id: 'log-02',
    itemId: 'inv-02',
    itemName: 'Cold-Pressed Sunflower Oil',
    sku: 'SKU-OIL-02',
    type: 'ADJUST',
    delta: -7,
    previousCount: 15,
    nextCount: 8,
    note: 'Counter sales dispatch — dropped below reorder threshold.',
    timestamp: '2026-12-21T09:40:00.000Z',
  },
  {
    id: 'log-03',
    itemId: 'inv-06',
    itemName: 'Organic Toor Dal',
    sku: 'SKU-PLS-06',
    type: 'ADJUST',
    delta: -5,
    previousCount: 14,
    nextCount: 9,
    note: 'Retail order fulfilled; flagged for supplier replenishment.',
    timestamp: '2026-12-21T07:50:00.000Z',
  },
  {
    id: 'log-04',
    itemId: 'inv-04',
    itemName: 'Unbleached Cane Sugar',
    sku: 'SKU-GRN-04',
    type: 'EDIT',
    previousCount: 34,
    nextCount: 34,
    note: 'Updated unit price following revised wholesale invoice.',
    timestamp: '2026-12-20T14:22:00.000Z',
  },
  {
    id: 'log-05',
    itemId: 'inv-03',
    itemName: 'Assam Single-Origin Tea',
    sku: 'SKU-BEV-03',
    type: 'ADJUST',
    delta: -4,
    previousCount: 10,
    nextCount: 6,
    note: 'Weekend retail draw; placed on low-stock watchlist.',
    timestamp: '2026-12-20T17:10:00.000Z',
  },
];

function isValidInventoryItem(value: unknown): value is TactileInventoryItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.sku === 'string' &&
    typeof item.category === 'string' &&
    typeof item.stockCount === 'number' &&
    Number.isFinite(item.stockCount) &&
    item.stockCount >= 0 &&
    typeof item.reorderThreshold === 'number' &&
    Number.isFinite(item.reorderThreshold) &&
    item.reorderThreshold >= 0 &&
    typeof item.unitPrice === 'number' &&
    Number.isFinite(item.unitPrice) &&
    item.unitPrice >= 0 &&
    typeof item.lastUpdated === 'string' &&
    typeof item.supplier === 'string'
  );
}

function isValidActivityEntry(value: unknown): value is ActivityEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  const validTypes = new Set(['RESTOCK', 'ADJUST', 'EDIT', 'CREATE', 'DELETE', 'RESET']);
  return (
    typeof entry.id === 'string' &&
    typeof entry.itemId === 'string' &&
    typeof entry.itemName === 'string' &&
    typeof entry.sku === 'string' &&
    typeof entry.type === 'string' &&
    validTypes.has(entry.type) &&
    typeof entry.note === 'string' &&
    typeof entry.timestamp === 'string'
  );
}

export function loadTactileItems(): TactileInventoryItem[] {
  if (typeof window === 'undefined') return INITIAL_TACTILE_ITEMS;
  try {
    const raw = window.localStorage.getItem(TACTILE_ITEMS_KEY);
    if (!raw) return INITIAL_TACTILE_ITEMS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every(isValidInventoryItem)) {
      return parsed;
    }
    return INITIAL_TACTILE_ITEMS;
  } catch {
    return INITIAL_TACTILE_ITEMS;
  }
}

export function saveTactileItems(items: TactileInventoryItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TACTILE_ITEMS_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function loadTactileLog(): ActivityEntry[] {
  if (typeof window === 'undefined') return INITIAL_TACTILE_LOG;
  try {
    const raw = window.localStorage.getItem(TACTILE_LOG_KEY);
    if (!raw) return INITIAL_TACTILE_LOG;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every(isValidActivityEntry)) {
      return parsed;
    }
    return INITIAL_TACTILE_LOG;
  } catch {
    return INITIAL_TACTILE_LOG;
  }
}

export function saveTactileLog(entries: ActivityEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TACTILE_LOG_KEY, JSON.stringify(entries.slice(0, 200)));
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

export function formatEditorialDate(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Escapes CSV cells against spreadsheet formula injection (=, +, -, @, tab, CR).
 */
export function escapeCsvCell(value: string | number | undefined): string {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportActivityLogCsv(entries: ActivityEntry[]): void {
  const header = ['Timestamp', 'SKU', 'Item', 'Action', 'Delta', 'Previous', 'Next', 'Note'];
  const rows = entries.map((e) => [
    escapeCsvCell(e.timestamp),
    escapeCsvCell(e.sku),
    escapeCsvCell(e.itemName),
    escapeCsvCell(e.type),
    escapeCsvCell(e.delta ?? ''),
    escapeCsvCell(e.previousCount ?? ''),
    escapeCsvCell(e.nextCount ?? ''),
    escapeCsvCell(e.note),
  ]);
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `talkstock-activity-log-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
