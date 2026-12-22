'use client';

import React from 'react';
import { Gift, ArrowRight, FileText } from 'lucide-react';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { ProductItem } from './ProductsView';

export interface LeftoverStockViewProps {
  products: ProductItem[];
  onGoToProducts?: () => void;
  onOpenInvoice?: () => void;
  className?: string;
}

export function LeftoverStockView({
  products = [],
  onGoToProducts,
  onOpenInvoice,
  className = '',
}: LeftoverStockViewProps) {
  const safeProducts = Array.isArray(products) ? products : [];
  const totalLeftoverUnits = safeProducts.reduce((acc, p) => acc + (p.currentStock || 0), 0);
  const totalValuation = safeProducts.reduce(
    (acc, p) => acc + (p.currentStock || 0) * (p.pricePerUnit || 0),
    0
  );

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Top Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="border border-[#D8D2C8] bg-[#FAF8F5] p-5 sm:p-6"
        >
          <p className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
            Total Leftover Inventory
          </p>
          <p className="text-3xl md:text-4xl font-medium font-mono tabular-nums text-[#1C1917] mt-2">
            {totalLeftoverUnits.toFixed(1)}{' '}
            <span className="text-sm font-normal text-[#78716C]">units</span>
          </p>
          <p className="text-xs text-[#78716C] mt-1">
            Across {safeProducts.length} catalog items
          </p>
        </div>

        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="border border-[#D8D2C8] bg-[#FAF8F5] p-5 sm:p-6"
        >
          <p className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
            Estimated Inventory Value
          </p>
          <p className="text-3xl md:text-4xl font-medium font-mono tabular-nums text-[#1C1917] mt-2">
            ₹{totalValuation.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-[#78716C] mt-1">
            Current end-of-day stock valuation
          </p>
        </div>
      </div>

      {/* Detailed Leftover Breakdown */}
      <Card
        title="Leftover Inventory Breakdown"
        subtitle="End-of-day remaining quantities ready for morning reconciliation"
        icon={<Gift className="h-4 w-4 stroke-[1.75]" />}
        action={
          (onGoToProducts || onOpenInvoice) && (
            <div className="flex flex-wrap items-center gap-3">
              {onOpenInvoice && (
                <button
                  type="button"
                  onClick={onOpenInvoice}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#D8D2C8] bg-[#FAF8F5] hover:border-[#1C1917] text-xs font-medium text-[#1C1917] cursor-pointer transition-colors"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Invoice / Waybill</span>
                </button>
              )}
              {onGoToProducts && (
                <button
                  type="button"
                  onClick={onGoToProducts}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] hover:opacity-70 cursor-pointer transition-opacity"
                >
                  <span>Manage Products</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {safeProducts.map((item) => {
            const isLow = item.currentStock <= 20;
            return (
              <div
                key={item.id}
                className="p-4 border border-[#E2DDD5] bg-[#F3F0EA] hover:border-[#1C1917] transition-colors flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl leading-tight text-[#1C1917]">
                      {item.name}
                    </h4>
                    <p className="text-[11px] text-[#78716C] mt-0.5">{item.category}</p>
                  </div>
                  <Badge variant="neutral" size="sm">
                    {item.unit}
                  </Badge>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2DDD5] flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                      Remaining
                    </span>
                    <p
                      className={`text-lg font-medium font-mono tabular-nums ${
                        isLow ? 'text-[#C84B31]' : 'text-[#1C1917]'
                      }`}
                    >
                      {item.currentStock}{' '}
                      <span className="text-xs text-[#78716C]">{item.unit}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-[0.06em] text-[#78716C]">
                      Valuation
                    </span>
                    <p className="text-xs font-mono tabular-nums font-medium text-[#1C1917]">
                      ₹{(item.currentStock * item.pricePerUnit).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export default LeftoverStockView;
