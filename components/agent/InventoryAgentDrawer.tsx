'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Mic,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { MarkdownMessage } from './MarkdownMessage';
import {
  AgentChatTurn,
  AgentHighlight,
  AgentInventoryItem,
  AgentProposedAction,
  AgentResponsePayload,
  CopilotIntent,
  CopilotTransactionSummary,
  DEFAULT_STORE_PROFILE,
  StoreProfileData,
} from '@/lib/agent-types';
import { runLocalInventoryAgent } from '@/lib/agent-fallback';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  detectedIntent?: CopilotIntent;
  highlights?: AgentHighlight[];
  proposedActions?: AgentProposedAction[];
  followUpSuggestions?: string[];
  actionStatus?: 'pending' | 'applying' | 'applied' | 'dismissed' | 'error';
  actionError?: string;
  mode?: 'gemini' | 'local';
}

export interface InventoryAgentDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: AgentInventoryItem[];
  recentTransactions?: CopilotTransactionSummary[];
  useServerApi?: boolean;
  onApplyActions: (actions: AgentProposedAction[]) => Promise<void> | void;
}

const STORE_PROFILE_LS_KEY = 'talkstock-store-profile-v1';
const MAX_CLIENT_AUDIO_BYTES = 5 * 1024 * 1024;

const LANGUAGES: Array<StoreProfileData['preferredLanguage']> = [
  'Hinglish',
  'Telugu',
  'Hindi',
  'Tenglish',
  'English',
];

const STARTER_PROMPTS = [
  'List all items & values',
  'What items are low in stock?',
  'How much revenue did I make today?',
];

function formatInr(val: number): string {
  return `₹${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function readLocalStoreProfile(): StoreProfileData {
  try {
    const raw = window.localStorage.getItem(STORE_PROFILE_LS_KEY);
    if (!raw) return DEFAULT_STORE_PROFILE;
    const parsed = JSON.parse(raw) as Partial<StoreProfileData>;
    return {
      shopName: parsed.shopName?.trim() || DEFAULT_STORE_PROFILE.shopName,
      ownerName: parsed.ownerName?.trim() || DEFAULT_STORE_PROFILE.ownerName,
      preferredLanguage: LANGUAGES.includes(
        parsed.preferredLanguage as StoreProfileData['preferredLanguage']
      )
        ? (parsed.preferredLanguage as StoreProfileData['preferredLanguage'])
        : DEFAULT_STORE_PROFILE.preferredLanguage,
      lowStockThresholdDefault:
        typeof parsed.lowStockThresholdDefault === 'number' &&
        parsed.lowStockThresholdDefault >= 0
          ? parsed.lowStockThresholdDefault
          : DEFAULT_STORE_PROFILE.lowStockThresholdDefault,
      tonePreference: parsed.tonePreference === 'detailed' ? 'detailed' : 'concise',
    };
  } catch {
    return DEFAULT_STORE_PROFILE;
  }
}

function writeLocalStoreProfile(profile: StoreProfileData) {
  try {
    window.localStorage.setItem(STORE_PROFILE_LS_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage quota errors
  }
}

function buildWelcomeMessage(
  catalog: AgentInventoryItem[],
  profile: StoreProfileData
): ChatMessage {
  const lowCount = catalog.filter(
    (i) =>
      i.stockCount <=
      (i.reorderThreshold > 0 ? i.reorderThreshold : profile.lowStockThresholdDefault)
  ).length;
  return {
    id: 'welcome-agent',
    role: 'assistant',
    detectedIntent: 'SUMMARY',
    content:
      lowCount > 0
        ? `Namaste ${profile.ownerName}! Welcome to ${profile.shopName} Copilot (${profile.preferredLanguage}). Tracking ${catalog.length} items with ${lowCount} below reorder threshold. Ask about sales, low stock, or record a voice note.`
        : `Namaste ${profile.ownerName}! Welcome to ${profile.shopName} Copilot (${profile.preferredLanguage}). Tracking ${catalog.length} items. Ask about values, sales history, or request stock updates.`,
    proposedActions: [],
    followUpSuggestions: ['What items are low in stock?', 'List all items & values'],
    mode: 'local',
  };
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Unable to read recorded audio.'));
    reader.readAsDataURL(blob);
  });
}

export function InventoryAgentDrawer({
  isOpen,
  onClose,
  catalog,
  recentTransactions = [],
  useServerApi = true,
  onApplyActions,
}: InventoryAgentDrawerProps) {
  const [storeProfile, setStoreProfile] = useState<StoreProfileData>(DEFAULT_STORE_PROFILE);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    buildWelcomeMessage(catalog, DEFAULT_STORE_PROFILE),
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Store preferences popover state
  const [showPrefs, setShowPrefs] = useState(false);
  const [draftProfile, setDraftProfile] = useState<StoreProfileData>(DEFAULT_STORE_PROFILE);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsNotice, setPrefsNotice] = useState<string | null>(null);

  // Audio recording state (MediaRecorder + optional Web Speech API transcript fallback)
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [audioSeconds, setAudioSeconds] = useState(0);
  const [liveVoiceTranscript, setLiveVoiceTranscript] = useState('');
  const [recordingError, setRecordingError] = useState<string | null>(null);

  const listEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const msgSeqRef = useRef(0);
  const hydratedServerHistoryRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const speechRecRef = useRef<any>(null);
  const liveTranscriptRef = useRef('');

  // Hydrate StoreProfile + persisted DB chat history on first open
  useEffect(() => {
    if (!isOpen) return;

    const localProf = readLocalStoreProfile();
    queueMicrotask(() => {
      setStoreProfile(localProf);
      setDraftProfile(localProf);
    });

    if (useServerApi && !hydratedServerHistoryRef.current) {
      let active = true;
      fetch('/api/agent/chat', { method: 'GET' })
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as {
            success?: boolean;
            data?: {
              storeProfile?: StoreProfileData;
              messages?: Array<{
                id: string;
                role: 'user' | 'assistant';
                content: string;
                detectedIntent?: CopilotIntent;
                proposedActions?: AgentProposedAction[];
              }>;
            };
          };
        })
        .then((payload) => {
          if (!active || !payload?.success || !payload.data) return;
          hydratedServerHistoryRef.current = true;
          const prof = payload.data.storeProfile ?? localProf;
          setStoreProfile(prof);
          setDraftProfile(prof);
          writeLocalStoreProfile(prof);

          const savedMsgs = payload.data.messages ?? [];
          if (savedMsgs.length > 0) {
            setMessages(
              savedMsgs.map((m) => ({
                id: m.id,
                role: m.role,
                content: m.content,
                detectedIntent: m.detectedIntent,
                proposedActions: m.proposedActions ?? [],
                actionStatus:
                  m.proposedActions && m.proposedActions.length > 0 ? 'pending' : undefined,
                mode: 'gemini',
              }))
            );
          } else {
            setMessages([buildWelcomeMessage(catalog, prof)]);
          }
        })
        .catch(() => {
          // Demo or offline mode falls back to local StoreProfile cleanly
        });

      return () => {
        active = false;
      };
    }
  }, [isOpen, useServerApi, catalog]);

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

  // Stop active recorder cleanly on drawer close or unmount
  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const sendToCopilot = async (params: {
    text?: string;
    audioBase64?: string;
    mimeType?: string;
  }) => {
    const trimmed = (params.text || '').trim();
    if ((!trimmed && !params.audioBase64) || isThinking) return;

    setRecordingError(null);
    setChatError(null);
    msgSeqRef.current += 1;
    const userMsgId = `u-${msgSeqRef.current}`;

    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: trimmed || 'Voice note recorded — processing...',
    };

    const historyPayload: AgentChatTurn[] = messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 1200),
    }));

    setMessages((prev) => [...prev, userMsg]);
    if (trimmed) setInput('');
    setIsThinking(true);

    let result: AgentResponsePayload | null = null;
    let serverErrorMsg: string | null = null;

    if (useServerApi) {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 25_000);
      try {
        const res = await fetch('/api/agent/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            message: trimmed,
            audioBase64: params.audioBase64,
            mimeType: params.mimeType,
            history: historyPayload,
            storeProfile: {
              shopName: storeProfile.shopName,
              ownerName: storeProfile.ownerName,
              preferredLanguage: storeProfile.preferredLanguage,
              lowStockThresholdDefault: storeProfile.lowStockThresholdDefault,
              tonePreference: storeProfile.tonePreference,
            },
            catalog,
            recentTransactions,
          }),
        });
        const json = (await res.json().catch(() => null)) as {
          success?: boolean;
          error?: string;
          data?: AgentResponsePayload;
        } | null;
        if (res.ok && json?.success && json.data) {
          result = json.data;
        } else if (
          res.status === 429 ||
          res.status === 415 ||
          res.status === 413 ||
          res.status === 400
        ) {
          serverErrorMsg = json?.error || `Request could not be processed (${res.status}).`;
        }
      } catch {
        serverErrorMsg = 'Connection delayed or interrupted. Using offline store analyzer.';
      } finally {
        window.clearTimeout(timeoutId);
      }
    }

    if (!result) {
      if (serverErrorMsg && catalog.length === 0) {
        setChatError(serverErrorMsg);
        setIsThinking(false);
        return;
      }
      if (serverErrorMsg) {
        setChatError(serverErrorMsg);
      }
      if (params.audioBase64 && !trimmed) {
        result = {
          reply: `${storeProfile.ownerName}, voice audio processing is unavailable right now. Please type your request in ${storeProfile.preferredLanguage}.`,
          detectedIntent: 'QA',
          proposedActions: [],
          proposedChanges: [],
          followUpSuggestions: ['What items are low in stock?', 'List all items & values'],
          mode: 'local',
        };
      } else {
        result = runLocalInventoryAgent(trimmed, catalog, historyPayload, {
          storeProfile,
          recentTransactions,
        });
      }
    }

    if (result.transcript && !trimmed) {
      const transcribed = result.transcript;
      setMessages((prev) =>
        prev.map((m) => (m.id === userMsgId ? { ...m, content: `Voice: "${transcribed}"` } : m))
      );
    }

    msgSeqRef.current += 1;
    const assistantMsg: ChatMessage = {
      id: `a-${msgSeqRef.current}`,
      role: 'assistant',
      content: result.reply,
      detectedIntent: result.detectedIntent,
      highlights: result.highlights,
      proposedActions: result.proposedActions,
      followUpSuggestions: result.followUpSuggestions,
      actionStatus: result.proposedActions.length > 0 ? 'pending' : undefined,
      mode: result.mode,
    };

    setMessages((prev) => [...prev, assistantMsg]);
    setIsThinking(false);
  };

  const toggleVoiceRecording = async () => {
    setRecordingError(null);

    if (isRecordingAudio) {
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setIsRecordingAudio(false);
      try {
        speechRecRef.current?.stop?.();
      } catch {
        // ignore speech stop errors
      }
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore stop errors
      }
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setRecordingError('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const candidateTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg',
        'audio/aac',
      ];
      const chosenType = candidateTypes.find((t) =>
        typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(t)
      );

      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);

      liveTranscriptRef.current = '';
      setLiveVoiceTranscript('');

      // Optional live Web Speech API caption + offline fallback transcript while recording raw audio
      try {
        const win = window as unknown as {
          SpeechRecognition?: new () => Record<string, unknown>;
          webkitSpeechRecognition?: new () => Record<string, unknown>;
        };
        const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
        if (SpeechRec) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const rec = new SpeechRec() as any;
          rec.lang =
            storeProfile.preferredLanguage === 'Telugu' ||
            storeProfile.preferredLanguage === 'Tenglish'
              ? 'te-IN'
              : storeProfile.preferredLanguage === 'Hindi'
              ? 'hi-IN'
              : 'en-IN';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (evt: {
            results?: ArrayLike<{ isFinal?: boolean; 0?: { transcript?: string } }>;
          }) => {
            if (!evt.results) return;
            let combined = '';
            for (let idx = 0; idx < evt.results.length; idx += 1) {
              combined += evt.results[idx]?.[0]?.transcript || '';
            }
            const clean = combined.trim();
            if (clean) {
              liveTranscriptRef.current = clean;
              setLiveVoiceTranscript(clean);
            }
          };
          rec.onerror = () => undefined;
          speechRecRef.current = rec;
          rec.start();
        }
      } catch {
        // Browser speech recognition optional
      }

      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        try {
          speechRecRef.current?.stop?.();
        } catch {
          // ignore
        }
        const mimeType = (recorder.mimeType || chosenType || 'audio/webm').split(';')[0];
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];
        const capturedText = liveTranscriptRef.current.trim();
        liveTranscriptRef.current = '';
        setLiveVoiceTranscript('');

        if (blob.size < 450 && !capturedText) {
          setRecordingError('Recording was too short. Hold/speak a bit longer.');
          return;
        }
        if (blob.size > MAX_CLIENT_AUDIO_BYTES) {
          setRecordingError('Recording exceeds the 5 MB limit.');
          return;
        }

        try {
          const audioBase64 = blob.size >= 450 ? await blobToBase64(blob) : undefined;
          await sendToCopilot({
            text: capturedText || undefined,
            audioBase64,
            mimeType: audioBase64 ? mimeType : undefined,
          });
        } catch {
          if (capturedText) {
            await sendToCopilot({ text: capturedText });
          } else {
            setRecordingError('Unable to encode audio clip.');
          }
        }
      };

      mediaRecorderRef.current = recorder;
      setAudioSeconds(0);
      setIsRecordingAudio(true);
      recordTimerRef.current = window.setInterval(() => {
        setAudioSeconds((s) => s + 1);
      }, 1000);
      recorder.start();
    } catch {
      setRecordingError('Microphone permission denied. Type your question or allow mic access.');
      setIsRecordingAudio(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    setPrefsNotice(null);

    const cleaned: StoreProfileData = {
      shopName: draftProfile.shopName.trim() || DEFAULT_STORE_PROFILE.shopName,
      ownerName: draftProfile.ownerName.trim() || DEFAULT_STORE_PROFILE.ownerName,
      preferredLanguage: draftProfile.preferredLanguage,
      lowStockThresholdDefault: Math.max(0, Number(draftProfile.lowStockThresholdDefault) || 10),
      tonePreference: draftProfile.tonePreference,
    };

    writeLocalStoreProfile(cleaned);
    setStoreProfile(cleaned);

    if (useServerApi) {
      try {
        const res = await fetch('/api/store-profile', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(cleaned),
        });
        if (res.ok) {
          const json = (await res.json()) as { success?: boolean; data?: StoreProfileData };
          if (json?.success && json.data) {
            setStoreProfile(json.data);
            setDraftProfile(json.data);
            writeLocalStoreProfile(json.data);
          }
        }
      } catch {
        // Offline / demo profile already persisted in localStorage
      }
    }

    setSavingPrefs(false);
    setPrefsNotice('Saved');
    window.setTimeout(() => {
      setPrefsNotice(null);
      setShowPrefs(false);
    }, 800);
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
      msgSeqRef.current += 1;
      const summaryCount = target.proposedActions.length;
      const confirmNote: ChatMessage = {
        id: `a-applied-${msgSeqRef.current}`,
        role: 'assistant',
        content: `Updated ${summaryCount} inventory change${summaryCount === 1 ? '' : 's'} in your store ledger.`,
        detectedIntent: 'STOCK_ACTION',
        mode: target.mode ?? 'local',
      };
      setMessages((prev) => [
        ...prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'applied' as const } : m)),
        confirmNote,
      ]);
    } catch (error: unknown) {
      const errMsg = error instanceof Error ? error.message : 'Failed to apply update.';
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, actionStatus: 'error', actionError: errMsg } : m
        )
      );
    }
  };

  const handleUpdateAdjustQty = (messageId: string, actionId: string, nextQty: number) => {
    const safeQty = Number.isFinite(nextQty) && nextQty > 0 ? Number(nextQty.toFixed(3)) : 1;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              proposedActions: m.proposedActions?.map((act) => {
                if (act.id !== actionId || act.type !== 'ADJUST_STOCK') return act;
                const projected =
                  act.direction === 'SALE'
                    ? Math.max(0, Number((act.currentStock - safeQty).toFixed(3)))
                    : Number((act.currentStock + safeQty).toFixed(3));
                return { ...act, quantity: safeQty, projectedStock: projected };
              }),
            }
          : m
      )
    );
  };

  const handleDismissActions = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, actionStatus: 'dismissed' } : m))
    );
  };

  const handleUpdateCreatePrice = (messageId: string, actionId: string, nextPrice: number) => {
    const safePrice = Number.isFinite(nextPrice) && nextPrice >= 0 ? Number(nextPrice.toFixed(2)) : 0;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId
          ? {
              ...m,
              proposedActions: m.proposedActions?.map((act) =>
                act.id === actionId && act.type === 'CREATE_ITEM'
                  ? { ...act, unitPrice: safePrice }
                  : act
              ),
            }
          : m
      )
    );
  };

  const handleResetChat = async () => {
    if (useServerApi) {
      fetch('/api/agent/chat', { method: 'DELETE' }).catch(() => undefined);
    }
    setMessages([buildWelcomeMessage(catalog, storeProfile)]);
    setInput('');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[85] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`${storeProfile.shopName} Store Copilot`}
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

          {/* Slide-over Warm Paper Copilot Panel */}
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
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] truncate">
                      {storeProfile.shopName} · {storeProfile.preferredLanguage}
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1C1917] shrink-0" aria-hidden="true" />
                  </div>
                  <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl leading-none text-[#1C1917] truncate">
                    Store Copilot
                  </h2>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setDraftProfile(storeProfile);
                    setShowPrefs((prev) => !prev);
                  }}
                  title="Store Copilot preferences"
                  aria-label="Store preferences"
                  aria-pressed={showPrefs}
                  className={`h-9 w-9 sm:h-8 sm:w-8 border flex items-center justify-center cursor-pointer transition-colors touch-manipulation ${
                    showPrefs
                      ? 'border-[#1C1917] bg-[#1C1917] text-[#FAF8F5]'
                      : 'border-[#E2DDD5] bg-[#F3F0EA] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </button>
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
                  aria-label="Close Store Copilot"
                  className="h-9 w-9 sm:h-8 sm:w-8 border border-[#E2DDD5] bg-[#F3F0EA] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917] flex items-center justify-center cursor-pointer transition-colors touch-manipulation"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Collapsible Personalization Panel (Warm Parchment #EFECE6) */}
            {showPrefs && (
              <form
                onSubmit={handleSavePrefs}
                className="px-4 py-3 border-b border-[#D8D2C8] bg-[#EFECE6] space-y-2.5 shrink-0"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C]">
                    Store Personalization
                  </span>
                  {prefsNotice && (
                    <span className="font-mono text-[10px] text-[#1C1917]">{prefsNotice}</span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                      Shop Name
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={draftProfile.shopName}
                      onChange={(e) =>
                        setDraftProfile((p) => ({ ...p, shopName: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                      Owner Name
                    </span>
                    <input
                      type="text"
                      maxLength={80}
                      value={draftProfile.ownerName}
                      onChange={(e) =>
                        setDraftProfile((p) => ({ ...p, ownerName: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 border border-[#D8D2C8] bg-[#FAF8F5] text-base sm:text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                      Language
                    </span>
                    <select
                      value={draftProfile.preferredLanguage}
                      onChange={(e) =>
                        setDraftProfile((p) => ({
                          ...p,
                          preferredLanguage: e.target
                            .value as StoreProfileData['preferredLanguage'],
                        }))
                      }
                      className="w-full px-2 py-1.5 border border-[#D8D2C8] bg-[#FAF8F5] text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    >
                      {LANGUAGES.map((lang) => (
                        <option key={lang} value={lang}>
                          {lang}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                      Low-Stock Min
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={draftProfile.lowStockThresholdDefault}
                      onChange={(e) =>
                        setDraftProfile((p) => ({
                          ...p,
                          lowStockThresholdDefault: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full px-2 py-1.5 border border-[#D8D2C8] bg-[#FAF8F5] font-mono tabular-nums text-base sm:text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    />
                  </label>

                  <label className="block">
                    <span className="block text-[9px] font-mono uppercase text-[#78716C] mb-0.5">
                      Tone
                    </span>
                    <select
                      value={draftProfile.tonePreference}
                      onChange={(e) =>
                        setDraftProfile((p) => ({
                          ...p,
                          tonePreference: e.target.value === 'detailed' ? 'detailed' : 'concise',
                        }))
                      }
                      className="w-full px-2 py-1.5 border border-[#D8D2C8] bg-[#FAF8F5] text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                    >
                      <option value="concise">Concise</option>
                      <option value="detailed">Detailed</option>
                    </select>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPrefs(false)}
                    className="px-2.5 py-1 border border-[#D8D2C8] bg-[#FAF8F5] text-[11px] text-[#78716C] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPrefs}
                    className="px-3 py-1 border border-[#C84B31] bg-[#C84B31] text-[#FAF8F5] text-[11px] font-medium cursor-pointer disabled:opacity-50"
                  >
                    {savingPrefs ? 'Saving…' : 'Save Preferences'}
                  </button>
                </div>
              </form>
            )}

            {/* Quick Suggestion Chips */}
            <div className="px-4 py-2.5 border-b border-[#E2DDD5] bg-[#F3F0EA] flex items-center gap-1.5 overflow-x-auto touch-pan-x shrink-0">
              <Sparkles className="h-3.5 w-3.5 text-[#78716C] shrink-0 mr-0.5" />
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isThinking}
                  onClick={() => sendToCopilot({ text: prompt })}
                  className="px-2.5 py-1.5 sm:py-1 border border-[#E2DDD5] bg-[#FAF8F5] hover:border-[#1C1917] text-[11px] text-[#1C1917] whitespace-nowrap cursor-pointer transition-colors shrink-0 disabled:opacity-50 touch-manipulation"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Chat Transcript */}
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden touch-pan-y overscroll-contain px-3.5 sm:px-4 py-4 space-y-4 bg-[#F3F0EA]">
              {messages.map((msg, msgIdx) => {
                const isUser = msg.role === 'user';
                const isLastAssistant = !isUser && msgIdx === messages.length - 1;

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#78716C]">
                        {isUser
                          ? storeProfile.ownerName
                          : `Copilot · ${msg.mode === 'gemini' ? 'Gemini AI' : 'Grounded Store'}`}
                      </span>
                      {!isUser && msg.detectedIntent && (
                        <span className="px-1.5 py-0.5 border border-[#E2DDD5] bg-[#FAF8F5] font-mono text-[8px] uppercase tracking-[0.06em] text-[#78716C]">
                          {msg.detectedIntent.replace('_', ' ')}
                        </span>
                      )}
                    </div>

                    <div
                      className={`max-w-[94%] sm:max-w-[92%] border p-3.5 text-[13px] sm:text-xs leading-relaxed break-words ${
                        isUser
                          ? 'bg-[#1C1917] text-[#FAF8F5] border-[#1C1917]'
                          : 'bg-[#FAF8F5] text-[#1C1917] border-[#E2DDD5]'
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      ) : (
                        <MarkdownMessage content={msg.content} />
                      )}

                      {/* Key Insight Metrics */}
                      {msg.highlights && msg.highlights.length > 0 && (
                        <div className="mt-3 pt-2.5 border-t border-[#E2DDD5] grid grid-cols-2 gap-1.5 sm:gap-2">
                          {msg.highlights.map((h, idx) => (
                            <div
                              key={`${h.label}-${idx}`}
                              className="p-2 bg-[#EFECE6] border border-[#E2DDD5] min-w-0"
                            >
                              <p className="text-[9px] font-mono uppercase tracking-[0.06em] text-[#78716C] truncate">
                                {h.label}
                              </p>
                              <p
                                className={`font-mono tabular-nums text-xs font-medium mt-0.5 truncate ${
                                  h.tone === 'warning' ? 'text-[#C84B31]' : 'text-[#1C1917]'
                                }`}
                              >
                                {h.value}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Human-in-the-Loop Confirmation Card */}
                      {msg.proposedActions && msg.proposedActions.length > 0 && (
                        <div className="mt-3 p-3 bg-[#EFECE6] border border-[#1C1917] space-y-2.5">
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#D8D2C8]">
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#1C1917] font-medium">
                              Confirm Store Update ({msg.proposedActions.length})
                            </span>
                            {msg.actionStatus === 'applied' && (
                              <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#1C1917]">
                                <Check className="h-3 w-3" /> Approved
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
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-medium text-[#1C1917] truncate">
                                      {act.productName}
                                    </span>
                                    <div className="flex items-center gap-1.5 font-mono tabular-nums shrink-0 text-[#1C1917]">
                                      {(msg.actionStatus === 'pending' ||
                                        msg.actionStatus === 'error') && (
                                        <span className="inline-flex items-center border border-[#D8D2C8] bg-[#FAF8F5]">
                                          <button
                                            type="button"
                                            aria-label={`Decrease quantity for ${act.productName}`}
                                            onClick={() =>
                                              handleUpdateAdjustQty(
                                                msg.id,
                                                act.id,
                                                Math.max(1, act.quantity - 1)
                                              )
                                            }
                                            className="px-1.5 py-0.5 text-[10px] hover:bg-[#EFECE6]"
                                          >
                                            −
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`Increase quantity for ${act.productName}`}
                                            onClick={() =>
                                              handleUpdateAdjustQty(msg.id, act.id, act.quantity + 1)
                                            }
                                            className="px-1.5 py-0.5 text-[10px] border-l border-[#D8D2C8] hover:bg-[#EFECE6]"
                                          >
                                            +
                                          </button>
                                        </span>
                                      )}
                                      <span>
                                        {act.direction === 'RESTOCK' ? '+' : '−'}
                                        {act.quantity} {act.unit || ''} ({act.currentStock} →{' '}
                                        {act.projectedStock})
                                      </span>
                                    </div>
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
                                        act.newStock !== undefined
                                          ? `Stock → ${act.newStock}`
                                          : null,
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
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-medium text-[#1C1917] truncate">
                                      New: {act.name} ({act.category})
                                    </span>
                                    {msg.actionStatus === 'pending' || msg.actionStatus === 'error' ? (
                                      <label className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0 text-[#1C1917]">
                                        <span className="text-[#78716C]">{act.stockCount} × ₹</span>
                                        <input
                                          type="number"
                                          min="0"
                                          step="0.01"
                                          aria-label={`Unit price for ${act.name}`}
                                          value={act.unitPrice}
                                          onChange={(e) =>
                                            handleUpdateCreatePrice(
                                              msg.id,
                                              act.id,
                                              parseFloat(e.target.value)
                                            )
                                          }
                                          className="w-16 px-1.5 py-0.5 border border-[#D8D2C8] bg-[#FAF8F5] text-right font-mono tabular-nums text-xs text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                                        />
                                      </label>
                                    ) : (
                                      <span className="font-mono tabular-nums shrink-0 text-[#78716C]">
                                        {act.stockCount} @ {formatInr(act.unitPrice)}
                                      </span>
                                    )}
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
                                Approve &amp; Update Stock
                              </button>
                            </div>
                          )}

                          {msg.actionStatus === 'applying' && (
                            <p className="text-[10px] font-mono uppercase tracking-[0.06em] text-[#78716C] text-right">
                              Updating store ledger…
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Follow-up Suggestions under latest assistant message */}
                    {isLastAssistant &&
                      msg.followUpSuggestions &&
                      msg.followUpSuggestions.length > 0 &&
                      !isThinking && (
                        <div className="mt-2 flex flex-wrap gap-1.5 max-w-[94%]">
                          {msg.followUpSuggestions.map((sug) => (
                            <button
                              key={sug}
                              type="button"
                              onClick={() => sendToCopilot({ text: sug })}
                              className="px-2.5 py-1 border border-[#D8D2C8] bg-[#FAF8F5] hover:border-[#1C1917] text-[11px] text-[#1C1917] cursor-pointer transition-colors touch-manipulation"
                            >
                              {sug}
                            </button>
                          ))}
                        </div>
                      )}
                  </div>
                );
              })}

              {isThinking && (
                <div className="flex flex-col items-start">
                  <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-[#78716C] mb-1">
                    Copilot
                  </span>
                  <div className="border border-[#E2DDD5] bg-[#FAF8F5] px-3.5 py-2.5 text-xs text-[#78716C] font-mono">
                    Checking {storeProfile.shopName} ledger…
                  </div>
                </div>
              )}

              <div ref={listEndRef} />
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendToCopilot({ text: input });
              }}
              style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom))' }}
              className="p-3.5 border-t border-[#E2DDD5] bg-[#FAF8F5] shrink-0 space-y-2"
            >
              {chatError && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 border border-[#C84B31] bg-[#FAF8F5] text-[11px] text-[#C84B31]">
                  <span>{chatError}</span>
                  <button
                    type="button"
                    onClick={() => setChatError(null)}
                    aria-label="Dismiss error"
                    className="shrink-0 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {recordingError && (
                <p className="text-[11px] font-mono text-[#C84B31]">{recordingError}</p>
              )}
              {isRecordingAudio && (
                <div className="px-2.5 py-1.5 border border-[#C84B31] bg-[#EFECE6] text-[11px] font-mono text-[#C84B31] space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span>Recording voice note… {audioSeconds}s</span>
                    <span>Tap Stop to send</span>
                  </div>
                  {liveVoiceTranscript && (
                    <p className="text-[10px] text-[#1C1917] font-sans truncate">
                      “{liveVoiceTranscript}”
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  maxLength={1000}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Ask in ${storeProfile.preferredLanguage} or English...`}
                  className="flex-1 min-w-0 h-10 sm:h-9 px-3 bg-[#F3F0EA] border border-[#E2DDD5] text-base sm:text-xs text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
                />

                <button
                  type="button"
                  disabled={isThinking}
                  onClick={toggleVoiceRecording}
                  aria-label={isRecordingAudio ? 'Stop voice recording' : 'Record voice note'}
                  title={isRecordingAudio ? 'Stop & send voice note' : 'Record voice note'}
                  className={`h-10 w-10 sm:h-9 sm:w-9 border flex items-center justify-center cursor-pointer transition-colors shrink-0 touch-manipulation ${
                    isRecordingAudio
                      ? 'border-[#C84B31] bg-[#C84B31] text-[#FAF8F5]'
                      : 'border-[#E2DDD5] bg-[#FAF8F5] text-[#78716C] hover:border-[#1C1917] hover:text-[#1C1917]'
                  }`}
                >
                  {isRecordingAudio ? (
                    <Square className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="submit"
                  disabled={!input.trim() || isThinking || isRecordingAudio}
                  aria-label="Send message"
                  className="h-10 sm:h-9 px-4 sm:px-3.5 border border-[#1C1917] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] disabled:opacity-40 flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors shrink-0 touch-manipulation"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Ask</span>
                </button>
              </div>
              <p className="text-[10px] font-mono text-[#78716C]">
                Supports Hindi, Telugu, Hinglish, Tenglish &amp; English · Confirm before stock edits
              </p>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
