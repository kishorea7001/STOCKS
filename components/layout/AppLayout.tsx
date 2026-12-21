'use client';

import React, { useState } from 'react';
import { WindowBar } from './WindowBar';
import { Sidebar, NavItemKey } from './Sidebar';
import { X, Menu, Home, Box, Gift, Bell, Settings, Mic } from 'lucide-react';
import { Aurora } from '../reactbits/Aurora';
import { Dock } from '../reactbits/Dock';
import { PixelBrandMark } from '../landing/PixelIcons';

export interface AppLayoutProps {
  children: React.ReactNode;
  activeItem?: NavItemKey;
  onSelectItem?: (key: NavItemKey) => void;
  alertsCount?: number;
  isListening?: boolean;
  onOpenVoice?: () => void;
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
      className={`h-screen w-screen overflow-hidden flex flex-col bg-[#0a0a0a] font-sans text-white ${className}`}
    >
      {/* Top Desktop Window Bar */}
      <WindowBar title="TalkStock" />

      {/* Mobile Top Header Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-2.5 bg-[#0a0a0a] border-b border-white/10 shrink-0 z-20">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open sidebar navigation"
            className="flex h-9 w-9 items-center justify-center bg-[#121212] border border-white/15 text-neutral-200 hover:border-[#ff6b1a] transition-colors cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <PixelBrandMark className="h-5 w-5" />
            <span className="font-bold text-white text-sm">TalkStock</span>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 border border-white/15 bg-[#111111] px-2.5 py-1 text-[11px] font-mono font-semibold text-neutral-200">
          <span className="h-2 w-2 bg-[#ff6b1a] animate-pulse" />
          <span>LIVE</span>
        </div>
      </div>

      {/* Main Desktop/Tablet Container */}
      <div className="flex-1 flex overflow-hidden bg-[#0a0a0a] relative">
        {/* Desktop Fixed Left Sidebar */}
        <div className="hidden md:flex shrink-0 h-full">
          <Sidebar
            activeItem={activeItem}
            onSelectItem={handleSelectItem}
            alertsCount={alertsCount}
            isListening={isListening}
            onOpenVoice={onOpenVoice}
            userEmail={userEmail}
            onSignOut={onSignOut}
          />
        </div>

        {/* Mobile Navigation Drawer & Backdrop */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex animate-in fade-in duration-200">
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />

            <div className="relative flex w-[236px] flex-col bg-[#0a0a0a] shadow-2xl z-10 border-r border-white/10">
              <div className="absolute top-3.5 right-3.5 z-20">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="flex h-8 w-8 items-center justify-center bg-[#141414] border border-white/15 text-neutral-400 hover:text-white cursor-pointer"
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
                userEmail={userEmail}
                onSignOut={onSignOut}
              />
            </div>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-[#0a0a0a] relative">
          {/* Warm Orange Ambient Aurora */}
          <Aurora
            opacity={0.14}
            colorStops={['#ff6b1a', '#ea580c', '#7c2d12']}
            speed={0.45}
          />

          {/* Subtle Hatched Top Accent Band */}
          <div className="h-4 w-full border-b border-white/10 hatched-divider relative z-10" />

          {/* Inner Content Container */}
          <div className="relative z-10 max-w-7xl mx-auto p-5 sm:p-6 md:p-8 lg:p-10 pb-28 animate-in fade-in duration-200">
            {children}
          </div>

          {/* Floating Dock Navigation */}
          <div className="pointer-events-none sticky bottom-4 z-30 flex justify-center px-4 pb-2">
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
                  icon: <Mic className={`h-4 w-4 sm:h-5 sm:w-5 ${isListening ? 'animate-pulse text-[#ff6b1a]' : ''}`} />,
                  active: isListening,
                  onClick: () => onOpenVoice?.(),
                },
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
