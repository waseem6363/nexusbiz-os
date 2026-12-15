import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  Send,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  CurrencyCode,
  ExpenseCategory,
  TransferMethod,
  TransferRecipientType,
  TransferRecord,
  UserRole,
} from '../types/business';
import {
  CURRENCY_CONFIGS,
  convertFromUsd,
  convertToUsd,
  formatCurrencyPrecise,
} from '../utils/formatters';

export interface TransferSubmissionPayload {
  recipientName: string;
  recipientType: TransferRecipientType;
  accountIdentifier: string;
  method: TransferMethod;
  amount: number; // USD base
  category: ExpenseCategory;
  note: string;
}

interface TransferMoneyModalProps {
  open: boolean;
  onClose: () => void;
  availableBalanceUsd: number;
  currency: CurrencyCode;
  currentRole: UserRole;
  onSubmitTransfer: (payload: TransferSubmissionPayload) => TransferRecord | null;
  onGoToPayments?: () => void;
}

const METHODS: { id: TransferMethod; label: string; placeholder: string; hint: string }[] = [
  {
    id: 'Bank Transfer',
    label: 'Bank Transfer',
    placeholder: 'e.g. Routing 021000021 · Acct 88392014',
    hint: 'ACH / Local Bank (0–1 business day)',
  },
  {
    id: 'UPI',
    label: 'UPI',
    placeholder: 'e.g. vendor.payouts@okhdfcbank',
    hint: 'Instant UPI Rail (24×7 settlement)',
  },
  {
    id: 'Wire',
    label: 'Wire',
    placeholder: 'e.g. IBAN DE89 3704 0044 0532 0130 00',
    hint: 'International SWIFT / Wire Transfer',
  },
  {
    id: 'Stripe',
    label: 'Stripe',
    placeholder: 'e.g. acct_1N8mQp2eZvKYlo2C or billing@vendor.io',
    hint: 'Stripe Connect / Instant Payout',
  },
];

const RECIPIENT_TYPES: TransferRecipientType[] = ['Vendor', 'Contractor', 'Bank Account'];

const CATEGORIES: ExpenseCategory[] = [
  'Payroll & Contractors',
  'Cloud & Infrastructure',
  'Office & Operations',
  'Software & SaaS',
  'Marketing & Sales',
  'Logistics & Supply',
];

export function TransferMoneyModal({
  open,
  onClose,
  availableBalanceUsd,
  currency,
  currentRole,
  onSubmitTransfer,
  onGoToPayments,
}: TransferMoneyModalProps) {
  const [recipientType, setRecipientType] = useState<TransferRecipientType>('Vendor');
  const [recipientName, setRecipientName] = useState('');
  const [accountIdentifier, setAccountIdentifier] = useState('');
  const [method, setMethod] = useState<TransferMethod>('Bank Transfer');
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Office & Operations');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [completedReceipt, setCompletedReceipt] = useState<TransferRecord | null>(null);

  const currCfg = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;
  const canInitiateTransfer = currentRole !== 'Staff';

  const parsedAmountInCurrency = useMemo(() => {
    const num = parseFloat(amountInput);
    return Number.isFinite(num) && num > 0 ? num : 0;
  }, [amountInput]);

  const parsedAmountUsd = useMemo(
    () => convertToUsd(parsedAmountInCurrency, currency),
    [parsedAmountInCurrency, currency]
  );

  const remainingBalanceUsd = Math.max(0, availableBalanceUsd - parsedAmountUsd);
  const selectedMethodMeta = METHODS.find((m) => m.id === method) ?? METHODS[0];

  if (!open) return null;

  const resetForm = () => {
    setRecipientName('');
    setAccountIdentifier('');
    setAmountInput('');
    setNote('');
    setError('');
    setCompletedReceipt(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canInitiateTransfer) {
      setError('Staff accounts cannot initiate fund transfers. Switch to Manager or Admin.');
      return;
    }
    if (!recipientName.trim() || !accountIdentifier.trim()) {
      setError('Please enter both Recipient Name and Account / UPI / IBAN details.');
      return;
    }
    if (parsedAmountUsd <= 0) {
      setError('Please enter a valid transfer amount greater than 0.');
      return;
    }
    if (parsedAmountUsd > availableBalanceUsd) {
      setError(
        `Insufficient available balance. Maximum available is ${formatCurrencyPrecise(
          availableBalanceUsd,
          currency
        )}.`
      );
      return;
    }

    const created = onSubmitTransfer({
      recipientName: recipientName.trim(),
      recipientType,
      accountIdentifier: accountIdentifier.trim(),
      method,
      amount: Number(parsedAmountUsd.toFixed(2)),
      category,
      note: note.trim() || `${method} payout to ${recipientName.trim()}`,
    });

    if (created) {
      setError('');
      setCompletedReceipt(created);
    }
  };

  const getMethodIcon = (m: TransferMethod) => {
    if (m === 'Bank Transfer') return Landmark;
    if (m === 'UPI') return Smartphone;
    if (m === 'Wire') return Building2;
    return CreditCard;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Transfer Money and Payouts"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
              <Send className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Transfer Money / Payout
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Deducts from operating balance and syncs directly to Expenses
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close transfer modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {completedReceipt ? (
          <div className="p-6 space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
              <div>
                <h3 className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                  Transfer Dispatched Successfully
                </h3>
                <p className="mt-0.5 text-xs text-emerald-800/80 dark:text-emerald-300/90">
                  Receipt {completedReceipt.receiptNumber} has been logged to Transfer History and synced with Dashboard Cashflow.
                </p>
              </div>
            </div>

            <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 px-4 text-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex items-center justify-between py-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Recipient</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {completedReceipt.recipientName}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Destination</dt>
                <dd className="font-mono text-xs text-slate-700 dark:text-slate-300">
                  {completedReceipt.accountIdentifier}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Payment Rail</dt>
                <dd className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {completedReceipt.method} · {completedReceipt.status}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Amount Sent</dt>
                <dd className="font-mono text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                  {formatCurrencyPrecise(completedReceipt.amount, currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-3">
                <dt className="text-xs text-slate-500 dark:text-slate-400">Updated Available Balance</dt>
                <dd className="font-mono text-sm font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {formatCurrencyPrecise(availableBalanceUsd, currency)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              {onGoToPayments && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onGoToPayments();
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <span>View Transfer History</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                Send Another
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Available Balance Strip */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/70">
              <div className="flex items-center gap-2.5">
                <Wallet className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Available Business Balance
                  </p>
                  <p className="font-mono text-base font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                    {formatCurrencyPrecise(availableBalanceUsd, currency)}
                  </p>
                </div>
              </div>
              {parsedAmountUsd > 0 && parsedAmountUsd <= availableBalanceUsd && (
                <div className="text-right">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">After transfer</p>
                  <p className="font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatCurrencyPrecise(remainingBalanceUsd, currency)}
                  </p>
                </div>
              )}
            </div>

            {!canInitiateTransfer && (
              <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                <Lock className="h-4 w-4 shrink-0" />
                <span>Staff role is view-only for payouts. Switch to Manager or Admin to send funds.</span>
              </div>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300">
                {error}
              </div>
            )}

            {/* Recipient Type */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Recipient Type
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {RECIPIENT_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={!canInitiateTransfer}
                    onClick={() => {
                      setRecipientType(type);
                      if (type === 'Contractor') setCategory('Payroll & Contractors');
                      else if (type === 'Bank Account') setCategory('Office & Operations');
                    }}
                    className={`h-9 rounded-lg border text-xs font-semibold transition-colors disabled:opacity-60 ${
                      recipientType === type
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Recipient Name & Account */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  disabled={!canInitiateTransfer}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. CloudScale Infrastructure"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Account / UPI / IBAN *
                </label>
                <input
                  type="text"
                  required
                  disabled={!canInitiateTransfer}
                  value={accountIdentifier}
                  onChange={(e) => setAccountIdentifier(e.target.value)}
                  placeholder={selectedMethodMeta.placeholder}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Payment Method
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {METHODS.map((item) => {
                  const Icon = getMethodIcon(item.id);
                  const active = method === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!canInitiateTransfer}
                      onClick={() => setMethod(item.id)}
                      className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap ${
                        active
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:border-indigo-400 dark:bg-indigo-500/20 dark:text-indigo-200'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {selectedMethodMeta.hint}
              </p>
            </div>

            {/* Amount & Category */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Amount ({currCfg.code}) *
                  </label>
                  <button
                    type="button"
                    disabled={!canInitiateTransfer}
                    onClick={() =>
                      setAmountInput(
                        String(Math.round(convertFromUsd(Math.min(5000, availableBalanceUsd), currency)))
                      )
                    }
                    className="text-[11px] font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 disabled:opacity-50"
                  >
                    Quick fill
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {currCfg.symbol}
                  </span>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    required
                    disabled={!canInitiateTransfer}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="0.00"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-10 pr-3 font-mono text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Expense Ledger Category
                </label>
                <select
                  disabled={!canInitiateTransfer}
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Note */}
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Transfer Note / Reference
              </label>
              <input
                type="text"
                disabled={!canInitiateTransfer}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Invoice #408 settlement or Q4 contractor milestone"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={handleClose}
                className="h-10 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!canInitiateTransfer}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
              >
                <Send className="h-4 w-4" />
                <span>Send Payout</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
