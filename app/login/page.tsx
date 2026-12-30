'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Eye, EyeOff, ArrowRight, ArrowLeft, Mail, Lock } from 'lucide-react';
import { TactileStackApp } from '@/components/tactile/TactileStackApp';
import {
  StockroomCrateIllustration,
  StockroomLogoMark,
} from '@/components/mobile/ProductArtwork';

const REMEMBER_EMAIL_KEY = 'talkstock-remember-email-v1';
const MOCK_AUTH_KEY = 'tactile-mock-auth-v1';

interface MockAuthState {
  mode: 'demo' | 'transitioning';
  userLabel: string;
  signedInAt: string;
}

const STACK_EASE = [0.22, 1, 0.36, 1] as const;

function readStoredMockAuth(): MockAuthState | null {
  try {
    const raw = window.localStorage.getItem(MOCK_AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MockAuthState>;
    if (parsed && parsed.mode === 'demo' && typeof parsed.userLabel === 'string') {
      return {
        mode: 'demo',
        userLabel: parsed.userLabel,
        signedInAt:
          typeof parsed.signedInAt === 'string'
            ? parsed.signedInAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function getSafeNextPath(rawNext: string | null): string {
  if (!rawNext || /[\x00-\x1f\\]/.test(rawNext) || !rawNext.startsWith('/')) {
    return '/tactile';
  }
  try {
    const parsed = new URL(rawNext, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return '/tactile';
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return '/tactile';
  }
}

export default function LoginPage() {
  const cardStageRef = useRef<HTMLDivElement>(null);

  const [isFlipped, setIsFlipped] = useState(false);
  const [unlockedSession, setUnlockedSession] = useState<MockAuthState | null>(null);
  const [canHoverTilt, setCanHoverTilt] = useState(false);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  // Create Account (Back Face) state
  const [shopName, setShopName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Subtle, damped 3D mouse-tilt (max ±3deg, desktop hover-pointer only)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const tiltRotateX = useSpring(useTransform(pointerY, [-0.5, 0.5], [3, -3]), {
    stiffness: 220,
    damping: 26,
  });
  const tiltRotateY = useSpring(useTransform(pointerX, [-0.5, 0.5], [-3, 3]), {
    stiffness: 220,
    damping: 26,
  });

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setCanHoverTilt(mq.matches);
    sync();
    mq.addEventListener('change', sync);

    try {
      const savedEmail = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      const savedDemo = readStoredMockAuth();
      queueMicrotask(() => {
        if (savedEmail) {
          setLoginEmail(savedEmail);
          setRememberDevice(true);
        }
        if (savedDemo) {
          setUnlockedSession(savedDemo);
        }
      });
    } catch {
      // Ignore storage access errors
    }

    return () => mq.removeEventListener('change', sync);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHoverTilt || e.pointerType === 'touch') return;
    const rect = cardStageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;
    pointerX.set(Math.max(-0.5, Math.min(0.5, normX)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, normY)));
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const flipToRegister = () => {
    setLoginError(null);
    setRegError(null);
    pointerX.set(0);
    pointerY.set(0);
    setIsFlipped(true);
  };

  const flipToLogin = () => {
    setRegError(null);
    setLoginError(null);
    pointerX.set(0);
    pointerY.set(0);
    setIsFlipped(false);
  };

  const redirectAfterAuth = (userLabel: string) => {
    const nextParam =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('next')
        : null;
    const safeNext = getSafeNextPath(nextParam);

    // Play the 3D unlock glide immediately before navigating to the authenticated route
    setUnlockedSession({
      mode: 'transitioning',
      userLabel,
      signedInAt: new Date().toISOString(),
    });
    window.setTimeout(() => {
      window.location.assign(safeNext);
    }, 560);
  };

  const handleEnterDemo = () => {
    const demoState: MockAuthState = {
      mode: 'demo',
      userLabel: 'Demo Shopkeeper',
      signedInAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(MOCK_AUTH_KEY, JSON.stringify(demoState));
    } catch {
      // ignore storage errors
    }
    setLoginError(null);
    setRegError(null);
    pointerX.set(0);
    pointerY.set(0);
    setUnlockedSession(demoState);
  };

  const handleDemoSignOut = () => {
    try {
      window.localStorage.removeItem(MOCK_AUTH_KEY);
    } catch {
      // ignore storage errors
    }
    setIsFlipped(false);
    setLoginPassword('');
    setUnlockedSession(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setLoginError('ERR // Enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setLoginError('ERR // Enter your password to continue.');
      return;
    }

    setLoginSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password: loginPassword }),
      });

      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !payload?.success) {
        setLoginError(`ERR // ${payload?.error || 'Invalid email or password.'}`);
        return;
      }

      try {
        if (rememberDevice) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, trimmedEmail);
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }

      redirectAfterAuth(trimmedEmail);
    } catch {
      setLoginError('ERR // Unable to reach server. Please retry.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    const trimmedShop = shopName.trim();
    const trimmedEmail = regEmail.trim();

    if (trimmedShop.length < 2) {
      setRegError('ERR // Shop name must be at least 2 characters.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setRegError('ERR // Enter a valid email address.');
      return;
    }
    if (regPassword.length < 10 || !/[a-zA-Z]/.test(regPassword) || !/\d/.test(regPassword)) {
      setRegError('ERR // Password needs 10+ chars with a letter & number.');
      return;
    }

    setRegSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedShop,
          email: trimmedEmail,
          password: regPassword,
          ...(inviteCode.trim() ? { inviteCode: inviteCode.trim() } : {}),
        }),
      });

      const payload = (await res.json().catch(() => null)) as {
        success?: boolean;
        error?: string;
      } | null;

      if (!res.ok || !payload?.success) {
        setRegError(`ERR // ${payload?.error || 'Could not create account.'}`);
        return;
      }

      redirectAfterAuth(trimmedShop);
    } catch {
      setRegError('ERR // Unable to reach server. Please retry.');
    } finally {
      setRegSubmitting(false);
    }
  };

  const isUnlocked = unlockedSession !== null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="tactile-scope relative h-dvh w-full bg-[#F3F0EA] text-[#1C1917] font-[family-name:'Plus_Jakarta_Sans','Inter',sans-serif] overflow-hidden">
        <AnimatePresence initial={false}>
          {!isUnlocked ? (
            <motion.div
              key="login-stage"
              initial={{ opacity: 0, scale: 0.94, y: -24 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -24 }}
              transition={{ duration: 0.45, ease: STACK_EASE }}
              style={{ transformOrigin: '50% 45%' }}
              className="absolute inset-0 z-20 flex items-center justify-center px-4 py-6 sm:py-10 overflow-y-auto will-change-transform"
            >
              {/* Mobile Stockroom Sign-In / Register Screen (< sm) */}
              <div className="sm:hidden w-full max-w-[390px] bg-[#FAF8F5] border border-[#E2DDD5] rounded-[24px] px-6 py-7 flex flex-col justify-between min-h-[600px]">
                {!isFlipped ? (
                  <div className="space-y-5">
                    <div className="flex items-center justify-center gap-2">
                      <StockroomLogoMark className="h-6 w-6" />
                      <span className="font-[family-name:'Instrument_Serif',Georgia,serif] text-2xl tracking-[-0.02em] text-[#1C1917]">
                        Stockroom
                      </span>
                    </div>

                    <div className="flex justify-center pt-1">
                      <StockroomCrateIllustration className="w-36 h-32" />
                    </div>

                    <div className="text-center">
                      <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] leading-tight text-[#1C1917]">
                        Welcome back
                      </h1>
                      <p className="text-xs text-[#78716C] mt-1">
                        Sign in to manage inventory
                      </p>
                    </div>

                    <form onSubmit={handleLoginSubmit} noValidate className="space-y-3.5">
                      <div>
                        <label
                          htmlFor="mobile-signin-email"
                          className="block text-[11px] font-medium text-[#1C1917] mb-1"
                        >
                          Email
                        </label>
                        <div className="relative">
                          <Mail className="h-4 w-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            id="mobile-signin-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            maxLength={160}
                            value={loginEmail}
                            onChange={(e) => {
                              setLoginEmail(e.target.value);
                              if (loginError) setLoginError(null);
                            }}
                            placeholder="manager@stockroom.com"
                            className="w-full pl-10 pr-3.5 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-xl text-sm text-[#1C1917] placeholder:text-[#78716C]/70 focus:outline-none focus:border-[#1C1917]"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="mobile-signin-password"
                          className="block text-[11px] font-medium text-[#1C1917] mb-1"
                        >
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="h-4 w-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            id="mobile-signin-password"
                            name="password"
                            type={showLoginPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            required
                            maxLength={128}
                            value={loginPassword}
                            onChange={(e) => {
                              setLoginPassword(e.target.value);
                              if (loginError) setLoginError(null);
                            }}
                            placeholder="••••••••••"
                            className="w-full pl-10 pr-10 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-xl text-sm font-mono text-[#1C1917] placeholder:text-[#78716C]/70 focus:outline-none focus:border-[#1C1917]"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((prev) => !prev)}
                            aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#78716C]"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-0.5">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={rememberDevice}
                            onChange={(e) => setRememberDevice(e.target.checked)}
                            className="h-3.5 w-3.5 accent-[#C84B31]"
                          />
                          <span className="text-[#78716C]">Remember me</span>
                        </label>
                        <button
                          type="button"
                          onClick={handleEnterDemo}
                          className="text-[#78716C] underline underline-offset-2"
                        >
                          Demo Shopkeeper
                        </button>
                      </div>

                      {loginError && (
                        <p role="alert" className="font-mono text-[11px] text-[#C84B31]">
                          {loginError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={loginSubmitting}
                        className="w-full py-3 rounded-xl bg-[#C84B31] text-[#FAF8F5] text-sm font-semibold active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        {loginSubmitting ? 'Signing in…' : 'Sign in'}
                      </button>
                    </form>

                    <div className="pt-3 border-t border-[#E2DDD5] text-center">
                      <button
                        type="button"
                        onClick={flipToRegister}
                        className="text-xs font-medium text-[#1C1917] inline-flex items-center gap-1"
                      >
                        <span>Need an account? Register</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={flipToLogin}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#78716C]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" /> Back
                      </button>
                      <div className="flex items-center gap-1.5">
                        <StockroomLogoMark className="h-5 w-5" />
                        <span className="font-[family-name:'Instrument_Serif',Georgia,serif] text-xl text-[#1C1917]">
                          Stockroom
                        </span>
                      </div>
                      <span className="w-10" />
                    </div>

                    <div>
                      <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-3xl text-[#1C1917]">
                        Create account
                      </h2>
                      <p className="text-xs text-[#78716C] mt-1">
                        Set up your shopkeeper stockroom ledger.
                      </p>
                    </div>

                    <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3">
                      <input
                        type="text"
                        required
                        placeholder="Shop Name (e.g. Ramesh Kirana)"
                        value={shopName}
                        onChange={(e) => {
                          setShopName(e.target.value);
                          if (regError) setRegError(null);
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-xl text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Email"
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          if (regError) setRegError(null);
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-xl text-sm text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                      />
                      <div className="relative">
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          placeholder="Password (10+ chars, letter + number)"
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (regError) setRegError(null);
                          }}
                          className="w-full pl-3.5 pr-10 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-xl text-sm font-mono text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#78716C]"
                        >
                          {showRegPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      <input
                        type="text"
                        placeholder="Invite Code (required on live)"
                        value={inviteCode}
                        onChange={(e) => {
                          setInviteCode(e.target.value);
                          if (regError) setRegError(null);
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-xl text-sm font-mono text-[#1C1917] focus:outline-none focus:border-[#1C1917]"
                      />

                      {regError && (
                        <p role="alert" className="font-mono text-[11px] text-[#C84B31]">
                          {regError}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={regSubmitting}
                        className="w-full py-3 rounded-xl bg-[#C84B31] text-[#FAF8F5] text-sm font-semibold active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                      >
                        {regSubmitting ? 'Creating…' : 'Create Account'}
                      </button>
                    </form>
                  </div>
                )}
              </div>

              <div
                ref={cardStageRef}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                style={{ perspective: '1200px' }}
                className="hidden sm:block w-full max-w-[420px]"
              >
          {/* Outer damped 3D mouse-tilt wrapper (desktop only, max ±3deg) */}
          <motion.div
            style={{
              rotateX: canHoverTilt ? tiltRotateX : 0,
              rotateY: canHoverTilt ? tiltRotateY : 0,
              transformStyle: 'preserve-3d',
            }}
            className="relative w-full will-change-transform"
          >
            {/* Inner 180° Y-axis spring flip container */}
            <motion.div
              initial={false}
              animate={{ rotateY: isFlipped ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-full min-h-[600px]"
            >
              {/* FRONT FACE — Sign In (#FAF8F5 Alabaster Paper) */}
              <section
                aria-label="Sign in"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  boxShadow: '0 4px 12px rgba(28, 25, 23, 0.06)',
                }}
                className={`relative w-full min-h-[600px] flex flex-col justify-between bg-[#FAF8F5] border border-[#E2DDD5] rounded-[16px] p-7 sm:p-8 ${
                  isFlipped ? 'pointer-events-none' : ''
                }`}
              >
                <div className="space-y-6">
                  {/* Top-left minimal monospace label + subtle status dot */}
                  <div className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#1C1917] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.14em] text-[#78716C]">
                      LEDGER // ACCESS
                    </span>
                  </div>

                  {/* Heading & subtitle */}
                  <div>
                    <h1 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] sm:text-[38px] leading-[1.06] tracking-[-0.02em] text-[#1C1917]">
                      Sign in to your stockroom
                    </h1>
                    <p className="text-xs sm:text-[13px] text-[#78716C] mt-2 leading-relaxed">
                      Enter your credentials to access your inventory slides and live counts.
                    </p>
                  </div>

                  {/* Sign In Form */}
                  <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                    <div>
                      <label
                        htmlFor="signin-email"
                        className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] mb-1.5"
                      >
                        Email
                      </label>
                      <input
                        id="signin-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={160}
                        value={loginEmail}
                        onChange={(e) => {
                          setLoginEmail(e.target.value);
                          if (loginError) setLoginError(null);
                        }}
                        placeholder="shopkeeper@example.com"
                        className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-[8px] text-sm text-[#1C1917] placeholder:text-[#78716C]/70 focus:outline-none focus:ring-1 focus:ring-[#1C1917] focus:border-[#1C1917] transition-shadow"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="signin-password"
                        className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="signin-password"
                          name="password"
                          type={showLoginPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          maxLength={128}
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (loginError) setLoginError(null);
                          }}
                          placeholder="••••••••••"
                          className="w-full pl-3.5 pr-10 py-2.5 bg-[#FAF8F5] border border-[#E2DDD5] rounded-[8px] text-sm font-mono text-[#1C1917] placeholder:text-[#78716C]/70 focus:outline-none focus:ring-1 focus:ring-[#1C1917] focus:border-[#1C1917] transition-shadow"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPassword((prev) => !prev)}
                          aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#78716C] hover:text-[#1C1917] cursor-pointer transition-colors"
                        >
                          {showLoginPassword ? (
                            <EyeOff className="h-4 w-4 stroke-[1.75]" />
                          ) : (
                            <Eye className="h-4 w-4 stroke-[1.75]" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                        <input
                          id="remember-device"
                          name="rememberDevice"
                          type="checkbox"
                          checked={rememberDevice}
                          onChange={(e) => setRememberDevice(e.target.checked)}
                          className="h-3.5 w-3.5 accent-[#1C1917] border border-[#E2DDD5] rounded-[3px] cursor-pointer"
                        />
                        <span className="text-xs text-[#78716C]">Remember this device</span>
                      </label>
                    </div>

                    {loginError && (
                      <p
                        role="alert"
                        className="font-mono text-[11px] leading-snug text-[#C84B31]"
                      >
                        {loginError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={loginSubmitting}
                      className="w-full py-2.5 px-4 rounded-[8px] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] active:scale-[0.98] disabled:opacity-50 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <span>{loginSubmitting ? 'Unlocking…' : 'Unlock Inventory'}</span>
                      <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                    </button>
                  </form>

                  {/* Subtle secondary demo preview trigger */}
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleEnterDemo}
                      className="text-xs text-[#78716C] hover:text-[#1C1917] underline underline-offset-4 decoration-[#E2DDD5] hover:decoration-[#1C1917] cursor-pointer transition-colors"
                    >
                      Continue as Demo Shopkeeper
                    </button>
                  </div>
                </div>

                {/* Card Footer: Flip to Sign Up */}
                <div className="pt-5 mt-6 border-t border-[#E2DDD5] flex items-center justify-center">
                  <button
                    type="button"
                    onClick={flipToRegister}
                    className="text-xs font-medium text-[#1C1917] hover:opacity-70 cursor-pointer transition-opacity inline-flex items-center gap-1.5"
                  >
                    <span>Need an account? Register</span>
                    <ArrowRight className="h-3.5 w-3.5 stroke-[1.75]" />
                  </button>
                </div>
              </section>

              {/* BACK FACE — Create Account (#EFECE6 Warm Parchment) */}
              <section
                aria-label="Create account"
                style={{
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                  boxShadow: '0 4px 12px rgba(28, 25, 23, 0.06)',
                }}
                className={`absolute inset-0 w-full min-h-[600px] flex flex-col justify-between bg-[#EFECE6] border border-[#E2DDD5] rounded-[16px] p-7 sm:p-8 overflow-y-auto ${
                  isFlipped ? '' : 'pointer-events-none'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#1C1917] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono tabular-nums text-[10px] uppercase tracking-[0.14em] text-[#78716C]">
                      LEDGER // REGISTER
                    </span>
                  </div>

                  <div>
                    <h2 className="font-[family-name:'Instrument_Serif',Georgia,serif] text-[34px] sm:text-[36px] leading-[1.06] tracking-[-0.02em] text-[#1C1917]">
                      Create your account
                    </h2>
                    <p className="text-xs text-[#78716C] mt-1.5">
                      Set up your shopkeeper ledger profile.
                    </p>
                  </div>

                  <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="reg-shop"
                        className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] mb-1"
                      >
                        Shop Name
                      </label>
                      <input
                        id="reg-shop"
                        name="shopName"
                        type="text"
                        autoComplete="organization"
                        required
                        minLength={2}
                        maxLength={80}
                        value={shopName}
                        onChange={(e) => {
                          setShopName(e.target.value);
                          if (regError) setRegError(null);
                        }}
                        placeholder="Deccan Provision Store"
                        className="w-full px-3.5 py-2 bg-[#FAF8F5] border border-[#E2DDD5] rounded-[8px] text-sm text-[#1C1917] placeholder:text-[#78716C]/70 focus:outline-none focus:ring-1 focus:ring-[#1C1917] focus:border-[#1C1917]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-email"
                        className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] mb-1"
                      >
                        Email
                      </label>
                      <input
                        id="reg-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={160}
                        value={regEmail}
                        onChange={(e) => {
                          setRegEmail(e.target.value);
                          if (regError) setRegError(null);
                        }}
                        placeholder="owner@example.com"
                        className="w-full px-3.5 py-2 bg-[#FAF8F5] border border-[#E2DDD5] rounded-[8px] text-sm text-[#1C1917] placeholder:text-[#78716C]/70 focus:outline-none focus:ring-1 focus:ring-[#1C1917] focus:border-[#1C1917]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="reg-password"
                        className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] mb-1"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="reg-password"
                          name="password"
                          type={showRegPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          required
                          minLength={10}
                          maxLength={128}
                          value={regPassword}
                          onChange={(e) => {
                            setRegPassword(e.target.value);
                            if (regError) setRegError(null);
                          }}
                          placeholder="Min 10 chars, letter + number"
                          className="w-full pl-3.5 pr-10 py-2 bg-[#FAF8F5] border border-[#E2DDD5] rounded-[8px] text-sm font-mono text-[#1C1917] placeholder:text-[#78716C]/70 placeholder:font-sans focus:outline-none focus:ring-1 focus:ring-[#1C1917] focus:border-[#1C1917]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword((prev) => !prev)}
                          aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center text-[#78716C] hover:text-[#1C1917] cursor-pointer transition-colors"
                        >
                          {showRegPassword ? (
                            <EyeOff className="h-4 w-4 stroke-[1.75]" />
                          ) : (
                            <Eye className="h-4 w-4 stroke-[1.75]" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-invite"
                        className="block font-mono text-[10px] uppercase tracking-[0.1em] text-[#78716C] mb-1"
                      >
                        Invite Code{' '}
                        <span className="normal-case tracking-normal">(required on live)</span>
                      </label>
                      <input
                        id="reg-invite"
                        name="inviteCode"
                        type="text"
                        autoComplete="off"
                        maxLength={128}
                        value={inviteCode}
                        onChange={(e) => {
                          setInviteCode(e.target.value);
                          if (regError) setRegError(null);
                        }}
                        placeholder="Enter invite code"
                        className="w-full px-3.5 py-2 bg-[#FAF8F5] border border-[#E2DDD5] rounded-[8px] text-sm font-mono text-[#1C1917] placeholder:text-[#78716C]/70 placeholder:font-sans focus:outline-none focus:ring-1 focus:ring-[#1C1917] focus:border-[#1C1917]"
                      />
                    </div>

                    {regError && (
                      <p
                        role="alert"
                        className="font-mono text-[11px] leading-snug text-[#C84B31]"
                      >
                        {regError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={regSubmitting}
                      className="w-full py-2.5 px-4 rounded-[8px] bg-[#1C1917] text-[#FAF8F5] hover:bg-[#322d2a] active:scale-[0.98] disabled:opacity-50 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <span>{regSubmitting ? 'Creating…' : 'Create Account'}</span>
                      <ArrowRight className="h-4 w-4 stroke-[1.75]" />
                    </button>
                  </form>
                </div>

                {/* Back Face Footer: Flip back to Sign In */}
                <div className="pt-4 mt-5 border-t border-[#E2DDD5] flex items-center justify-center">
                  <button
                    type="button"
                    onClick={flipToLogin}
                    className="text-xs font-medium text-[#1C1917] hover:opacity-70 cursor-pointer transition-opacity inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 stroke-[1.75]" />
                    <span>Back to Sign In</span>
                  </button>
                </div>
              </section>
            </motion.div>
          </motion.div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="inventory-stage"
              initial={{ opacity: 0, y: 72, scale: 0.96, rotateX: -6 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              exit={{ opacity: 0, y: 64, scale: 0.97, rotateX: -4 }}
              transition={{ duration: 0.55, ease: STACK_EASE }}
              style={{
                transformPerspective: 1600,
                transformOrigin: '50% 0%',
              }}
              className="absolute inset-0 z-30 will-change-transform"
            >
              <TactileStackApp
                onSignOut={handleDemoSignOut}
                userLabel={unlockedSession.userLabel}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
