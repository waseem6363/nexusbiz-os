import React, { useEffect, useState } from 'react';
import { CheckCircle2, Lock, RotateCcw, Save, FileText } from 'lucide-react';
import { CurrencyCode, UserRole, WorkspaceSettings } from '../types/business';
import { ROLE_PROFILES } from '../data/sampleData';
import { CURRENCY_CONFIGS, CURRENCY_LIST } from '../utils/formatters';

interface SettingsViewProps {
  settings: WorkspaceSettings;
  currentRole: UserRole;
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onSaveSettings: (updated: WorkspaceSettings) => void;
  onResetAllData: () => void;
}

export function SettingsView({
  settings,
  currentRole,
  currency,
  onChangeCurrency,
  onSaveSettings,
  onResetAllData,
}: SettingsViewProps) {
  const [formState, setFormState] = useState<WorkspaceSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Sync form state whenever settings reset or update externally
  useEffect(() => {
    setFormState(settings);
  }, [settings]);

  const canEdit = ROLE_PROFILES[currentRole].canManageSettings;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    onSaveSettings({
      ...formState,
      companyName: formState.companyName.trim() || settings.companyName,
      gstTaxId: formState.gstTaxId.trim() || settings.gstTaxId,
      billingEmail: formState.billingEmail.trim() || settings.billingEmail,
      billingAddress: formState.billingAddress.trim() || settings.billingAddress,
      defaultGstRate: Math.max(0, Math.min(35, Number(formState.defaultGstRate) || 18)),
      invoicePrefix: formState.invoicePrefix.trim() || 'INV-2026',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Customize your company billing profile, PDF invoice letterhead, global currency, and local workspace data
        </p>
      </div>

      {!canEdit && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Company Profile and tax defaults are read-only under the <strong>{currentRole}</strong>{' '}
            role. Switch to <strong>Admin</strong> in the top-right Role Switcher to customize
            organization details or reset demo data.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
        {/* Left: Company Profile & Tax Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Company Profile &amp; GST Tax Details
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Details saved here appear automatically on every generated PDF Tax Invoice
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Company Name
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={formState.companyName}
                onChange={(e) => setFormState({ ...formState, companyName: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                GST / Tax Registration Number
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={formState.gstTaxId}
                onChange={(e) => setFormState({ ...formState, gstTaxId: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Billing Contact Email
              </label>
              <input
                type="email"
                disabled={!canEdit}
                value={formState.billingEmail}
                onChange={(e) => setFormState({ ...formState, billingEmail: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Business Phone
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={formState.billingPhone ?? ''}
                onChange={(e) => setFormState({ ...formState, billingPhone: e.target.value })}
                placeholder="+1 (415) 890-4210"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Registered Business Address
            </label>
            <input
              type="text"
              disabled={!canEdit}
              value={formState.billingAddress}
              onChange={(e) => setFormState({ ...formState, billingAddress: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Default GST Rate (%)
              </label>
              <input
                type="number"
                min={0}
                max={35}
                disabled={!canEdit}
                value={formState.defaultGstRate}
                onChange={(e) =>
                  setFormState({ ...formState, defaultGstRate: Number(e.target.value) || 0 })
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Invoice Prefix
              </label>
              <input
                type="text"
                disabled={!canEdit}
                value={formState.invoicePrefix}
                onChange={(e) => setFormState({ ...formState, invoicePrefix: e.target.value })}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-indigo-400 dark:focus:bg-slate-900 dark:disabled:bg-slate-800/50 dark:disabled:text-slate-400"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Display Currency
              </label>
              <select
                value={currency}
                onChange={(e) => onChangeCurrency(e.target.value as CurrencyCode)}
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {CURRENCY_LIST.map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_CONFIGS[code].label} — {CURRENCY_CONFIGS[code].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="text-xs text-emerald-700 dark:text-emerald-400">
              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Company profile saved &amp; applied to PDF invoices</span>
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={!canEdit}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Save className="h-4 w-4" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>

        {/* Right: Live PDF Invoice Letterhead Preview + Reset Demo Data */}
        <div className="xl:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
              <FileText className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>Live PDF Invoice Letterhead Preview</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Preview of how your organization header renders on printed tax invoices
            </p>

            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-5 text-slate-900 shadow-xs">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-indigo-600 text-white">
                      <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                        <path
                          d="M5 17.5V6.5L12 13.5L19 6.5V17.5"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </div>
                    <span className="text-sm font-bold tracking-tight truncate">
                      {formState.companyName || 'Company Name'}
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
                    {formState.billingAddress || 'Registered Address'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-slate-700">
                    GST / Tax ID: <strong>{formState.gstTaxId || 'Not set'}</strong>
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {formState.billingEmail}
                    {formState.billingPhone ? ` · ${formState.billingPhone}` : ''}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[10px] font-semibold tracking-wider text-indigo-600">
                    GST TAX INVOICE
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-slate-900">
                    {formState.invoicePrefix || 'INV-2026'}-1085
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-slate-500">
                    Tax: {formState.defaultGstRate}% GST
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>Currency: {CURRENCY_CONFIGS[currency].label}</span>
                <span>Ready for Print / PDF</span>
              </div>
            </div>
          </section>

          {/* Reset Demo Data Card */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              Reset Demo Data
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Clear saved edits in local storage and restore the default enterprise clients, GST
              invoices, expenses, inventory SKUs, team directory, and company profile.
            </p>

            {resetNotice && (
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                <span>Workspace restored to default demo dataset</span>
              </p>
            )}

            <div className="mt-4">
              {canEdit ? (
                confirmReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAllData();
                        setConfirmReset(false);
                        setResetNotice(true);
                        window.setTimeout(() => setResetNotice(false), 3000);
                      }}
                      className="h-9 rounded-lg bg-rose-600 px-3.5 text-xs font-medium text-white hover:bg-rose-700"
                    >
                      Confirm Reset
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset Demo Data</span>
                  </button>
                )
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Admin role required to reset demo data</span>
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
