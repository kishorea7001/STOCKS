'use client';

import React, { useState } from 'react';
import {
  Mic,
  X,
  Volume2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Send,
  Info,
} from 'lucide-react';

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

  const sampleCommands = [
    '5kg rice left',
    'Sold 5 packets of milk',
    'Update rice count to 50',
    '2 kg sugar left',
    'Restock 20 tea',
    'Add 15 cooking oil',
    'Restock all alerts',
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6">
      <div
        style={{ backgroundColor: 'rgba(28, 25, 23, 0.28)' }}
        className="fixed inset-0"
        onClick={onClose}
      />

      <div
        style={{ boxShadow: '8px 8px 0px #DFD9CE' }}
        className="relative w-full max-w-xl max-h-[88dvh] overflow-y-auto bg-[#FAF8F5] border border-[#1C1917] p-5 sm:p-7 z-10 space-y-5"
      >
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E2DDD5]">
          <div>
            <p className="font-mono tabular-nums text-[10px] uppercase tracking-[0.12em] text-[#78716C]">
              Voice Desk
            </p>
            <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl text-[#1C1917] leading-tight">
              TalkStock Voice Assistant
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice assistant"
            className="flex h-8 w-8 rounded-full items-center justify-center bg-[#FAF8F5] border border-[#E2DDD5] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Center Microphone Controller */}
        <div className="flex flex-col items-center text-center space-y-3 py-2">
          <div
            className={`h-24 w-24 rounded-full border flex items-center justify-center transition-colors ${
              isListening
                ? 'border-[#1C1917] bg-[#EFECE6]'
                : 'border-[#E2DDD5] bg-[#F3F0EA]'
            }`}
          >
            <button
              type="button"
              onClick={onToggleMic}
              className={`flex h-14 w-14 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                isListening
                  ? 'bg-[#C84B31] text-[#FAF8F5] border-[#C84B31]'
                  : 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917] hover:bg-[#322d2a]'
              }`}
              aria-label={isListening ? 'Stop listening' : 'Start speaking'}
            >
              <Mic className="h-6 w-6 stroke-[1.75]" />
            </button>
          </div>

          <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.08em] px-3 py-1 border border-[#E2DDD5] bg-[#F3F0EA] text-[#78716C]">
            {isListening ? 'Listening — speak now' : 'Tap microphone to speak'}
          </span>
        </div>

        {/* Live Spoken Transcript Display */}
        <div className="border border-[#E2DDD5] bg-[#F3F0EA] p-4 text-left space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C] flex items-center gap-1.5">
              <Volume2 className="h-3.5 w-3.5 text-[#1C1917]" />
              Live Transcript
            </span>
            {liveTranscript && (
              <button
                type="button"
                onClick={() => onExecuteCommand(liveTranscript)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1C1917] hover:bg-[#322d2a] text-[#FAF8F5] text-xs font-medium cursor-pointer"
              >
                <span>Apply</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>

          <p className="text-sm font-medium text-[#1C1917] min-h-[24px] break-words">
            {liveTranscript ? (
              `“${liveTranscript}”`
            ) : (
              <span className="text-[#78716C] italic font-normal text-xs">
                Say “Sold 5 packets of milk” or “5kg rice left”…
              </span>
            )}
          </p>
        </div>

        {speechError && (
          <div className="flex items-start gap-2 p-3 bg-[#FAF8F5] border border-[#C84B31] text-xs text-[#C84B31]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Microphone notice: </strong>
              {speechError}
            </span>
          </div>
        )}

        {speechFeedback && (
          <div className="flex items-center gap-2 p-3 bg-[#EFECE6] border border-[#D8D2C8] text-xs text-[#1C1917] font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{speechFeedback}</span>
          </div>
        )}

        {/* Sample Commands */}
        <div className="space-y-2 pt-3 border-t border-[#E2DDD5]">
          <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#78716C]">
            Sample commands
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sampleCommands.map((label) => (
              <button
                key={label}
                type="button"
                onClick={() => onExecuteCommand(label)}
                className="px-2.5 py-1 border border-[#E2DDD5] bg-[#F3F0EA] hover:border-[#1C1917] text-xs text-[#1C1917] transition-colors cursor-pointer"
              >
                &ldquo;{label}&rdquo;
              </button>
            ))}
          </div>
        </div>

        {/* Manual Command Input */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 pt-3 border-t border-[#E2DDD5]"
        >
          <input
            type="text"
            value={typedCommand}
            onChange={(e) => setTypedCommand(e.target.value)}
            placeholder='Type a command e.g. "Sold 5 milk", "Rice 50"'
            className="flex-1 text-xs px-3 py-2 border border-[#E2DDD5] bg-[#F3F0EA] focus:outline-none focus:border-[#1C1917] text-[#1C1917] placeholder:text-[#78716C]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] hover:bg-[#322d2a] text-[#FAF8F5] text-xs font-medium cursor-pointer transition-colors"
          >
            <Send className="h-3 w-3" />
            <span>Run</span>
          </button>
        </form>

        <div className="flex items-start gap-2 p-2.5 bg-[#EFECE6] border border-[#E2DDD5] text-[11px] text-[#78716C] leading-relaxed">
          <Info className="h-3.5 w-3.5 text-[#1C1917] shrink-0 mt-0.5" />
          <span>
            Uses the browser-native Web Speech API. Use Chrome or Edge and allow microphone access.
          </span>
        </div>
      </div>
    </div>
  );
}

export default VoiceCommandModal;
