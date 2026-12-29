'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductsView, ProductItem } from '@/components/views/ProductsView';
import { InvoiceWaybillModal } from '@/components/invoice/InvoiceWaybillModal';
import { InventoryAgentDrawer } from '@/components/agent/InventoryAgentDrawer';
import { AgentProposedAction } from '@/lib/agent-types';
import { InvoiceDocumentType, InvoiceLineItem } from '@/lib/invoice-waybill';
import {
  fetchInventory,
  fetchCurrentUser,
  logoutUser,
  createInventoryProduct,
  updateInventoryProduct,
  adjustInventoryStock,
  confirmInventoryBatch,
  deleteInventoryProduct,
  UnauthorizedError,
} from '@/lib/inventory-client';
import { useRouter } from 'next/navigation';
import { AlertCircle, Bot, CheckCircle2 } from 'lucide-react';

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'alert' } | null>(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isAgentOpen, setIsAgentOpen] = useState(false);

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

  const handleEditProduct = async (
    productId: string,
    updates: Omit<ProductItem, 'id'>
  ) => {
    try {
      const updated = await updateInventoryProduct(productId, {
        ...updates,
        rawTranscript: `Edited product details for "${updates.name}".`,
      });
      snapshotVersionRef.current += 1;
      setProducts((prev) => prev.map((item) => (item.id === productId ? updated : item)));
      showToast(`Updated "${updated.name}" in PostgreSQL inventory.`, 'success');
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

  const handleDeductForInvoice = async (
    lines: InvoiceLineItem[],
    docNumber: string,
    docType: InvoiceDocumentType
  ) => {
    const changes = lines
      .filter((line) => Boolean(line.productId) && line.qty > 0)
      .map((line) => ({
        productId: line.productId as string,
        action: 'SALE' as const,
        quantity: line.qty,
      }));
    if (changes.length === 0) return;

    try {
      const updated = await confirmInventoryBatch(
        `Issued ${docType === 'WAYBILL' ? 'Waybill' : 'Invoice'} ${docNumber}`,
        changes
      );
      snapshotVersionRef.current += 1;
      setProducts(updated);
      showToast(
        `${docType === 'WAYBILL' ? 'Waybill' : 'Invoice'} ${docNumber} issued & stock updated.`,
        'success'
      );
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      throw error;
    }
  };

  const invoiceCatalog = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        unit: p.unit,
        availableStock: p.currentStock,
        unitPrice: p.pricePerUnit,
      })),
    [products]
  );

  const agentCatalog = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: p.currentStock,
        reorderThreshold: 20,
        unitPrice: p.pricePerUnit,
        unit: p.unit,
      })),
    [products]
  );

  const handleApplyAgentActions = async (actions: AgentProposedAction[]) => {
    try {
      const stockChanges = actions
        .filter((a): a is Extract<AgentProposedAction, { type: 'ADJUST_STOCK' }> => a.type === 'ADJUST_STOCK')
        .map((a) => ({
          productId: a.productId,
          action: a.direction,
          quantity: a.quantity,
        }));

      if (stockChanges.length > 0) {
        const updatedList = await confirmInventoryBatch(
          'Applied via TalkStock AI Agent',
          stockChanges
        );
        snapshotVersionRef.current += 1;
        setProducts(updatedList);
      }

      for (const act of actions) {
        if (act.type === 'EDIT_ITEM') {
          const updated = await updateInventoryProduct(act.productId, {
            ...(act.newName ? { name: act.newName } : {}),
            ...(act.newCategory ? { category: act.newCategory } : {}),
            ...(act.newPrice !== undefined ? { pricePerUnit: act.newPrice } : {}),
            ...(act.newStock !== undefined ? { currentStock: act.newStock } : {}),
            rawTranscript: 'Updated via TalkStock AI Agent.',
          });
          snapshotVersionRef.current += 1;
          setProducts((prev) => prev.map((item) => (item.id === act.productId ? updated : item)));
        } else if (act.type === 'CREATE_ITEM') {
          const created = await createInventoryProduct({
            name: act.name,
            category: act.category,
            currentStock: act.stockCount,
            unit: act.unit || 'units',
            pricePerUnit: act.unitPrice,
          });
          snapshotVersionRef.current += 1;
          setProducts((prev) => [created, ...prev]);
        }
      }

      showToast(`Applied ${actions.length} AI agent change${actions.length === 1 ? '' : 's'}.`, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      throw error;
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
      onOpenAgent={() => setIsAgentOpen(true)}
      userEmail={userEmail}
      onSignOut={handleSignOut}
    >
      {dbError && (
        <div className="mb-5 border border-[#C84B31] bg-[#FAF8F5] px-4 py-3 text-xs text-[#C84B31] flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">PostgreSQL connection required</p>
            <p className="text-[#78716C] mt-0.5">
              Set your PostgreSQL <code className="font-mono text-[#1C1917]">DATABASE_URL</code> in{' '}
              <code className="font-mono text-[#1C1917]">.env.local</code>, then run{' '}
              <code className="font-mono text-[#1C1917]">npx prisma db push</code>. ({dbError})
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 z-50">
          <div
            style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
            className={`flex items-center gap-2.5 px-4 py-3 border text-xs sm:text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-[#FAF8F5] text-[#1C1917] border-[#1C1917]'
                : 'bg-[#FAF8F5] text-[#C84B31] border-[#C84B31]'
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
        onEditProduct={handleEditProduct}
        onDeleteProduct={handleDeleteProduct}
        onOpenInvoice={() => setIsInvoiceOpen(true)}
      />

      <InvoiceWaybillModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        catalog={invoiceCatalog}
        onDeductStock={handleDeductForInvoice}
      />

      <InventoryAgentDrawer
        isOpen={isAgentOpen}
        onClose={() => setIsAgentOpen(false)}
        catalog={agentCatalog}
        useServerApi
        onApplyActions={handleApplyAgentActions}
      />

      <button
        type="button"
        onClick={() => setIsAgentOpen(true)}
        aria-label="Open AI Stock Assistant"
        style={{ boxShadow: '3px 3px 0px #DFD9CE' }}
        className="hidden sm:flex fixed bottom-6 right-6 z-40 px-3.5 py-2 border border-[#1C1917] bg-[#FAF8F5] hover:bg-[#EFECE6] text-[#1C1917] items-center gap-2 text-xs font-medium cursor-pointer transition-colors"
      >
        <Bot className="h-4 w-4 stroke-[1.75]" />
        <span className="font-mono uppercase tracking-[0.06em] text-[11px]">Ask AI</span>
      </button>
    </AppLayout>
  );
}
