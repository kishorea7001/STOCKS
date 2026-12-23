'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Package,
  Plus,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  X,
  Boxes,
  Trash2,
  Pencil,
  Check,
  FileText,
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  unit: string;
  pricePerUnit: number;
  updatedAt?: string;
}

export const defaultExampleProducts: ProductItem[] = [
  { id: 'prod-1', name: 'Rice (Basmati)', category: 'Grains & Staples', currentStock: 50, unit: 'kg', pricePerUnit: 95 },
  { id: 'prod-2', name: 'Milk (Toned)', category: 'Dairy', currentStock: 15, unit: 'packets', pricePerUnit: 28 },
  { id: 'prod-3', name: 'Sugar (Refined)', category: 'Grains & Staples', currentStock: 0, unit: 'kg', pricePerUnit: 44 },
  { id: 'prod-4', name: 'Wheat Flour (Atta)', category: 'Grains & Staples', currentStock: 80, unit: 'kg', pricePerUnit: 42 },
  { id: 'prod-5', name: 'Cooking Oil (Sunflower)', category: 'Oils & Ghee', currentStock: 30, unit: 'liters', pricePerUnit: 140 },
  { id: 'prod-6', name: 'Biscuits (Marie)', category: 'Snacks & Bakery', currentStock: 45, unit: 'packets', pricePerUnit: 20 },
  { id: 'prod-7', name: 'Tea (Premium Powder)', category: 'Beverages', currentStock: 12, unit: 'kg', pricePerUnit: 450 },
  { id: 'prod-8', name: 'Coffee (Instant)', category: 'Beverages', currentStock: 25, unit: 'jars', pricePerUnit: 280 },
];

export interface ProductsViewProps {
  products?: ProductItem[];
  loading?: boolean;
  onRefresh?: () => void;
  onAdjustStock?: (productId: string, delta: number) => Promise<void> | void;
  onAddProduct?: (product: Omit<ProductItem, 'id'>) => Promise<void> | void;
  onEditProduct?: (
    productId: string,
    updates: Omit<ProductItem, 'id'>
  ) => Promise<void> | void;
  onDeleteProduct?: (productId: string) => Promise<void> | void;
  onOpenInvoice?: () => void;
  className?: string;
}

export function ProductsView({
  products = defaultExampleProducts,
  loading = false,
  onRefresh,
  onAdjustStock,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onOpenInvoice,
  className = '',
}: ProductsViewProps) {
  const safeProducts = useMemo(() => {
    return Array.isArray(products) ? products : [];
  }, [products]);

  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('All');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [newProductName, setNewProductName] = useState('');
  const [newProductCategory, setNewProductCategory] = useState('Grains & Staples');
  const [newProductStock, setNewProductStock] = useState('20');
  const [newProductUnit, setNewProductUnit] = useState('kg');
  const [newProductPrice, setNewProductPrice] = useState('50');

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Grains & Staples');
  const [editUnit, setEditUnit] = useState('kg');
  const [editStock, setEditStock] = useState('0');
  const [editPrice, setEditPrice] = useState('0');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>();
    safeProducts.forEach((p) => set.add(p.category));
    return ['All', ...Array.from(set)];
  }, [safeProducts]);

  const filtered = useMemo(() => {
    return safeProducts.filter((p) => {
      const matchName = p.name.toLowerCase().includes(search.toLowerCase());
      const matchCat = selectedCat === 'All' || p.category === selectedCat;
      return matchName && matchCat;
    });
  }, [safeProducts, search, selectedCat]);

  const inStockCount = safeProducts.filter((p) => p.currentStock > 20).length;
  const lowStockCount = safeProducts.filter((p) => p.currentStock > 0 && p.currentStock <= 20).length;
  const outOfStockCount = safeProducts.filter((p) => p.currentStock <= 0).length;

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newProductName.trim();
    if (!trimmedName) {
      setFormError('Please enter a product name.');
      return;
    }

    const stockNum = Number.parseFloat(newProductStock);
    const priceNum = Number.parseFloat(newProductPrice);

    if (Number.isNaN(stockNum) || stockNum < 0) {
      setFormError('Initial quantity must be 0 or greater.');
      return;
    }

    if (Number.isNaN(priceNum) || priceNum < 0) {
      setFormError('Price per unit must be 0 or greater.');
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      await onAddProduct?.({
        name: trimmedName,
        category: newProductCategory,
        currentStock: stockNum,
        unit: newProductUnit,
        pricePerUnit: priceNum,
      });

      setNewProductName('');
      setNewProductStock('20');
      setNewProductPrice('50');
      setIsAddModalOpen(false);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to create product.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async (productId: string) => {
    if (!onDeleteProduct) return;
    setDeletingId(productId);
    try {
      await onDeleteProduct(productId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const openEditModal = (item: ProductItem) => {
    setEditingProduct(item);
    setEditName(item.name);
    setEditCategory(item.category);
    setEditUnit(item.unit);
    setEditStock(String(item.currentStock));
    setEditPrice(String(item.pricePerUnit));
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct || !onEditProduct) return;

    const trimmedName = editName.trim();
    if (!trimmedName) {
      setEditError('Please enter a product name.');
      return;
    }

    const stockNum = Number.parseFloat(editStock);
    const priceNum = Number.parseFloat(editPrice);
    if (Number.isNaN(stockNum) || stockNum < 0) {
      setEditError('Quantity must be 0 or greater.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum < 0) {
      setEditError('Price per unit must be 0 or greater.');
      return;
    }

    setEditError(null);
    setIsSavingEdit(true);
    try {
      await onEditProduct(editingProduct.id, {
        name: trimmedName,
        category: editCategory,
        currentStock: stockNum,
        unit: editUnit,
        pricePerUnit: priceNum,
      });
      setEditingProduct(null);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Failed to update product.';
      setEditError(msg);
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className={`space-y-6 md:space-y-7 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2DDD5]">
        <div>
          <p className="font-mono tabular-nums text-[10px] sm:text-[11px] uppercase tracking-[0.14em] text-[#78716C]">
            Inventory Catalog · PostgreSQL
          </p>
          <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-4xl sm:text-5xl text-[#1C1917] leading-[1.02] tracking-[-0.02em] mt-1">
            Products
          </h2>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1.5">
            Manage your inventory, prices, and product quantities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-end">
          {onOpenInvoice && (
            <Button
              variant="secondary"
              size="lg"
              onClick={onOpenInvoice}
              icon={<FileText className="h-4 w-4" />}
            >
              Invoice / Waybill
            </Button>
          )}
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              setFormError(null);
              setIsAddModalOpen(true);
            }}
            icon={<Plus className="h-4 w-4" />}
          >
            Add Product
          </Button>
        </div>
      </div>

      {/* Overview Metric Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-4">
        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="border border-[#D8D2C8] bg-[#FAF8F5] p-4 sm:p-5 hover:border-[#1C1917] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Total</span>
            <Boxes className="h-4 w-4 text-[#1C1917]" />
          </div>
          <p className="text-2xl md:text-3xl font-medium font-mono tabular-nums text-[#1C1917] mt-2">
            {safeProducts.length}
          </p>
        </div>

        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="border border-[#D8D2C8] bg-[#FAF8F5] p-4 sm:p-5 hover:border-[#1C1917] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">In Stock</span>
            <CheckCircle2 className="h-4 w-4 text-[#1C1917]" />
          </div>
          <p className="text-2xl md:text-3xl font-medium font-mono tabular-nums text-[#1C1917] mt-2">
            {inStockCount}
          </p>
        </div>

        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="border border-[#D8D2C8] bg-[#FAF8F5] p-4 sm:p-5 hover:border-[#1C1917] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Low Stock</span>
            <AlertTriangle className={`h-4 w-4 ${lowStockCount > 0 ? 'text-[#C84B31]' : 'text-[#78716C]'}`} />
          </div>
          <p
            className={`text-2xl md:text-3xl font-medium font-mono tabular-nums mt-2 ${
              lowStockCount > 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'
            }`}
          >
            {lowStockCount}
          </p>
        </div>

        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="border border-[#D8D2C8] bg-[#FAF8F5] p-4 sm:p-5 hover:border-[#1C1917] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-[0.08em] text-[#78716C]">Out of Stock</span>
            <XCircle className={`h-4 w-4 ${outOfStockCount > 0 ? 'text-[#C84B31]' : 'text-[#78716C]'}`} />
          </div>
          <p
            className={`text-2xl md:text-3xl font-medium font-mono tabular-nums mt-2 ${
              outOfStockCount > 0 ? 'text-[#C84B31]' : 'text-[#1C1917]'
            }`}
          >
            {outOfStockCount}
          </p>
        </div>
      </div>

      {/* Search & Category Filter Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]" />
          <input
            type="text"
            placeholder="Search products by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-[#D8D2C8] text-xs sm:text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                selectedCat === cat
                  ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                  : 'bg-[#FAF8F5] text-[#78716C] border-[#E2DDD5] hover:text-[#1C1917] hover:border-[#1C1917]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Ledger */}
      <Card
        title="Products Inventory"
        subtitle={`Displaying ${filtered.length} of ${safeProducts.length} registered products`}
        icon={<Package className="h-4 w-4 stroke-[1.75]" />}
        action={
          onRefresh && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onRefresh}
              icon={<RotateCcw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          )
        }
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <RotateCcw className="h-6 w-6 text-[#1C1917] animate-spin mb-3" />
            <p className="text-xs font-medium text-[#78716C]">Loading products from PostgreSQL…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Package className="h-9 w-9 text-[#78716C] stroke-[1.5] mb-2" />
            <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917]">
              {safeProducts.length === 0 ? 'Your inventory is empty' : 'No matching products'}
            </p>
            <p className="text-xs text-[#78716C] mt-1 mb-4">
              {safeProducts.length === 0
                ? 'Add your first product to start tracking stock in PostgreSQL.'
                : 'Try adjusting your search or category filter.'}
            </p>
            {safeProducts.length === 0 && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setFormError(null);
                  setIsAddModalOpen(true);
                }}
                icon={<Plus className="h-3.5 w-3.5" />}
              >
                Add Product
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Matte Index Cards */}
            <ul className="sm:hidden space-y-3">
              {filtered.map((item) => {
                const isOut = item.currentStock <= 0;
                const isLow = item.currentStock > 0 && item.currentStock <= 20;

                return (
                  <li
                    key={item.id}
                    className="p-4 bg-[#F3F0EA] border border-[#D8D2C8] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="inline-block px-1.5 py-0.5 border border-[#E2DDD5] bg-[#FAF8F5] text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                          {item.category}
                        </span>
                        <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl leading-tight text-[#1C1917] mt-1.5">
                          {item.name}
                        </p>
                        <p className="font-mono tabular-nums text-[11px] text-[#78716C]">
                          ₹{item.pricePerUnit.toFixed(2)} / {item.unit}
                        </p>
                      </div>

                      {isOut ? (
                        <Badge variant="danger" size="sm" dot>
                          Out
                        </Badge>
                      ) : isLow ? (
                        <Badge variant="warning" size="sm" dot>
                          Low
                        </Badge>
                      ) : (
                        <Badge variant="success" size="sm" dot>
                          OK
                        </Badge>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#E2DDD5] flex items-center justify-between gap-2">
                      <div className="font-mono tabular-nums">
                        <span className="text-xl font-medium text-[#1C1917]">
                          {item.currentStock}
                        </span>{' '}
                        <span className="text-xs text-[#78716C]">{item.unit}</span>
                      </div>

                      <div className="inline-flex items-center gap-1.5">
                        {confirmDeleteId === item.id ? (
                          <>
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleConfirmDelete(item.id)}
                              className="h-8 px-2.5 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] flex items-center gap-1 font-mono text-[10px] uppercase cursor-pointer disabled:opacity-50"
                            >
                              <Check className="h-3 w-3" />
                              {deletingId === item.id ? '…' : 'Del'}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => setConfirmDeleteId(null)}
                              className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] flex items-center justify-center cursor-pointer"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => onAdjustStock?.(item.id, -1)}
                              className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center font-mono text-sm cursor-pointer"
                              aria-label={`Decrease ${item.name}`}
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() => onAdjustStock?.(item.id, 1)}
                              className="h-8 w-8 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] flex items-center justify-center font-mono text-sm cursor-pointer"
                              aria-label={`Increase ${item.name}`}
                            >
                              +
                            </button>
                            {onEditProduct && (
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer"
                                aria-label={`Edit ${item.name}`}
                                title={`Edit ${item.name}`}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            {onDeleteProduct && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center cursor-pointer"
                                aria-label={`Delete ${item.name}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Desktop Editorial Ledger Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-sm select-none border-collapse">
                <thead>
                  <tr className="border-b border-[#1C1917] text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C]">
                    <th className="pb-3 px-2 font-normal">Product</th>
                    <th className="pb-3 px-2 font-normal">Category</th>
                    <th className="pb-3 px-2 font-normal">Quantity</th>
                    <th className="pb-3 px-2 font-normal">Status</th>
                    <th className="pb-3 px-2 font-normal text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2DDD5]">
                  {filtered.map((item) => {
                    const isOut = item.currentStock <= 0;
                    const isLow = item.currentStock > 0 && item.currentStock <= 20;

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F3F0EA] transition-colors"
                      >
                        <td className="py-3.5 px-2">
                          <div className="flex items-center gap-3">
                            <div className="flex h-8 w-8 items-center justify-center bg-[#EFECE6] border border-[#D8D2C8] text-[#1C1917] font-mono text-xs font-medium shrink-0">
                              {item.name.charAt(0)}
                            </div>
                            <div>
                              <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-xl leading-tight text-[#1C1917]">
                                {item.name}
                              </p>
                              <p className="text-[11px] text-[#78716C] font-mono tabular-nums">
                                ₹{item.pricePerUnit.toFixed(2)} per {item.unit}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-2">
                          <span className="inline-block px-2 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                            {item.category}
                          </span>
                        </td>

                        <td className="py-3.5 px-2 font-mono tabular-nums">
                          <span className="text-base font-medium text-[#1C1917]">
                            {item.currentStock}
                          </span>{' '}
                          <span className="text-xs text-[#78716C]">{item.unit}</span>
                        </td>

                        <td className="py-3.5 px-2">
                          {isOut ? (
                            <Badge variant="danger" size="sm" dot>
                              Out of Stock
                            </Badge>
                          ) : isLow ? (
                            <Badge variant="warning" size="sm" dot>
                              Low Stock
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm" dot>
                              In Stock
                            </Badge>
                          )}
                        </td>

                        <td className="py-3.5 px-2 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {confirmDeleteId === item.id ? (
                              <>
                                <button
                                  type="button"
                                  disabled={deletingId === item.id}
                                  onClick={() => handleConfirmDelete(item.id)}
                                  className="h-8 px-2.5 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] flex items-center gap-1 font-mono text-[10px] uppercase cursor-pointer disabled:opacity-50"
                                  title="Confirm delete product"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  {deletingId === item.id ? '…' : 'Delete'}
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === item.id}
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer"
                                  title="Cancel delete"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onAdjustStock?.(item.id, -1)}
                                  className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center font-mono text-sm cursor-pointer transition-colors"
                                  title="Decrease quantity by 1"
                                >
                                  −
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onAdjustStock?.(item.id, 1)}
                                  className="h-8 w-8 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] flex items-center justify-center font-mono text-sm cursor-pointer transition-colors"
                                  title="Increase quantity by 1"
                                >
                                  +
                                </button>
                                {onEditProduct && (
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer transition-colors"
                                    title={`Edit ${item.name}`}
                                    aria-label={`Edit ${item.name}`}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                )}
                                {onDeleteProduct && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(item.id)}
                                    className="h-8 w-8 border border-[#D8D2C8] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center cursor-pointer transition-colors"
                                    title={`Delete ${item.name}`}
                                    aria-label={`Delete ${item.name}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      {/* Add Product Modal — Matte Parchment Card */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            style={{ backgroundColor: 'rgba(28, 25, 23, 0.28)' }}
            className="fixed inset-0"
            onClick={() => setIsAddModalOpen(false)}
          />
          <div
            style={{ boxShadow: '8px 8px 0px #DFD9CE' }}
            className="relative z-10 w-full max-w-md bg-[#EFECE6] border border-[#1C1917] p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#D8D2C8] pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                  New Entry
                </p>
                <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917] leading-tight">
                  Add New Product
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close modal"
                className="h-8 w-8 rounded-full bg-[#FAF8F5] border border-[#D8D2C8] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4">
              {formError && (
                <div className="border border-[#C84B31] bg-[#FAF8F5] px-3 py-2 text-xs text-[#C84B31]">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Green Cardamom, Almonds"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Category
                  </label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#D8D2C8] text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917] bg-[#FAF8F5]"
                  >
                    <option value="Grains & Staples">Grains &amp; Staples</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Snacks & Bakery">Snacks &amp; Bakery</option>
                    <option value="Oils & Ghee">Oils &amp; Ghee</option>
                    <option value="Pulses">Pulses</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="Household">Household</option>
                    <option value="Spices & Condiments">Spices &amp; Condiments</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Unit
                  </label>
                  <select
                    value={newProductUnit}
                    onChange={(e) => setNewProductUnit(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#D8D2C8] text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917] bg-[#FAF8F5]"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="packets">packets</option>
                    <option value="liters">liters</option>
                    <option value="ml">ml</option>
                    <option value="jars">jars</option>
                    <option value="bottles">bottles</option>
                    <option value="boxes">boxes</option>
                    <option value="pieces">pieces</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Initial Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newProductStock}
                    onChange={(e) => setNewProductStock(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Price per Unit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#D8D2C8] flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={isSubmitting}
                  onClick={() => {
                    setFormError(null);
                    setIsAddModalOpen(false);
                  }}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs md:text-sm font-medium border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
                >
                  {isSubmitting ? 'Saving…' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Product Modal — Matte Parchment Card */}
      {editingProduct && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            style={{ backgroundColor: 'rgba(28, 25, 23, 0.28)' }}
            className="fixed inset-0"
            onClick={() => !isSavingEdit && setEditingProduct(null)}
          />
          <div
            style={{ boxShadow: '6px 6px 0px #DFD9CE' }}
            className="relative w-full max-w-md bg-[#EFECE6] border border-[#1C1917] p-6 z-10"
          >
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#D8D2C8]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#78716C]">
                  Edit Catalog Card
                </p>
                <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917] leading-none mt-0.5">
                  Edit Product
                </h3>
              </div>
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={() => setEditingProduct(null)}
                aria-label="Close edit modal"
                className="h-8 w-8 rounded-full bg-[#FAF8F5] border border-[#D8D2C8] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              {editError && (
                <div className="border border-[#C84B31] bg-[#FAF8F5] px-3 py-2 text-xs text-[#C84B31]">
                  {editError}
                </div>
              )}

              <div>
                <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Category
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#D8D2C8] text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917] bg-[#FAF8F5]"
                  >
                    <option value="Grains & Staples">Grains &amp; Staples</option>
                    <option value="Dairy">Dairy</option>
                    <option value="Beverages">Beverages</option>
                    <option value="Snacks & Bakery">Snacks &amp; Bakery</option>
                    <option value="Oils & Ghee">Oils &amp; Ghee</option>
                    <option value="Pulses">Pulses</option>
                    <option value="Personal Care">Personal Care</option>
                    <option value="Household">Household</option>
                    <option value="Spices & Condiments">Spices &amp; Condiments</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Unit
                  </label>
                  <select
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="w-full px-2.5 py-2 border border-[#D8D2C8] text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917] bg-[#FAF8F5]"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="packets">packets</option>
                    <option value="liters">liters</option>
                    <option value="ml">ml</option>
                    <option value="jars">jars</option>
                    <option value="bottles">bottles</option>
                    <option value="boxes">boxes</option>
                    <option value="pieces">pieces</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editStock}
                    onChange={(e) => setEditStock(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-[0.08em] text-[#78716C] mb-1">
                    Price per Unit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-sm font-mono tabular-nums text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#D8D2C8] flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={isSavingEdit}
                  onClick={() => setEditingProduct(null)}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="px-4 py-2 text-xs md:text-sm font-medium border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] hover:opacity-90 disabled:opacity-50 cursor-pointer transition-opacity"
                >
                  {isSavingEdit ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductsView;
