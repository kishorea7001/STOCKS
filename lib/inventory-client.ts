import type { ProductItem } from '@/components/views/ProductsView';

export interface InventoryChangeItem {
  productId: string;
  action: 'SALE' | 'RESTOCK';
  quantity: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  inventory?: T;
  user?: AuthUser;
  error?: string;
  message?: string;
}

export class UnauthorizedError extends Error {
  constructor(message = 'Authentication required.') {
    super(message);
    this.name = 'UnauthorizedError';
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => null)) as ApiResponse<T> | null;
  if (res.status === 401) {
    throw new UnauthorizedError(payload?.error || 'Authentication required. Please sign in.');
  }
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.error || `Request failed with status ${res.status}`);
  }
  return (payload.data ?? payload.inventory) as T;
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  const res = await fetch('/api/auth/me', { cache: 'no-store' });
  if (res.status === 401) return null;
  const payload = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
  return res.ok && payload?.user ? payload.user : null;
}

export async function logoutUser(): Promise<void> {
  await fetch('/api/auth/logout', { method: 'POST' });
}

export async function revokeAllSessions(): Promise<void> {
  await fetch('/api/auth/revoke-all', { method: 'POST' });
}

export async function fetchInventory(): Promise<ProductItem[]> {
  const res = await fetch('/api/inventory', { cache: 'no-store' });
  const data = await parseJson<ProductItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function createInventoryProduct(
  product: Omit<ProductItem, 'id'>
): Promise<ProductItem> {
  const res = await fetch('/api/inventory', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(product),
  });
  return parseJson<ProductItem>(res);
}

export interface UpdateProductPayload {
  name?: string;
  category?: string;
  unit?: string;
  currentStock?: number;
  pricePerUnit?: number;
  rawTranscript?: string;
}

export async function updateInventoryProduct(
  productId: string,
  updates: UpdateProductPayload
): Promise<ProductItem> {
  const res = await fetch(`/api/inventory/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return parseJson<ProductItem>(res);
}

export async function updateInventoryStock(
  productId: string,
  currentStock: number,
  rawTranscript?: string
): Promise<ProductItem> {
  const res = await fetch(`/api/inventory/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentStock, rawTranscript }),
  });
  return parseJson<ProductItem>(res);
}

/**
 * Applies a signed relative delta atomically to the current database value
 * so concurrent tabs/sessions never overwrite each other with stale absolute counts.
 */
export async function adjustInventoryStock(
  productId: string,
  stockDelta: number,
  rawTranscript?: string
): Promise<ProductItem> {
  const res = await fetch(`/api/inventory/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stockDelta, rawTranscript }),
  });
  return parseJson<ProductItem>(res);
}

export async function deleteInventoryProduct(productId: string): Promise<void> {
  const res = await fetch(`/api/inventory/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
  const payload = (await res.json().catch(() => null)) as ApiResponse<unknown> | null;
  if (res.status === 401) {
    throw new UnauthorizedError(payload?.error || 'Authentication required.');
  }
  if (!res.ok || !payload?.success) {
    throw new Error(payload?.error || `Delete failed with status ${res.status}`);
  }
}

export async function confirmInventoryBatch(
  transcript: string,
  changes: InventoryChangeItem[]
): Promise<ProductItem[]> {
  const res = await fetch('/api/inventory/confirm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript, changes }),
  });
  const data = await parseJson<ProductItem[]>(res);
  return Array.isArray(data) ? data : [];
}

export async function resetInventoryDemo(): Promise<ProductItem[]> {
  const res = await fetch('/api/inventory/reset', {
    method: 'POST',
    headers: {
      'x-confirm-reset': 'RESET_DEMO_DATA',
    },
  });
  const data = await parseJson<ProductItem[]>(res);
  return Array.isArray(data) ? data : [];
}
