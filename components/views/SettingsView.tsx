'use client';

import React, { useState } from 'react';
import { Settings, Mic, ShieldCheck } from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';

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
        icon={<Mic className="h-5 w-5 text-[#ff6b1a]" />}
      >
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div>
              <p className="text-sm font-bold text-white">Speech Recognition Dialect</p>
              <p className="text-xs text-neutral-400 mt-0.5">
                Support natural mix of Hindi and English numbers &amp; words
              </p>
            </div>
            <div className="flex gap-2">
              {['English', 'Hindi', 'Hinglish'].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDialect(mode)}
                  className={`px-3.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    dialect === mode
                      ? 'bg-white text-[#0a0a0a] border-white'
                      : 'bg-[#161616] text-neutral-300 border-white/15 hover:border-white/35'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div>
              <p className="text-sm font-bold text-white">Audio Confirmations</p>
              <p className="text-xs text-neutral-400 mt-0.5">
                Play spoken voice cue when command is recognized
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSoundEffects(!soundEffects)}
              className={`w-11 h-6 flex items-center p-1 cursor-pointer transition-colors border ${
                soundEffects
                  ? 'bg-[#ff6b1a] border-[#ff6b1a] justify-end'
                  : 'bg-[#1a1a1a] border-white/20 justify-start'
              }`}
            >
              <span className={`w-4 h-4 ${soundEffects ? 'bg-black' : 'bg-neutral-400'}`} />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-white">Low Stock Alert Threshold</p>
              <p className="text-xs text-neutral-400 mt-0.5">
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
                className="w-20 px-3 py-1.5 border border-white/15 bg-[#0a0a0a] text-sm font-mono font-bold text-center text-white focus:outline-none focus:border-[#ff6b1a]"
              />
              <span className="text-xs font-semibold text-neutral-400">Units</span>
            </div>
          </div>
        </div>
      </Card>

      {/* General Settings */}
      <Card
        title="Application Preferences"
        subtitle="Theme, currency, and sync options"
        icon={<Settings className="h-5 w-5 text-[#ff6b1a]" />}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div>
              <p className="text-sm font-medium text-neutral-200">Workspace Theme</p>
              <p className="text-xs text-neutral-500">Matched to TalkStock Obsidian &amp; Orange</p>
            </div>
            <span className="text-xs font-mono font-bold bg-[#ff6b1a]/15 text-[#ff8a3d] border border-[#ff6b1a]/35 px-3 py-1">
              OBSIDIAN // ORANGE
            </span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <span className="text-sm font-medium text-neutral-200">Primary Currency</span>
            <span className="text-xs font-mono font-bold bg-[#161616] text-neutral-200 px-3 py-1 border border-white/15">
              ₹ INR (Indian Rupee)
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-neutral-200">Auto Database Backup</span>
            <span className="text-xs font-mono font-semibold text-emerald-400">Enabled (Daily)</span>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-end gap-3">
          {saved && (
            <span className="text-xs font-bold text-emerald-400 flex items-center gap-1">
              <ShieldCheck className="h-4 w-4" />
              Settings Saved!
            </span>
          )}
          <Button variant="primary" size="md" onClick={handleSave}>
            Save Preferences
          </Button>
        </div>
      </Card>
    </div>
  );
}

export default SettingsView;
