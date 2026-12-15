import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  UserPlus,
  X,
} from 'lucide-react';
import { AuthSession, UserRole } from '../types/business';
import { USER_PROFILE } from '../data/sampleData';

export type AuthModalMode = 'signin' | 'signup' | 'google';

interface AuthModalProps {
  open: boolean;
  initialMode: AuthModalMode;
  onClose: () => void;
  onAuthenticated: (session: AuthSession) => void;
  onLaunchDemo: (role: UserRole) => void;
}

const ROLE_OPTIONS: { role: UserRole; label: string }[] = [
  { role: 'Admin', label: 'Admin (Full Access)' },
  { role: 'Manager', label: 'Finance Manager' },
  { role: 'Staff', label: 'Staff' },
];

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function GoogleGIcon({ className = 'h-4.5 w-4.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthModal({
  open,
  initialMode,
  onClose,
  onAuthenticated,
  onLaunchDemo,
}: AuthModalProps) {
  const [step, setStep] = useState<'credentials' | 'google'>('credentials');
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');

  // Sign In fields (pre-filled for 1-click testing)
  const [signInEmail, setSignInEmail] = useState('elena.vance@nexusbiz.io');
  const [signInPassword, setSignInPassword] = useState('nexusbiz2026');
  const [showSignInPass, setShowSignInPass] = useState(false);

  // Sign Up fields
  const [signUpName, setSignUpName] = useState('');
  const [signUpCompany, setSignUpCompany] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPass, setShowSignUpPass] = useState(false);

  // Shared role selector
  const [selectedRole, setSelectedRole] = useState<UserRole>('Admin');

  // Google Account Picker custom account fields
  const [useAnotherGoogle, setUseAnotherGoogle] = useState(false);
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');

  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setUseAnotherGoogle(false);
      if (initialMode === 'google') {
        setStep('google');
      } else {
        setStep('credentials');
        setTab(initialMode);
      }
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const completeSession = (session: AuthSession) => {
    setError('');
    onAuthenticated(session);
    onClose();
  };

  const handleQuickGoogleDemo = () => {
    completeSession({
      name: 'Elena Vance',
      email: 'elena.vance@gmail.com',
      organization: USER_PROFILE.organization,
      avatarInitials: 'EV',
      avatarUrl: USER_PROFILE.avatarUrl,
      role: selectedRole,
      authProvider: 'Google',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleCustomGoogleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customGoogleName.trim();
    const cleanEmail = customGoogleEmail.trim().toLowerCase();

    if (!cleanName) {
      setError('Please enter your full name to personalize your workspace.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid Gmail or Google Workspace email address.');
      return;
    }

    completeSession({
      name: cleanName,
      email: cleanEmail,
      organization: `${cleanName.split(' ')[0]}'s Enterprise Workspace`,
      avatarInitials: computeInitials(cleanName),
      role: selectedRole,
      authProvider: 'Google',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = signInEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (!signInPassword.trim()) {
      setError('Please enter your password.');
      return;
    }

    const isElena = cleanEmail === 'elena.vance@nexusbiz.io' || cleanEmail === 'e.vance@nexusbiz.io';
    const derivedName = isElena
      ? 'Elena Vance'
      : cleanEmail
          .split('@')[0]
          .split(/[._-]+/)
          .filter(Boolean)
          .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
          .join(' ');

    completeSession({
      name: derivedName || 'Workspace Executive',
      email: cleanEmail,
      organization: USER_PROFILE.organization,
      avatarInitials: computeInitials(derivedName || 'WE'),
      avatarUrl: isElena ? USER_PROFILE.avatarUrl : undefined,
      role: selectedRole,
      authProvider: 'Email',
      signedInAt: new Date().toISOString(),
    });
  };

  const handleEmailSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = signUpName.trim();
    const cleanCompany = signUpCompany.trim();
    const cleanEmail = signUpEmail.trim().toLowerCase();

    if (!cleanName || !cleanCompany) {
      setError('Please enter your full name and company name.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid work or Gmail email address.');
      return;
    }
    if (signUpPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    completeSession({
      name: cleanName,
      email: cleanEmail,
      organization: cleanCompany,
      avatarInitials: computeInitials(cleanName),
      role: selectedRole,
      authProvider: 'Email',
      signedInAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="NexusBiz OS Workspace Access"
    >
      <div
        className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        {step === 'google' ? (
          /* INTERACTIVE GOOGLE ACCOUNT CHOOSER VIEW */
          <div>
            {/* Google Sign-In Bar */}
            <div className="flex items-center gap-2.5 border-b border-slate-200 px-6 py-3.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setError('');
                }}
                aria-label="Back to sign in options"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <GoogleGIcon className="h-4.5 w-4.5 shrink-0" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Sign in with Google
              </span>
            </div>

            <div className="p-6 space-y-5">
              <div className="text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs dark:bg-indigo-500">
                  <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
                    <path
                      d="M5 17.5V6.5L12 13.5L19 6.5V17.5"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M5 17.5H19"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeOpacity="0.45"
                    />
                  </svg>
                </div>
                <h2 className="mt-3 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  Choose an account
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  to continue to{' '}
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    NexusBiz OS
                  </span>
                </p>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  {error}
                </div>
              )}

              {/* Quick-select Demo Google Account */}
              <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                <button
                  type="button"
                  onClick={handleQuickGoogleDemo}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 bg-white px-4 py-3.5 text-left transition-colors hover:bg-slate-50 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      EV
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        Elena Vance
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        elena.vance@gmail.com
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 shrink-0">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Demo</span>
                  </span>
                </button>

                {/* Use another Gmail account toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setUseAnotherGoogle((prev) => !prev);
                    setError('');
                  }}
                  className="flex w-full cursor-pointer items-center gap-3 bg-white px-4 py-3.5 text-left transition-colors hover:bg-slate-50 dark:bg-slate-800/70 dark:hover:bg-slate-800"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <UserPlus className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Use another Gmail account
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Enter your Name &amp; @gmail.com to personalize workspace
                    </p>
                  </div>
                </button>
              </div>

              {/* Custom Gmail Form (shown automatically when toggled or ready to fill) */}
              {useAnotherGoogle && (
                <form
                  onSubmit={handleCustomGoogleSubmit}
                  className="space-y-3.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50"
                >
                  <div>
                    <label
                      htmlFor="google-custom-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Your Full Name *
                    </label>
                    <input
                      id="google-custom-name"
                      type="text"
                      required
                      value={customGoogleName}
                      onChange={(e) => setCustomGoogleName(e.target.value)}
                      placeholder="e.g. Alex Morgan"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="google-custom-email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Gmail Address *
                    </label>
                    <input
                      id="google-custom-email"
                      type="email"
                      required
                      value={customGoogleEmail}
                      onChange={(e) => setCustomGoogleEmail(e.target.value)}
                      placeholder="yourname@gmail.com"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <span>Continue with Google Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {/* Role selector for Google sign-in */}
              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Workspace Access Role
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {ROLE_OPTIONS.map((item) => {
                    const active = selectedRole === item.role;
                    return (
                      <button
                        key={item.role}
                        type="button"
                        onClick={() => setSelectedRole(item.role)}
                        className={`inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                NexusBiz OS will sync your verified Google name and Gmail address to your workspace
                profile and billing settings.
              </p>
            </div>
          </div>
        ) : (
          /* STANDARD AUTH MODAL WITH GOOGLE CTA + SIGN IN / SIGN UP TABS */
          <div>
            {/* Brand Header */}
            <div className="border-b border-slate-200 px-6 pt-6 pb-5 text-center dark:border-slate-800">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm ring-4 ring-indigo-500/15 dark:bg-indigo-500 dark:ring-indigo-400/20">
                <svg viewBox="0 0 24 24" fill="none" className="h-5.5 w-5.5" aria-hidden="true">
                  <path
                    d="M5 17.5V6.5L12 13.5L19 6.5V17.5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M5 17.5H19"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeOpacity="0.45"
                  />
                </svg>
              </div>
              <h2 className="mt-3 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {tab === 'signin' ? 'Sign in to NexusBiz OS' : 'Create Workspace Account'}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Access your enterprise financial &amp; GST operations workspace
              </p>

              {/* Sign In / Create Account Tabs */}
              <div
                className="mt-4 grid grid-cols-2 rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
                role="tablist"
                aria-label="Authentication mode"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signin'}
                  onClick={() => {
                    setTab('signin');
                    setError('');
                  }}
                  className={`h-8 cursor-pointer rounded-md text-xs font-semibold transition-colors ${
                    tab === 'signin'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'signup'}
                  onClick={() => {
                    setTab('signup');
                    setError('');
                  }}
                  className={`h-8 cursor-pointer rounded-md text-xs font-semibold transition-colors ${
                    tab === 'signup'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Create Account
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Primary CTA at Top: Official Continue with Google Button */}
              <button
                type="button"
                onClick={() => {
                  setStep('google');
                  setError('');
                }}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <GoogleGIcon className="h-4.5 w-4.5 shrink-0" />
                <span>Continue with Google</span>
              </button>

              {/* Divider */}
              <div className="relative flex items-center py-0.5">
                <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
                <span className="px-3 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  or continue with email
                </span>
                <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  {error}
                </div>
              )}

              {tab === 'signin' ? (
                <form onSubmit={handleEmailSignIn} className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="auth-signin-email"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Email Address
                      </label>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Demo pre-filled
                      </span>
                    </div>
                    <input
                      id="auth-signin-email"
                      type="email"
                      required
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      placeholder="elena.vance@nexusbiz.io"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-signin-password"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="auth-signin-password"
                        type={showSignInPass ? 'text' : 'password'}
                        required
                        value={signInPassword}
                        onChange={(e) => setSignInPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3 pr-10 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignInPass((prev) => !prev)}
                        aria-label={showSignInPass ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showSignInPass ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Workspace Role
                    </label>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {ROLE_OPTIONS.map((item) => {
                        const active = selectedRole === item.role;
                        return (
                          <button
                            key={item.role}
                            type="button"
                            onClick={() => setSelectedRole(item.role)}
                            className={`inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <span>Sign In to Workspace</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <form onSubmit={handleEmailSignUp} className="space-y-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="auth-signup-name"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Full Name *
                      </label>
                      <input
                        id="auth-signup-name"
                        type="text"
                        required
                        value={signUpName}
                        onChange={(e) => setSignUpName(e.target.value)}
                        placeholder="e.g. Jordan Reyes"
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-signup-company"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        Company Name *
                      </label>
                      <input
                        id="auth-signup-company"
                        type="text"
                        required
                        value={signUpCompany}
                        onChange={(e) => setSignUpCompany(e.target.value)}
                        placeholder="e.g. Apex Commerce"
                        className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-signup-email"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Work Email *
                    </label>
                    <input
                      id="auth-signup-email"
                      type="email"
                      required
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      placeholder="jordan@apexcommerce.io"
                      className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="auth-signup-password"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Password *
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="auth-signup-password"
                        type={showSignUpPass ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={signUpPassword}
                        onChange={(e) => setSignUpPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-3 pr-10 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignUpPass((prev) => !prev)}
                        aria-label={showSignUpPass ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        {showSignUpPass ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Workspace Role
                    </label>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {ROLE_OPTIONS.map((item) => {
                        const active = selectedRole === item.role;
                        return (
                          <button
                            key={item.role}
                            type="button"
                            onClick={() => setSelectedRole(item.role)}
                            className={`inline-flex h-8 cursor-pointer items-center rounded-full border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                              active
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="mt-1 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <span>Create Workspace Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {/* Secondary 1-Click Live Demo Link */}
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onLaunchDemo(selectedRole);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-slate-500 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                >
                  <span>Or continue instantly with 1-Click Live Demo</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
