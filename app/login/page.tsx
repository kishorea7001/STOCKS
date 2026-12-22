'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User, KeyRound, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || /[\x00-\x1f\\]/.test(rawNext) || !rawNext.startsWith('/')) {
    return '/dashboard';
  }
  try {
    const parsed = new URL(rawNext, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return '/dashboard';
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return '/dashboard';
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body =
        mode === 'login'
          ? { email, password }
          : {
              name,
              email,
              password,
              ...(inviteCode.trim() ? { inviteCode: inviteCode.trim() } : {}),
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !payload?.success) {
        setError(payload?.error || 'Authentication failed. Please check your details.');
        return;
      }

      const nextParam =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('next')
          : null;
      const safeNext = getSafeNextPath(nextParam);

      router.push(safeNext);
      router.refresh();
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="tactile-scope min-h-dvh w-full bg-[#F3F0EA] text-[#1C1917] flex flex-col items-center justify-center px-4 py-10 font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] overflow-y-auto">
      <div className="relative w-full max-w-md pt-6">
        {/* Top filing tab matching the tactile folio aesthetic */}
        <div
          aria-hidden="true"
          className="absolute top-[2px] left-5 px-3 h-[22px] bg-[#FAF8F5] border border-b-0 border-[#D8D2C8] flex items-center gap-2 font-mono tabular-nums text-[10px] tracking-[0.12em] uppercase text-[#78716C] z-10"
        >
          <span className="h-1.5 w-1.5 bg-[#1C1917]" />
          <span>Access Gate</span>
        </div>

        {/* Stacked matte cardstock backing sheet */}
        <div
          aria-hidden="true"
          className="absolute top-6 inset-x-0 bottom-0 translate-x-[6px] translate-y-[6px] bg-[#DFD9CE] border border-[#D4CEC2] pointer-events-none"
        />

        {/* Primary matte index card */}
        <div className="relative bg-[#FAF8F5] border border-[#D8D2C8] p-6 sm:p-8 space-y-6">
          <header className="flex flex-col items-start text-left border-b border-[#E2DDD5] pb-5">
            <Link
              href="/"
              className="group inline-flex flex-col items-start focus:outline-none"
            >
              <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.14em] text-[#78716C]">
                Editorial Inventory Ledger
              </span>
              <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-4xl sm:text-[42px] text-[#1C1917] leading-[1.02] tracking-[-0.02em] mt-1 group-hover:opacity-75 transition-opacity">
                TalkStock
              </h1>
            </Link>
            <p className="text-xs text-[#78716C] mt-2 inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#1C1917] shrink-0" />
              <span>Invite-only protected workspace</span>
            </p>
          </header>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 border border-[#E2DDD5] bg-[#EFECE6] p-1 gap-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#1C1917] text-[#FAF8F5]'
                  : 'text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#1C1917] text-[#FAF8F5]'
                  : 'text-[#78716C] hover:text-[#1C1917]'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="flex items-start gap-2 border border-[#C84B31] bg-[#FAF8F5] px-3 py-2.5 text-xs text-[#C84B31]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="login-name"
                  className="block text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C] mb-1.5"
                >
                  Full Name
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]" />
                  <input
                    id="login-name"
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Store Owner"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#F3F0EA] border border-[#E2DDD5] text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="login-email"
                className="block text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C] mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  required
                  maxLength={160}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F3F0EA] border border-[#E2DDD5] text-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#1C1917]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]" />
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 10 : 1}
                  maxLength={128}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Min 10 chars, letter + number' : '••••••••••'}
                  className="w-full pl-9 pr-3 py-2.5 bg-[#F3F0EA] border border-[#E2DDD5] text-sm font-mono text-[#1C1917] placeholder:text-[#78716C] placeholder:font-sans focus:outline-none focus:border-[#1C1917]"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="login-invite"
                  className="block text-[10px] font-mono uppercase tracking-[0.08em] text-[#78716C] mb-1.5"
                >
                  Invite Code{' '}
                  <span className="normal-case tracking-normal text-[#78716C]">
                    (required for new accounts)
                  </span>
                </label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]" />
                  <input
                    id="login-invite"
                    name="inviteCode"
                    type="text"
                    maxLength={128}
                    autoComplete="off"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    placeholder="Enter your invite code"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#F3F0EA] border border-[#E2DDD5] text-sm font-mono text-[#1C1917] placeholder:text-[#78716C] placeholder:font-sans focus:outline-none focus:border-[#1C1917]"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 bg-[#1C1917] text-[#FAF8F5] border border-[#1C1917] hover:bg-[#322d2a] font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <span>
                {submitting
                  ? 'Authenticating…'
                  : mode === 'login'
                  ? 'Sign In to Workspace'
                  : 'Create Secure Account'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <footer className="pt-4 border-t border-[#E2DDD5] text-[11px] text-[#78716C] text-center leading-relaxed">
            24-hour <span className="font-mono text-[#1C1917]">HttpOnly</span>,{' '}
            <span className="font-mono text-[#1C1917]">SameSite=Lax</span> sessions with
            parameterized <span className="font-mono text-[#1C1917]">scrypt</span> hashing.
          </footer>
        </div>
      </div>
    </div>
  );
}
