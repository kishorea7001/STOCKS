'use client';

import React from 'react';
import { Bell, AlertTriangle, CheckCircle2, Plus } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ProductItem } from './ProductsView';

export interface AlertsViewProps {
  products: ProductItem[];
  onRestockItem?: (productId: string, amount: number) => void;
  onRestockAll?: () => void;
  className?: string;
}

export function AlertsView({
  products = [],
  onRestockItem,
  onRestockAll,
  className = '',
}: AlertsViewProps) {
  const safeProducts = Array.isArray(products) ? products : [];
  const lowStockItems = safeProducts.filter((p) => p.currentStock <= 20);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Alert Summary Banner */}
      <div className="border border-white/15 bg-gradient-to-r from-[#141414] via-[#1a100c] to-[#261207] p-6 flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 items-center justify-center bg-[#ff6b1a] text-black">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              {lowStockItems.length === 0
                ? 'All Stock Levels Normal'
                : `${lowStockItems.length} Products Need Replenishment`}
            </h3>
            <p className="text-xs md:text-sm text-neutral-400 mt-0.5">
              {lowStockItems.length === 0
                ? 'All products are above the minimum threshold of 20 units. Sidebar alert badge cleared.'
                : 'Items at or below minimum threshold of 20 units.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {lowStockItems.length > 0 && onRestockAll && (
            <Button
              variant="primary"
              size="sm"
              onClick={onRestockAll}
              icon={<CheckCircle2 className="h-4 w-4" />}
            >
              Restock All ({lowStockItems.length})
            </Button>
          )}

          {lowStockItems.length > 0 ? (
            <Badge variant="warning" size="md" dot pulse>
              Action Required
            </Badge>
          ) : (
            <Badge variant="success" size="md">
              Healthy
            </Badge>
          )}
        </div>
      </div>

      {/* Alert Items List */}
      <Card
        title="Active Stock Alerts"
        subtitle="Replenish depleted inventory before items run out"
        icon={<Bell className="h-5 w-5 text-[#ff6b1a]" />}
      >
        {lowStockItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mb-3" />
            <h4 className="text-base font-bold text-white">
              All Stock Levels Healthy!
            </h4>
            <p className="text-xs text-neutral-400 max-w-sm mt-1">
              No items currently require urgent replenishment.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lowStockItems.map((item) => {
              const isOut = item.currentStock <= 0;

              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 border border-white/10 bg-[#141414] hover:border-[#ff6b1a]/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`h-10 w-10 flex items-center justify-center font-mono font-bold text-sm ${
                        isOut
                          ? 'bg-rose-500 text-white'
                          : 'bg-[#ff6b1a] text-black'
                      }`}
                    >
                      {item.currentStock}
                    </div>

                    <div>
                      <h4 className="text-sm font-bold text-white">
                        {item.name}
                      </h4>
                      <p className="text-xs text-neutral-400">
                        Category: {item.category} • Unit: {item.unit}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <Badge variant={isOut ? 'danger' : 'warning'} size="sm">
                      {isOut ? 'Depleted' : 'Low Stock'}
                    </Badge>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onRestockItem?.(item.id, 20)}
                      icon={<Plus className="h-3.5 w-3.5" />}
                    >
                      Restock +20
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

export default AlertsView;
