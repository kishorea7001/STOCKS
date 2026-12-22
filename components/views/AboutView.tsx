'use client';

import React from 'react';
import { Info, Mic } from 'lucide-react';
import { Card } from '../ui/Card';

export function AboutView({ className = '' }: { className?: string }) {
  return (
    <div className={`space-y-6 ${className}`}>
      <Card
        title="About TalkStock"
        subtitle="Voice-first inventory intelligence for modern businesses"
        icon={<Info className="h-4 w-4 stroke-[1.75]" />}
      >
        <div className="space-y-4 text-sm text-[#78716C] leading-relaxed">
          <p>
            <strong className="text-[#1C1917] font-semibold">TalkStock</strong> transforms traditional
            stock keeping into a hands-free, conversational experience. Built for busy retail merchants,
            kirana stores, and warehouse operators, it enables inventory logging via speech.
          </p>
          <p>
            Rather than navigating complex spreadsheets or small mobile keyboards, simply tap the
            microphone and speak naturally in English, Hindi, or Hinglish.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#E2DDD5]">
          <div className="p-4 bg-[#F3F0EA] border border-[#E2DDD5]">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
              Version
            </span>
            <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917] mt-1">
              v1.0 Ledger
            </p>
          </div>
          <div className="p-4 bg-[#F3F0EA] border border-[#E2DDD5]">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
              AI Engine
            </span>
            <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917] mt-1">
              Multimodal Voice AI
            </p>
          </div>
          <div className="p-4 bg-[#F3F0EA] border border-[#E2DDD5]">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
              Database
            </span>
            <p className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl text-[#1C1917] mt-1">
              PostgreSQL
            </p>
          </div>
        </div>
      </Card>

      <Card
        title="Supported Voice Commands"
        subtitle="Examples of phrases you can speak into TalkStock"
        icon={<Mic className="h-4 w-4 stroke-[1.75]" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 border border-[#E2DDD5] bg-[#F3F0EA]">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
              Sales &amp; Reductions
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#1C1917]">
              <li>• &ldquo;Sold 5 packets of milk&rdquo;</li>
              <li>• &ldquo;5kg rice left&rdquo;</li>
              <li>• &ldquo;Becha 2 kg cheeni&rdquo;</li>
              <li>• &ldquo;Deducted 3 bottles of cooking oil&rdquo;</li>
            </ul>
          </div>

          <div className="p-4 border border-[#E2DDD5] bg-[#F3F0EA]">
            <h4 className="text-[10px] font-mono uppercase tracking-[0.1em] text-[#78716C]">
              Restock &amp; Intakes
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs text-[#1C1917]">
              <li>• &ldquo;Received 50 kg of Basmati Rice&rdquo;</li>
              <li>• &ldquo;Aaya 20 packets washing powder&rdquo;</li>
              <li>• &ldquo;Restocked 40 bars of soap&rdquo;</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default AboutView;
