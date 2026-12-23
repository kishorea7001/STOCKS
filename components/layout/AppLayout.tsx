'use client';

import React, { useState } from 'react';
import { WindowBar } from './WindowBar';
import { Sidebar, NavItemKey } from './Sidebar';
import { X, Menu, Home, Box, Gift, Bell, Settings, Mic, Bot } from 'lucide-react';
import { Dock } from '../reactbits/Dock';

export interface AppLayoutProps {
  children: React.ReactNode;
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

export function AppLayout({
  children,
  activeItem = 'home',
  onSelectItem,
  alertsCount,
  isListening = false,
  onOpenVoice,
  onOpenAgent,
  userEmail,
  onSignOut,
  className = '',
}: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectItem = (key: NavItemKey) => {
    onSelectItem?.(key);
    setMobileMenuOpen(false);
  };

  return (
    <div
      className={`tactile-scope h-dvh w-full overflow-hidden flex flex-col bg-[#F3F0EA] font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] text-[#1C1917] ${className}`}
    >
      {/* Top Editorial Window Bar */}
      <WindowBar title="TalkStock" />

      {/* Mobile Top Header Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-[#FAF8F5] border-b border-[#E2DDD5] shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open sidebar navigation"
            className="flex h-9 w-9 items-center justify-center bg-[#F3F0EA] border border-[#E2DDD5] text-[#1C1917] hover:border-[#1C1917] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-[#1C1917]" aria-hidden="true" />
            <span className="font-[family-name:'Instrument_Serif',Georgia,serif] text-xl text-[#1C1917] leading-none">
              TalkStock
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onOpenAgent && (
            <button
              type="button"
              onClick={onOpenAgent}
              aria-label="Open AI Stock Agent"
              className="inline-flex items-center gap-1.5 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] px-2.5 py-1 text-[10px] font-mono tracking-[0.08em] uppercase cursor-pointer"
            >
              <Bot className="h-3.5 w-3.5" />
              <span>AI</span>
            </button>
          )}
          <div className="inline-flex items-center gap-1.5 border border-[#E2DDD5] bg-[#F3F0EA] px-2.5 py-1 text-[10px] font-mono tabular-nums tracking-[0.08em] uppercase text-[#78716C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1C1917]" />
            <span>LIVE</span>
          </div>
        </div>
      </div>

      {/* Main Desktop/Tablet Container */}
      <div className="flex-1 flex overflow-hidden bg-[#F3F0EA] relative">
        {/* Desktop Fixed Left Sidebar */}
        <div className="hidden md:flex shrink-0 h-full">
          <Sidebar
            activeItem={activeItem}
            onSelectItem={handleSelectItem}
            alertsCount={alertsCount}
            isListening={isListening}
            onOpenVoice={onOpenVoice}
            onOpenAgent={onOpenAgent}
            userEmail={userEmail}
            onSignOut={onSignOut}
          />
        </div>

        {/* Mobile Navigation Drawer & Light Matte Backdrop */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div
              style={{ backgroundColor: 'rgba(28, 25, 23, 0.28)' }}
              className="fixed inset-0"
              onClick={() => setMobileMenuOpen(false)}
            />

            <div className="relative flex w-[240px] flex-col bg-[#FAF8F5] z-10 border-r border-[#1C1917]">
              <div className="absolute top-3.5 right-3.5 z-20">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="flex h-8 w-8 items-center justify-center bg-[#F3F0EA] border border-[#E2DDD5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <Sidebar
                activeItem={activeItem}
                onSelectItem={handleSelectItem}
                alertsCount={alertsCount}
                isListening={isListening}
                onOpenVoice={onOpenVoice}
                onOpenAgent={() => {
                  setMobileMenuOpen(false);
                  onOpenAgent?.();
                }}
                userEmail={userEmail}
                onSignOut={onSignOut}
              />
            </div>
          </div>
        )}

        {/* Main Content Area — Matte Warm Stone Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#F3F0EA] relative">
          {/* Thin editorial rule band */}
          <div className="h-1.5 w-full border-b border-[#E2DDD5] bg-[#EFECE6]" aria-hidden="true" />

          {/* Inner Content Container */}
          <div className="relative z-10 max-w-7xl mx-auto p-4 sm:p-6 md:p-8 lg:p-10 pb-28">
            {children}
          </div>

          {/* Floating Matte Index Dock */}
          <div className="pointer-events-none sticky bottom-4 z-30 flex justify-center px-3 pb-2">
            <Dock
              items={[
                {
                  key: 'home',
                  label: 'Home',
                  icon: <Home className="h-4 w-4 sm:h-5 sm:w-5" />,
                  active: activeItem === 'home',
                  onClick: () => handleSelectItem('home'),
                },
                {
                  key: 'products',
                  label: 'Products',
                  icon: <Box className="h-4 w-4 sm:h-5 sm:w-5" />,
                  active: activeItem === 'products',
                  onClick: () => handleSelectItem('products'),
                },
                {
                  key: 'leftover',
                  label: 'Leftover Stock',
                  icon: <Gift className="h-4 w-4 sm:h-5 sm:w-5" />,
                  active: activeItem === 'leftover',
                  onClick: () => handleSelectItem('leftover'),
                },
                {
                  key: 'voice',
                  label: isListening ? 'Listening...' : 'Voice Mic',
                  icon: <Mic className="h-4 w-4 sm:h-5 sm:w-5" />,
                  active: isListening,
                  onClick: () => onOpenVoice?.(),
                },
                ...(onOpenAgent
                  ? [
                      {
                        key: 'agent',
                        label: 'AI Agent',
                        icon: <Bot className="h-4 w-4 sm:h-5 sm:w-5" />,
                        active: false,
                        onClick: () => onOpenAgent(),
                      },
                    ]
                  : []),
                {
                  key: 'alerts',
                  label: 'Alerts',
                  icon: <Bell className="h-4 w-4 sm:h-5 sm:w-5" />,
                  active: activeItem === 'alerts',
                  badge: alertsCount,
                  onClick: () => handleSelectItem('alerts'),
                },
                {
                  key: 'settings',
                  label: 'Settings',
                  icon: <Settings className="h-4 w-4 sm:h-5 sm:w-5" />,
                  active: activeItem === 'settings',
                  onClick: () => handleSelectItem('settings'),
                },
              ]}
            />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
