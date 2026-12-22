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
      <div
        style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
        className="border border-[#D8D2C8] bg-[#EFECE6] p-5 sm:p-6 flex items-center justify-between flex-wrap gap-4"
      >
        <div className="flex items-center gap-3.5">
          <div
            className={`flex h-11 w-11 items-center justify-center border ${
              lowStockItems.length > 0
                ? 'border-[#C84B31] bg-[#FAF8F5] text-[#C84B31]'
                : 'border-[#D8D2C8] bg-[#FAF8F5] text-[#1C1917]'
            }`}
          >
            <AlertTriangle className="h-5 w-5 stroke-[1.75]" />
          </div>
          <div>
            <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl sm:text-3xl text-[#1C1917] leading-tight">
              {lowStockItems.length === 0
                ? 'All Stock Levels Normal'
                : `${lowStockItems.length} Products Need Replenishment`}
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              {lowStockItems.length === 0
                ? 'All items exceed the minimum threshold of 20 units.'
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
            <Badge variant="warning" size="md" dot>
              Action Required
            </Badge>
          ) : (
            <Badge variant="success" size="md" dot>
              Healthy
            </Badge>
          )}
        </div>
      </div>

      {/* Alert Items List */}
      <Card
        title="Active Stock Alerts"
        subtitle="Replenish depleted inventory before items run out"
        icon={<Bell className="h-4 w-4 stroke-[1.75]" />}
      >
        {lowStockItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <CheckCircle2 className="h-10 w-10 text-[#1C1917] stroke-[1.5] mb-3" />
            <h4 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917]">
              All Stock Levels Healthy
            </h4>
            <p className="text-xs text-[#78716C] max-w-sm mt-1">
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
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-[#E2DDD5] bg-[#F3F0EA] hover:border-[#1C1917] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 min-w-10 px-2 border border-[#C84B31] bg-[#FAF8F5] text-[#C84B31] flex items-center justify-center font-mono tabular-nums font-medium text-sm">
                      {item.currentStock}
                    </div>

                    <div>
                      <h4 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-xl leading-tight text-[#1C1917]">
                        {item.name}
                      </h4>
                      <p className="text-xs text-[#78716C]">
                        {item.category} · Unit: {item.unit}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 self-end sm:self-center">
                    <Badge variant={isOut ? 'danger' : 'warning'} size="sm" dot>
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
