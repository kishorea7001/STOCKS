'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/layout/AppLayout';
import { AppHeader } from '@/components/layout/AppHeader';
import { NavItemKey } from '@/components/layout/Sidebar';
import { OverviewPlaceholder } from '@/components/dashboard/OverviewPlaceholder';
import { ProductsView, ProductItem } from '@/components/views/ProductsView';
import { LeftoverStockView } from '@/components/views/LeftoverStockView';
import { AlertsView } from '@/components/views/AlertsView';
import { SettingsView } from '@/components/views/SettingsView';
import { AboutView } from '@/components/views/AboutView';
import { VoiceCommandModal } from '@/components/voice/VoiceCommandModal';
import { InvoiceWaybillModal } from '@/components/invoice/InvoiceWaybillModal';
import { InventoryAgentDrawer } from '@/components/agent/InventoryAgentDrawer';
import { AgentProposedAction } from '@/lib/agent-types';
import { InvoiceDocumentType, InvoiceLineItem } from '@/lib/invoice-waybill';
import { AnimatedListItem } from '@/components/reactbits/AnimatedList';
import {
  fetchInventory,
  fetchCurrentUser,
  logoutUser,
  createInventoryProduct,
  updateInventoryProduct,
  updateInventoryStock,
  adjustInventoryStock,
  deleteInventoryProduct,
  confirmInventoryBatch,
  resetInventoryDemo,
  UnauthorizedError,
} from '@/lib/inventory-client';
import { CheckCircle2, AlertCircle, Volume2, Bot } from 'lucide-react';

const wordToNum: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90, hundred: 100,
};

function extractQuantity(text: string): number | null {
  const lower = text.toLowerCase();

  // 1. Check for "to <number>" (e.g. "update rice count to 50", "set to 20")
  const toMatch = lower.match(/(?:to|set to)\s*(\d+(?:\.\d+)?)/);
  if (toMatch) {
    return parseFloat(toMatch[1]);
  }

  // 2. Direct number anywhere (e.g. "5kg", "5 kg", "50", "2.5")
  const match = text.match(/\d+(?:\.\d+)?/);
  if (match) {
    return parseFloat(match[0]);
  }

  // 3. English word numbers ("five", "ten", etc.)
  const words = lower.split(/[\s-]+/);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (wordToNum[w] !== undefined) {
      if (i + 1 < words.length && wordToNum[words[i + 1]] !== undefined && wordToNum[words[i + 1]] < 10) {
        return wordToNum[w] + wordToNum[words[i + 1]];
      }
      return wordToNum[w];
    }
  }
  return null;
}

/**
 * Text-to-speech audio feedback to verbally confirm voice commands
 */
function speakFeedback(text: string) {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.05;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    } catch {
      // Audio playback error ignored safely
    }
  }
}

function findMatchingProduct(text: string, productList: ProductItem[]): ProductItem | undefined {
  const lower = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');

  // 1. Direct name match
  for (const p of productList) {
    if (lower.includes(p.name.toLowerCase())) return p;
  }

  // 2. Keyword mapping dictionary
  const map: { keywords: string[]; match: (p: ProductItem) => boolean }[] = [
    {
      keywords: ['rice', 'basmati', 'chawal'],
      match: (p) => p.name.toLowerCase().includes('rice') || p.id === '1',
    },
    {
      keywords: ['sugar', 'cheeni', 'shakar', 'sweet'],
      match: (p) => p.name.toLowerCase().includes('sugar') || p.id === '2',
    },
    {
      keywords: ['oil', 'cooking oil', 'sunflower', 'tel'],
      match: (p) => p.name.toLowerCase().includes('oil') || p.id === '3',
    },
    {
      keywords: ['milk', 'doodh', 'toned milk', 'dairy'],
      match: (p) => p.name.toLowerCase().includes('milk') || p.id === '4',
    },
    {
      keywords: ['tea', 'chai', 'tea powder', 'patti'],
      match: (p) => p.name.toLowerCase().includes('tea') || p.id === '5',
    },
    {
      keywords: ['soap', 'bathing soap', 'sabun', 'bath soap'],
      match: (p) => p.name.toLowerCase().includes('soap') || p.id === '6',
    },
    {
      keywords: ['biscuit', 'biscuits', 'marie', 'cookie', 'cookies'],
      match: (p) => p.name.toLowerCase().includes('biscuit') || p.id === '7',
    },
    {
      keywords: ['dal', 'toor', 'toor dal', 'pulses', 'lentil', 'lentils', 'arhar'],
      match: (p) => p.name.toLowerCase().includes('dal') || p.id === '8',
    },
    {
      keywords: ['wheat', 'atta', 'flour', 'gehun'],
      match: (p) => p.name.toLowerCase().includes('wheat') || p.name.toLowerCase().includes('atta') || p.id === '9',
    },
    {
      keywords: ['detergent', 'washing powder', 'surf', 'washing detergent', 'powder'],
      match: (p) => p.name.toLowerCase().includes('detergent') || p.id === '10',
    },
  ];

  for (const entry of map) {
    if (entry.keywords.some((kw) => lower.split(/\s+/).includes(kw) || lower.includes(kw))) {
      const found = productList.find(entry.match);
      if (found) return found;
    }
  }

  // 3. Sub-word match
  const tokens = lower.split(/\s+/);
  for (const p of productList) {
    const pTokens = p.name.toLowerCase().split(/\s+/);
    if (tokens.some((t) => t.length >= 4 && pTokens.some((pt) => pt.includes(t) || t.includes(pt)))) {
      return p;
    }
  }

  return undefined;
}

const INITIAL_ACTIVITY_FEED: AnimatedListItem[] = [
  { id: 'init-1', title: 'Basmati Rice stock verified', meta: '50 kg', tone: 'success' },
  { id: 'init-2', title: 'Low Stock: Toned Milk Packets', meta: '20 pkts', tone: 'alert' },
  { id: 'init-3', title: 'Low Stock: Premium Tea Powder', meta: '15.5 kg', tone: 'alert' },
];

export default function TalkStockApp() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<NavItemKey>('home');
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [activityFeed, setActivityFeed] = useState<AnimatedListItem[]>(INITIAL_ACTIVITY_FEED);
  const [loadingReset, setLoadingReset] = useState(false);
  const [loadingRefresh, setLoadingRefresh] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [isAgentOpen, setIsAgentOpen] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [speechFeedback, setSpeechFeedback] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'alert' } | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  const latestTranscriptRef = useRef<string>('');
  const hasExecutedRef = useRef<boolean>(false);
  const snapshotVersionRef = useRef(0);

  const pushActivity = useCallback((title: string, meta: string, tone: 'success' | 'info' | 'alert' = 'info') => {
    setActivityFeed((prev) => [
      { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title, meta, tone },
      ...prev.slice(0, 4),
    ]);
  }, []);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'alert' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  }, []);

  const handleAuthRedirect = useCallback(() => {
    router.replace('/login?next=/dashboard');
  }, [router]);

  const handleDeductForInvoice = useCallback(
    async (lines: InvoiceLineItem[], docNumber: string, docType: InvoiceDocumentType) => {
      const changes = lines
        .filter((line) => Boolean(line.productId) && line.qty > 0)
        .map((line) => ({
          productId: line.productId as string,
          action: 'SALE' as const,
          quantity: line.qty,
        }));
      if (changes.length === 0) return;

      try {
        const updated = await confirmInventoryBatch(
          `Issued ${docType === 'WAYBILL' ? 'Waybill' : 'Invoice'} ${docNumber}`,
          changes
        );
        snapshotVersionRef.current += 1;
        setProducts(updated);
        pushActivity(
          `${docType === 'WAYBILL' ? 'Waybill' : 'Invoice'} ${docNumber}`,
          `${changes.length} item(s)`,
          'info'
        );
        showToast(
          `${docType === 'WAYBILL' ? 'Waybill' : 'Invoice'} ${docNumber} issued & stock updated.`,
          'success'
        );
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        throw error;
      }
    },
    [pushActivity, showToast, handleAuthRedirect]
  );

  const invoiceCatalog = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        sku: p.id.slice(0, 8).toUpperCase(),
        name: p.name,
        category: p.category,
        unit: p.unit,
        availableStock: p.currentStock,
        unitPrice: p.pricePerUnit,
      })),
    [products]
  );

  const agentCatalog = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        name: p.name,
        category: p.category,
        stockCount: p.currentStock,
        reorderThreshold: 20,
        unitPrice: p.pricePerUnit,
        unit: p.unit,
      })),
    [products]
  );

  const handleApplyAgentActions = useCallback(
    async (actions: AgentProposedAction[]) => {
      try {
        const stockChanges = actions
          .filter(
            (a): a is Extract<AgentProposedAction, { type: 'ADJUST_STOCK' }> =>
              a.type === 'ADJUST_STOCK'
          )
          .map((a) => ({
            productId: a.productId,
            action: a.direction,
            quantity: a.quantity,
          }));

        if (stockChanges.length > 0) {
          const updatedList = await confirmInventoryBatch(
            'Applied via TalkStock AI Agent',
            stockChanges
          );
          snapshotVersionRef.current += 1;
          setProducts(updatedList);
          pushActivity('AI Agent Batch', `${stockChanges.length} updated`, 'success');
        }

        for (const act of actions) {
          if (act.type === 'EDIT_ITEM') {
            const updated = await updateInventoryProduct(act.productId, {
              ...(act.newName ? { name: act.newName } : {}),
              ...(act.newCategory ? { category: act.newCategory } : {}),
              ...(act.newPrice !== undefined ? { pricePerUnit: act.newPrice } : {}),
              ...(act.newStock !== undefined ? { currentStock: act.newStock } : {}),
              rawTranscript: 'Updated via TalkStock AI Agent.',
            });
            snapshotVersionRef.current += 1;
            setProducts((prev) => prev.map((item) => (item.id === act.productId ? updated : item)));
            pushActivity(`AI Edited ${updated.name}`, `${updated.currentStock} ${updated.unit}`, 'info');
          } else if (act.type === 'CREATE_ITEM') {
            const created = await createInventoryProduct({
              name: act.name,
              category: act.category,
              currentStock: act.stockCount,
              unit: act.unit || 'units',
              pricePerUnit: act.unitPrice,
            });
            snapshotVersionRef.current += 1;
            setProducts((prev) => [created, ...prev]);
            pushActivity(`AI Created ${created.name}`, `${created.currentStock} ${created.unit}`, 'success');
          }
        }

        showToast(
          `Applied ${actions.length} AI agent change${actions.length === 1 ? '' : 's'}.`,
          'success'
        );
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        throw error;
      }
    },
    [pushActivity, showToast, handleAuthRedirect]
  );

  const handleSignOut = useCallback(async () => {
    await logoutUser();
    router.replace('/login');
  }, [router]);

  const loadFromDatabase = useCallback(async (showNotification = false) => {
    const version = ++snapshotVersionRef.current;
    try {
      const items = await fetchInventory();
      if (snapshotVersionRef.current !== version) return;
      setProducts(items);
      setDbError(null);
      if (showNotification) {
        showToast('Dashboard refreshed with latest PostgreSQL inventory!', 'info');
      }
    } catch (error: unknown) {
      if (snapshotVersionRef.current !== version) return;
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Unable to connect to PostgreSQL database.';
      setDbError(msg);
      if (showNotification) {
        showToast('Failed to reach PostgreSQL database.', 'alert');
      }
    } finally {
      if (snapshotVersionRef.current === version) {
        setLoadingProducts(false);
        setLoadingRefresh(false);
      }
    }
  }, [showToast, handleAuthRedirect]);

  useEffect(() => {
    let active = true;
    const version = ++snapshotVersionRef.current;

    if (typeof window !== 'undefined') {
      const tab = new URLSearchParams(window.location.search).get('tab');
      if (tab === 'home' || tab === 'products' || tab === 'leftover' || tab === 'alerts' || tab === 'settings' || tab === 'about') {
        queueMicrotask(() => {
          if (active) setActiveTab(tab);
        });
      }
    }

    fetchCurrentUser()
      .then((user) => {
        if (!active) return;
        if (!user) {
          router.replace('/login?next=/dashboard');
          return;
        }
        setUserEmail(user.email);
      })
      .catch(() => undefined);

    fetchInventory()
      .then((items) => {
        if (!active || snapshotVersionRef.current !== version) return;
        setProducts(items);
        setDbError(null);
      })
      .catch((error: unknown) => {
        if (!active || snapshotVersionRef.current !== version) return;
        if (error instanceof UnauthorizedError) {
          router.replace('/login?next=/dashboard');
          return;
        }
        const msg = error instanceof Error ? error.message : 'Unable to connect to PostgreSQL database.';
        setDbError(msg);
      })
      .finally(() => {
        if (active && snapshotVersionRef.current === version) {
          setLoadingProducts(false);
          setLoadingRefresh(false);
        }
      });

    return () => {
      active = false;
    };
  }, [router]);

  // Quick Action 1: Reset Demo (requires explicit confirmation; preserves custom products & audit logs)
  const handleResetDemo = useCallback(async () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        'Restore the 10 demo baseline products? Your custom products and audit logs will be preserved.'
      )
    ) {
      return;
    }

    setLoadingReset(true);
    try {
      const refreshed = await resetInventoryDemo();
      snapshotVersionRef.current += 1;
      setProducts(refreshed);
      setDbError(null);
      setActivityFeed(INITIAL_ACTIVITY_FEED);
      setSpeechFeedback(null);
      setSpeechError(null);
      setLiveTranscript('');
      speakFeedback('Demo baseline products restored.');
      showToast('Demo baseline restored (custom products & logs preserved)!', 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to reset database.';
      showToast(msg, 'alert');
    } finally {
      setLoadingReset(false);
    }
  }, [showToast, handleAuthRedirect]);

  // Quick Action 2: Refresh (Reloads latest products from PostgreSQL)
  const handleRefresh = useCallback(() => {
    setLoadingRefresh(true);
    loadFromDatabase(true);
  }, [loadFromDatabase]);

  // Quick Action 3: Settings
  const handleOpenSettings = () => {
    setActiveTab('settings');
  };

  // Core Command Processor for both live microphone and sample buttons
  const executeCommand = useCallback(async (commandText: string) => {
    const raw = commandText.trim();
    if (!raw) return;

    const lower = raw.toLowerCase();

    // 1. Strict explicit reset command (cannot accidentally match "reset stock of rice")
    if (
      /^(?:please\s+)?reset\s+(?:the\s+)?demo(?:\s+inventory|\s+data|\s+baseline)?[.!]?$/.test(
        lower
      )
    ) {
      await handleResetDemo();
      return;
    }

    // 2. Restock all command
    if (lower.includes('restock all') || lower.includes('replenish all') || lower.includes('stock all') || lower.includes('sab restock')) {
      const lowItems = products.filter((item) => item.currentStock <= 20);
      if (lowItems.length === 0) {
        const msg = 'No low-stock items currently need restocking.';
        setSpeechFeedback(msg);
        showToast(msg, 'info');
        return;
      }
      try {
        const updatedInventory = await confirmInventoryBatch(
          raw,
          lowItems.map((item) => ({ productId: item.id, action: 'RESTOCK', quantity: 25 }))
        );
        snapshotVersionRef.current += 1;
        setProducts(updatedInventory);
        const msg = 'Restocked all low inventory items above minimum threshold.';
        setSpeechFeedback(msg);
        speakFeedback(msg);
        pushActivity('Voice: Restocked all low-stock items', '+25 units', 'success');
        showToast('Voice update: All low stock items restocked in PostgreSQL!', 'success');
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        const msg = error instanceof Error ? error.message : 'Failed to restock low items.';
        setSpeechFeedback(msg);
        showToast(msg, 'alert');
      }
      return;
    }

    // 3. Match product
    const targetProduct = findMatchingProduct(raw, products);

    if (!targetProduct) {
      setSpeechFeedback(`Recognized: "${raw}" (No matching product)`);
      showToast(`Heard: "${raw}". Mention a product from your inventory.`, 'alert');
      return;
    }

    const qty = extractQuantity(raw);

    // 1. SET / UPDATE EXACT COUNT ACTION (requires an explicit quantity)
    if (
      lower.includes('update') ||
      lower.includes('set to') ||
      lower.includes('count to') ||
      lower.includes('change to') ||
      lower.includes('make it') ||
      lower.includes('set ')
    ) {
      if (qty === null) {
        const msg = `Please specify a quantity for ${targetProduct.name} (for example: "Set ${targetProduct.name} to 50").`;
        setSpeechFeedback(msg);
        speakFeedback(msg);
        showToast(msg, 'alert');
        return;
      }
      try {
        const updated = await updateInventoryStock(targetProduct.id, qty, raw);
        snapshotVersionRef.current += 1;
        setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updated : p)));
        const msg = `Updated ${targetProduct.name} stock count to ${updated.currentStock} ${targetProduct.unit}.`;
        setSpeechFeedback(msg);
        speakFeedback(msg);
        pushActivity(`Set ${targetProduct.name}`, `${updated.currentStock} ${targetProduct.unit}`, updated.currentStock <= 20 ? 'alert' : 'success');
        showToast(msg, 'success');
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        const msg = error instanceof Error ? error.message : 'Failed to update stock count.';
        showToast(msg, 'alert');
      }
      return;
    }

    // 2. ADD / RESTOCK ACTION (atomic relative delta on current DB value)
    if (
      lower.includes('add') ||
      lower.includes('restock') ||
      lower.includes('bought') ||
      lower.includes('buy') ||
      lower.includes('plus') ||
      lower.includes('received') ||
      lower.includes('receive') ||
      lower.includes('purchase') ||
      lower.includes('aaya') ||
      lower.includes('replenish')
    ) {
      const addition = qty !== null ? qty : 20;
      try {
        const updated = await adjustInventoryStock(targetProduct.id, addition, raw);
        snapshotVersionRef.current += 1;
        setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updated : p)));
        const msg = `Restocked +${addition} ${targetProduct.unit} of ${targetProduct.name}. New count: ${updated.currentStock} ${targetProduct.unit}.`;
        setSpeechFeedback(msg);
        speakFeedback(msg);
        pushActivity(`Restocked ${targetProduct.name}`, `+${addition} ${targetProduct.unit}`, 'success');
        showToast(msg, 'success');
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        const msg = error instanceof Error ? error.message : 'Failed to restock item.';
        showToast(msg, 'alert');
      }
      return;
    }

    // 3. DEDUCT / SUBTRACT / SELL / LEFT ACTION (atomic negative delta on current DB value)
    if (
      lower.includes('left') ||
      lower.includes('sold') ||
      lower.includes('sell') ||
      lower.includes('sale') ||
      lower.includes('minus') ||
      lower.includes('deduct') ||
      lower.includes('remove') ||
      lower.includes('subtract') ||
      lower.includes('bik gaya') ||
      lower.includes('becha') ||
      lower.includes('reduce') ||
      lower.includes('less') ||
      lower.includes('used') ||
      lower.includes('taken')
    ) {
      const deduction = qty !== null ? qty : 5;
      try {
        const updated = await adjustInventoryStock(targetProduct.id, -deduction, raw);
        snapshotVersionRef.current += 1;
        setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updated : p)));
        const msg = `Subtracted ${deduction} ${targetProduct.unit} from ${targetProduct.name}. New stock: ${updated.currentStock} ${targetProduct.unit}.`;
        setSpeechFeedback(msg);
        speakFeedback(msg);
        pushActivity(`Deducted ${targetProduct.name}`, `${updated.currentStock} ${targetProduct.unit} left`, updated.currentStock <= 20 ? 'alert' : 'info');
        showToast(msg, 'success');
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        const msg = error instanceof Error ? error.message : 'Failed to deduct stock.';
        showToast(msg, 'alert');
      }
      return;
    }

    // 4. Fallback: if a number was mentioned without a specific verb (e.g. "rice 45")
    if (qty !== null) {
      try {
        const updated = await updateInventoryStock(targetProduct.id, qty, raw);
        snapshotVersionRef.current += 1;
        setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updated : p)));
        const msg = `Updated ${targetProduct.name} stock count to ${updated.currentStock} ${targetProduct.unit}.`;
        setSpeechFeedback(msg);
        speakFeedback(msg);
        pushActivity(`Updated ${targetProduct.name}`, `${updated.currentStock} ${targetProduct.unit}`, updated.currentStock <= 20 ? 'alert' : 'info');
        showToast(msg, 'success');
      } catch (error: unknown) {
        if (error instanceof UnauthorizedError) {
          handleAuthRedirect();
          return;
        }
        const msg = error instanceof Error ? error.message : 'Failed to update stock.';
        showToast(msg, 'alert');
      }
      return;
    }
  }, [products, handleResetDemo, showToast, pushActivity, handleAuthRedirect]);

  // Keep a ref to the latest executeCommand function to avoid stale closures in event listeners
  const executeCommandRef = useRef(executeCommand);
  useEffect(() => {
    executeCommandRef.current = executeCommand;
  }, [executeCommand]);

  const stopListening = useCallback(() => {
    setIsListening(false);
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
    }
  }, []);

  const startListening = useCallback(() => {
    stopListening();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    type SpeechRecognitionCtor = new () => any;
    const win =
      typeof window !== 'undefined'
        ? (window as unknown as {
            SpeechRecognition?: SpeechRecognitionCtor;
            webkitSpeechRecognition?: SpeechRecognitionCtor;
          })
        : null;
    const SpeechRecognition = win?.SpeechRecognition || win?.webkitSpeechRecognition || null;

    if (!SpeechRecognition) {
      setIsListening(false);
      setSpeechError('Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge, or click the sample command chips.');
      showToast('Please use Google Chrome or Microsoft Edge for live voice.', 'alert');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false; // Fast single utterance: immediate onresult, no driver hang
      recognition.maxAlternatives = 1;

      latestTranscriptRef.current = '';
      hasExecutedRef.current = false;
      setLiveTranscript('');
      setSpeechError(null);

      recognition.onstart = () => {
        setIsListening(true);
        showToast('Microphone active. Speak your command now...', 'info');
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = 0; i < event.results.length; ++i) {
          const item = event.results[i];
          if (item.isFinal) {
            final += item[0].transcript;
          } else {
            interim += item[0].transcript;
          }
        }

        const phrase = (final || interim).trim();
        if (phrase) {
          latestTranscriptRef.current = phrase;
          setLiveTranscript(phrase);
        }

        if (final && !hasExecutedRef.current) {
          hasExecutedRef.current = true;
          executeCommandRef.current(final.trim());
          stopListening();
        }
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        if (event.error === 'not-allowed' || event.error === 'audio-capture') {
          setSpeechError('Microphone blocked by Windows or browser permissions. Check Windows Settings (Privacy > Microphone) & click the lock icon in your browser address bar to Allow.');
          showToast('Microphone access blocked. Please check Windows and browser permissions.', 'alert');
          stopListening();
        } else if (event.error === 'network') {
          setSpeechError('Browser speech recognition service unreachable. Use Google Chrome or Microsoft Edge, or click the sample command chips.');
          showToast('Speech service network error.', 'alert');
          stopListening();
        } else if (event.error === 'no-speech') {
          showToast('No speech detected. Please speak closer to your microphone.', 'info');
          stopListening();
        } else {
          setSpeechError(`Voice notice: ${event.error}. You can also use the sample command chips below.`);
          stopListening();
        }
      };

      recognition.onend = () => {
        if (!hasExecutedRef.current && latestTranscriptRef.current.trim()) {
          hasExecutedRef.current = true;
          executeCommandRef.current(latestTranscriptRef.current.trim());
        }
        stopListening();
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Microphone start error';
      setSpeechError(errMsg);
      showToast(errMsg, 'alert');
      stopListening();
    }
  }, [stopListening, showToast]);

  // Main Toggle: opens modal and activates microphone
  const handleToggleVoice = (openModal = true) => {
    if (openModal) {
      setIsVoiceModalOpen(true);
    }
    if (isListening) {
      if (!hasExecutedRef.current && latestTranscriptRef.current.trim()) {
        hasExecutedRef.current = true;
        executeCommandRef.current(latestTranscriptRef.current.trim());
      }
      stopListening();
      showToast('Microphone paused.', 'info');
    } else {
      startListening();
    }
  };

  // Example Prompt Click (Simulates, executes, and speaks response)
  const handleSelectExample = (command: string) => {
    setLiveTranscript(command);
    stopListening();
    executeCommand(command);
  };

  // Manual Adjust in Products view (atomic signed delta)
  const handleAdjustStock = async (productId: string, delta: number) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;

    try {
      const updated = await adjustInventoryStock(
        productId,
        delta,
        `Manual ${delta >= 0 ? 'restock' : 'deduction'}: ${delta >= 0 ? '+' : ''}${delta} ${target.unit} of ${target.name}`
      );
      snapshotVersionRef.current += 1;
      setProducts((prev) => prev.map((item) => (item.id === productId ? updated : item)));
      pushActivity(
        `${delta >= 0 ? 'Added' : 'Removed'} ${target.name}`,
        `${updated.currentStock} ${target.unit}`,
        updated.currentStock <= 20 ? 'alert' : 'info'
      );
      showToast('Stock quantity updated.', 'info');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to update stock quantity.';
      showToast(msg, 'alert');
    }
  };

  // Add Product in Products view (persists to PostgreSQL)
  const handleAddProduct = async (newProd: Omit<ProductItem, 'id'>) => {
    try {
      const created = await createInventoryProduct(newProd);
      snapshotVersionRef.current += 1;
      setProducts((prev) => [created, ...prev]);
      setDbError(null);
      pushActivity(`Added ${created.name}`, `${created.currentStock} ${created.unit}`, 'success');
      showToast(`Added new product: ${created.name}`, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      throw error;
    }
  };

  // Edit Product in Products view (persists name/category/unit/stock/price to PostgreSQL)
  const handleEditProduct = async (
    productId: string,
    updates: Omit<ProductItem, 'id'>
  ) => {
    try {
      const updated = await updateInventoryProduct(productId, {
        ...updates,
        rawTranscript: `Edited product details for "${updates.name}".`,
      });
      snapshotVersionRef.current += 1;
      setProducts((prev) => prev.map((item) => (item.id === productId ? updated : item)));
      pushActivity(`Edited ${updated.name}`, `${updated.currentStock} ${updated.unit}`, 'info');
      showToast(`Updated "${updated.name}".`, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      throw error;
    }
  };

  // Delete Product in Products view (soft-deletes to preserve audit logs)
  const handleDeleteProduct = async (productId: string) => {
    const target = products.find((p) => p.id === productId);
    try {
      await deleteInventoryProduct(productId);
      snapshotVersionRef.current += 1;
      setProducts((prev) => prev.filter((item) => item.id !== productId));
      if (target) {
        pushActivity(`Deleted ${target.name}`, 'Removed', 'alert');
      }
      showToast(`Deleted product: ${target?.name || 'item'}`, 'info');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to delete product.';
      showToast(msg, 'alert');
    }
  };

  // One-click Restock All Low Stock Items in Alerts view
  const handleRestockAll = async () => {
    const lowItems = products.filter((item) => item.currentStock <= 20);
    if (lowItems.length === 0) {
      showToast('All items are already above the low-stock threshold.', 'info');
      return;
    }

    try {
      const updatedInventory = await confirmInventoryBatch(
        'Bulk restock all low-stock items (+25 units each)',
        lowItems.map((item) => ({ productId: item.id, action: 'RESTOCK', quantity: 25 }))
      );
      snapshotVersionRef.current += 1;
      setProducts(updatedInventory);
      const msg = 'All low stock items have been successfully restocked! Alerts cleared.';
      speakFeedback(msg);
      pushActivity('Restocked all low-stock items', '+25 units', 'success');
      showToast(msg, 'success');
    } catch (error: unknown) {
      if (error instanceof UnauthorizedError) {
        handleAuthRedirect();
        return;
      }
      const msg = error instanceof Error ? error.message : 'Failed to restock low-stock items.';
      showToast(msg, 'alert');
    }
  };

  // Calculated Metric Totals
  const totalProductsCount = products.length;
  // Low stock threshold is <= 20 units (Milk: 20, Tea: 15.5 -> Exactly 2 initial alerts)
  const lowStockCount = products.filter((p) => p.currentStock <= 20).length;
  const totalStockSum = Math.round(products.reduce((acc, p) => acc + p.currentStock, 0));

  return (
    <AppLayout
      activeItem={activeTab}
      onSelectItem={setActiveTab}
      alertsCount={lowStockCount}
      isListening={isListening}
      onOpenVoice={() => handleToggleVoice(true)}
      onOpenAgent={() => setIsAgentOpen(true)}
      userEmail={userEmail}
      onSignOut={handleSignOut}
    >
      {activeTab !== 'products' && (
        <AppHeader
          title={
            activeTab === 'home'
              ? 'Welcome to TalkStock'
              : activeTab === 'leftover'
              ? 'Leftover Stock'
              : activeTab === 'alerts'
              ? 'Inventory Alerts'
              : activeTab === 'settings'
              ? 'Application Settings'
              : 'About TalkStock'
          }
          subtitle={
            activeTab === 'home'
              ? 'Manage your business inventory with the power of voice.'
              : activeTab === 'leftover'
              ? 'Review end-of-day leftover stock and surplus inventory.'
              : activeTab === 'alerts'
              ? 'Real-time alerts for low stock and depleted items.'
              : activeTab === 'settings'
              ? 'Configure voice models, currency, and notifications.'
              : 'Voice-first inventory intelligence for modern businesses.'
          }
        />
      )}

      {/* Floating Action / Toast Feedback Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50">
          <div
            style={{ boxShadow: '4px 4px 0px #DFD9CE' }}
            className={`flex items-center gap-2.5 px-4 py-3 border text-xs sm:text-sm font-medium select-none ${
              toastMessage.type === 'success'
                ? 'bg-[#FAF8F5] text-[#1C1917] border-[#1C1917]'
                : toastMessage.type === 'alert'
                ? 'bg-[#FAF8F5] text-[#C84B31] border-[#C84B31]'
                : 'bg-[#EFECE6] text-[#1C1917] border-[#D8D2C8]'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : toastMessage.type === 'alert' ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0" />
            )}
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Dedicated Interactive Voice Assistant Modal Dialog */}
      <VoiceCommandModal
        isOpen={isVoiceModalOpen}
        onClose={() => {
          setIsVoiceModalOpen(false);
          stopListening();
        }}
        isListening={isListening}
        liveTranscript={liveTranscript}
        speechFeedback={speechFeedback}
        speechError={speechError}
        onToggleMic={() => handleToggleVoice(false)}
        onExecuteCommand={(cmd) => {
          executeCommand(cmd);
          stopListening();
        }}
      />

      {dbError && (
        <div className="mb-5 border border-[#C84B31] bg-[#FAF8F5] px-4 py-3 text-xs text-[#C84B31] flex items-start gap-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">PostgreSQL connection required</p>
            <p className="text-[#78716C] mt-0.5">
              Update <code className="font-mono text-[#1C1917]">DATABASE_URL</code> in{' '}
              <code className="font-mono text-[#1C1917]">.env.local</code> with your PostgreSQL URL, then run{' '}
              <code className="font-mono text-[#1C1917]">npx prisma db push</code> and{' '}
              <code className="font-mono text-[#1C1917]">npm run db:seed</code>. Changes will persist once connected. ({dbError})
            </p>
          </div>
        </div>
      )}

      {/* View routing based on active sidebar tab */}
      {activeTab === 'home' && (
        <OverviewPlaceholder
          totalProductsCount={totalProductsCount}
          lowStockCount={lowStockCount}
          totalStockSum={totalStockSum}
          activityFeed={activityFeed}
          onResetDemo={handleResetDemo}
          onRefresh={handleRefresh}
          onOpenSettings={handleOpenSettings}
          onVoiceCommand={() => handleToggleVoice(true)}
          onViewDetails={() => setActiveTab('products')}
          isListening={isListening}
          liveTranscript={liveTranscript}
          speechFeedback={speechFeedback}
          speechError={speechError}
          onMicClick={() => handleToggleVoice(true)}
          onSelectExample={handleSelectExample}
          onManualSubmit={executeCommand}
          loadingReset={loadingReset}
          loadingRefresh={loadingRefresh}
        />
      )}

      {activeTab === 'products' && (
        <ProductsView
          products={products}
          loading={loadingProducts || loadingRefresh}
          onRefresh={handleRefresh}
          onAdjustStock={handleAdjustStock}
          onAddProduct={handleAddProduct}
          onEditProduct={handleEditProduct}
          onDeleteProduct={handleDeleteProduct}
          onOpenInvoice={() => setIsInvoiceOpen(true)}
        />
      )}

      {activeTab === 'leftover' && (
        <LeftoverStockView
          products={products}
          onGoToProducts={() => setActiveTab('products')}
          onOpenInvoice={() => setIsInvoiceOpen(true)}
        />
      )}

      {activeTab === 'alerts' && (
        <AlertsView
          products={products}
          onRestockItem={(id, amount) => handleAdjustStock(id, amount)}
          onRestockAll={handleRestockAll}
        />
      )}

      {activeTab === 'settings' && <SettingsView />}

      {activeTab === 'about' && <AboutView />}

      <InvoiceWaybillModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        catalog={invoiceCatalog}
        onDeductStock={handleDeductForInvoice}
      />

      <InventoryAgentDrawer
        isOpen={isAgentOpen}
        onClose={() => setIsAgentOpen(false)}
        catalog={agentCatalog}
        useServerApi
        onApplyActions={handleApplyAgentActions}
      />

      <button
        type="button"
        onClick={() => setIsAgentOpen(true)}
        aria-label="Open AI Stock Assistant"
        style={{ boxShadow: '3px 3px 0px #DFD9CE' }}
        className="hidden sm:flex fixed bottom-6 right-6 z-40 px-3.5 py-2 border border-[#1C1917] bg-[#FAF8F5] hover:bg-[#EFECE6] text-[#1C1917] items-center gap-2 text-xs font-medium cursor-pointer transition-colors"
      >
        <Bot className="h-4 w-4 stroke-[1.75]" />
        <span className="font-mono uppercase tracking-[0.06em] text-[11px]">Ask AI</span>
      </button>
    </AppLayout>
  );
}
