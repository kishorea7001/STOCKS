'use client';

import React, { useState } from 'react';
import { Mic, MessageSquare, Volume2, Sparkles, CheckCircle2, AlertCircle, Send } from 'lucide-react';

export interface VoiceInteractionCardProps {
  isListening?: boolean;
  liveTranscript?: string;
  speechFeedback?: string | null;
  speechError?: string | null;
  onMicClick?: () => void;
  onSelectExample?: (command: string) => void;
  onManualSubmit?: (command: string) => void;
  className?: string;
}

export function VoiceInteractionCard({
  isListening = false,
  liveTranscript = '',
  speechFeedback = null,
  speechError = null,
  onMicClick,
  onSelectExample,
  onManualSubmit,
  className = '',
}: VoiceInteractionCardProps) {
  const [typedInput, setTypedInput] = useState('');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedInput.trim()) return;
    onManualSubmit?.(typedInput.trim());
    setTypedInput('');
  };

  return (
    <section aria-label="Voice Command Interaction" className={className}>
      <div className="relative overflow-hidden border border-white/15 bg-gradient-to-r from-[#141414] via-[#17110d] to-[#241208] p-6 md:p-8 lg:p-9 transition-all duration-300">
        {/* Warm Orange Radial Glow */}
        <div
          className={`pointer-events-none absolute -left-10 top-1/2 -translate-y-1/2 h-60 w-60 rounded-full transition-opacity duration-500 blur-3xl ${
            isListening ? 'bg-[#ff6b1a]/30 opacity-100 scale-125' : 'bg-[#ff6b1a]/15 opacity-80'
          }`}
        />

        <div className="relative z-10 flex flex-col md:flex-row items-center gap-7 md:gap-9">
          {/* Left: Circular Microphone Control with Concentric Rings */}
          <div className="relative flex items-center justify-center shrink-0">
            <div
              className={`h-32 w-32 md:h-36 md:w-36 rounded-full border flex items-center justify-center transition-all duration-300 ${
                isListening
                  ? 'scale-110 border-[#ff6b1a]/70 bg-[#ff6b1a]/15 shadow-[0_0_45px_rgba(255,107,26,0.35)] animate-pulse'
                  : 'border-[#ff6b1a]/30 bg-[#ff6b1a]/5'
              }`}
            >
              <div
                className={`h-24 w-24 md:h-28 md:w-28 rounded-full border flex items-center justify-center transition-all duration-300 ${
                  isListening
                    ? 'border-[#ff6b1a]/80 bg-[#ff6b1a]/20 scale-105'
                    : 'border-[#ff6b1a]/35 bg-[#ff6b1a]/10'
                }`}
              >
                <div
                  className={`h-18 w-18 md:h-20 md:w-20 rounded-full border flex items-center justify-center transition-all duration-300 ${
                    isListening
                      ? 'border-[#ff8a3d] bg-[#ff6b1a]/30'
                      : 'border-[#ff6b1a]/45 bg-[#ff6b1a]/15'
                  }`}
                >
                  <button
                    type="button"
                    onClick={onMicClick}
                    className={`relative flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-full transition-all duration-300 active:scale-95 cursor-pointer ${
                      isListening
                        ? 'bg-[#ff6b1a] text-black shadow-[0_0_35px_rgba(255,107,26,0.8)] scale-110 ring-4 ring-[#ff6b1a]/40'
                        : 'bg-gradient-to-tr from-[#ea580c] via-[#ff6b1a] to-[#fb923c] text-black shadow-[0_0_28px_rgba(255,107,26,0.45)] hover:scale-105'
                    }`}
                    aria-label={isListening ? 'Stop listening' : 'Tap to speak voice command'}
                  >
                    <Mic
                      className={`h-7 w-7 md:h-8 md:w-8 stroke-[2.3] ${
                        isListening ? 'animate-bounce' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Heading, Subtitle & Command Box */}
          <div className="flex-1 w-full text-center md:text-left space-y-3">
            <div>
              <div className="flex items-center justify-center md:justify-start gap-2.5">
                <h3 className="text-2xl md:text-3xl font-bold text-white tracking-tight leading-tight">
                  {isListening ? 'Listening to Microphone...' : 'Tap to Speak'}
                </h3>
                {isListening && (
                  <span className="inline-flex items-center gap-1.5 bg-[#ff6b1a] text-black text-xs font-mono font-bold px-2.5 py-0.5 animate-pulse">
                    <span className="h-2 w-2 bg-black animate-ping" />
                    REC
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 font-medium mt-1">
                {isListening
                  ? 'Speak clearly into your microphone now:'
                  : 'Say something like:'}
              </p>
            </div>

            <div className="border border-white/10 bg-[#0a0a0a]/90 p-4 md:p-5 space-y-3">
              {isListening ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#ff8a3d] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 animate-spin" />
                      Live Speech Recognition Active
                    </span>
                    <button
                      type="button"
                      onClick={onMicClick}
                      className="text-xs font-semibold text-rose-400 bg-rose-500/15 border border-rose-500/30 hover:bg-rose-500/25 px-2.5 py-1 transition cursor-pointer"
                    >
                      Stop Listening
                    </button>
                  </div>

                  <div className="p-3.5 bg-[#121212] border border-white/10 text-left space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-[11px] font-mono font-bold text-[#ff6b1a] uppercase tracking-wider flex items-center gap-1.5">
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Live Speech Transcript:</span>
                      </div>
                      {liveTranscript && (
                        <button
                          type="button"
                          onClick={() => onSelectExample?.(liveTranscript)}
                          className="px-2.5 py-1 bg-white hover:bg-neutral-200 text-[#0a0a0a] text-xs font-bold transition cursor-pointer"
                        >
                          Apply Command →
                        </button>
                      )}
                    </div>
                    <p className="text-sm md:text-base font-bold text-white min-h-[24px]">
                      {liveTranscript ? `“${liveTranscript}”` : (
                        <span className="text-neutral-500 italic font-normal">
                          Listening... speak now (e.g. &ldquo;Update rice count to 50&rdquo; or &ldquo;Sold 5 packets of milk&rdquo;)
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-1.5 h-6 py-1">
                    {['h-2.5', 'h-5', 'h-6', 'h-4', 'h-6', 'h-3.5', 'h-5', 'h-6', 'h-4', 'h-2.5'].map((h, i) => (
                      <span
                        key={i}
                        className={`w-1.5 ${h} bg-[#ff6b1a] animate-pulse`}
                        style={{ animationDelay: `${i * 80}ms` }}
                      />
                    ))}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-white/10">
                    <span className="text-[11px] font-medium text-neutral-500">
                      Or tap to test:
                    </span>
                    {[
                      '5kg rice left',
                      'Sold 5 packets of milk',
                      'Update rice count to 50',
                      '2 kg sugar left',
                      'Restock all',
                    ].map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => onSelectExample?.(cmd)}
                        className="text-xs font-semibold text-neutral-200 bg-[#161616] border border-white/10 hover:border-[#ff6b1a] hover:text-[#ff8a3d] px-2.5 py-1 transition cursor-pointer"
                      >
                        &ldquo;{cmd}&rdquo;
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 items-center justify-center bg-[#ff6b1a]/15 border border-[#ff6b1a]/30 text-[#ff6b1a] shrink-0 mt-0.5">
                      <MessageSquare className="h-4 w-4 stroke-[2.2]" />
                    </div>

                    <div className="flex-1 text-left space-y-1.5 text-xs md:text-[13px] font-semibold text-neutral-300 leading-relaxed">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <button
                          type="button"
                          onClick={() => onSelectExample?.('5kg rice left')}
                          className="text-[#ff8a3d] hover:text-white transition-colors text-left cursor-pointer hover:underline"
                        >
                          &ldquo;5kg rice left&rdquo;
                        </button>
                        <span className="text-neutral-600 hidden sm:inline">|</span>
                        <button
                          type="button"
                          onClick={() => onSelectExample?.('Sold 5 packets of milk')}
                          className="hover:text-[#ff8a3d] transition-colors text-left cursor-pointer hover:underline"
                        >
                          &ldquo;Sold 5 packets of milk&rdquo;
                        </button>
                        <span className="text-neutral-600 hidden sm:inline">|</span>
                        <button
                          type="button"
                          onClick={() => onSelectExample?.('Update rice count to 50')}
                          className="hover:text-[#ff8a3d] transition-colors text-left cursor-pointer hover:underline"
                        >
                          &ldquo;Update rice count to 50&rdquo;
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <button
                          type="button"
                          onClick={() => onSelectExample?.('2 kg sugar left')}
                          className="hover:text-[#ff8a3d] transition-colors text-left cursor-pointer hover:underline text-neutral-400"
                        >
                          &ldquo;2 kg sugar left&rdquo;
                        </button>
                        <span className="text-neutral-600 hidden sm:inline">|</span>
                        <button
                          type="button"
                          onClick={() => onSelectExample?.('Restock all')}
                          className="text-emerald-400 hover:text-emerald-300 font-semibold cursor-pointer hover:underline text-left"
                        >
                          &ldquo;Restock all&rdquo;
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Fallback Command Input */}
                  <form
                    onSubmit={handleFormSubmit}
                    className="flex items-center gap-2 pt-2.5 border-t border-white/10"
                  >
                    <input
                      type="text"
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder='Type a command e.g. "Sold 5 milk" or "Update rice to 50"'
                      className="flex-1 text-xs px-3 py-2 border border-white/15 bg-[#121212] focus:outline-none focus:border-[#ff6b1a] text-white placeholder:text-neutral-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-neutral-200 text-[#0a0a0a] text-xs font-bold cursor-pointer transition"
                    >
                      <Send className="h-3 w-3" />
                      <span>Execute</span>
                    </button>
                  </form>
                </div>
              )}

              {speechError && (
                <div className="flex items-center gap-2 p-2.5 bg-[#ff6b1a]/15 border border-[#ff6b1a]/40 text-xs text-[#ffb085]">
                  <AlertCircle className="h-4 w-4 text-[#ff6b1a] shrink-0" />
                  <span>{speechError}</span>
                </div>
              )}

              {speechFeedback && !isListening && (
                <div className="flex items-center gap-2 p-2.5 bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-300 font-medium animate-in fade-in">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>{speechFeedback}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default VoiceInteractionCard;
