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
  Check,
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
  onDeleteProduct?: (productId: string) => Promise<void> | void;
  className?: string;
}

export function ProductsView({
  products = defaultExampleProducts,
  loading = false,
  onRefresh,
  onAdjustStock,
  onAddProduct,
  onDeleteProduct,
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

  return (
    <div className={`space-y-6 md:space-y-7 ${className}`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a] mb-1.5">
            <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
            <span>SKU Catalog</span>
          </div>
          <h2 className="text-2xl sm:text-3xl md:text-[32px] font-bold text-white tracking-tight leading-tight">
            Products
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 font-normal mt-1.5">
            Manage your inventory and product quantities.
          </p>
        </div>

        <Button
          variant="primary"
          size="lg"
          onClick={() => {
            setFormError(null);
            setIsAddModalOpen(true);
          }}
          icon={<Plus className="h-4 w-4" />}
          className="px-5 py-2.5 font-semibold text-xs sm:text-sm self-start sm:self-center cursor-pointer"
        >
          Add Product
        </Button>
      </div>

      {/* Overview Metric Cards Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="border border-white/10 bg-[#111111] p-5 hover:border-[#ff6b1a]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-400">Total Products</span>
            <Boxes className="h-4 w-4 text-[#ff6b1a]" />
          </div>
          <p className="text-2xl md:text-3xl font-extrabold font-mono text-white mt-2">
            {safeProducts.length}
          </p>
        </div>

        <div className="border border-white/10 bg-[#111111] p-5 hover:border-[#ff6b1a]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-400">In Stock</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-2xl md:text-3xl font-extrabold font-mono text-white mt-2">
            {inStockCount}
          </p>
        </div>

        <div className="border border-white/10 bg-[#111111] p-5 hover:border-[#ff6b1a]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-400">Low Stock</span>
            <AlertTriangle className="h-4 w-4 text-[#ff8a3d]" />
          </div>
          <p className="text-2xl md:text-3xl font-extrabold font-mono text-white mt-2">
            {lowStockCount}
          </p>
        </div>

        <div className="border border-white/10 bg-[#111111] p-5 hover:border-[#ff6b1a]/50 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-400">Out of Stock</span>
            <XCircle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="text-2xl md:text-3xl font-extrabold font-mono text-white mt-2">
            {outOfStockCount}
          </p>
        </div>
      </div>

      {/* Search & Category Filter Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <input
            type="text"
            placeholder="Search products by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-[#111111] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCat(cat)}
              className={`px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                selectedCat === cat
                  ? 'bg-white text-[#0a0a0a] border-white'
                  : 'bg-[#111111] text-neutral-400 border-white/15 hover:text-white hover:border-white/30'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Product Table */}
      <Card
        title="Products Inventory"
        subtitle={`Displaying ${filtered.length} of ${safeProducts.length} registered products`}
        icon={<Package className="h-5 w-5 text-[#ff6b1a]" />}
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
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <RotateCcw className="h-8 w-8 text-[#ff6b1a] animate-spin mb-3" />
            <p className="text-sm font-semibold text-neutral-300">Loading products...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Package className="h-10 w-10 text-neutral-600 mb-2" />
            <p className="text-sm font-semibold text-neutral-300">
              {safeProducts.length === 0 ? 'Your inventory is empty' : 'No products found'}
            </p>
            <p className="text-xs text-neutral-500 mt-1 mb-4">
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm select-none">
              <thead>
                <tr className="border-b border-white/10 text-xs font-mono font-semibold text-neutral-500 uppercase">
                  <th className="pb-3.5 px-3">Product Name</th>
                  <th className="pb-3.5 px-3">Category</th>
                  <th className="pb-3.5 px-3">Current Quantity</th>
                  <th className="pb-3.5 px-3">Stock Status</th>
                  <th className="pb-3.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filtered.map((item) => {
                  const isOut = item.currentStock <= 0;
                  const isLow = item.currentStock > 0 && item.currentStock <= 20;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-white/[0.03] transition-colors group"
                    >
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center bg-[#ff6b1a]/15 border border-[#ff6b1a]/30 text-[#ff8a3d] font-mono font-bold text-xs shrink-0">
                            {item.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-white leading-tight">
                              {item.name}
                            </p>
                            <p className="text-xs text-neutral-500 mt-0.5 font-mono">
                              ₹{item.pricePerUnit.toFixed(2)} per {item.unit}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-3 text-neutral-400 font-medium text-xs">
                        {item.category}
                      </td>

                      <td className="py-4 px-3 font-mono">
                        <span className="text-base font-extrabold text-white">
                          {item.currentStock}
                        </span>{' '}
                        <span className="text-xs font-semibold text-neutral-500">
                          {item.unit}
                        </span>
                      </td>

                      <td className="py-4 px-3">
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

                      <td className="py-4 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {confirmDeleteId === item.id ? (
                            <>
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => handleConfirmDelete(item.id)}
                                className="h-8 px-2.5 border border-rose-500/60 bg-rose-500/20 text-rose-300 hover:bg-rose-500 hover:text-white flex items-center gap-1 font-mono font-bold text-[11px] uppercase cursor-pointer active:scale-95 transition-all disabled:opacity-50"
                                title="Confirm delete product"
                              >
                                <Check className="h-3.5 w-3.5" />
                                {deletingId === item.id ? '...' : 'Delete'}
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 w-8 border border-white/15 bg-[#161616] text-neutral-400 hover:bg-white/10 hover:text-white flex items-center justify-center cursor-pointer active:scale-95 transition-all disabled:opacity-50"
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
                                className="h-8 w-8 border border-white/15 bg-[#161616] text-neutral-300 hover:bg-white/10 hover:text-white flex items-center justify-center font-mono font-bold text-xs cursor-pointer active:scale-95 transition-all"
                                title="Decrease quantity by 1"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustStock?.(item.id, 1)}
                                className="h-8 w-8 border border-[#ff6b1a]/40 bg-[#ff6b1a]/15 text-[#ff8a3d] hover:bg-[#ff6b1a] hover:text-black flex items-center justify-center font-mono font-bold text-xs cursor-pointer active:scale-95 transition-all"
                                title="Increase quantity by 1"
                              >
                                +
                              </button>
                              {onDeleteProduct && (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  className="h-8 w-8 border border-rose-500/25 bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white hover:border-rose-500 flex items-center justify-center cursor-pointer active:scale-95 transition-all ml-1"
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
        )}
      </Card>

      {/* Add Product Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-[#111111] border border-white/15 shadow-2xl p-6 md:p-7 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center bg-[#ff6b1a]/15 border border-[#ff6b1a]/30 text-[#ff6b1a]">
                  <Package className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-white">Add New Product</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="h-8 w-8 bg-[#181818] border border-white/15 text-neutral-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProduct} className="space-y-4">
              {formError && (
                <div className="border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Green Cardamom, Almonds"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-white/15 bg-[#0a0a0a] text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Category
                  </label>
                  <select
                    value={newProductCategory}
                    onChange={(e) => setNewProductCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-white/15 text-xs font-semibold text-neutral-200 focus:outline-none focus:border-[#ff6b1a] bg-[#0a0a0a]"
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
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Unit
                  </label>
                  <select
                    value={newProductUnit}
                    onChange={(e) => setNewProductUnit(e.target.value)}
                    className="w-full px-3 py-2 border border-white/15 text-xs font-semibold text-neutral-200 focus:outline-none focus:border-[#ff6b1a] bg-[#0a0a0a]"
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
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Initial Quantity
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newProductStock}
                    onChange={(e) => setNewProductStock(e.target.value)}
                    className="w-full px-3 py-2 border border-white/15 bg-[#0a0a0a] text-sm font-mono font-semibold text-white focus:outline-none focus:border-[#ff6b1a]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Price per Unit (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-white/15 bg-[#0a0a0a] text-sm font-mono font-semibold text-white focus:outline-none focus:border-[#ff6b1a]"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2.5">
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
                <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
                  {isSubmitting ? 'Saving...' : 'Create Product'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductsView;
