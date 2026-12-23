'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AgentChatTurn,
  AgentHighlight,
  AgentInventoryItem,
  AgentProposedAction,
  AgentResponsePayload,
} from '@/lib/agent-types';
import { runLocalInventoryAgent } from '@/lib/agent-fallback';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  highlights?: AgentHighlight[];
  proposedActions?: AgentProposedAction[];
  actionStatus?: 'pending' | 'applying' | 'applied' | 'dismissed' | 'error';
  actionError?: string;
  mode?: 'gemini' | 'local';
}

export interface InventoryAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: AgentInventoryItem[];
  useServerApi?: boolean;
  onApplyActions: (actions: AgentProposedAction[]) => Promise<void> | void;
}

const STARTER_PROMPTS = [
  'List all items & values',
  'What is low in stock?',
  'Which item is costliest?',
  'Aaj 2 Basmati Rice sell hua',
];

function formatInr(val: number): string {
  return `₹${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildWelcomeMessage(catalog: AgentInventoryItem[]): ChatMessage {
  const lowCount = catalog.filter((i) => i.stockCount <= i.reorderThreshold).length;
  return {
    id: 'welcome-agent',
    role: 'assistant',
    content:
      lowCount > 0
        ? `Hello! I'm your TalkStock AI Agent. You currently have ${catalog.length} tracked items and ${lowCount} below reorder minimum. Ask me about stock levels, valuations, or type commands in English or Hinglish.`
        : `Hello! I'm your TalkStock AI Agent tracking ${catalog.length} inventory items. Ask me for summaries, price edits, item creation, or Hinglish stock updates.`,
    proposedActions: [],
    mode: 'local',
  };
}

export function InventoryAgentDrawer({
  isOpen,
  onClose,
  catalog,
  useServerApi = false,
  onApplyActions,
}: InventoryAgentDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(catalog),
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isDictating, setIsDictating] = useState(false);

  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgSeqRef = useRef(0);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const speechRecRef = useRef<any>(null);

  const hasSpeechRecognition = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const win = window as unknown as Record<string, unknown>;
    return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isThinking, isOpen]);

  const stopDictation = () => {
    try {
      speechRecRef.current?.stop?.();
    } catch {
      // ignore stop errors
    }
    speechRecRef.current = null;
    setIsDictating(false);
  };

  const toggleDictation = () => {
    if (isDictating) {
      stopDictation();
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => Record<string, unknown>;
      webkitSpeechRecognition?: new () => Record<string, unknown>;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rec = new SpeechRec() as any;
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = () => setIsDictating(false);
      rec.onend = () => setIsDictating(false);
      speechRecRef.current = rec;
      rec.start();
      setIsDictating(true);
    } catch {
      setIsDictating(false);
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isThinking) return;

    msgSeqRef.current += 1;
    const userMsg: ChatMessage = {
      id: `u-${msgSeqRef.current}`,
      role: 'user',
      content: trimmed,
    };

    const historyPayload: AgentChatTurn[] = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 1000),
    }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    let result: AgentResponsePayload | null = null;

    if (useServerApi) {
      try {
        const res = await fetch('/api/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history: historyPayload,
            catalog,
          }),
        });
        if (res.ok) {
          const json = (await res.json()) as {
            success?: boolean;
            data?: AgentResponsePayload;
          };
          if (json?.success && json.data) {
            result = json.data;
          }
        }
      } catch {
        // Gracefully degrade to local agent on offline / network failure
      }
    }

    if (!result) {
      result = runLocalInventoryAgent(trimmed, catalog, historyPayload);
    }

    msgSeqRef.current += 1;
    const assistantMsg: ChatMessage = {
      id: `a-${msgSeqRef.current}`,
      role: 'assistant',
      content: result.reply,
      highlights: result.highlights,
      proposedActions: result.proposedActions,
      actionStatus: result.proposedActions.length > 0 ? 'pending' : undefined,
      mode: result.mode,
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setIsThinking(false);
  };

  const handleConfirmActions = async (messageId: string) => {
    const target = messages.find((m) => m.id === messageId);
    if (!target || !target.proposedActions?.length || target.actionStatus === 'applied') {
      return;
    }

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, actionStatus: 'applying', actionError: undefined } : m
      )
    );

    try {
      await onApplyActions(target.proposedActions);
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'applied' } : m))
      );
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Failed to apply update.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, actionStatus: 'error', actionError: errMsg } : m
        )
      );
    }
  };

  const handleDismissActions = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'dismissed' } : m))
    );
  };

  const handleResetChat = () => {
    setMessages([buildWelcomeMessage(catalog)]);
    setInput('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[85] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="TalkStock AI Inventory Assistant"
        >
          {/* Matte light dimmed backdrop — zero glassmorphism */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            style={{ backgroundColor: 'rgba(28, 25, 23, 0.25)' }}
            className="fixed inset-0"
            onClick={onClose}
          />

          {/* Slide-over Warm Paper Agent Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 310, damping: 32 }}
            className="relative z-10 h-dvh max-h-dvh w-full sm:max-w-[440px] bg-[#FAF8F5] border-l border-[#1C1917] flex flex-col font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] text-[#1C1917]"
          >
            {/* Header */}
            <header className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E2DDD5] bg-[#FAF8F5] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 stroke-[1.75]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#78716C]">
                      Ledger Agent
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1C1917]" aria-hidden="true" />
                  </div>
                  <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl leading-none text-[#1C1917] truncate">
                    AI Stock Assistant
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title="New conversation"
                  aria-label="Reset conversation"
                  className="h-9 w-9 sm:h-8 sm:w-8 border border-[#E2DDD5] bg-[#F3F0EA] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center cursor-pointer transition-colors touch-manipulation"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AI Assistant"
                  className="h-9 w-9 sm:h-8 sm:w-8 border border-[#E2DDD5] bg-[#F3F0EA] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center cursor-pointer transition-colors touch-manipulation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Quick Suggestion Chips */}
            <div className="px-4 py-2.5 border-b border-[#E2DDD5] bg-[#F3F0EA] flex items-center gap-1.5 overflow-x-auto touch-pan-x shrink-0">
              <Sparkles className="h-3.5 w-3.5 text-[#78716C] shrink-0 mr-0.5" />
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isThinking}
                  onClick={() => sendMessage(prompt)}
                  className="px-2.5 py-1.5 sm:py-1 border border-[#E2DDD5] bg-[#FAF8F5] hover:border-[#1C1917] text-[11px] text-[#1C1917] whitespace-nowrap cursor-pointer transition-colors shrink-0 disabled:opacity-50 touch-manipulation"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Transcript */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain px-3.5 sm:px-4 py-4 space-y-4 bg-[#F3F0EA]">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#78716C] mb-1">
                      {isUser
                        ? 'You'
                        : `Agent · ${msg.mode === 'gemini' ? 'Gemini AI' : 'Bilingual Ledger'}`}
                    </span>

                    <div
                      className={`max-w-[94%] sm:max-w-[92%] border p-3.5 text-[13px] sm:text-xs leading-relaxed break-words ${
                        isUser
                          ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                          : 'bg-[#FAF8F5] text-[#1C1917] border-[#E2DDD5]'
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                      {/* Key Insight Metrics */}
                      {msg.highlights && msg.highlights.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-[#E2DDD5] grid grid-cols-2 gap-2">
                          {msg.highlights.map((h, idx) => (
                            <div
                              key={`${h.label}-${idx}`}
                              className="p-2 bg-[#EFECE6] border border-[#E2DDD5]"
                            >
                              <p className="text-[9px] font-mono uppercase tracking-[0.06em] text-[#78716C] truncate">
                                {h.label}
                              </p>
                              <p
                                className={`font-mono tabular-nums text-xs font-medium mt-0.5 ${
                                  h.tone === 'warning' ? 'text-[#C84B31]' : 'text-[#1C1917]'
                                }`}
                              >
                                {h.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Proposed Action Confirmation Box */}
                      {msg.proposedActions && msg.proposedActions.length > 0 && (
                        <div className="mt-3 p-3 bg-[#EFECE6] border border-[#D8D2C8] space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#78716C]">
                              Proposed Changes ({msg.proposedActions.length})
                            </span>
                            {msg.actionStatus === 'applied' && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#1C1917]">
                                <Check className="h-3 w-3" /> Applied
                              </span>
                            )}
                            {msg.actionStatus === 'dismissed' && (
                              <span className="font-mono text-[10px] uppercase text-[#78716C]">
                                Dismissed
                              </span>
                            )}
                          </div>

                          <ul className="space-y-1.5 divide-y divide-[#E2DDD5]">
                            {msg.proposedActions.map((act) => (
                              <li key={act.id} className="pt-1.5 first:pt-0 text-[11px]">
                                {act.type === 'ADJUST_STOCK' && (
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium text-[#1C1917] truncate">
                                      {act.productName}
                                    </span>
                                    <span className="font-mono tabular-nums shrink-0 text-[#1C1917]">
                                      {act.direction === 'RESTOCK' ? '+' : '−'}
                                      {act.quantity} ({act.currentStock} → {act.projectedStock})
                                    </span>
                                  </div>
                                )}
                                {act.type === 'EDIT_ITEM' && (
                                  <div className="flex flex-col gap-0.5">
                                    <span className="font-medium text-[#1C1917]">
                                      Edit {act.productName}
                                    </span>
                                    <span className="font-mono text-[10px] text-[#78716C]">
                                      {[
                                        act.newName ? `Name → ${act.newName}` : null,
                                        act.newPrice !== undefined
                                          ? `Price → ${formatInr(act.newPrice)}`
                                          : null,
                                        act.newThreshold !== undefined
                                          ? `Reorder → ${act.newThreshold}`
                                          : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')}
                                    </span>
                                  </div>
                                )}
                                {act.type === 'CREATE_ITEM' && (
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-medium text-[#1C1917] truncate">
                                      New: {act.name} ({act.category})
                                    </span>
                                    <span className="font-mono tabular-nums shrink-0 text-[#78716C]">
                                      {act.stockCount} @ {formatInr(act.unitPrice)}
                                    </span>
                                  </div>
                                )}
                              </li>
                            ))}
                          </ul>

                          {msg.actionError && (
                            <p className="text-[11px] font-mono text-[#C84B31]">
                              {msg.actionError}
                            </p>
                          )}

                          {(msg.actionStatus === 'pending' || msg.actionStatus === 'error') && (
                            <div className="pt-1 flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleDismissActions(msg.id)}
                                className="px-3 py-1.5 sm:px-2.5 sm:py-1 border border-[#D8D2C8] bg-[#FAF8F5] text-[11px] text-[#78716C] hover:text-[#1C1917] hover:border-[#1C1917] cursor-pointer touch-manipulation"
                              >
                                Dismiss
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConfirmActions(msg.id)}
                                className="px-3.5 py-1.5 sm:px-3 sm:py-1 border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] text-[11px] font-medium hover:opacity-90 cursor-pointer touch-manipulation"
                              >
                                Apply Changes
                              </button>
                            </div>
                          )}

                          {msg.actionStatus === 'applying' && (
                            <p className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#78716C] text-right">
                              Applying to ledger…
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isThinking && (
                <div className="flex flex-col items-start">
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#78716C] mb-1">
                    Agent
                  </span>
                  <div className="border border-[#E2DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#78716C] font-mono">
                    Checking inventory ledger…
                  </div>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
              className="p-3.5 border-t border-[#E2DDD5] bg-[#FAF8F5] shrink-0 space-y-2"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={1000}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask stock, valuation, or command..."
                  className="flex-1 min-w-0 h-10 sm:h-9 px-3 bg-[#F3F0EA] border border-[#E2DDD5] text-base sm:text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
                />

                {hasSpeechRecognition && (
                  <button
                    type="button"
                    onClick={toggleDictation}
                    aria-label={isDictating ? 'Stop voice dictation' : 'Dictate message'}
                    title={isDictating ? 'Stop dictation' : 'Speak message'}
                    className={`h-10 w-10 sm:h-9 sm:w-9 border flex items-center justify-center cursor-pointer transition-colors shrink-0 touch-manipulation ${
                      isDictating
                        ? 'border-[#C84B31] bg-[#C84B31] text-[#FAF8F5]'
                        : 'border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917]'
                    }`}
                  >
                    {isDictating ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                )}

                <button
                  type="submit"
                  disabled={!input.trim() || isThinking}
                  aria-label="Send message"
                  className="h-10 sm:h-9 px-4 sm:px-3.5 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] disabled:opacity-40 flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors shrink-0 touch-manipulation"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Ask</span>
                </button>
              </div>
              <p className="text-[10px] font-mono text-[#78716C]">
                Supports English &amp; Hinglish · All stock edits require confirmation
              </p>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
