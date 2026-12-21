'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductsView, ProductItem } from '@/components/views/ProductsView';
import {
  fetchInventory,
  fetchCurrentUser,
  logoutUser,
  createInventoryProduct,
  adjustInventoryStock,
  deleteInventoryProduct,
  UnauthorizedError,
} from '@/lib/inventory-client';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'alert' } | null>(null);

  // Shared monotonic snapshot guard prevents stale GET responses from overwriting newer edits
  const snapshotVersionRef = useRef(0);

  const showToast = useCallback((text: string, type: 'success' | 'alert' = 'success') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleAuthRedirect = useCallback(() => {
    router.replace('/login?next=/products');
  }, [router]);

  const refreshProducts = useCallback(async () => {
    const version = ++snapshotVersionRef.current;
    setLoading(true);
    try {
      const items = await fetchInventory();
      if (snapshotVersionRef.current !== version) return;
      setProducts(items);
      setDbError(null);
    } catch (error: unknown) {
      if (snapshotVersionRef.current !== version) return;
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Unable to reach PostgreSQL database.';
      setDbError(msg);
    } finally {
      if (snapshotVersionRef.current === version) {
        setLoading(false);
      }
    }
  }, [handleAuthRedirect]);

  useEffect(() => {
    let active = true;
    const version = ++snapshotVersionRef.current;

    fetchCurrentUser()
      .then((user) => {
        if (!active) return;
        if (!user) {
          router.replace('/login?next=/products');
          return;
        }
        setUserEmail(user.email);
      })
      .catch(() => undefined);

    fetchInventory()
      .then((items) => {
        if (!active || snapshotVersionRef.current !== version) return;
        setProducts(items);
        setDbError(null);
      })
      .catch((error: unknown) => {
        if (!active || snapshotVersionRef.current !== version) return;
        if (error instanceof UnauthorizedError) {
          router.replace('/login?next=/products');
          return;
        }
        const msg = error instanceof Error ? error.message : 'Unable to reach PostgreSQL database.';
        setDbError(msg);
      })
      .finally(() => {
        if (active && snapshotVersionRef.current === version) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  const handleAdjustStock = async (productId: string, delta: number) => {
    const target = products.find((item) => item.id === productId);
    if (!target) return;

    try {
      const updated = await adjustInventoryStock(
        productId,
        delta,
        `Manual ${delta >= 0 ? 'restock' : 'deduction'}: ${delta >= 0 ? '+' : ''}${delta} ${target.unit} of ${target.name}`
      );
      snapshotVersionRef.current += 1;
      setProducts((prev) => prev.map((item) => (item.id === productId ? updated : item)));
      showToast(`Updated ${target.name} to ${updated.currentStock} ${target.unit}`, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to update stock.';
      showToast(msg, 'alert');
    }
  };

  const handleAddProduct = async (newProd: Omit<ProductItem, 'id'>) => {
    try {
      const created = await createInventoryProduct(newProd);
      snapshotVersionRef.current += 1;
      setProducts((prev) => [created, ...prev]);
      setDbError(null);
      showToast(`Added "${created.name}" to PostgreSQL inventory.`, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      throw error;
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const target = products.find((item) => item.id === productId);
    try {
      await deleteInventoryProduct(productId);
      snapshotVersionRef.current += 1;
      setProducts((prev) => prev.filter((item) => item.id !== productId));
      showToast(`Deleted "${target?.name || 'product'}" from inventory.`, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to delete product.';
      showToast(msg, 'alert');
    }
  };

  const handleSignOut = async () => {
    await logoutUser();
    router.replace('/login');
  };

  const handleSelectNav = (key: string) => {
    if (key === 'home') {
      router.push('/dashboard');
    } else if (key === 'products') {
      return;
    } else {
      router.push(`/dashboard?tab=${key}`);
    }
  };

  return (
    <AppLayout
      activeItem="products"
      onSelectItem={handleSelectNav}
      userEmail={userEmail}
      onSignOut={handleSignOut}
    >
      {dbError && (
        <div className="mb-5 border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-200 flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">PostgreSQL connection required</p>
            <p className="text-rose-300/80 mt-0.5">
              Set your PostgreSQL <code className="font-mono">DATABASE_URL</code> in{' '}
              <code className="font-mono">.env.local</code>, then run{' '}
              <code className="font-mono">npx prisma db push</code>. ({dbError})
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 shadow-2xl border text-xs sm:text-sm font-semibold ${
              toast.type === 'success'
                ? 'bg-[#111111] text-emerald-300 border-emerald-500/50'
                : 'bg-[#111111] text-[#ff8a3d] border-[#ff6b1a]/60'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      <ProductsView
        products={products}
        loading={loading}
        onRefresh={refreshProducts}
        onAdjustStock={handleAdjustStock}
        onAddProduct={handleAddProduct}
        onDeleteProduct={handleDeleteProduct}
      />
    </AppLayout>
  );
}
