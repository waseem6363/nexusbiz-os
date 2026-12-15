import React from 'react';
import {
  DollarSign,
  Users,
  Clock,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Lock,
} from 'lucide-react';
import { CurrencyCode } from '../types/business';
import { formatCurrency } from '../utils/formatters';

export interface KpiMetrics {
  totalRevenue: number;
  revenueGrowth: number;
  activeClients: number;
  clientsGrowth: number;
  pendingInvoicesAmount: number;
  pendingInvoicesCount: number;
  overdueInvoicesCount: number;
  pendingChangePercent: number;
  netProfit: number;
  netProfitGrowth: number;
  netMarginPercent: number;
  periodLabel: string;
}

interface KpiCardsGridProps {
  metrics: KpiMetrics;
  canViewProfit: boolean;
  currency: CurrencyCode;
}

interface StatCardItem {
  id: string;
  label: string;
  value: string;
  change: number;
  positiveIsGood: boolean;
  contextText: string;
  icon: React.ComponentType<{ className?: string }>;
  restricted?: boolean;
}

export function KpiCardsGrid({ metrics, canViewProfit, currency }: KpiCardsGridProps) {
  const cards: StatCardItem[] = [
    {
      id: 'revenue',
      label: 'Total Revenue',
      value: formatCurrency(metrics.totalRevenue, currency),
      change: metrics.revenueGrowth,
      positiveIsGood: true,
      contextText: `${metrics.periodLabel} gross billings`,
      icon: DollarSign,
    },
    {
      id: 'clients',
      label: 'Active Clients',
      value: metrics.activeClients.toLocaleString('en-US'),
      change: metrics.clientsGrowth,
      positiveIsGood: true,
      contextText: 'Live enterprise accounts in CRM',
      icon: Users,
    },
    {
      id: 'pending',
      label: 'Pending Invoices',
      value: formatCurrency(metrics.pendingInvoicesAmount, currency),
      change: metrics.pendingChangePercent,
      positiveIsGood: false,
      contextText: `${metrics.pendingInvoicesCount} pending · ${metrics.overdueInvoicesCount} overdue`,
      icon: Clock,
    },
    {
      id: 'profit',
      label: 'Net Profit',
      value: formatCurrency(metrics.netProfit, currency),
      change: metrics.netProfitGrowth,
      positiveIsGood: true,
      contextText: `${metrics.netMarginPercent.toFixed(1)}% operating margin`,
      icon: TrendingUp,
      restricted: !canViewProfit,
    },
  ];

  return (
    <section aria-label="Key financial metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isUp = card.change >= 0;
        const isFavorable = card.positiveIsGood ? isUp : !isUp;

        return (
          <article
            key={card.id}
            className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {card.label}
              </h2>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {card.restricted ? (
                  <Lock className="h-4 w-4 text-slate-400" />
                ) : (
                  <Icon className="h-4 w-4" />
                )}
              </div>
            </div>

            {card.restricted ? (
              <>
                <div className="mt-3 flex items-center gap-2">
                  <p className="font-mono text-xl font-semibold tracking-tight text-slate-400 dark:text-slate-500">
                    ••••••••
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    <Lock className="h-3 w-3" />
                    <span>Restricted</span>
                  </span>
                </div>
                <p className="mt-2.5 text-xs text-slate-400 dark:text-slate-500 truncate">
                  Profit hidden for Staff role
                </p>
              </>
            ) : (
              <>
                <div className="mt-3 flex items-baseline justify-between gap-2 flex-wrap">
                  <p className="font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
                    {card.value}
                  </p>

                  <span
                    className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 font-mono text-xs font-medium tabular-nums whitespace-nowrap shrink-0 ${
                      isFavorable
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                    }`}
                  >
                    {isUp ? (
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {isUp ? '+' : ''}
                      {card.change.toFixed(1)}%
                    </span>
                  </span>
                </div>

                <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                  {card.contextText}
                </p>
              </>
            )}
          </article>
        );
      })}
    </section>
  );
}
