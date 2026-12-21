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
        icon={<Info className="h-5 w-5 text-[#ff6b1a]" />}
      >
        <div className="space-y-4 text-sm text-neutral-300 leading-relaxed">
          <p>
            <strong className="text-white font-semibold">TalkStock</strong> transforms traditional
            stock keeping into a hands-free, conversational experience. Built for busy retail merchants,
            kirana stores, and warehouse operators, it enables inventory logging via speech.
          </p>
          <p>
            Rather than navigating complex spreadsheets or small mobile keyboards, simply tap the microphone
            and speak naturally in English, Hindi, or Hinglish.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/10">
          <div className="p-4 bg-[#141414] border border-white/10">
            <span className="text-xs font-mono font-bold text-[#ff6b1a]">VERSION</span>
            <p className="text-base font-extrabold text-white mt-1">v1.0 Desktop</p>
          </div>
          <div className="p-4 bg-[#141414] border border-white/10">
            <span className="text-xs font-mono font-bold text-emerald-400">AI ENGINE</span>
            <p className="text-base font-extrabold text-white mt-1">Multimodal Voice AI</p>
          </div>
          <div className="p-4 bg-[#141414] border border-white/10">
            <span className="text-xs font-mono font-bold text-neutral-300">LICENSE</span>
            <p className="text-base font-extrabold text-white mt-1">Enterprise Ready</p>
          </div>
        </div>
      </Card>

      <Card
        title="Supported Voice Commands"
        subtitle="Examples of phrases you can speak into TalkStock"
        icon={<Mic className="h-5 w-5 text-[#ff6b1a]" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 border border-white/10 bg-[#141414]">
            <h4 className="text-xs font-mono font-bold text-[#ff8a3d] uppercase tracking-wider">
              Sales &amp; Reductions
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs font-semibold text-neutral-300">
              <li>• &ldquo;Sold 5 packets of milk&rdquo;</li>
              <li>• &ldquo;5kg rice left&rdquo;</li>
              <li>• &ldquo;Becha 2 kg cheeni&rdquo;</li>
              <li>• &ldquo;Deducted 3 bottles of cooking oil&rdquo;</li>
            </ul>
          </div>

          <div className="p-4 border border-white/10 bg-[#141414]">
            <h4 className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider">
              Restock &amp; Intakes
            </h4>
            <ul className="mt-2.5 space-y-1.5 text-xs font-semibold text-neutral-300">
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
