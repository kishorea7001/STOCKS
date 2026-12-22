'use client';

import React, { useState } from 'react';
import { Settings, Mic, ShieldCheck } from 'lucide-react';
import { Card } from '../ui/Card';

export function SettingsView({ className = '' }: { className?: string }) {
  const [dialect, setDialect] = useState('Hinglish');
  const [soundEffects, setSoundEffects] = useState(true);
  const [threshold, setThreshold] = useState(20);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Voice & AI Configuration Card */}
      <Card
        title="Voice & Speech Settings"
        subtitle="Configure speech dialect, input sensitivity, and audio triggers"
        icon={<Mic className="h-4 w-4 stroke-[1.75]" />}
      >
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2DDD5]">
            <div>
              <p className="text-sm font-medium text-[#1C1917]">Speech Recognition Dialect</p>
              <p className="text-xs text-[#78716C] mt-0.5">
                Support natural mix of Hindi and English numbers &amp; words
              </p>
            </div>
            <div className="flex gap-1.5">
              {['English', 'Hindi', 'Hinglish'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDialect(mode)}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                    dialect === mode
                      ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                      : 'bg-[#F3F0EA] text-[#78716C] border-[#E2DDD5] hover:text-[#1C1917] hover:border-[#1C1917]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-[#E2DDD5]">
            <div>
              <p className="text-sm font-medium text-[#1C1917]">Audio Confirmations</p>
              <p className="text-xs text-[#78716C] mt-0.5">
                Play spoken voice cue when command is recognized
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSoundEffects(!soundEffects)}
              aria-pressed={soundEffects}
              className={`w-11 h-6 flex items-center p-0.5 cursor-pointer transition-colors border ${
                soundEffects
                  ? 'bg-[#1C1917] border-[#1C1917] justify-end'
                  : 'bg-[#F3F0EA] border-[#D8D2C8] justify-start'
              }`}
            >
              <span className={`w-4 h-4 ${soundEffects ? 'bg-[#FAF8F5]' : 'bg-[#78716C]'}`} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#1C1917]">Low Stock Alert Threshold</p>
              <p className="text-xs text-[#78716C] mt-0.5">
                Notify when an item drops to or below this quantity
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="100"
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value) || 1)}
                className="w-20 px-3 py-1.5 border border-[#D8D2C8] bg-[#F3F0EA] text-sm font-mono tabular-nums font-medium text-center text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
              />
              <span className="text-xs text-[#78716C]">Units</span>
            </div>
          </div>
        </div>
      </Card>

      {/* General Settings */}
      <Card
        title="Application Preferences"
        subtitle="Theme, currency, and sync options"
        icon={<Settings className="h-4 w-4 stroke-[1.75]" />}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD5]">
            <div>
              <p className="text-sm font-medium text-[#1C1917]">Workspace Theme</p>
              <p className="text-xs text-[#78716C]">Warm Paper &amp; Editorial Craft</p>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-[0.08em] bg-[#EFECE6] text-[#1C1917] border border-[#D8D2C8] px-2.5 py-1">
              Warm Paper
            </span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-[#E2DDD5]">
            <span className="text-sm font-medium text-[#1C1917]">Primary Currency</span>
            <span className="text-[11px] font-mono tabular-nums bg-[#F3F0EA] text-[#1C1917] px-2.5 py-1 border border-[#E2DDD5]">
              ₹ INR (Indian Rupee)
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#1C1917]">Auto Database Backup</span>
            <span className="text-[11px] font-mono text-[#78716C]">Enabled (Daily)</span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#E2DDD5] flex items-center justify-end gap-3">
          {saved && (
            <span className="text-xs font-medium text-[#1C1917] flex items-center gap-1">
              <ShieldCheck className="h-4 w-4" />
              Settings Saved
            </span>
          )}
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 text-xs md:text-sm font-medium border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] hover:opacity-90 cursor-pointer transition-opacity"
          >
            Save Preferences
          </button>
        </div>
      </Card>
    </div>
  );
}

export default SettingsView;
