import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  Globe,
  Layers,
  Lock,
  Menu,
  Moon,
  Send,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  AuthSession,
  BillingCycle,
  CurrencyCode,
  MonthlyFinancialPoint,
  NavSectionId,
  SubscriptionPlanId,
  TransactionInvoice,
  UserRole,
} from '../types/business';
import { KpiMetrics } from './KpiCardsGrid';
import { AuthModal, AuthModalMode, GoogleGIcon } from './AuthModal';
import { SUBSCRIPTION_PLANS } from '../data/sampleData';
import {
  CURRENCY_CONFIGS,
  CURRENCY_LIST,
  formatCompactCurrency,
  formatCurrency,
  formatCurrencyPrecise,
} from '../utils/formatters';

interface LandingPageProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  kpiMetrics: KpiMetrics;
  monthlyFinancials: MonthlyFinancialPoint[];
  transactions: TransactionInvoice[];
  availableBalanceUsd: number;
  activeUser: AuthSession | null;
  onAuthenticated: (session: AuthSession) => void;
  onLaunchWorkspace: (section?: NavSectionId, role?: UserRole, selectedPlanId?: SubscriptionPlanId) => void;
}

const FEATURE_MODULES: {
  id: string;
  title: string;
  description: string;
  metric: string;
  section: NavSectionId;
  icon: React.ComponentType<{ className?: string }>;
  spanClass: string;
}[] = [
  {
    id: 'telemetry',
    title: 'Executive Telemetry Dashboard',
    description:
      'Real-time revenue, operating expenses, net profit margin, and interactive 6M/12M cashflow bar & area charts connected to every invoice and payout.',
    metric: 'Live P&L & Cashflow Sync',
    section: 'dashboard',
    icon: BarChart3,
    spanClass: 'lg:col-span-7',
  },
  {
    id: 'gst-invoicing',
    title: 'Automated GST & Tax Invoicing',
    description:
      'Build multi-line GST invoices with automatic 18% tax math, one-click Paid/Pending/Overdue status toggles, CSV exports, and print-ready PDF tax sheets.',
    metric: '18% GST Engine · PDF & CSV',
    section: 'invoices',
    icon: FileText,
    spanClass: 'lg:col-span-5',
  },
  {
    id: 'payouts',
    title: 'Global Multi-Rail Payouts',
    description:
      'Send vendor, contractor, and treasury bank transfers across Bank ACH, UPI, International Wire, and Stripe with instant receipts and live balance deduction.',
    metric: 'ACH · UPI · Wire · Stripe',
    section: 'payments',
    icon: Send,
    spanClass: 'lg:col-span-5',
  },
  {
    id: 'ai-copilot',
    title: 'AI Business Insights Copilot',
    description:
      'Ask natural-language questions on overdue receivables, top-billing enterprise accounts, burn rate, and net margins for immediate calculated recommendations.',
    metric: 'Instant Financial Q&A',
    section: 'dashboard',
    icon: Bot,
    spanClass: 'lg:col-span-7',
  },
  {
    id: 'clients-crm',
    title: 'Enterprise Clients & CRM',
    description:
      'Track account health, GST/Tax identifiers, active vs. lead pipeline status, and lifetime billing volume synchronized across all ledger documents.',
    metric: 'Active Pipeline & Tax IDs',
    section: 'clients',
    icon: Users,
    spanClass: 'lg:col-span-6',
  },
  {
    id: 'governance',
    title: 'Multi-Currency & Role Governance',
    description:
      'Operate seamlessly across 10 global currencies (USD, INR, GBP, EUR, AED, SAR, AUD, CAD, SGD, JPY) with strict Admin, Manager, and Staff RBAC enforcement.',
    metric: '10 Currencies · 3 RBAC Tiers',
    section: 'team',
    icon: ShieldCheck,
    spanClass: 'lg:col-span-6',
  },
];

const SECURITY_PILLARS = [
  {
    title: 'Role-Based Access Control (RBAC)',
    detail:
      'Granular Admin, Manager, and Staff permission tiers lock sensitive net profit metrics, record deletions, and vendor disbursements automatically.',
  },
  {
    title: 'SOC-2 Ready Audit Discipline',
    detail:
      'Every GST invoice, status transition, inventory adjustment, and payout receipt generates immutable reference IDs ready for quarterly compliance audits.',
  },
  {
    title: 'Deterministic 10-Currency Engine',
    detail:
      'Switch display currency instantaneously across KPIs, SVG financial charts, payout limits, and printable PDF invoices without rounding drift.',
  },
  {
    title: 'Zero-Latency Local Persistence',
    detail:
      'Sub-millisecond interface interactions with automatic state persistence, ensuring executive teams never lose draft invoices or ledger edits.',
  },
];

export function LandingPage({
  darkMode,
  onToggleDarkMode,
  currency,
  onChangeCurrency,
  kpiMetrics,
  monthlyFinancials,
  transactions,
  availableBalanceUsd,
  activeUser,
  onAuthenticated,
  onLaunchWorkspace,
}: LandingPageProps) {
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [pricingCycle, setPricingCycle] = useState<BillingCycle>('yearly');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signin');

  const currencyRef = useRef<HTMLDivElement>(null);
  const activeCurrency = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;

  const openAuth = (mode: AuthModalMode) => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
    setMobileNavOpen(false);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node)) {
        setCurrencyMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCurrencyMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const previewMonths = monthlyFinancials.slice(-6);
  const previewMaxVal = Math.max(
    ...previewMonths.map((m) => Math.max(m.revenue, m.expenses)),
    10000
  );
  const previewInvoices = transactions.slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sticky Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: NexusBiz OS Logo with Subtle Glowing Badge */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg shrink-0"
          >
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm ring-4 ring-indigo-500/15 dark:bg-indigo-500 dark:ring-indigo-400/20">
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
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
              NexusBiz OS
            </span>
          </button>

          {/* Center: Smooth-Scroll Navigation Links */}
          <nav
            aria-label="Landing navigation"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="cursor-pointer transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap shrink-0"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('live-preview')}
              className="cursor-pointer transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap shrink-0"
            >
              Live Preview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="cursor-pointer transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap shrink-0"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('security')}
              className="cursor-pointer transition-colors hover:text-indigo-600 dark:hover:text-indigo-400 whitespace-nowrap shrink-0"
            >
              Security
            </button>
          </nav>

          {/* Right: Theme Toggle, Currency Switcher, Sign In, Launch Live Demo */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Currency Selector */}
            <div className="relative" ref={currencyRef}>
              <button
                type="button"
                onClick={() => setCurrencyMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={currencyMenuOpen}
                aria-label={`Select display currency, current ${currency}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              >
                <Globe className="hidden sm:block h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="font-mono">{activeCurrency.symbol}</span>
                <span className="hidden sm:inline">{currency}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                    currencyMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {currencyMenuOpen && (
                <div
                  role="listbox"
                  aria-label="Global display currency"
                  className="absolute right-0 mt-2 w-60 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900 z-50"
                >
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Global Display Currency
                    </p>
                  </div>
                  {CURRENCY_LIST.map((code) => {
                    const cfg = CURRENCY_CONFIGS[code];
                    const isSelected = code === currency;
                    return (
                      <button
                        key={code}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onChangeCurrency(code);
                          setCurrencyMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                          isSelected
                            ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200 font-semibold'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800 font-medium'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="inline-block w-7 font-mono text-center text-slate-900 dark:text-slate-100">
                            {cfg.symbol}
                          </span>
                          <span className="font-mono">{cfg.code}</span>
                          <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400 truncate">
                            {cfg.name}
                          </span>
                        </span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Dark / Light Theme Toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-100 shrink-0"
            >
              {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
            </button>

            {/* Secondary Sign In Button */}
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="hidden sm:inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              Sign In
            </button>

            {/* Primary Get Started / Continue with Google Button */}
            <button
              type="button"
              onClick={() => openAuth('google')}
              className="hidden md:inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
              title="Continue with Google (Gmail) or create workspace account"
            >
              <GoogleGIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden xl:inline">Continue with Google</span>
              <span className="xl:hidden">Get Started</span>
            </button>

            {/* Launch Live Demo CTA */}
            <button
              type="button"
              onClick={() => onLaunchWorkspace('dashboard')}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 sm:px-3.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0"
            >
              <span>{activeUser ? 'Open Workspace' : 'Launch Live Demo'}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>

            {/* Mobile Nav Button */}
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:hidden shrink-0"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 space-y-2 dark:border-slate-800 dark:bg-slate-900 lg:hidden">
            {[
              { id: 'features', label: 'Features' },
              { id: 'live-preview', label: 'Live Preview' },
              { id: 'pricing', label: 'Pricing' },
              { id: 'security', label: 'Security' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {item.label}
              </button>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => openAuth('signin')}
                className="flex h-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => openAuth('google')}
                className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
              >
                <GoogleGIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Google Sign In</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main>
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-slate-950">
          {/* Subtle Architectural Grid Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-15%,rgba(79,70,229,0.12),transparent)] dark:bg-[radial-gradient(ellipse_80%_50%_at_50%_-15%,rgba(99,102,241,0.18),transparent)]"
          />

          <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24 lg:px-8">
            <div className="mx-auto max-w-4xl text-center">
              {/* Requested Pill Badge */}
              <div className="inline-flex items-center rounded-full border border-indigo-200 bg-indigo-50/90 px-4 py-1.5 text-[11px] font-semibold tracking-wider text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                ENTERPRISE FINTECH &amp; OPERATIONS OS • v2.6
              </div>

              {/* Bold Headline */}
              <h1
                className="mt-6 font-bold tracking-tight text-slate-900 dark:text-slate-50"
                style={{
                  fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                Run Your Entire Business Finances, GST Billing &amp; AI Insights in One Unified OS.
              </h1>

              {/* Clean Subheadline */}
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400 sm:text-lg">
                Unify real-time revenue telemetry, automated GST tax invoicing, multi-rail vendor
                payouts (ACH, UPI, Wire, Stripe), and an AI Business Copilot across 10 global
                currencies—engineered for modern finance and operations teams.
              </p>

              {/* Dual CTAs */}
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => onLaunchWorkspace('dashboard')}
                  className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap"
                >
                  <span>Launch Interactive Demo</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('pricing')}
                  className="inline-flex h-12 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  <span>Explore Pricing</span>
                </button>
              </div>

              {/* Trust Strip */}
              <p className="mt-7 text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
                SOC-2 Ready • Multi-Currency (10 Global Currencies) • Automated GST/Tax Engine •
                Zero-Latency Analytics
              </p>
            </div>

            {/* FRAMED INTERACTIVE LIVE DASHBOARD PREVIEW CARD */}
            <div id="live-preview" className="mt-14 scroll-mt-24">
              <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
                {/* Browser / App Window Chrome */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/90">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
                    <span className="ml-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      app.nexusbiz.io / executive-dashboard · {activeCurrency.label}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onLaunchWorkspace('invoices')}
                      className="hidden sm:inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
                    >
                      GST Invoices
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchWorkspace('payments')}
                      className="hidden sm:inline-flex items-center rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
                    >
                      Payouts
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchWorkspace('dashboard')}
                      className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                    >
                      <span>Enter Workspace</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Live Workspace Snapshot Body */}
                <div className="relative p-5 sm:p-7 space-y-6 bg-slate-50/70 dark:bg-slate-950/60">
                  {/* 4 Live KPI Cards */}
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Total Revenue ({kpiMetrics.periodLabel})
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatCurrency(kpiMetrics.totalRevenue, currency)}
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        +{kpiMetrics.revenueGrowth.toFixed(1)}% YoY
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Available Treasury Balance
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatCurrency(availableBalanceUsd, currency)}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                        ACH · UPI · Wire · Stripe ready
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Pending &amp; Overdue AR
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatCurrency(kpiMetrics.pendingInvoicesAmount, currency)}
                      </p>
                      <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                        {kpiMetrics.pendingInvoicesCount} pending · {kpiMetrics.overdueInvoicesCount}{' '}
                        overdue
                      </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Net Profit &amp; Margin
                      </p>
                      <p className="mt-1.5 font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                        {formatCurrency(kpiMetrics.netProfit, currency)}
                      </p>
                      <p className="mt-1 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                        {kpiMetrics.netMarginPercent.toFixed(1)}% operating margin
                      </p>
                    </div>
                  </div>

                  {/* Chart + Recent Invoices Split Preview */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    {/* Mini Revenue vs Expenses Chart */}
                    <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                            Revenue vs Operating Expenses (6M)
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Live ledger telemetry converted in {activeCurrency.code}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-400" />
                            Revenue
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" />
                            Expenses
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-6 items-end gap-3 h-40 pt-4">
                        {previewMonths.map((pt) => {
                          const revPct = Math.max(12, Math.round((pt.revenue / previewMaxVal) * 100));
                          const expPct = Math.max(10, Math.round((pt.expenses / previewMaxVal) * 100));
                          return (
                            <div key={pt.month} className="flex flex-col items-center h-full justify-end">
                              <div className="flex items-end gap-1.5 w-full justify-center h-full">
                                <div
                                  className="w-4 sm:w-5 rounded-t-md bg-indigo-600 dark:bg-indigo-500 transition-all"
                                  style={{ height: `${revPct}%` }}
                                  title={`${pt.fullMonth} Revenue: ${formatCompactCurrency(pt.revenue, currency)}`}
                                />
                                <div
                                  className="w-4 sm:w-5 rounded-t-md bg-slate-300 dark:bg-slate-700 transition-all"
                                  style={{ height: `${expPct}%` }}
                                  title={`${pt.fullMonth} Expenses: ${formatCompactCurrency(pt.expenses, currency)}`}
                                />
                              </div>
                              <span className="mt-2 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                {pt.month}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Live Invoice Queue Preview */}
                    <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                          Recent GST Invoices
                        </h3>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {transactions.length} active
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {previewInvoices.map((inv) => {
                          const badgeCls =
                            inv.status === 'Paid'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : inv.status === 'Pending'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-rose-700 dark:text-rose-400';
                          return (
                            <div
                              key={inv.id}
                              className="flex items-center justify-between gap-2 py-2.5 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                                  {inv.clientName}
                                </p>
                                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                  {inv.id} · <span className={badgeCls}>{inv.status}</span>
                                </p>
                              </div>
                              <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                                {formatCurrencyPrecise(inv.totalAmount, currency)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Interactive Overlay Button Bar */}
                  <div className="flex flex-col items-center justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => onLaunchWorkspace('dashboard')}
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-indigo-500/30 bg-slate-900 px-5 text-xs font-semibold text-white shadow-lg transition-all hover:bg-indigo-600 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <span>Click to Enter Full Workspace</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CORE MODULES GRID (FEATURES SECTION) */}
        <section id="features" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
                Unified Enterprise Modules
              </p>
              <h2
                className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Six integrated systems replacing fragmented finance spreadsheets
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
                Every action—from issuing a GST invoice to wiring contractor payouts—recalculates
                cashflow, expenses, and AI executive insights instantaneously.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
              {FEATURE_MODULES.map((mod, idx) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.id}
                    className={`${mod.spanClass} flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-500/50`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="font-mono text-xs text-slate-400 dark:text-slate-500 tabular-nums">
                          0{idx + 1} · {mod.metric}
                        </span>
                      </div>

                      <h3 className="mt-5 text-base font-bold text-slate-900 dark:text-slate-50">
                        {mod.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => onLaunchWorkspace(mod.section)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer"
                      >
                        <span>Explore module in live demo</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRICING SECTION */}
        <section
          id="pricing"
          className="scroll-mt-20 border-y border-slate-200 bg-white py-20 sm:py-24 dark:border-slate-800 dark:bg-slate-900/50"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="text-xs font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
                  Transparent Enterprise Pricing
                </p>
                <h2
                  className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Predictable plans scaled to your finance team
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Displayed dynamically in {activeCurrency.name} ({activeCurrency.code}). Start immediately with zero setup friction.
                </p>
              </div>

              {/* Monthly / Yearly Toggle */}
              <div
                className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80 self-start sm:self-auto"
                role="group"
                aria-label="Pricing billing cadence"
              >
                <button
                  type="button"
                  onClick={() => setPricingCycle('monthly')}
                  className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    pricingCycle === 'monthly'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setPricingCycle('yearly')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    pricingCycle === 'yearly'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>Yearly</span>
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Save 20%
                  </span>
                </button>
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
              {SUBSCRIPTION_PLANS.map((plan) => {
                // Yearly shows exact $39 / $119 / $319 (converted to selected currency)
                const priceUsd =
                  pricingCycle === 'yearly'
                    ? Math.round(plan.monthlyPriceUsd * 0.8)
                    : plan.monthlyPriceUsd;

                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                      plan.highlighted
                        ? 'border-indigo-500 bg-white ring-1 ring-indigo-500/20 dark:border-indigo-400 dark:bg-slate-900'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                            {plan.audience}
                          </p>
                          <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-50">
                            {plan.name}
                          </h3>
                        </div>

                        {plan.highlighted && (
                          <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 whitespace-nowrap">
                            Most Popular
                          </span>
                        )}
                      </div>

                      <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                        {plan.tagline}
                      </p>

                      <div className="mt-5 border-y border-slate-100 py-4 dark:border-slate-800">
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                            {formatCurrency(priceUsd, currency)}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">/ mo</span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          {pricingCycle === 'yearly'
                            ? `Billed ${formatCurrency(priceUsd * 12, currency)} annually · Save 20%`
                            : 'Billed monthly · Upgrade or cancel anytime'}
                        </p>
                      </div>

                      <ul className="mt-5 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-7 pt-2">
                      <button
                        type="button"
                        onClick={() => onLaunchWorkspace('dashboard', 'Admin', plan.id)}
                        className={`flex h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
                          plan.highlighted
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                            : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <span>Start Free Trial</span>
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECURITY & GOVERNANCE SECTION */}
        <section id="security" className="scroll-mt-20 py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="text-xs font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
                  Enterprise Security &amp; Governance
                </p>
                <h2
                  className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
                  style={{ textWrap: 'balance' }}
                >
                  Built for CFO oversight and audit-grade accuracy
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Test role-based permissions live inside the workspace by switching between Admin,
                  Manager, and Staff profiles from the top bar.
                </p>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => onLaunchWorkspace('team', 'Admin')}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Inspect RBAC Matrix</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onLaunchWorkspace('dashboard', 'Staff')}
                    className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    <span>Preview Staff Lock Mode</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {SECURITY_PILLARS.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-50">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <span>{pillar.title}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {pillar.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* FINAL CONVERSION BAND */}
        <section className="border-t border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-2xl">
                Ready to inspect the live NexusBiz OS workspace?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                No credit card or account creation required. Explore pre-populated enterprise
                financials, create GST invoices, and test payouts right away.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onLaunchWorkspace('dashboard')}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 whitespace-nowrap shrink-0"
            >
              <span>Launch Interactive Demo</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-950">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8 dark:text-slate-400">
          <div className="flex items-center gap-2.5">
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span className="font-semibold text-slate-900 dark:text-slate-100">NexusBiz OS</span>
            <span aria-hidden="true">·</span>
            <span>Enterprise Finance, GST Billing &amp; Operations</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('live-preview')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Live Preview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Pricing
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('security')}
              className="hover:text-slate-900 dark:hover:text-slate-100"
            >
              Security
            </button>
          </div>
        </div>
      </footer>

      {/* ENTERPRISE AUTHENTICATION MODAL (GOOGLE + EMAIL SIGN IN / SIGN UP) */}
      <AuthModal
        open={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={onAuthenticated}
        onLaunchDemo={(role) => onLaunchWorkspace('dashboard', role)}
      />
    </div>
  );
}
