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
} from 'lucide-react';
import { PixelBrandMark } from '../landing/PixelIcons';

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
  userEmail,
  onSignOut,
  className = '',
}: SidebarProps) {
  const navItems: NavItem[] = [
    {
      key: 'home',
      label: 'Home',
      icon: <Home className="h-[17px] w-[17px]" />,
    },
    {
      key: 'products',
      label: 'Products',
      icon: <Box className="h-[17px] w-[17px]" />,
    },
    {
      key: 'leftover',
      label: 'Leftover Stock',
      icon: <Gift className="h-[17px] w-[17px]" />,
    },
    {
      key: 'alerts',
      label: 'Alerts',
      icon: <Bell className="h-[17px] w-[17px]" />,
      badge: typeof alertsCount === 'number' ? alertsCount : 2,
    },
    {
      key: 'settings',
      label: 'Settings',
      icon: <Settings className="h-[17px] w-[17px]" />,
    },
    {
      key: 'about',
      label: 'About',
      icon: <Info className="h-[17px] w-[17px]" />,
    },
  ];

  return (
    <aside
      className={`w-[228px] shrink-0 bg-[#0a0a0a] border-r border-white/10 flex flex-col justify-between h-full select-none z-20 ${className}`}
    >
      {/* Top Branding & Navigation */}
      <div className="pt-6 pb-2 px-3.5 flex flex-col items-center">
        <Link
          href="/"
          title="Back to TalkStock Landing Page"
          className="w-full flex flex-col items-center text-center group pb-5 border-b border-white/10"
        >
          <div className="flex h-11 w-11 items-center justify-center bg-[#121212] border border-white/15 group-hover:border-[#ff6b1a] transition-colors">
            <PixelBrandMark className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white leading-tight mt-2.5 group-hover:text-[#ff6b1a] transition-colors">
            TalkStock
          </h1>
          <p className="text-[11px] font-medium text-neutral-500 leading-tight mt-1 text-center">
            Smart Inventory,<br />
            Powered by Voice
          </p>
        </Link>

        {/* Navigation Items */}
        <nav
          className="mt-5 w-full space-y-1"
          aria-label="Sidebar Navigation"
        >
          {navItems.map((item) => {
            const isActive = activeItem === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectItem?.(item.key)}
                className={`group w-full flex items-center justify-between px-3 py-2.5 text-sm transition-colors cursor-pointer border ${
                  isActive
                    ? 'bg-white text-[#0a0a0a] border-white font-semibold'
                    : 'bg-transparent border-transparent text-neutral-400 hover:text-white hover:bg-white/[0.04] hover:border-white/10 font-medium'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#ff6b1a]'
                        : 'text-neutral-500 group-hover:text-[#ff6b1a]'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[13px] tracking-tight">
                    {item.label}
                  </span>
                </div>

                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={`flex h-5 min-w-5 px-1 items-center justify-center text-[10px] font-mono font-bold ${
                      isActive
                        ? 'bg-[#0a0a0a] text-[#ff6b1a]'
                        : 'bg-[#ff6b1a] text-black'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Area: Voice Status Card & Landing Link */}
      <div className="p-3.5 space-y-2.5 border-t border-white/10 bg-[#0a0a0a]">
        <div
          onClick={onOpenVoice}
          role="button"
          tabIndex={0}
          aria-label="Open Voice Assistant"
          className={`border p-3.5 flex flex-col items-center text-center transition-all cursor-pointer ${
            isListening
              ? 'border-[#ff6b1a] bg-[#ff6b1a]/10 ring-1 ring-[#ff6b1a]/40'
              : 'border-white/10 bg-[#111111] hover:border-[#ff6b1a]/60 hover:bg-[#141414]'
          }`}
        >
          <div
            className={`flex h-10 w-10 items-center justify-center mb-2 border transition-all ${
              isListening
                ? 'bg-[#ff6b1a] text-black border-[#ff6b1a] animate-pulse'
                : 'bg-[#181818] text-[#ff6b1a] border-white/15'
            }`}
          >
            <Mic className="h-5 w-5" />
          </div>

          <h3 className="text-xs font-bold text-white tracking-tight">
            {isListening ? 'Listening...' : 'Voice Ready'}
          </h3>
          <p className="text-[11px] text-neutral-500 font-medium mt-0.5">
            {isListening ? 'Speak now...' : 'Tap to speak...'}
          </p>

          {/* Warm Orange Audio Waveform */}
          <div
            className="mt-2.5 flex items-center justify-center gap-1 h-5 px-2"
            aria-hidden="true"
          >
            <span className={`w-1 bg-[#ff6b1a]/70 animate-pulse [animation-delay:0ms] ${isListening ? 'h-3.5 bg-[#ff6b1a]' : 'h-2'}`} />
            <span className={`w-1 bg-[#ff6b1a]/85 animate-pulse [animation-delay:150ms] ${isListening ? 'h-5 bg-[#ff6b1a]' : 'h-3.5'}`} />
            <span className={`w-1 bg-[#ff6b1a] animate-pulse [animation-delay:300ms] ${isListening ? 'h-6 bg-[#ff8a3d]' : 'h-5'}`} />
            <span className={`w-1 bg-[#ff6b1a]/85 animate-pulse [animation-delay:180ms] ${isListening ? 'h-5 bg-[#ff6b1a]' : 'h-3'}`} />
            <span className={`w-1 bg-[#ff6b1a] animate-pulse [animation-delay:420ms] ${isListening ? 'h-6 bg-[#ff8a3d]' : 'h-4'}`} />
            <span className={`w-1 bg-[#ff6b1a]/70 animate-pulse [animation-delay:90ms] ${isListening ? 'h-4 bg-[#ff6b1a]' : 'h-2.5'}`} />
            <span className={`w-1 bg-[#ff6b1a]/85 animate-pulse [animation-delay:260ms] ${isListening ? 'h-5 bg-[#ff6b1a]' : 'h-4'}`} />
          </div>
        </div>

        <Link
          href="/"
          className="w-full flex items-center justify-between px-3 py-2 border border-white/10 bg-[#111111] hover:border-[#ff6b1a]/60 text-xs font-semibold text-neutral-300 hover:text-white transition-colors"
        >
          <span>Landing Overview</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[#ff6b1a]" />
        </Link>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-between px-3 py-2 border border-white/10 bg-[#111111] hover:border-rose-500/50 text-xs font-semibold text-neutral-400 hover:text-rose-300 transition-colors cursor-pointer"
            title={userEmail ? `Signed in as ${userEmail}` : 'Sign out'}
          >
            <span className="truncate">{userEmail || 'Sign Out'}</span>
            <LogOut className="h-3.5 w-3.5 shrink-0 ml-2" />
          </button>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
