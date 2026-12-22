'use client';

import React from 'react';
import {
  Box,
  AlertTriangle,
  Package,
  Zap,
  RotateCcw,
  RefreshCw,
  Settings,
  Mic,
  ArrowRight,
  Activity,
} from 'lucide-react';
import { StatCard } from '../ui/StatCard';
import { Card } from '../ui/Card';
import { QuickActionTile } from '../ui/QuickActionTile';
import { VoiceInteractionCard } from './VoiceInteractionCard';
import { DashboardOverviewCard } from './DashboardOverviewCard';
import { AnimatedList, AnimatedListItem } from '../reactbits/AnimatedList';

export interface OverviewPlaceholderProps {
  totalProductsCount?: number;
  lowStockCount?: number;
  totalStockSum?: number;
  activityFeed?: AnimatedListItem[];
  onResetDemo?: () => void;
  onRefresh?: () => void;
  onOpenSettings?: () => void;
  onVoiceCommand?: () => void;
  onViewDetails?: () => void;
  isListening?: boolean;
  liveTranscript?: string;
  speechFeedback?: string | null;
  speechError?: string | null;
  onMicClick?: () => void;
  onSelectExample?: (cmd: string) => void;
  onManualSubmit?: (cmd: string) => void;
  loadingReset?: boolean;
  loadingRefresh?: boolean;
}

export function OverviewPlaceholder({
  totalProductsCount = 10,
  lowStockCount = 2,
  totalStockSum = 401,
  activityFeed = [
    { id: 'init-1', title: 'Basmati Rice stock verified', meta: '50 kg', tone: 'success' },
    { id: 'init-2', title: 'Low Stock: Toned Milk Packets', meta: '20 pkts', tone: 'alert' },
    { id: 'init-3', title: 'Low Stock: Premium Tea Powder', meta: '15.5 kg', tone: 'alert' },
  ],
  onResetDemo,
  onRefresh,
  onOpenSettings,
  onVoiceCommand,
  onViewDetails,
  isListening = false,
  liveTranscript = '',
  speechFeedback = null,
  speechError = null,
  onMicClick,
  onSelectExample,
  onManualSubmit,
  loadingReset = false,
  loadingRefresh = false,
}: OverviewPlaceholderProps) {
  return (
    <div className="space-y-6 md:space-y-7">
      {/* 1. Statistics Cards Row */}
      <section aria-label="Key Statistics">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 items-stretch">
          <StatCard
            title="Total Products"
            number={totalProductsCount}
            variant="blue"
            icon={<Box className="h-5 w-5 stroke-[1.75]" />}
          />

          <StatCard
            title="Low Stock Alerts"
            number={lowStockCount}
            variant="green"
            icon={<AlertTriangle className="h-5 w-5 stroke-[1.75]" />}
          />

          <StatCard
            number={totalStockSum}
            linkText="View Details →"
            onLinkClick={onViewDetails}
            variant="purple"
            icon={<Package className="h-5 w-5 stroke-[1.75]" />}
          />
        </div>
      </section>

      {/* 2. Quick Actions Card */}
      <section aria-label="Quick Actions">
        <Card
          title="Quick Actions"
          icon={<Zap className="h-4 w-4 stroke-[1.75]" />}
          action={
            <button
              type="button"
              onClick={onViewDetails}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1C1917] hover:opacity-70 cursor-pointer transition-opacity"
            >
              <span>See All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4">
            <QuickActionTile
              label={loadingReset ? 'Resetting…' : 'Reset Demo'}
              onClick={onResetDemo}
              disabled={loadingReset}
              icon={
                <RotateCcw
                  className={`h-6 w-6 stroke-[1.75] ${loadingReset ? 'animate-spin' : ''}`}
                />
              }
            />

            <QuickActionTile
              label={loadingRefresh ? 'Refreshing…' : 'Refresh'}
              onClick={onRefresh}
              disabled={loadingRefresh}
              icon={
                <RefreshCw
                  className={`h-6 w-6 stroke-[1.75] ${loadingRefresh ? 'animate-spin' : ''}`}
                />
              }
            />

            <QuickActionTile
              label="Settings"
              onClick={onOpenSettings}
              icon={<Settings className="h-6 w-6 stroke-[1.75]" />}
            />

            <QuickActionTile
              label={isListening ? 'Listening…' : 'Voice Command'}
              onClick={onVoiceCommand || onMicClick}
              icon={
                <Mic
                  className={`h-6 w-6 stroke-[1.75] ${isListening ? 'text-[#C84B31]' : ''}`}
                />
              }
            />
          </div>
        </Card>
      </section>

      {/* 3. Voice Interaction Card */}
      <VoiceInteractionCard
        isListening={isListening}
        liveTranscript={liveTranscript}
        speechFeedback={speechFeedback}
        speechError={speechError}
        onMicClick={onMicClick}
        onSelectExample={onSelectExample}
        onManualSubmit={onManualSubmit}
      />

      {/* 4. Editorial Analytics Row: Matte Line Chart + Live Activity Ledger */}
      <section
        aria-label="Analytics and Activity"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-stretch"
      >
        <div className="lg:col-span-7">
          <DashboardOverviewCard className="h-full" />
        </div>

        <div
          style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
          className="lg:col-span-5 border border-[#D8D2C8] bg-[#FAF8F5] p-5 md:p-7 flex flex-col"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#E2DDD5] mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center bg-[#F3F0EA] border border-[#E2DDD5] text-[#1C1917]">
                <Activity className="h-4 w-4 stroke-[1.75]" />
              </div>
              <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl leading-tight text-[#1C1917]">
                Live Activity
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 border border-[#E2DDD5] bg-[#F3F0EA] px-2 py-0.5 text-[10px] font-mono tabular-nums uppercase tracking-[0.08em] text-[#78716C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1C1917]" aria-hidden="true" />
              Feed
            </span>
          </div>
          <AnimatedList items={activityFeed} />
        </div>
      </section>
    </div>
  );
}

export default OverviewPlaceholder;
