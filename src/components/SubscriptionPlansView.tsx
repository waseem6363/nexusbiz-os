import React, { useMemo, useState } from 'react';
import {
  Bot,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Layers,
  Lock,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BillingCycle,
  CurrencyCode,
  SubscriptionPlanId,
  SubscriptionPlanSpec,
  SubscriptionState,
  UserRole,
} from '../types/business';
import { SUBSCRIPTION_PLANS } from '../data/sampleData';
import { formatCurrency, formatCurrencyPrecise, formatShortDate } from '../utils/formatters';

interface SubscriptionPlansViewProps {
  subscription: SubscriptionState;
  currency: CurrencyCode;
  currentRole: UserRole;
  teamSeatCount: number;
  invoicesCount: number;
  onUpdateSubscription: (next: SubscriptionState) => void;
}

const YEARLY_DISCOUNT_MULTIPLIER = 0.8; // Save 20%

export function SubscriptionPlansView({
  subscription,
  currency,
  currentRole,
  teamSeatCount,
  invoicesCount,
  onUpdateSubscription,
}: SubscriptionPlansViewProps) {
  const [viewCycle, setViewCycle] = useState<BillingCycle>(subscription.billingCycle);
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlanSpec | null>(null);
  const [checkoutCycle, setCheckoutCycle] = useState<BillingCycle>(subscription.billingCycle);
  const [cardholderName, setCardholderName] = useState('Elena Vance');
  const [billingEmail, setBillingEmail] = useState(subscription.billingContact);
  const [cardNumber, setCardNumber] = useState(`•••• •••• •••• ${subscription.lastFourCard}`);
  const [cardExpiry, setCardExpiry] = useState('09 / 29');
  const [cardCvc, setCardCvc] = useState('842');
  const [checkoutError, setCheckoutError] = useState('');
  const [bannerMessage, setBannerMessage] = useState('');

  const canManageBilling = currentRole !== 'Staff';

  const activePlan = useMemo(
    () => SUBSCRIPTION_PLANS.find((p) => p.id === subscription.planId) ?? SUBSCRIPTION_PLANS[1],
    [subscription.planId]
  );

  const getEffectiveMonthlyUsd = (plan: SubscriptionPlanSpec, cycle: BillingCycle) =>
    cycle === 'yearly'
      ? Math.round(plan.monthlyPriceUsd * YEARLY_DISCOUNT_MULTIPLIER)
      : plan.monthlyPriceUsd;

  const activeRecurringMonthlyUsd = getEffectiveMonthlyUsd(activePlan, subscription.billingCycle);

  const usageMeters = useMemo(() => {
    const computePct = (used: number, limit: number | null) => {
      if (limit === null) return 14;
      return Math.min(100, Math.round((used / limit) * 100));
    };

    return [
      {
        id: 'seats',
        label: 'Team Seats',
        icon: Users,
        used: teamSeatCount,
        limit: activePlan.seatLimit,
        pct: computePct(teamSeatCount, activePlan.seatLimit),
      },
      {
        id: 'invoices',
        label: 'Invoices Generated',
        icon: FileText,
        used: invoicesCount,
        limit: activePlan.invoiceLimit,
        pct: computePct(invoicesCount, activePlan.invoiceLimit),
      },
      {
        id: 'ai',
        label: 'AI Copilot Credits',
        icon: Bot,
        used: subscription.aiCreditsUsed,
        limit: activePlan.aiCreditsLimit,
        pct: computePct(subscription.aiCreditsUsed, activePlan.aiCreditsLimit),
      },
    ];
  }, [teamSeatCount, invoicesCount, subscription.aiCreditsUsed, activePlan]);

  const openCheckout = (plan: SubscriptionPlanSpec) => {
    setCheckoutPlan(plan);
    setCheckoutCycle(viewCycle);
    setCheckoutError('');
  };

  const handleConfirmCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    if (!canManageBilling) {
      setCheckoutError('Staff accounts cannot modify subscription plans. Switch to Manager or Admin.');
      return;
    }
    if (!cardholderName.trim() || !billingEmail.trim()) {
      setCheckoutError('Please complete the cardholder name and billing email.');
      return;
    }

    const digits = cardNumber.replace(/\D/g, '');
    const lastFour = digits.length >= 4 ? digits.slice(-4) : subscription.lastFourCard;

    const nextRenewal = new Date();
    if (checkoutCycle === 'yearly') {
      nextRenewal.setFullYear(nextRenewal.getFullYear() + 1);
    } else {
      nextRenewal.setMonth(nextRenewal.getMonth() + 1);
    }

    onUpdateSubscription({
      ...subscription,
      planId: checkoutPlan.id,
      billingCycle: checkoutCycle,
      lastFourCard: lastFour,
      billingContact: billingEmail.trim(),
      renewsOn: nextRenewal.toISOString().slice(0, 10),
    });

    setBannerMessage(
      `Your workspace is now active on the ${checkoutPlan.name} plan (${
        checkoutCycle === 'yearly' ? 'Yearly · 20% savings' : 'Monthly'
      }). Active plan badge updated in header.`
    );
    setCheckoutPlan(null);
  };

  const getPlanCtaLabel = (plan: SubscriptionPlanSpec) => {
    const order: Record<SubscriptionPlanId, number> = { starter: 0, pro: 1, enterprise: 2 };
    if (plan.id === subscription.planId && viewCycle === subscription.billingCycle) {
      return 'Current Active Plan';
    }
    if (plan.id === subscription.planId && viewCycle !== subscription.billingCycle) {
      return viewCycle === 'yearly' ? 'Switch to Yearly (Save 20%)' : 'Switch to Monthly';
    }
    if (order[plan.id] > order[subscription.planId]) {
      return `Upgrade to ${plan.name}`;
    }
    return `Switch to ${plan.name}`;
  };

  const checkoutBaseMonthlyUsd = checkoutPlan
    ? getEffectiveMonthlyUsd(checkoutPlan, checkoutCycle)
    : 0;
  const checkoutSubtotalUsd =
    checkoutCycle === 'yearly' ? checkoutBaseMonthlyUsd * 12 : checkoutBaseMonthlyUsd;
  const checkoutTaxUsd = Number((checkoutSubtotalUsd * 0.18).toFixed(2));
  const checkoutTotalUsd = Number((checkoutSubtotalUsd + checkoutTaxUsd).toFixed(2));
  const checkoutAnnualSavingsUsd =
    checkoutPlan && checkoutCycle === 'yearly'
      ? (checkoutPlan.monthlyPriceUsd - checkoutBaseMonthlyUsd) * 12
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Subscription &amp; Billing Plans
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage workspace tier, seat &amp; AI copilot quotas, and corporate billing cadence
          </p>
        </div>

        {/* Monthly / Yearly (Save 20%) Toggle */}
        <div
          className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-800/80 self-start sm:self-auto"
          role="group"
          aria-label="Billing cycle toggle"
        >
          <button
            type="button"
            onClick={() => setViewCycle('monthly')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              viewCycle === 'monthly'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setViewCycle('yearly')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              viewCycle === 'yearly'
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

      {bannerMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{bannerMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setBannerMessage('')}
            aria-label="Dismiss billing alert"
            className="text-emerald-700 hover:text-emerald-900 dark:text-emerald-300 dark:hover:text-emerald-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Current Active Plan & Live Usage Quotas Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                <Layers className="h-3.5 w-3.5" />
                <span>Active Plan: {activePlan.name}</span>
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {subscription.billingCycle === 'yearly' ? 'Annual Billing (20% off)' : 'Monthly Billing'}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                Renews {formatShortDate(subscription.renewsOn)}
              </span>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {activePlan.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="text-left lg:text-right">
              <p className="text-xs text-slate-500 dark:text-slate-400">Current Rate</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {formatCurrency(activeRecurringMonthlyUsd, currency)}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400"> / mo</span>
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />
            <div className="text-left">
              <p className="text-xs text-slate-500 dark:text-slate-400">Payment Method</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                <span>
                  {subscription.cardBrand} •••• {subscription.lastFourCard}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Live Workspace Usage Limits */}
        <div className="mt-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Workspace Usage &amp; Plan Limits
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {activePlan.supportSla}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {usageMeters.map((meter) => {
              const Icon = meter.icon;
              const isNearCap = meter.limit !== null && meter.pct >= 80;
              const isOverCap = meter.limit !== null && meter.used > meter.limit;

              return (
                <div key={meter.id} className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                      <Icon className="h-3.5 w-3.5 text-slate-400" />
                      <span>{meter.label}</span>
                    </span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      {meter.used.toLocaleString()} /{' '}
                      {meter.limit === null ? 'Unlimited' : meter.limit.toLocaleString()}
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOverCap
                          ? 'bg-rose-600 dark:bg-rose-500'
                          : isNearCap
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-indigo-600 dark:bg-indigo-500'
                      }`}
                      style={{ width: `${Math.max(4, meter.pct)}%` }}
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {meter.limit === null
                      ? 'Unmetered enterprise capacity active'
                      : isOverCap
                      ? 'Over current plan quota — upgrade recommended'
                      : `${meter.pct}% of monthly quota used`}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 Pricing Tiers Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isActivePlan = plan.id === subscription.planId;
          const isExactMatch = isActivePlan && viewCycle === subscription.billingCycle;
          const effectiveMonthlyUsd = getEffectiveMonthlyUsd(plan, viewCycle);
          const annualBilledUsd = effectiveMonthlyUsd * 12;

          return (
            <section
              key={plan.id}
              className={`flex flex-col justify-between rounded-xl border p-6 transition-colors ${
                isActivePlan
                  ? 'border-indigo-500 bg-white dark:border-indigo-400 dark:bg-slate-900'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                      {plan.audience}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-50">
                      {plan.name}
                    </h3>
                  </div>

                  {isActivePlan ? (
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 whitespace-nowrap">
                      Active Plan
                    </span>
                  ) : plan.highlighted ? (
                    <span className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 whitespace-nowrap">
                      Most Popular
                    </span>
                  ) : null}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {plan.tagline}
                </p>

                {/* Price */}
                <div className="mt-5 border-y border-slate-100 py-4 dark:border-slate-800">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                      {formatCurrency(effectiveMonthlyUsd, currency)}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">/ month</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {viewCycle === 'yearly'
                      ? `Billed ${formatCurrency(annualBilledUsd, currency)} yearly · Save 20%`
                      : 'Billed monthly · Cancel or switch anytime'}
                  </p>
                </div>

                {/* Concrete Quota Summary */}
                <dl className="mt-4 grid grid-cols-3 gap-2 text-center border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">Seats</dt>
                    <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {plan.seatLimit ?? 'Unlimited'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">Invoices</dt>
                    <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {plan.invoiceLimit ?? 'Unlimited'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] text-slate-500 dark:text-slate-400">AI Credits</dt>
                    <dd className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {plan.aiCreditsLimit ? plan.aiCreditsLimit.toLocaleString() : 'Unlimited'}
                    </dd>
                  </div>
                </dl>

                {/* Feature List */}
                <ul className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Action CTA */}
              <div className="mt-6 pt-2">
                <button
                  type="button"
                  disabled={isExactMatch}
                  onClick={() => openCheckout(plan)}
                  className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold transition-colors ${
                    isExactMatch
                      ? 'cursor-default border border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      : plan.id === 'enterprise' || plan.highlighted
                      ? 'bg-indigo-600 text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
                      : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  {isExactMatch && <CheckCircle2 className="h-4 w-4" />}
                  <span>{getPlanCtaLabel(plan)}</span>
                </button>
              </div>
            </section>
          );
        })}
      </div>

      {/* Interactive Upgrade Plan Checkout Modal */}
      {checkoutPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Upgrade Subscription Plan Checkout"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setCheckoutPlan(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Plan Checkout
                </p>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                  Activate NexusBiz {checkoutPlan.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                aria-label="Close checkout modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmCheckout} className="p-6 space-y-4">
              {!canManageBilling && (
                <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>Switch role to Manager or Admin to confirm plan upgrades.</span>
                </div>
              )}

              {checkoutError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                  {checkoutError}
                </div>
              )}

              {/* Billing Cycle selector inside checkout */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutCycle('monthly')}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    checkoutCycle === 'monthly'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-500/15'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Monthly Billing
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatCurrency(checkoutPlan.monthlyPriceUsd, currency)} / mo
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCheckoutCycle('yearly')}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    checkoutCycle === 'yearly'
                      ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-500/15'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Yearly Billing
                    </p>
                    <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      -20%
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatCurrency(getEffectiveMonthlyUsd(checkoutPlan, 'yearly'), currency)} / mo
                  </p>
                </button>
              </div>

              {/* Payment Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Cardholder Name *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!canManageBilling}
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Billing Receipt Email *
                  </label>
                  <input
                    type="email"
                    required
                    disabled={!canManageBilling}
                    value={billingEmail}
                    onChange={(e) => setBillingEmail(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Corporate Card Number
                </label>
                <input
                  type="text"
                  disabled={!canManageBilling}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="4532 •••• •••• 4242"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    disabled={!canManageBilling}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM / YY"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    CVC
                  </label>
                  <input
                    type="text"
                    disabled={!canManageBilling}
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    placeholder="842"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              {/* Order Summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-800/70">
                <div className="flex justify-between text-slate-600 dark:text-slate-300">
                  <span>
                    {checkoutPlan.name} ({checkoutCycle === 'yearly' ? '12 months' : '1 month'})
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatCurrencyPrecise(checkoutSubtotalUsd, currency)}
                  </span>
                </div>
                {checkoutAnnualSavingsUsd > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Annual billing discount (20%)</span>
                    <span className="font-mono font-semibold tabular-nums">
                      -{formatCurrencyPrecise(checkoutAnnualSavingsUsd, currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Estimated GST / Tax (18%)</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyPrecise(checkoutTaxUsd, currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900 dark:border-slate-700 dark:text-slate-50">
                  <span>Total Due Today</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrencyPrecise(checkoutTotalUsd, currency)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Instant seat &amp; quota unlock</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(null)}
                    className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!canManageBilling}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    <span>Confirm &amp; Activate</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
