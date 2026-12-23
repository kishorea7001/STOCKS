'use client';

import React from 'react';
import Link from 'next/link';
import {
  Home,
  Box,
  Gift,
  Bell,
  Settings,
  Info,
  Mic,
  ArrowUpRight,
  LogOut,
  Layers,
  Bot,
} from 'lucide-react';

export type NavItemKey =
  | 'home'
  | 'products'
  | 'leftover'
  | 'alerts'
  | 'settings'
  | 'about';

export interface NavItem {
  key: NavItemKey;
  label: string;
  icon: React.ReactNode;
  badge?: number | string;
}

export interface SidebarProps {
  activeItem?: NavItemKey;
  onSelectItem?: (key: NavItemKey) => void;
  alertsCount?: number;
  isListening?: boolean;
  onOpenVoice?: () => void;
  onOpenAgent?: () => void;
  userEmail?: string;
  onSignOut?: () => void;
  className?: string;
}

export function Sidebar({
  activeItem = 'home',
  onSelectItem,
  alertsCount,
  isListening = false,
  onOpenVoice,
  onOpenAgent,
  userEmail,
  onSignOut,
  className = '',
}: SidebarProps) {
  const navItems: NavItem[] = [
    {
      key: 'home',
      label: 'Overview',
      icon: <Home className="h-[16px] w-[16px] stroke-[1.75]" />,
    },
    {
      key: 'products',
      label: 'Products',
      icon: <Box className="h-[16px] w-[16px] stroke-[1.75]" />,
    },
    {
      key: 'leftover',
      label: 'Leftover Stock',
      icon: <Gift className="h-[16px] w-[16px] stroke-[1.75]" />,
    },
    {
      key: 'alerts',
      label: 'Low Stock Alerts',
      icon: <Bell className="h-[16px] w-[16px] stroke-[1.75]" />,
      badge: typeof alertsCount === 'number' ? alertsCount : 0,
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: <Settings className="h-[16px] w-[16px] stroke-[1.75]" />,
    },
    {
      key: 'about',
      label: 'About',
      icon: <Info className="h-[16px] w-[16px] stroke-[1.75]" />,
    },
  ];

  return (
    <aside
      className={`w-[232px] shrink-0 bg-[#FAF8F5] border-r border-[#E2DDD5] flex flex-col justify-between h-full select-none z-20 ${className}`}
    >
      {/* Top Branding & Navigation */}
      <div className="pt-6 pb-2 px-3.5 flex flex-col items-start">
        <Link
          href="/tactile"
          title="Open 3D Tactile Index Stack"
          className="w-full flex flex-col items-start text-left group pb-5 border-b border-[#E2DDD5]"
        >
          <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.14em] text-[#78716C]">
            Editorial Ledger
          </span>
          <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl text-[#1C1917] leading-[1.02] tracking-[-0.02em] mt-1">
            TalkStock
          </h1>
          <p className="text-[11px] text-[#78716C] leading-snug mt-1">
            Voice &amp; index-card inventory
          </p>
        </Link>

        {/* Navigation Items */}
        <nav className="mt-4 w-full space-y-1" aria-label="Sidebar Navigation">
          {navItems.map((item) => {
            const isActive = activeItem === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectItem?.(item.key)}
                className={`group w-full flex items-center justify-between px-3 py-2 text-xs transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917] font-medium'
                    : 'bg-transparent border-transparent text-[#78716C] hover:text-[#1C1917] hover:bg-[#F3F0EA] hover:border-[#E2DDD5] font-medium'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`shrink-0 ${
                      isActive ? 'text-[#FAF8F5]' : 'text-[#78716C] group-hover:text-[#1C1917]'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="tracking-tight truncate">{item.label}</span>
                </div>

                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={`flex h-4 min-w-4 px-1 items-center justify-center text-[10px] font-mono tabular-nums font-medium shrink-0 ${
                      isActive
                        ? 'bg-[#FAF8F5] text-[#C84B31]'
                        : 'bg-[#C84B31] text-[#FAF8F5]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* AI Stock Agent & 3D Tactile Card Stack */}
        {onOpenAgent && (
          <button
            type="button"
            onClick={onOpenAgent}
            className="mt-4 w-full flex items-center justify-between px-3 py-2 border border-[#1C1917] bg-[#1C1917] hover:bg-[#322d2a] text-xs font-medium text-[#FAF8F5] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Bot className="h-3.5 w-3.5" />
              <span>AI Stock Agent</span>
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#EFECE6]" />
          </button>
        )}

        <Link
          href="/tactile"
          className="mt-2 w-full flex items-center justify-between px-3 py-2 border border-[#D8D2C8] bg-[#EFECE6] hover:border-[#1C1917] text-xs font-medium text-[#1C1917] transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Layers className="h-3.5 w-3.5" />
            <span>3D Card Stack</span>
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#78716C]" />
        </Link>
      </div>

      {/* Bottom Area: Voice Status Card & Account */}
      <div className="p-3.5 space-y-2 border-t border-[#E2DDD5] bg-[#FAF8F5]">
        <div
          onClick={onOpenVoice}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenVoice?.();
            }
          }}
          aria-label="Open Voice Assistant"
          className={`border p-3 flex flex-col items-center text-center transition-colors cursor-pointer ${
            isListening
              ? 'border-[#1C1917] bg-[#EFECE6]'
              : 'border-[#E2DDD5] bg-[#F3F0EA] hover:border-[#1C1917]'
          }`}
        >
          <div
            className={`flex h-9 w-9 items-center justify-center mb-1.5 border ${
              isListening
                ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                : 'bg-[#FAF8F5] text-[#1C1917] border-[#D8D2C8]'
            }`}
          >
            <Mic className="h-4 w-4 stroke-[1.75]" />
          </div>

          <p className="text-xs font-medium text-[#1C1917]">
            {isListening ? 'Listening…' : 'Voice Ready'}
          </p>
          <p className="text-[11px] text-[#78716C] mt-0.5">
            {isListening ? 'Speak now' : 'Tap to speak'}
          </p>
        </div>

        <Link
          href="/overview"
          className="w-full flex items-center justify-between px-3 py-1.5 border border-[#E2DDD5] bg-[#FAF8F5] hover:border-[#1C1917] text-[11px] font-medium text-[#78716C] hover:text-[#1C1917] transition-colors"
        >
          <span>Legacy Overview</span>
          <ArrowUpRight className="h-3 w-3" />
        </Link>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-between px-3 py-1.5 border border-[#E2DDD5] bg-[#FAF8F5] hover:border-[#1C1917] text-[11px] font-medium text-[#78716C] hover:text-[#1C1917] transition-colors cursor-pointer"
            title={userEmail ? `Signed in as ${userEmail}` : 'Sign out'}
          >
            <span className="truncate font-mono tabular-nums">{userEmail || 'Sign Out'}</span>
            <LogOut className="h-3 w-3 shrink-0 ml-2" />
          </button>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
