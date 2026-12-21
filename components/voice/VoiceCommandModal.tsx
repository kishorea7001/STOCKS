'use client';

import React, { useState } from 'react';
import {
  Mic,
  X,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Send,
  Info,
} from 'lucide-react';
import { PixelBrandMark } from '../landing/PixelIcons';

export interface VoiceCommandModalProps {
  isOpen: boolean;
  onClose: () => void;
  isListening: boolean;
  liveTranscript: string;
  speechFeedback: string | null;
  speechError: string | null;
  onToggleMic: () => void;
  onExecuteCommand: (cmd: string) => void;
  audioLevel?: number;
}

export function VoiceCommandModal({
  isOpen,
  onClose,
  isListening,
  liveTranscript,
  speechFeedback,
  speechError,
  onToggleMic,
  onExecuteCommand,
}: VoiceCommandModalProps) {
  const [typedCommand, setTypedCommand] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedCommand.trim()) return;
    onExecuteCommand(typedCommand.trim());
    setTypedCommand('');
  };

  const handleQuickCommand = (cmd: string) => {
    onExecuteCommand(cmd);
  };

  const sampleCommands = [
    { label: '5kg rice left', category: 'Deduct' },
    { label: 'Sold 5 packets of milk', category: 'Sale' },
    { label: 'Update rice count to 50', category: 'Update' },
    { label: '2 kg sugar left', category: 'Stock' },
    { label: 'Restock 20 tea', category: 'Restock' },
    { label: 'Add 15 cooking oil', category: 'Add' },
    { label: 'Restock all alerts', category: 'Bulk' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl bg-[#111111] border border-white/15 shadow-2xl p-6 sm:p-8 z-10 space-y-6 animate-in zoom-in-95 duration-200">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center bg-[#181818] border border-white/15">
              <PixelBrandMark className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight">
                TalkStock Voice Assistant
              </h3>
              <p className="text-xs text-neutral-400">
                Speak your inventory command or tap a suggestion below
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice assistant"
            className="flex h-9 w-9 items-center justify-center bg-[#181818] border border-white/15 text-neutral-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Center Microphone Controller */}
        <div className="flex flex-col items-center text-center space-y-4 py-2">
          <div className="relative flex items-center justify-center">
            <div
              className={`h-28 w-28 rounded-full border transition-all duration-300 flex items-center justify-center ${
                isListening
                  ? 'border-[#ff6b1a]/80 bg-[#ff6b1a]/15 scale-110 animate-pulse shadow-[0_0_40px_rgba(255,107,26,0.35)]'
                  : 'border-[#ff6b1a]/30 bg-[#ff6b1a]/5'
              }`}
            >
              <div
                className={`h-20 w-20 rounded-full border transition-all duration-300 flex items-center justify-center ${
                  isListening
                    ? 'border-[#ff6b1a] bg-[#ff6b1a]/25 scale-105'
                    : 'border-[#ff6b1a]/40 bg-[#ff6b1a]/10'
                }`}
              >
                <button
                  type="button"
                  onClick={onToggleMic}
                  className={`relative flex h-14 w-14 items-center justify-center rounded-full transition-all duration-200 active:scale-95 cursor-pointer shadow-lg ${
                    isListening
                      ? 'bg-[#ff6b1a] text-black ring-4 ring-[#ff6b1a]/35'
                      : 'bg-gradient-to-tr from-[#ea580c] via-[#ff6b1a] to-[#fb923c] text-black hover:scale-105'
                  }`}
                  aria-label={isListening ? 'Stop listening' : 'Start speaking'}
                >
                  <Mic className={`h-7 w-7 stroke-[2.3] ${isListening ? 'animate-pulse' : ''}`} />
                </button>
              </div>
            </div>
          </div>

          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono font-bold tracking-tight">
              {isListening ? (
                <span className="inline-flex items-center gap-1.5 text-[#ff8a3d] bg-[#ff6b1a]/15 border border-[#ff6b1a]/40 px-3 py-1 animate-pulse">
                  <span className="h-2 w-2 bg-[#ff6b1a] animate-ping" />
                  Listening... speak into your microphone
                </span>
              ) : (
                <span className="text-neutral-300 bg-[#181818] border border-white/15 px-3 py-1">
                  Tap microphone to start speaking
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-center gap-1.5 h-8 py-1">
            {['h-3', 'h-5', 'h-7', 'h-4', 'h-6', 'h-8', 'h-5', 'h-7', 'h-4', 'h-2'].map((h, i) => (
              <span
                key={i}
                className={`w-1 transition-all duration-200 ${
                  isListening ? `${h} bg-[#ff6b1a] animate-pulse` : 'h-1.5 bg-neutral-700'
                }`}
                style={{ animationDelay: `${i * 100}ms` }}
              />
            ))}
          </div>
        </div>

        {/* Live Spoken Transcript Display */}
        <div className="border border-white/10 bg-[#0a0a0a] p-4 text-left space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono font-bold text-[#ff6b1a] uppercase tracking-wider flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5" />
              Live Speech Transcript
            </span>
            {liveTranscript && (
              <button
                type="button"
                onClick={() => onExecuteCommand(liveTranscript)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-neutral-200 text-[#0a0a0a] text-xs font-bold transition cursor-pointer"
              >
                <span>Apply Command</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          <p className="text-sm sm:text-base font-bold text-white min-h-[28px] break-words">
            {liveTranscript ? (
              `“${liveTranscript}”`
            ) : (
              <span className="text-neutral-500 italic font-normal text-xs sm:text-sm">
                Say something like: &ldquo;Sold 5 packets of milk&rdquo; or &ldquo;5kg rice left&rdquo;...
              </span>
            )}
          </p>
        </div>

        {speechError && (
          <div className="flex items-start gap-2.5 p-3 bg-[#ff6b1a]/15 border border-[#ff6b1a]/40 text-xs text-[#ffb085]">
            <AlertCircle className="h-4 w-4 text-[#ff6b1a] shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="font-semibold">Microphone notice: </span>
              <span>{speechError}</span>
            </div>
          </div>
        )}

        {speechFeedback && (
          <div className="flex items-center gap-2 p-3 bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-300 font-medium animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{speechFeedback}</span>
          </div>
        )}

        {/* Sample Commands */}
        <div className="space-y-2 pt-2 border-t border-white/10">
          <span className="text-xs font-semibold text-neutral-400">
            Or tap to test sample voice commands:
          </span>
          <div className="flex flex-wrap gap-2">
            {sampleCommands.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => handleQuickCommand(sample.label)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-white/15 bg-[#161616] hover:border-[#ff6b1a] text-xs font-semibold text-neutral-200 hover:text-[#ff8a3d] transition cursor-pointer"
              >
                <Sparkles className="h-3 w-3 text-[#ff6b1a]" />
                <span>&ldquo;{sample.label}&rdquo;</span>
              </button>
            ))}
          </div>
        </div>

        {/* Manual Command Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 pt-2 border-t border-white/10"
        >
          <input
            type="text"
            value={typedCommand}
            onChange={(e) => setTypedCommand(e.target.value)}
            placeholder='Or type any command e.g. "Sold 5 milk", "Rice 50"'
            className="flex-1 text-xs px-3.5 py-2 border border-white/15 bg-[#0a0a0a] focus:outline-none focus:border-[#ff6b1a] text-white placeholder:text-neutral-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-neutral-200 text-[#0a0a0a] text-xs font-bold cursor-pointer transition"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Run</span>
          </button>
        </form>

        <div className="flex items-start gap-2 p-2.5 bg-[#0a0a0a] border border-white/10 text-[11px] text-neutral-400 leading-relaxed">
          <Info className="h-3.5 w-3.5 text-[#ff6b1a] shrink-0 mt-0.5" />
          <span>
            <strong className="text-neutral-200 font-semibold">No plugins required:</strong> Powered by the browser-native Web Speech API. If your voice isn&apos;t picked up, use <strong>Google Chrome</strong> or <strong>Edge</strong> and allow microphone access.
          </span>
        </div>
      </div>
    </div>
  );
}

export default VoiceCommandModal;
