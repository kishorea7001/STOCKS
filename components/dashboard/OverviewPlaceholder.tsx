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
import { SpotlightCard } from '../reactbits/SpotlightCard';
import { AnimatedList, AnimatedListItem } from '../reactbits/AnimatedList';
import { ShinyText } from '../reactbits/ShinyText';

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
            icon={<Box className="h-5 w-5 text-[#ff6b1a]" />}
          />

          <StatCard
            title="Low Stock Alerts"
            number={lowStockCount}
            variant="green"
            icon={<AlertTriangle className="h-5 w-5 text-[#ff8a3d]" />}
          />

          <StatCard
            number={totalStockSum}
            linkText="View Details →"
            onLinkClick={onViewDetails}
            variant="purple"
            icon={<Package className="h-5 w-5 text-white" />}
          />
        </div>
      </section>

      {/* 2. Quick Actions Card */}
      <section aria-label="Quick Actions">
        <Card
          title="Quick Actions"
          icon={<Zap className="h-5 w-5 text-[#ff6b1a]" />}
          action={
            <button
              type="button"
              onClick={onViewDetails}
              className="inline-flex items-center gap-1 text-xs md:text-sm font-semibold text-[#ff8a3d] hover:text-white cursor-pointer transition-colors"
            >
              <span>See All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          }
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 md:gap-4">
            <QuickActionTile
              label={loadingReset ? 'Resetting...' : 'Reset Demo'}
              variant="blue"
              onClick={onResetDemo}
              disabled={loadingReset}
              icon={
                <RotateCcw
                  className={`h-7 w-7 stroke-[2] ${
                    loadingReset ? 'animate-spin' : ''
                  }`}
                />
              }
            />

            <QuickActionTile
              label={loadingRefresh ? 'Refreshing...' : 'Refresh'}
              variant="green"
              onClick={onRefresh}
              disabled={loadingRefresh}
              icon={
                <RefreshCw
                  className={`h-7 w-7 stroke-[2] ${
                    loadingRefresh ? 'animate-spin' : ''
                  }`}
                />
              }
            />

            <QuickActionTile
              label="Settings"
              variant="purple"
              onClick={onOpenSettings}
              icon={<Settings className="h-7 w-7 stroke-[2]" />}
            />

            <QuickActionTile
              label={isListening ? 'Listening...' : 'Voice Command'}
              variant="blue"
              onClick={onVoiceCommand || onMicClick}
              icon={
                <Mic
                  className={`h-7 w-7 stroke-[2] ${
                    isListening ? 'animate-bounce text-[#ff6b1a]' : ''
                  }`}
                />
              }
            />
          </div>
        </Card>
      </section>

      {/* 3. Large Prominent Voice Interaction Card */}
      <VoiceInteractionCard
        isListening={isListening}
        liveTranscript={liveTranscript}
        speechFeedback={speechFeedback}
        speechError={speechError}
        onMicClick={onMicClick}
        onSelectExample={onSelectExample}
        onManualSubmit={onManualSubmit}
      />

      {/* 4. Bento Analytics Row: Smooth Line Chart + Live Activity Feed */}
      <section aria-label="Analytics and Activity" className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-5 items-stretch">
        <div className="lg:col-span-7">
          <DashboardOverviewCard className="h-full" />
        </div>

        <SpotlightCard
          spotlightColor="rgba(255, 107, 26, 0.16)"
          className="lg:col-span-5 border border-white/10 bg-[#111111] p-6 md:p-7 transition-colors duration-200"
        >
          <div className="flex items-center justify-between pb-4 border-b border-white/[0.06] mb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center bg-[#ff6b1a]/15 border border-[#ff6b1a]/30 text-[#ff6b1a]">
                <Activity className="h-5 w-5" />
              </div>
              <h3 className="text-base md:text-lg font-bold text-white tracking-tight">
                Live Activity
              </h3>
            </div>
            <span className="inline-flex items-center gap-1.5 border border-[#ff6b1a]/35 bg-[#ff6b1a]/10 px-2.5 py-1 text-[11px] font-mono font-bold text-[#ff8a3d]">
              <ShinyText text="LIVE FEED" speed={3.8} />
            </span>
          </div>
          <AnimatedList items={activityFeed} />
        </SpotlightCard>
      </section>
    </div>
  );
}

export default OverviewPlaceholder;
