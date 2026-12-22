'use client';

import React, { useState } from 'react';
import { Mic, MessageSquare, Volume2, CheckCircle2, AlertCircle, Send } from 'lucide-react';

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
      <div
        style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
        className="relative border border-[#D8D2C8] bg-[#EFECE6] p-5 md:p-8 transition-colors duration-200"
      >
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-6 md:gap-8">
          {/* Left: Matte Tactile Circular Microphone Control */}
          <div className="relative flex items-center justify-center shrink-0">
            <div
              className={`h-28 w-28 md:h-32 md:w-32 rounded-full border flex items-center justify-center transition-colors ${
                isListening
                  ? 'border-[#1C1917] bg-[#DFD9CE]'
                  : 'border-[#D8D2C8] bg-[#F3F0EA]'
              }`}
            >
              <div
                className={`h-20 w-20 md:h-24 md:w-24 rounded-full border flex items-center justify-center transition-colors ${
                  isListening
                    ? 'border-[#1C1917] bg-[#FAF8F5]'
                    : 'border-[#E2DDD5] bg-[#FAF8F5]'
                }`}
              >
                <button
                  type="button"
                  onClick={onMicClick}
                  className={`flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-[#C84B31] text-[#FAF8F5] border-[#C84B31]'
                      : 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917] hover:bg-[#322d2a]'
                  }`}
                  aria-label={isListening ? 'Stop listening' : 'Tap to speak voice command'}
                >
                  <Mic className="h-6 w-6 md:h-7 md:w-7 stroke-[1.75]" />
                </button>
              </div>
            </div>
          </div>

          {/* Right: Heading, Subtitle & Command Box */}
          <div className="flex-1 w-full text-center md:text-left space-y-3">
            <div>
              <div className="flex items-center justify-center md:justify-start gap-2.5">
                <h3 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl md:text-4xl text-[#1C1917] tracking-[-0.02em] leading-none">
                  {isListening ? 'Listening to Microphone…' : 'Tap to Speak'}
                </h3>
                {isListening && (
                  <span className="inline-flex items-center gap-1.5 border border-[#C84B31] text-[#C84B31] bg-[#FAF8F5] text-[10px] font-mono tabular-nums uppercase tracking-[0.08em] px-2 py-0.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C84B31]" />
                    REC
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[#78716C] mt-1">
                {isListening
                  ? 'Speak clearly into your microphone now:'
                  : 'Dictate stock counts in plain English or Hinglish, or type below.'}
              </p>
            </div>

            <div className="border border-[#D8D2C8] bg-[#FAF8F5] p-4 md:p-5 space-y-3">
              {isListening ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#78716C]">
                      Live Speech Recognition Active
                    </span>
                    <button
                      type="button"
                      onClick={onMicClick}
                      className="text-xs font-medium text-[#1C1917] bg-[#F3F0EA] border border-[#D8D2C8] hover:border-[#1C1917] px-2.5 py-1 transition-colors cursor-pointer"
                    >
                      Stop Listening
                    </button>
                  </div>

                  <div className="p-3 bg-[#F3F0EA] border border-[#E2DDD5] text-left space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C] flex items-center gap-1.5">
                        <Volume2 className="h-3.5 w-3.5 text-[#1C1917]" />
                        <span>Transcript</span>
                      </div>
                      {liveTranscript && (
                        <button
                          type="button"
                          onClick={() => onSelectExample?.(liveTranscript)}
                          className="px-2.5 py-1 bg-[#1C1917] hover:bg-[#322d2a] text-[#FAF8F5] text-xs font-medium cursor-pointer"
                        >
                          Apply Command →
                        </button>
                      )}
                    </div>
                    <p className="text-sm font-medium text-[#1C1917] min-h-[24px]">
                      {liveTranscript ? (
                        `“${liveTranscript}”`
                      ) : (
                        <span className="text-[#78716C] italic font-normal">
                          Listening… try “Update rice count to 50” or “Sold 5 packets of milk”
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-[#E2DDD5]">
                    <span className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#78716C]">
                      Quick tests:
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
                        className="text-xs text-[#1C1917] bg-[#F3F0EA] border border-[#E2DDD5] hover:border-[#1C1917] px-2.5 py-1 transition-colors cursor-pointer"
                      >
                        &ldquo;{cmd}&rdquo;
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-7 w-7 items-center justify-center bg-[#F3F0EA] border border-[#E2DDD5] text-[#1C1917] shrink-0 mt-0.5">
                      <MessageSquare className="h-3.5 w-3.5 stroke-[1.75]" />
                    </div>

                    <div className="flex-1 text-left flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#78716C]">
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
                          className="px-2 py-0.5 border border-[#E2DDD5] bg-[#F3F0EA] text-[#1C1917] hover:border-[#1C1917] transition-colors cursor-pointer"
                        >
                          &ldquo;{cmd}&rdquo;
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual Command Input */}
                  <form
                    onSubmit={handleFormSubmit}
                    className="flex items-center gap-2 pt-3 border-t border-[#E2DDD5]"
                  >
                    <input
                      type="text"
                      value={typedInput}
                      onChange={(e) => setTypedInput(e.target.value)}
                      placeholder='Type a command e.g. "Sold 5 milk" or "Update rice to 50"'
                      className="flex-1 text-xs px-3 py-2 border border-[#E2DDD5] bg-[#F3F0EA] focus:outline-none focus:border-[#1C1917] text-[#1C1917] placeholder:text-[#78716C]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1C1917] hover:bg-[#322d2a] text-[#FAF8F5] text-xs font-medium cursor-pointer transition-colors"
                    >
                      <Send className="h-3 w-3" />
                      <span>Execute</span>
                    </button>
                  </form>
                </div>
              )}

              {speechError && (
                <div className="flex items-center gap-2 p-2.5 bg-[#FAF8F5] border border-[#C84B31] text-xs text-[#C84B31]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{speechError}</span>
                </div>
              )}

              {speechFeedback && !isListening && (
                <div className="flex items-center gap-2 p-2.5 bg-[#EFECE6] border border-[#D8D2C8] text-xs text-[#1C1917] font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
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
