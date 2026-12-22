'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Plus, X, Mic, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { OrangeGlobe } from '@/components/landing/OrangeGlobe';
import {
  PixelBrandMark,
  PixelCheckIcon,
  PixelFeatureIcon,
  PixelQuoteIcon,
} from '@/components/landing/PixelIcons';
import { PixelMosaicBackdrop } from '@/components/landing/PixelMosaicFooter';

const SPLIT_TABS = [
  {
    id: 'voice',
    title: 'Edit in plain language',
    badge: 'VOICE COMMAND',
    command: '5kg Basmati Rice left',
    result: 'Basmati Rice updated to 45 kg • Saved in 42ms',
    items: [
      { name: 'Basmati Rice', qty: '45 kg', status: 'In Stock' },
      { name: 'Toned Milk Packets', qty: '20 pkts', status: 'Low Stock' },
      { name: 'Sunflower Cooking Oil', qty: '30 L', status: 'In Stock' },
    ],
  },
  {
    id: 'units',
    title: 'Track 50+ SKU units',
    badge: 'UNIT PARSER',
    command: 'Add 25 packets of Toned Milk',
    result: 'Toned Milk Packets updated to 45 packets • Alert cleared',
    items: [
      { name: 'Toned Milk Packets', qty: '45 pkts', status: 'Healthy' },
      { name: 'Refined Sugar', qty: '40 kg', status: 'In Stock' },
      { name: 'Whole Wheat Flour', qty: '80 kg', status: 'In Stock' },
    ],
  },
  {
    id: 'alerts',
    title: 'Flag low inventory instantly',
    badge: 'SMART RADAR',
    command: 'Restock all low stock items',
    result: '2 low-stock items replenished (+25 units each)',
    items: [
      { name: 'Premium Tea Powder', qty: '40.5 kg', status: 'Restocked' },
      { name: 'Toned Milk Packets', qty: '45 pkts', status: 'Restocked' },
      { name: 'Toor Dal', qty: '35.5 kg', status: 'In Stock' },
    ],
  },
];

const WHY_ITEMS: {
  kind: 'mic' | 'translate' | 'spark' | 'bolt' | 'team' | 'shield';
  title: string;
  desc: string;
}[] = [
  {
    kind: 'mic',
    title: 'Plain-language editing',
    desc: 'Speak the update you want and TalkStock adjusts inventory counts in seconds.',
  },
  {
    kind: 'translate',
    title: 'Multi-unit recognition',
    desc: 'Automatically understands kg, liters, packets, pieces, and natural Hindi/English phrasing.',
  },
  {
    kind: 'spark',
    title: 'Low-stock radar on demand',
    desc: 'Surface items dropping below threshold before shelves run empty.',
  },
  {
    kind: 'bolt',
    title: 'Lightning-fast sync',
    desc: 'Update 100+ SKUs in real time with zero spreadsheet lag or manual entry.',
  },
  {
    kind: 'team',
    title: 'Built for teams',
    desc: 'Share live stock levels, leftover logs, and restock alerts across every counter.',
  },
  {
    kind: 'shield',
    title: 'Audit-ready reliability',
    desc: 'Every voice command confirms visually and audibly before committing changes.',
  },
];

type BenchmarkMetricKey = 'speed' | 'accuracy' | 'alerts';

const BENCHMARK_DATA: Record<
  BenchmarkMetricKey,
  {
    label: string;
    bars: { name: string; score: number; tier: 'legacy' | 'suite' | 'ai' | 'talkstock' }[];
  }
> = {
  speed: {
    label: 'Update speed',
    bars: [
      { name: 'Paper', score: 44.2, tier: 'legacy' },
      { name: 'Excel', score: 55.0, tier: 'ai' },
      { name: 'Sheets', score: 60.3, tier: 'suite' },
      { name: 'Square', score: 64.1, tier: 'suite' },
      { name: 'Zoho', score: 67.5, tier: 'ai' },
      { name: 'Odoo', score: 70.2, tier: 'suite' },
      { name: 'Shopify', score: 76.4, tier: 'ai' },
      { name: 'TalkStock', score: 95.1, tier: 'talkstock' },
    ],
  },
  accuracy: {
    label: 'Parse accuracy',
    bars: [
      { name: 'Paper', score: 41.0, tier: 'legacy' },
      { name: 'Excel', score: 52.4, tier: 'ai' },
      { name: 'Sheets', score: 58.8, tier: 'suite' },
      { name: 'Square', score: 63.0, tier: 'suite' },
      { name: 'Zoho', score: 69.2, tier: 'ai' },
      { name: 'Odoo', score: 71.5, tier: 'suite' },
      { name: 'Shopify', score: 79.0, tier: 'ai' },
      { name: 'TalkStock', score: 97.4, tier: 'talkstock' },
    ],
  },
  alerts: {
    label: 'Alert latency',
    bars: [
      { name: 'Paper', score: 38.5, tier: 'legacy' },
      { name: 'Excel', score: 49.0, tier: 'ai' },
      { name: 'Sheets', score: 56.2, tier: 'suite' },
      { name: 'Square', score: 65.4, tier: 'suite' },
      { name: 'Zoho', score: 71.0, tier: 'ai' },
      { name: 'Odoo', score: 74.8, tier: 'suite' },
      { name: 'Shopify', score: 80.1, tier: 'ai' },
      { name: 'TalkStock', score: 96.8, tier: 'talkstock' },
    ],
  },
};

const TESTIMONIALS = [
  {
    company: 'FreshMart Co',
    name: 'Maya Chen',
    role: 'Operations Lead',
    initials: 'MC',
    quote:
      '"Onboarding took ten minutes and our floor managers never looked back. TalkStock feels like it reads my mind."',
  },
  {
    company: 'Loop Supply',
    name: 'Diego Santos',
    role: 'Head of Inventory',
    initials: 'DS',
    quote:
      '"Updating 5kg rice or restocking milk by voice while unloading pallets cut our closing shift time in half."',
  },
  {
    company: 'Studio Nine',
    name: 'Alisha Patel',
    role: 'Store Director',
    initials: 'AP',
    quote:
      '"Low-stock alerts catch every fast-moving SKU before we miss a sale. Zero spreadsheet headaches."',
  },
  {
    company: 'Frame Goods',
    name: 'Liam O\'Connor',
    role: 'Warehouse Lead',
    initials: 'LO',
    quote:
      '"The Bento dashboard and voice feedback give our team instant confidence on every stock adjustment."',
  },
  {
    company: 'Channel Yuki',
    name: 'Yuki Tanaka',
    role: 'Retail Founder',
    initials: 'YT',
    quote:
      '"Cleanest inventory workflow we have ever used—just tap the mic, speak naturally, and keep moving."',
  },
];

const FAQS = [
  {
    q: 'How does the voice inventory workflow work?',
    a: 'Tap the microphone in the TalkStock dashboard (or click any sample command) and speak naturally—like "5kg rice left" or "Sold 5 packets of milk". TalkStock parses the product, action, and quantity immediately.',
  },
  {
    q: 'Do I need any special hardware or mic setup?',
    a: 'No extra hardware required. TalkStock works in modern desktop and mobile browsers using your built-in microphone, plus fallback text command input.',
  },
  {
    q: 'What units and product categories are supported?',
    a: 'TalkStock supports kg, liters, packets, pieces, and custom SKUs across grains, dairy, beverages, oils, household supplies, and custom categories.',
  },
  {
    q: 'How accurate are the low-stock alerts?',
    a: 'Alerts update live in real time whenever any product drops to or below the low-stock threshold (20 units by default), with one-click Restock All support.',
  },
  {
    q: 'Where is my inventory data stored?',
    a: 'Your inventory state runs cleanly in your browser session with PostgreSQL/Prisma API routes ready for persistent multi-store syncing.',
  },
  {
    q: 'Can I switch between dark and light mode inside the app?',
    a: 'Yes! The TalkStock dashboard includes an instant Dark/Light theme toggle in both the header and sidebar.',
  },
];

export default function TalkStockEditorialLanding() {
  const [activeSplit, setActiveSplit] = useState(0);
  const [activeMetric, setActiveMetric] = useState<BenchmarkMetricKey>('speed');
  const [activeTestimonial, setActiveTestimonial] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [navMenuOpen, setNavMenuOpen] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const currentSplit = SPLIT_TABS[activeSplit];
  const currentBench = BENCHMARK_DATA[activeMetric];

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
  };

  return (
    <div className="h-screen w-full overflow-y-auto overflow-x-hidden bg-[#0a0a0a] text-white font-sans antialiased selection:bg-[#ff6b1a] selection:text-black select-auto">
      {/* TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md">
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 text-sm font-bold tracking-tight text-white">
            <PixelBrandMark className="w-5 h-5" />
            <span>TalkStock</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-neutral-400">
            <button
              type="button"
              onClick={() => setNavMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
            >
              <span>Product</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${navMenuOpen ? 'rotate-180 text-[#ff6b1a]' : ''}`} />
            </button>
            <a href="#why" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#benchmark" className="hover:text-white transition-colors">
              Benchmark
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              href="/products"
              className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-semibold border border-white/15 bg-[#121212] text-neutral-200 hover:border-white/35 transition-colors"
            >
              Catalog
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
            >
              <span>Start for free</span>
            </Link>
          </div>
        </div>

        {/* Mega Dropdown matching 00:24 */}
        {navMenuOpen && (
          <div className="border-t border-white/10 bg-[#0d0d0d]">
            <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4 space-y-2.5">
                <Link
                  href="/dashboard"
                  onClick={() => setNavMenuOpen(false)}
                  className="flex items-center gap-2.5 text-xs font-semibold text-white hover:text-[#ff6b1a] transition-colors"
                >
                  <PixelFeatureIcon kind="mic" className="w-4 h-4" />
                  <span>Voice Dashboard</span>
                </Link>
                <Link
                  href="/products"
                  onClick={() => setNavMenuOpen(false)}
                  className="flex items-center gap-2.5 text-xs font-semibold text-neutral-300 hover:text-[#ff6b1a] transition-colors"
                >
                  <PixelFeatureIcon kind="spark" className="w-4 h-4" />
                  <span>Products &amp; SKUs</span>
                </Link>
                <a
                  href="#faq"
                  onClick={() => setNavMenuOpen(false)}
                  className="flex items-center gap-2.5 text-xs font-semibold text-neutral-300 hover:text-[#ff6b1a] transition-colors"
                >
                  <PixelFeatureIcon kind="shield" className="w-4 h-4" />
                  <span>Documentation &amp; FAQ</span>
                </a>
              </div>

              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  href="/dashboard"
                  onClick={() => setNavMenuOpen(false)}
                  className="group border border-white/10 bg-[#141414] hover:border-[#ff6b1a]/60 p-4 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>Launch Voice Command</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#ff6b1a]" />
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Open the live Bento inventory dashboard with Aurora &amp; Dock navigation.
                  </p>
                </Link>
                <Link
                  href="/products"
                  onClick={() => setNavMenuOpen(false)}
                  className="group border border-white/10 bg-[#141414] hover:border-[#ff6b1a]/60 p-4 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs font-bold text-white">
                    <span>Browse Stock Catalog</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#ff6b1a]" />
                  </div>
                  <p className="text-[11px] text-neutral-400 mt-1">
                    Adjust stock levels, inspect low-inventory alerts, and add new products.
                  </p>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* MAIN CONTAINER WITH HAIRLINE FRAME */}
      <div className="max-w-[1220px] mx-auto border-x border-white/10">
        {/* SECTION 1: GLOBE HERO (00:00) */}
        <section className="pt-14 sm:pt-20 text-center relative overflow-hidden">
          <div className="max-w-2xl mx-auto px-4 space-y-4">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
              <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
              <span>Voice-first stock network</span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-[54px] font-bold tracking-tight leading-[1.05] text-white">
              Inventory teams from<br />all over the world
            </h1>
            <p className="text-sm sm:text-[15px] text-neutral-400 max-w-md mx-auto leading-relaxed">
              From solo storekeepers to multi-warehouse teams, TalkStock powers voice inventory in every timezone.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/dashboard"
                className="px-5 py-2.5 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
              >
                Open dashboard
              </Link>
              <a
                href="#how-it-works"
                className="px-5 py-2.5 text-xs font-semibold border border-white/15 bg-[#121212] text-white hover:border-white/35 transition-colors"
              >
                See how it works
              </a>
            </div>
          </div>

          <div className="mt-4">
            <OrangeGlobe />
          </div>
        </section>

        {/* HATCHED DIVIDER */}
        <div className="h-9 border-y border-white/10 hatched-divider" />

        {/* SECTION 2: SPLIT INTERACTIVE FEATURE SHOWCASE (00:01 - 00:04) */}
        <section id="how-it-works" className="grid grid-cols-1 lg:grid-cols-12 border-b border-white/10">
          {/* Left Interactive List */}
          <div className="lg:col-span-6 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10">
            <div className="p-8 sm:p-12 space-y-6">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight flex flex-wrap items-center gap-2.5">
                <span>Voice that</span>
                <PixelFeatureIcon kind="bolt" className="w-7 h-7 inline-block" />
                <span>counts with you</span>
              </h2>
              <div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center px-4 py-2 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
                >
                  See how it works
                </Link>
              </div>
            </div>

            <div className="divide-y divide-white/10 border-t border-white/10">
              {SPLIT_TABS.map((tab, idx) => {
                const isActive = idx === activeSplit;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSplit(idx)}
                    className={`w-full text-left px-8 sm:px-12 py-5 text-sm font-semibold transition-colors flex items-center justify-between cursor-pointer ${
                      isActive
                        ? 'text-white bg-white/[0.03]'
                        : 'text-neutral-500 hover:text-neutral-200'
                    }`}
                  >
                    <span>{tab.title}</span>
                    {isActive && <span className="w-1.5 h-1.5 bg-[#ff6b1a]" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Warm Orange Feature Stage */}
          <div className="lg:col-span-6 relative min-h-[340px] sm:min-h-[400px] bg-gradient-to-br from-[#ea580c] via-[#9a3412] to-[#1c0d06] p-8 sm:p-10 flex flex-col justify-between overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(255,255,255,0.22)_1px,transparent_1px)] [background-size:18px_18px]"
            />

            <div className="relative z-10 flex items-center justify-between">
              <span className="px-2.5 py-1 text-[10px] font-mono font-bold tracking-wider bg-black/50 text-[#ffb085] border border-white/15">
                {currentSplit.badge}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/90 bg-black/40 px-2.5 py-1 border border-white/15">
                <Mic className="w-3 h-3 text-[#ff8a3d]" />
                Live Parser
              </span>
            </div>

            <div className="relative z-10 my-6 border border-white/20 bg-black/75 backdrop-blur-md p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                <div className="text-xs text-neutral-400">Spoken command:</div>
                <span className="text-xs font-mono font-bold text-[#ff8a3d]">
                  &ldquo;{currentSplit.command}&rdquo;
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{currentSplit.result}</span>
              </div>

              <div className="space-y-2 pt-1">
                {currentSplit.items.map((item) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs border border-white/10 bg-white/[0.03] px-3 py-2"
                  >
                    <span className="text-neutral-200 font-medium">{item.name}</span>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-white font-semibold">{item.qty}</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-[#ff6b1a]/20 text-[#ff9457] border border-[#ff6b1a]/30">
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between text-xs text-white/80">
              <span>Click any row on the left to preview</span>
              <Link href="/dashboard" className="font-semibold text-white underline underline-offset-4">
                Try live in dashboard →
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 3: WHY TALKSTOCK 3x2 GRID (00:04 - 00:06) */}
        <section id="why" className="pt-16 sm:pt-20 border-b border-white/10">
          <div className="text-center max-w-xl mx-auto px-4 pb-12 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
              <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
              <span>Why TalkStock</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Everything you need<br />to manage stock faster
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border-t border-white/10">
            {WHY_ITEMS.map((item, i) => (
              <div
                key={item.title}
                className={`p-7 sm:p-9 space-y-3 border-white/10 ${
                  i % 3 !== 2 ? 'lg:border-r' : 'lg:border-r-0'
                } ${i < 3 ? 'lg:border-b' : 'lg:border-b-0'} ${
                  i % 2 === 0 ? 'sm:border-r' : 'sm:border-r-0'
                } border-b`}
              >
                <div className="flex items-center gap-2.5">
                  <PixelFeatureIcon kind={item.kind} className="w-5 h-5 shrink-0" />
                  <h3 className="text-sm font-bold text-white">{item.title}</h3>
                </div>
                <p className="text-xs sm:text-[13px] text-neutral-400 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* HATCHED DIVIDER */}
        <div className="h-9 border-b border-white/10 hatched-divider" />

        {/* SECTION 4: BENCHMARK BAR CHART (00:06 - 00:08) */}
        <section id="benchmark" className="pt-16 sm:pt-20">
          <div className="text-center max-w-xl mx-auto px-4 pb-12 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
              <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
              <span>Proven performance</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Unrivaled speed<br />across complex counts
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 border-y border-white/10">
            {/* Left Legend & Metric Selector */}
            <div className="lg:col-span-3 p-6 sm:p-8 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-white/10">
              <div className="space-y-3">
                <div className="text-xs font-bold text-white">Benchmark</div>
                <ul className="space-y-2 text-[11px] text-neutral-400">
                  <li className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-[#ff6b1a] inline-block" />
                    <span className="text-white font-medium">TalkStock</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-[#fb923c] inline-block" />
                    <span>Voice tools</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-white inline-block" />
                    <span>Modern POS</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 bg-neutral-700 inline-block" />
                    <span>Legacy sheets</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-1.5 border-t border-white/10 pt-4">
                {(Object.keys(BENCHMARK_DATA) as BenchmarkMetricKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveMetric(key)}
                    className={`w-full text-left text-xs py-1 transition-colors cursor-pointer ${
                      activeMetric === key
                        ? 'text-white font-semibold'
                        : 'text-neutral-500 hover:text-neutral-300'
                    }`}
                  >
                    {BENCHMARK_DATA[key].label}
                  </button>
                ))}
              </div>
            </div>

            {/* Right Bar Chart */}
            <div className="lg:col-span-9 p-6 sm:p-8 overflow-x-auto">
              <div className="min-w-[540px]">
                {/* Grid & Bars */}
                <div className="relative h-64 border-b border-white/15 pl-8">
                  {[100, 75, 50, 25, 0].map((tick) => (
                    <div
                      key={tick}
                      style={{ bottom: `${tick}%` }}
                      className="absolute inset-x-0 border-t border-white/[0.06] flex items-center"
                    >
                      <span className="text-[10px] font-mono text-neutral-500 -translate-x-8 -translate-y-2">
                        {tick}
                      </span>
                    </div>
                  ))}

                  <div className="relative z-10 h-full grid grid-cols-8 gap-3 sm:gap-5 items-end pt-2">
                    {currentBench.bars.map((bar) => {
                      const barColor =
                        bar.tier === 'talkstock'
                          ? 'bg-[#ff6b1a]'
                          : bar.tier === 'ai'
                          ? 'bg-[#ff8a3d]'
                          : bar.tier === 'suite'
                          ? 'bg-white'
                          : 'bg-[#2a2a2a]';

                      return (
                        <div key={bar.name} className="h-full flex flex-col justify-end items-center">
                          <div
                            style={{ height: `${bar.score}%` }}
                            className={`w-full transition-all duration-500 relative flex items-start justify-center pt-3 ${barColor} ${
                              bar.tier === 'talkstock'
                                ? 'ring-1 ring-[#ff8a3d] shadow-[0_0_24px_rgba(255,107,26,0.28)]'
                                : ''
                            }`}
                          >
                            {bar.tier === 'talkstock' && (
                              <div className="w-7 h-7 bg-white flex items-center justify-center">
                                <PixelBrandMark className="w-4 h-4" />
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Numeric Score + Label Row */}
                <div className="grid grid-cols-8 gap-3 sm:gap-5 pl-8 pt-3 text-center">
                  {currentBench.bars.map((bar) => (
                    <div key={bar.name} className="space-y-0.5">
                      <div className="text-[11px] font-mono font-bold text-white">
                        {bar.score.toFixed(1)}
                      </div>
                      <div className="text-[10px] text-neutral-500 truncate">{bar.name}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: TESTIMONIAL QUOTE & 5 PORTRAITS (00:08 - 00:10) */}
        <section className="pt-16 sm:pt-20 border-b border-white/10">
          <div className="px-6 sm:px-10 pb-12 max-w-4xl mx-auto">
            <div className="flex items-start justify-between mb-6">
              <PixelQuoteIcon className="w-6 h-6" />
              <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
                <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
                <span>Loved by inventory teams everywhere</span>
              </div>
              <span className="w-6" />
            </div>

            <blockquote className="text-2xl sm:text-3xl font-semibold tracking-tight text-center leading-snug text-white">
              {TESTIMONIALS[activeTestimonial].quote}
            </blockquote>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 border-t border-white/10">
            {TESTIMONIALS.map((t, idx) => {
              const selected = idx === activeTestimonial;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => setActiveTestimonial(idx)}
                  className={`p-5 text-center border-white/10 border-b sm:border-b-0 sm:border-r last:border-r-0 transition-colors cursor-pointer ${
                    selected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                  }`}
                >
                  <div
                    className={`mx-auto w-24 h-24 sm:w-28 sm:h-28 pixel-corners flex items-center justify-center text-2xl font-bold tracking-tight transition-all ${
                      selected
                        ? 'bg-gradient-to-b from-neutral-600 to-neutral-900 text-white ring-1 ring-[#ff6b1a]'
                        : 'bg-gradient-to-b from-neutral-800 to-neutral-950 text-neutral-400 grayscale'
                    }`}
                  >
                    {t.initials}
                  </div>
                  <div className="mt-3 text-[10px] font-mono text-neutral-500">{t.company}</div>
                  <div className="text-xs font-bold text-white mt-0.5">{t.name}</div>
                  <div className="text-[11px] text-neutral-500">{t.role}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 6: USE CASES (00:10 - 00:12) */}
        <section className="pt-16 sm:pt-20 border-b border-white/10">
          <div className="px-6 sm:px-10 pb-10 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
              <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
              <span>Use cases</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              How modern teams<br />move stock faster
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 border-t border-white/10">
            {[
              {
                tag: 'For solo shopkeepers',
                kind: 'box' as const,
                desc: 'Turn spoken counts into updated stock records in seconds.',
                cta: 'Open dashboard',
                href: '/dashboard',
              },
              {
                tag: 'For retail teams',
                kind: 'megaphone' as const,
                desc: 'Keep floor and backroom inventory synced without spreadsheets.',
                cta: 'Browse products',
                href: '/products',
              },
              {
                tag: 'For warehouses',
                kind: 'users' as const,
                desc: 'Catch low-stock alerts early and replenish high-volume SKUs fast.',
                cta: 'Start for free',
                href: '/dashboard',
              },
            ].map((card, i) => (
              <div
                key={card.tag}
                className={`p-7 sm:p-8 flex flex-col justify-between gap-8 border-white/10 border-b md:border-b-0 ${
                  i < 2 ? 'md:border-r' : ''
                }`}
              >
                <div className="text-[11px] text-neutral-500">{card.tag}</div>

                <div className="py-6 flex justify-center">
                  <PixelFeatureIcon kind={card.kind} className="w-24 h-24" />
                </div>

                <div className="space-y-4 text-center">
                  <p className="text-xs sm:text-sm font-medium text-neutral-200 max-w-[230px] mx-auto">
                    {card.desc}
                  </p>
                  <Link
                    href={card.href}
                    className="inline-flex items-center px-4 py-2 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
                  >
                    {card.cta}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* HATCHED DIVIDER */}
        <div className="h-9 border-b border-white/10 hatched-divider" />

        {/* SECTION 7: PRICING WITH HIGHLIGHTED WHITE CENTER CARD (00:12 - 00:16) */}
        <section id="pricing" className="pt-16 sm:pt-20 border-b border-white/10">
          <div className="px-6 sm:px-10 pb-10 space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
              <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
              <span>Pricing</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Stock control for teams<br />of every size
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 border-t border-white/10">
            {/* Starter */}
            <div className="p-7 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-white/10 space-y-8">
              <div className="space-y-4">
                <div className="text-xs text-neutral-400">Starter</div>
                <div className="text-3xl font-bold">Free</div>
                <p className="text-xs text-neutral-400">
                  Everything you need to manage your first store inventory by voice.
                </p>
                <Link
                  href="/dashboard"
                  className="block w-full text-center py-2.5 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
                >
                  Start for free
                </Link>
              </div>
              <div className="border-t border-white/10 pt-5 space-y-2.5 text-xs text-neutral-300">
                <div className="text-[11px] text-neutral-500 pb-1">Included</div>
                {[
                  'Voice stock updates',
                  'Real-time low-stock alerts',
                  'Up to 100 tracked SKUs',
                  'Dark & light workspace themes',
                  'Instant demo reset',
                ].map((f) => (
                  <div key={f} className="flex items-center gap-2.5">
                    <PixelCheckIcon />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pro — Solid White Card matching 00:13 */}
            <div className="p-7 sm:p-8 flex flex-col justify-between bg-white text-[#0a0a0a] border-b lg:border-b-0 lg:border-r border-white/10 space-y-8">
              <div className="space-y-4">
                <div className="text-xs font-semibold text-[#ff6b1a]">Pro</div>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold">$24</span>
                  <span className="text-xs text-neutral-500">/ month</span>
                </div>
                <p className="text-xs text-neutral-600">
                  Full voice AI inventory for growing shops and teams shipping daily.
                </p>
                <Link
                  href="/dashboard"
                  className="block w-full text-center py-2.5 text-xs font-semibold bg-[#0a0a0a] text-white hover:bg-neutral-800 transition-colors"
                >
                  Start free trial
                </Link>
              </div>
              <div className="border-t border-neutral-200 pt-5 space-y-2.5 text-xs text-neutral-800">
                <div className="text-[11px] text-neutral-500 pb-1">Everything in Starter, plus</div>
                {[
                  'Unlimited SKUs & categories',
                  '50+ unit & language patterns',
                  'Automated restock workflows',
                  'Multi-store shared ledgers',
                  'Priority speech recognition',
                  '7-day velocity analytics',
                ].map((f) => (
                  <div key={f} className="flex items-center gap-2.5">
                    <PixelCheckIcon />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Enterprise */}
            <div className="p-7 sm:p-8 flex flex-col justify-between space-y-8">
              <div className="space-y-4">
                <div className="text-xs text-neutral-400">Enterprise</div>
                <div className="text-3xl font-bold">Let&apos;s talk</div>
                <p className="text-xs text-neutral-400">
                  Custom controls, ERP sync, and dedicated support for larger networks.
                </p>
                <Link
                  href="/dashboard"
                  className="block w-full text-center py-2.5 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
                >
                  Get in touch
                </Link>
              </div>
              <div className="border-t border-white/10 pt-5 space-y-2.5 text-xs text-neutral-300">
                <div className="text-[11px] text-neutral-500 pb-1">Everything in Pro, plus</div>
                {[
                  'SSO and SAML',
                  'Custom roles and permissions',
                  'Dedicated success manager',
                  'Custom voice vocabulary tuning',
                  'Unlimited cloud audit logs',
                ].map((f) => (
                  <div key={f} className="flex items-center gap-2.5">
                    <PixelCheckIcon />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 8: FAQ ACCORDION (00:14 - 00:17) */}
        <section id="faq" className="grid grid-cols-1 lg:grid-cols-12 border-b border-white/10">
          <div className="lg:col-span-5 p-8 sm:p-10 space-y-4 border-b lg:border-b-0 lg:border-r border-white/10">
            <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#ff6b1a]">
              <span className="inline-block w-1.5 h-1.5 bg-[#ff6b1a]" />
              <span>FAQ</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
              Your questions,<br />answered
            </h2>
            <p className="text-xs text-neutral-400 max-w-xs">
              For anything else, our team and live voice demo are one click away.
            </p>
            <div className="pt-2">
              <Link
                href="/dashboard"
                className="inline-flex items-center px-4 py-2 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
              >
                Start for free
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 divide-y divide-white/10">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="px-6 sm:px-8 py-5">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 text-left text-xs sm:text-sm font-semibold text-white cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <X className="w-4 h-4 text-[#ff6b1a] shrink-0" />
                    ) : (
                      <Plus className="w-4 h-4 text-neutral-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-xs text-neutral-400 leading-relaxed pr-6">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 9: PIXEL MOSAIC CTA BANNER (00:17 - 00:25) */}
        <section className="relative overflow-hidden border-b border-white/10 py-20 sm:py-24 px-4 text-center">
          <PixelMosaicBackdrop />

          <div className="relative z-10 max-w-xl mx-auto space-y-5">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
              Manage stock<br />in seconds
            </h2>
            <p className="text-xs sm:text-sm text-neutral-300 max-w-md mx-auto">
              Turn spoken updates into live inventory precision with TalkStock. Parse quantities, units, and low-stock alerts automatically.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/dashboard"
                className="px-5 py-2.5 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
              >
                Start for free
              </Link>
              <Link
                href="/products"
                className="px-5 py-2.5 text-xs font-semibold border border-white/20 bg-[#111111]/90 text-white hover:border-white/40 transition-colors"
              >
                Browse catalog
              </Link>
            </div>

            <div className="pt-2 flex items-center justify-center gap-2.5 text-[11px] text-neutral-300">
              <div className="flex -space-x-2">
                {['MC', 'DS', 'AP', 'LO'].map((init) => (
                  <span
                    key={init}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-neutral-800 border border-white/20 text-[9px] font-bold text-white"
                  >
                    {init}
                  </span>
                ))}
              </div>
              <span>
                Join <strong className="text-white">10k+ stores</strong> tracking stock with TalkStock
              </span>
            </div>
          </div>
        </section>

        {/* FOOTER */}
        <footer className="px-6 sm:px-10 py-12 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-4 space-y-4">
              <div className="text-base font-bold leading-snug">
                Manage stock the<br />way you think.
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/dashboard"
                  className="px-3.5 py-2 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors"
                >
                  Start for free
                </Link>
                <Link
                  href="/products"
                  className="px-3.5 py-2 text-xs font-semibold border border-white/15 bg-[#121212] text-white hover:border-white/35 transition-colors"
                >
                  Open catalog
                </Link>
              </div>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-xs">
              <div className="font-semibold text-white">Product</div>
              <ul className="space-y-2 text-neutral-400">
                <li><a href="#why" className="hover:text-white">Features</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
                <li><Link href="/products" className="hover:text-white">Catalog</Link></li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5 text-xs">
              <div className="font-semibold text-white">Company</div>
              <ul className="space-y-2 text-neutral-400">
                <li><a href="#how-it-works" className="hover:text-white">About</a></li>
                <li><a href="#benchmark" className="hover:text-white">Benchmarks</a></li>
                <li><a href="#faq" className="hover:text-white">FAQ</a></li>
              </ul>
            </div>

            <div className="md:col-span-4 space-y-3 text-xs">
              <div className="font-semibold text-white">Stay in the loop</div>
              <p className="text-neutral-400">
                Product updates and voice inventory tips, once a month. No spam.
              </p>
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@store.com"
                  className="flex-1 min-w-0 px-3 py-2 bg-[#141414] border border-white/15 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-white text-[#0a0a0a] hover:bg-neutral-200 transition-colors cursor-pointer shrink-0"
                >
                  {subscribed ? 'Joined ✓' : 'Subscribe'}
                </button>
              </form>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 flex flex-wrap items-center justify-between gap-4 text-[11px] text-neutral-500">
            <div className="flex items-center gap-2 text-white font-semibold">
              <PixelBrandMark className="w-4 h-4" />
              <span>TalkStock</span>
              <span className="text-neutral-500 font-normal ml-2">© 2026 TalkStock. All rights reserved.</span>
            </div>
            <div className="flex items-center gap-4">
              <a href="#faq" className="hover:text-white">Privacy</a>
              <a href="#faq" className="hover:text-white">Terms</a>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
