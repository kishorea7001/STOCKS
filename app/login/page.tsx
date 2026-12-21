'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, User, KeyRound, ShieldCheck, AlertCircle, ArrowRight } from 'lucide-react';
import { PixelBrandMark } from '@/components/landing/PixelIcons';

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
    <div className="min-h-screen bg-[#0a0a0a] text-white flex flex-col items-center justify-center px-4 py-12 font-sans">
      <div className="w-full max-w-md border border-white/10 bg-[#111111] p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center border-b border-white/10 pb-5">
          <Link
            href="/"
            className="flex h-12 w-12 items-center justify-center border border-white/15 bg-[#161616] hover:border-[#ff6b1a] transition-colors"
          >
            <PixelBrandMark className="h-7 w-7" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight mt-3">TalkStock</h1>
          <p className="text-xs text-neutral-400 mt-1 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#ff6b1a]" />
            <span>Protected Inventory Workspace</span>
          </p>
        </div>

        <div className="grid grid-cols-2 border border-white/10 bg-[#0a0a0a] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#0a0a0a]' : 'text-neutral-400 hover:text-white'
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
            className={`py-2 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#0a0a0a]' : 'text-neutral-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 border border-rose-500/40 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Store Owner"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#0a0a0a] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
              <input
                type="email"
                required
                maxLength={160}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-9 pr-3 py-2.5 bg-[#0a0a0a] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
              <input
                type="password"
                required
                minLength={mode === 'register' ? 10 : 1}
                maxLength={128}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'register' ? 'Min 10 chars, letter + number' : '••••••••••'}
                className="w-full pl-9 pr-3 py-2.5 bg-[#0a0a0a] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Invite Code <span className="text-neutral-500 font-normal">(required if invite-only)</span>
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
                <input
                  type="text"
                  maxLength={128}
                  autoComplete="off"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="Enter your invite code"
                  className="w-full pl-9 pr-3 py-2.5 bg-[#0a0a0a] border border-white/15 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-[#ff6b1a]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-white text-[#0a0a0a] hover:bg-[#ff6b1a] hover:text-black font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <span>
              {submitting
                ? 'Authenticating...'
                : mode === 'login'
                ? 'Sign In to Dashboard'
                : 'Create Secure Account'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="text-[11px] text-neutral-500 text-center leading-relaxed">
          24-hour <span className="font-mono text-neutral-400">HttpOnly</span>,{' '}
          <span className="font-mono text-neutral-400">SameSite=Lax</span> sessions with
          parameterized <span className="font-mono text-neutral-400">scrypt</span> hashing.
        </p>
      </div>
    </div>
  );
}
