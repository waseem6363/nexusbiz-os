import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  Send,
  ArrowRight,
  AlertCircle,
  TrendingUp,
  Package,
  Users,
  Lock,
  Bot,
  RotateCcw,
} from 'lucide-react';
import {
  BusinessExpense,
  ClientAccount,
  CurrencyCode,
  InventoryItem,
  NavSectionId,
  TransactionInvoice,
  UserRole,
} from '../types/business';
import { KpiMetrics } from './KpiCardsGrid';
import { ROLE_PROFILES } from '../data/sampleData';
import { formatCurrency, formatCurrencyPrecise } from '../utils/formatters';

interface AiCopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  kpiMetrics: KpiMetrics;
  transactions: TransactionInvoice[];
  clients: ClientAccount[];
  expenses: BusinessExpense[];
  inventory: InventoryItem[];
  currency: CurrencyCode;
  currentRole: UserRole;
  onNavigate: (section: NavSectionId) => void;
}

interface CopilotMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  metrics?: { label: string; value: string }[];
  actionLabel?: string;
  actionTarget?: NavSectionId;
}

interface ActionRecommendation {
  id: string;
  title: string;
  detail: string;
  impactLabel: string;
  target: NavSectionId;
  actionLabel: string;
  tone: 'amber' | 'indigo' | 'emerald';
  icon: React.ComponentType<{ className?: string }>;
}

const QUICK_PROMPTS = [
  'Who owes the most?',
  'How is my profit margin?',
  'Who are my top clients?',
  'What is my biggest expense?',
  'Which items are low on stock?',
  'How much GST have I collected?',
];

export function AiCopilotDrawer({
  open,
  onClose,
  kpiMetrics,
  transactions,
  clients,
  expenses,
  inventory,
  currency,
  currentRole,
  onNavigate,
}: AiCopilotDrawerProps) {
  const [promptInput, setPromptInput] = useState('');
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement>(null);

  const canViewProfit = ROLE_PROFILES[currentRole].canViewProfit;

  // Derived live analytics computed directly from workspace state
  const liveAnalytics = useMemo(() => {
    const unpaidInvoices = transactions.filter((t) => t.status !== 'Paid');
    const overdueInvoices = transactions.filter((t) => t.status === 'Overdue');
    const paidInvoices = transactions.filter((t) => t.status === 'Paid');

    const overdueTotal = overdueInvoices.reduce((s, t) => s + t.totalAmount, 0);
    const unpaidTotal = unpaidInvoices.reduce((s, t) => s + t.totalAmount, 0);
    const gstCollected = paidInvoices.reduce((s, t) => s + t.gstAmount, 0);
    const gstPending = unpaidInvoices.reduce((s, t) => s + t.gstAmount, 0);

    // Group unpaid amounts by client
    const owedByClient = new Map<string, { name: string; amount: number; count: number; overdueCount: number }>();
    for (const inv of unpaidInvoices) {
      const existing = owedByClient.get(inv.clientName) ?? {
        name: inv.clientName,
        amount: 0,
        count: 0,
        overdueCount: 0,
      };
      existing.amount += inv.totalAmount;
      existing.count += 1;
      if (inv.status === 'Overdue') existing.overdueCount += 1;
      owedByClient.set(inv.clientName, existing);
    }
    const topDebtors = Array.from(owedByClient.values()).sort((a, b) => b.amount - a.amount);

    // Group total billed by client
    const clientTotals = clients
      .map((client) => {
        const invSum = transactions
          .filter(
            (inv) =>
              inv.clientId === client.id ||
              inv.clientName.toLowerCase() === client.companyName.toLowerCase()
          )
          .reduce((s, inv) => s + inv.totalAmount, 0);
        return {
          client,
          totalBilled: client.historicalBilled + invSum,
        };
      })
      .sort((a, b) => b.totalBilled - a.totalBilled);

    // Expense breakdown by category
    const totalLoggedExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const expenseByCategory = new Map<string, number>();
    for (const exp of expenses) {
      expenseByCategory.set(exp.category, (expenseByCategory.get(exp.category) ?? 0) + exp.amount);
    }
    const sortedExpenseCategories = Array.from(expenseByCategory.entries()).sort(
      (a, b) => b[1] - a[1]
    );
    const largestExpenseEntry = [...expenses].sort((a, b) => b.amount - a.amount)[0];

    // Expense ratio against total period revenue
    const totalPeriodExpenses = Math.max(0, kpiMetrics.totalRevenue - kpiMetrics.netProfit);
    const expenseRatio =
      kpiMetrics.totalRevenue > 0
        ? (totalPeriodExpenses / kpiMetrics.totalRevenue) * 100
        : 0;

    // Inventory alerts
    const outOfStock = inventory.filter((i) => i.stockQty === 0);
    const lowStock = inventory.filter((i) => i.stockQty > 0 && i.stockQty <= i.reorderLevel);

    return {
      overdueInvoices,
      overdueTotal,
      unpaidInvoices,
      unpaidTotal,
      gstCollected,
      gstPending,
      topDebtors,
      clientTotals,
      totalLoggedExpenses,
      sortedExpenseCategories,
      largestExpenseEntry,
      totalPeriodExpenses,
      expenseRatio,
      outOfStock,
      lowStock,
    };
  }, [kpiMetrics, transactions, clients, expenses, inventory]);

  // 3 live, dynamic, actionable recommendations
  const recommendations: ActionRecommendation[] = useMemo(() => {
    const items: ActionRecommendation[] = [];

    // 1. Overdue AR Recovery
    if (liveAnalytics.overdueInvoices.length > 0) {
      const largestOverdue = [...liveAnalytics.overdueInvoices].sort(
        (a, b) => b.totalAmount - a.totalAmount
      )[0];
      items.push({
        id: 'rec-overdue',
        title: `Recover ${formatCurrency(liveAnalytics.overdueTotal, currency)} in overdue invoices`,
        detail: `${liveAnalytics.overdueInvoices.length} overdue invoice${
          liveAnalytics.overdueInvoices.length === 1 ? '' : 's'
        } need immediate follow-up. Prioritize ${largestOverdue.clientName} (${largestOverdue.id}, ${formatCurrency(
          largestOverdue.totalAmount,
          currency
        )}).`,
        impactLabel: 'Cash flow priority',
        target: 'invoices',
        actionLabel: 'Open Invoices',
        tone: 'amber',
        icon: AlertCircle,
      });
    } else {
      items.push({
        id: 'rec-ar-clean',
        title: 'Zero overdue receivables on ledger',
        detail: `All past-due balances are settled. Monitor ${kpiMetrics.pendingInvoicesCount} pending invoice${
          kpiMetrics.pendingInvoicesCount === 1 ? '' : 's'
        } totaling ${formatCurrency(kpiMetrics.pendingInvoicesAmount, currency)}.`,
        impactLabel: 'Healthy AR',
        target: 'invoices',
        actionLabel: 'View Invoices',
        tone: 'emerald',
        icon: TrendingUp,
      });
    }

    // 2. Expense Ratio & Cost Control
    const topCat = liveAnalytics.sortedExpenseCategories[0];
    items.push({
      id: 'rec-expenses',
      title: canViewProfit
        ? `Operating expense ratio is ${liveAnalytics.expenseRatio.toFixed(1)}% of revenue`
        : `Top expense category: ${topCat ? topCat[0] : 'Operations'}`,
      detail: topCat
        ? `${topCat[0]} accounts for ${formatCurrency(topCat[1], currency)} of recent logged spend. Auditing recurring contracts here protects ${
            canViewProfit ? `your ${kpiMetrics.netMarginPercent.toFixed(1)}% net margin` : 'operating efficiency'
          }.`
        : 'Log departmental operating expenses to unlock live spend optimization.',
      impactLabel: 'Cost efficiency',
      target: 'inventory',
      actionLabel: 'Review Expenses',
      tone: 'indigo',
      icon: TrendingUp,
    });

    // 3. Inventory Restock or Top Client Expansion
    const stockAlertCount = liveAnalytics.outOfStock.length + liveAnalytics.lowStock.length;
    if (stockAlertCount > 0) {
      const urgentSku = liveAnalytics.outOfStock[0] ?? liveAnalytics.lowStock[0];
      items.push({
        id: 'rec-stock',
        title: `Restock ${stockAlertCount} low-inventory SKU${stockAlertCount === 1 ? '' : 's'}`,
        detail: `${urgentSku.name} (${urgentSku.sku}) has ${urgentSku.stockQty} units on hand against a ${urgentSku.reorderLevel}-unit reorder threshold.`,
        impactLabel: 'Supply continuity',
        target: 'inventory',
        actionLabel: 'Manage Stock',
        tone: 'amber',
        icon: Package,
      });
    } else if (liveAnalytics.clientTotals[0]) {
      const top = liveAnalytics.clientTotals[0];
      const leadsCount = clients.filter((c) => c.status === 'Lead').length;
      items.push({
        id: 'rec-clients',
        title: `Expand top account ${top.client.companyName}`,
        detail: `Leading client with ${formatCurrency(top.totalBilled, currency)} lifetime billings. You also have ${leadsCount} active CRM lead${
          leadsCount === 1 ? '' : 's'
        } ready for conversion.`,
        impactLabel: 'Revenue growth',
        target: 'clients',
        actionLabel: 'Open CRM',
        tone: 'emerald',
        icon: Users,
      });
    }

    return items.slice(0, 3);
  }, [liveAnalytics, kpiMetrics, currency, canViewProfit, clients]);

  // Deterministic live-data Q&A engine
  const computeAnswer = (question: string): Omit<CopilotMessage, 'id' | 'sender'> => {
    const q = question.toLowerCase();

    // 1. Who owes the most / overdue / pending / receivables
    if (
      q.includes('owe') ||
      q.includes('overdue') ||
      q.includes('unpaid') ||
      q.includes('receivable') ||
      q.includes('pending')
    ) {
      if (liveAnalytics.topDebtors.length === 0) {
        return {
          text: 'Every invoice in NexusBiz OS is currently marked as Paid. You have no outstanding client receivables right now.',
          metrics: [{ label: 'Outstanding AR', value: formatCurrency(0, currency) }],
          actionLabel: 'View Invoices',
          actionTarget: 'invoices',
        };
      }
      const top = liveAnalytics.topDebtors[0];
      const runnerUp = liveAnalytics.topDebtors[1];
      return {
        text: `${top.name} currently owes the most at ${formatCurrencyPrecise(
          top.amount,
          currency
        )} across ${top.count} unpaid invoice${top.count === 1 ? '' : 's'}${
          top.overdueCount > 0 ? ` (${top.overdueCount} overdue)` : ''
        }.${
          runnerUp
            ? ` Next highest balance is ${runnerUp.name} with ${formatCurrencyPrecise(
                runnerUp.amount,
                currency
              )}.`
            : ''
        }`,
        metrics: [
          { label: 'Top Debtor', value: formatCurrency(top.amount, currency) },
          { label: 'Total Overdue', value: formatCurrency(liveAnalytics.overdueTotal, currency) },
          { label: 'Total Pending + Overdue', value: formatCurrency(liveAnalytics.unpaidTotal, currency) },
        ],
        actionLabel: 'Collect in Invoices & GST',
        actionTarget: 'invoices',
      };
    }

    // 2. Profit margin / net profit / profitability
    if (q.includes('profit') || q.includes('margin') || q.includes('net income') || q.includes('ebitda')) {
      if (!canViewProfit) {
        return {
          text: 'Net profit and operating margin figures are restricted under the Staff role. Switch to Manager or Admin in the top header Role Switcher to inspect profit telemetry.',
          metrics: [{ label: 'Access Level', value: `${currentRole} (Profit Locked)` }],
          actionLabel: 'View Role Permissions',
          actionTarget: 'team',
        };
      }
      return {
        text: `Your ${kpiMetrics.periodLabel} operating net margin is ${kpiMetrics.netMarginPercent.toFixed(
          1
        )}%, generating ${formatCurrency(kpiMetrics.netProfit, currency)} in net profit on ${formatCurrency(
          kpiMetrics.totalRevenue,
          currency
        )} total revenue (expense ratio: ${liveAnalytics.expenseRatio.toFixed(1)}%).`,
        metrics: [
          { label: 'Net Profit', value: formatCurrency(kpiMetrics.netProfit, currency) },
          { label: 'Operating Margin', value: `${kpiMetrics.netMarginPercent.toFixed(1)}%` },
          { label: 'Expense Ratio', value: `${liveAnalytics.expenseRatio.toFixed(1)}%` },
        ],
        actionLabel: 'View Dashboard',
        actionTarget: 'dashboard',
      };
    }

    // 3. Top clients / best customers / CRM leads
    if (q.includes('top client') || q.includes('best client') || q.includes('customer') || q.includes('lead') || q.includes('crm')) {
      const top3 = liveAnalytics.clientTotals.slice(0, 3);
      const activeCount = clients.filter((c) => c.status === 'Active').length;
      const leadCount = clients.filter((c) => c.status === 'Lead').length;
      return {
        text: `Your highest-billing enterprise client is ${top3[0]?.client.companyName ?? 'N/A'} (${formatCurrency(
          top3[0]?.totalBilled ?? 0,
          currency
        )} total billed). You currently manage ${activeCount} Active clients and ${leadCount} Leads.`,
        metrics: top3.map((entry, idx) => ({
          label: `#${idx + 1} ${entry.client.companyName}`,
          value: formatCurrency(entry.totalBilled, currency),
        })),
        actionLabel: 'Open Clients & CRM',
        actionTarget: 'clients',
      };
    }

    // 4. Expenses / spending / cost
    if (q.includes('expense') || q.includes('spend') || q.includes('cost') || q.includes('burn')) {
      const topCat = liveAnalytics.sortedExpenseCategories[0];
      const biggest = liveAnalytics.largestExpenseEntry;
      return {
        text: `You have ${formatCurrency(
          liveAnalytics.totalLoggedExpenses,
          currency
        )} across ${expenses.length} logged expense entries. The largest category is ${
          topCat ? `${topCat[0]} (${formatCurrency(topCat[1], currency)})` : 'N/A'
        }${
          biggest
            ? `, led by "${biggest.description}" (${formatCurrency(biggest.amount, currency)} to ${biggest.vendor}).`
            : '.'
        }`,
        metrics: [
          { label: 'Logged Expenses', value: formatCurrency(liveAnalytics.totalLoggedExpenses, currency) },
          { label: 'Top Category', value: topCat ? topCat[0] : 'None' },
          { label: 'Expense Ratio', value: `${liveAnalytics.expenseRatio.toFixed(1)}%` },
        ],
        actionLabel: 'Review Expenses',
        actionTarget: 'inventory',
      };
    }

    // 5. Stock / inventory / SKU / reorder
    if (q.includes('stock') || q.includes('inventory') || q.includes('sku') || q.includes('reorder')) {
      const alerts = [...liveAnalytics.outOfStock, ...liveAnalytics.lowStock];
      const totalVal = inventory.reduce((s, i) => s + i.unitCost * i.stockQty, 0);
      if (alerts.length === 0) {
        return {
          text: `All ${inventory.length} inventory SKUs are above their reorder points. Total on-hand stock valuation is ${formatCurrency(
            totalVal,
            currency
          )}.`,
          metrics: [
            { label: 'Total SKUs', value: `${inventory.length}` },
            { label: 'Stock Value', value: formatCurrency(totalVal, currency) },
          ],
          actionLabel: 'Open Inventory',
          actionTarget: 'inventory',
        };
      }
      return {
        text: `${alerts.length} SKU${alerts.length === 1 ? ' needs' : 's need'} replenishment (${
          liveAnalytics.outOfStock.length
        } out of stock, ${liveAnalytics.lowStock.length} low stock): ${alerts
          .map((a) => `${a.name} (${a.stockQty} left)`)
          .join(', ')}.`,
        metrics: alerts.slice(0, 3).map((a) => ({
          label: a.sku,
          value: `${a.stockQty} / ${a.reorderLevel} min`,
        })),
        actionLabel: 'Restock Inventory',
        actionTarget: 'inventory',
      };
    }

    // 6. GST / Tax
    if (q.includes('gst') || q.includes('tax')) {
      return {
        text: `You have collected ${formatCurrencyPrecise(
          liveAnalytics.gstCollected,
          currency
        )} in GST from paid invoices, with an additional ${formatCurrencyPrecise(
          liveAnalytics.gstPending,
          currency
        )} in GST scheduled on pending and overdue invoices.`,
        metrics: [
          { label: 'GST Collected', value: formatCurrencyPrecise(liveAnalytics.gstCollected, currency) },
          { label: 'GST Pending AR', value: formatCurrencyPrecise(liveAnalytics.gstPending, currency) },
        ],
        actionLabel: 'Open Invoices & GST',
        actionTarget: 'invoices',
      };
    }

    // Default Executive Summary answer
    return {
      text: `Live NexusBiz OS summary (${kpiMetrics.periodLabel}): Total Revenue is ${formatCurrency(
        kpiMetrics.totalRevenue,
        currency
      )} across ${kpiMetrics.activeClients} active clients, with ${formatCurrency(
        kpiMetrics.pendingInvoicesAmount,
        currency
      )} awaiting collection.${
        canViewProfit
          ? ` Net Profit stands at ${formatCurrency(
              kpiMetrics.netProfit,
              currency
            )} (${kpiMetrics.netMarginPercent.toFixed(1)}% margin).`
          : ''
      }`,
      metrics: [
        { label: 'Total Revenue', value: formatCurrency(kpiMetrics.totalRevenue, currency) },
        { label: 'Pending + Overdue', value: formatCurrency(kpiMetrics.pendingInvoicesAmount, currency) },
        {
          label: 'Net Profit',
          value: canViewProfit ? formatCurrency(kpiMetrics.netProfit, currency) : 'Restricted',
        },
      ],
    };
  };

  const handleAsk = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const computed = computeAnswer(trimmed);
    const botMsg: CopilotMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'assistant',
      ...computed,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setPromptInput('');
    window.setTimeout(() => {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(promptInput);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Nexus AI business copilot"
    >
      <div
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white dark:bg-indigo-500">
              <Bot className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Ask Nexus AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live telemetry · {currency} · {currentRole} scope
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => setMessages([])}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Insights panel"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Live Snapshot Strip */}
        <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200 bg-slate-50/80 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Revenue</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums truncate">
              {formatCurrency(kpiMetrics.totalRevenue, currency)}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Overdue AR</p>
            <p className="mt-0.5 font-mono text-xs font-semibold text-rose-700 dark:text-rose-400 tabular-nums truncate">
              {formatCurrency(liveAnalytics.overdueTotal, currency)}
            </p>
          </div>
          <div className="px-4 py-3">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {canViewProfit ? 'Net Margin' : 'Profit Access'}
            </p>
            {canViewProfit ? (
              <p className="mt-0.5 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {kpiMetrics.netMarginPercent.toFixed(1)}%
              </p>
            ) : (
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                <Lock className="h-3 w-3" />
                <span>Staff</span>
              </p>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* 3 Actionable Recommendations */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              3 Live Business Recommendations
            </h3>
            <div className="mt-3 space-y-3">
              {recommendations.map((rec) => {
                const Icon = rec.icon;
                const iconBg =
                  rec.tone === 'amber'
                    ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                    : rec.tone === 'emerald'
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300';

                return (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                            {rec.title}
                          </h4>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {rec.detail}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-[11px] text-slate-400 dark:text-slate-500">
                            {rec.impactLabel}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onNavigate(rec.target);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
                          >
                            <span>{rec.actionLabel}</span>
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Quick Prompt Suggestions */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Quick Questions
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAsk(q)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Thread */}
          {messages.length > 0 && (
            <div className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Instant Data Analysis
              </h3>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                        : 'border border-slate-200 bg-slate-50 text-slate-800 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200'
                    }`}
                  >
                    <p>{msg.text}</p>

                    {msg.metrics && msg.metrics.length > 0 && (
                      <div className="mt-2.5 grid grid-cols-1 gap-1.5 border-t border-slate-200 pt-2 dark:border-slate-700">
                        {msg.metrics.map((m, idx) => (
                          <div key={idx} className="flex items-center justify-between gap-3">
                            <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {m.label}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums shrink-0">
                              {m.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.actionTarget && msg.actionLabel && (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate(msg.actionTarget!);
                          onClose();
                        }}
                        className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
                      >
                        <span>{msg.actionLabel}</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              <div ref={scrollEndRef} />
            </div>
          )}
        </div>

        {/* Prompt Input Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="border-t border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder='Ask "Who owes the most?" or "How is my profit margin?"'
              aria-label="Ask Nexus AI a financial question"
              className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-indigo-400 dark:focus:bg-slate-900"
            />
            <button
              type="submit"
              disabled={!promptInput.trim()}
              aria-label="Send question"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
