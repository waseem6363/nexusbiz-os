import React, { useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { KpiCardsGrid, KpiMetrics } from './components/KpiCardsGrid';
import { RevenueExpensesChart } from './components/RevenueExpensesChart';
import { TransactionsTable } from './components/TransactionsTable';
import { ClientsView } from './components/ClientsView';
import { InvoicesView } from './components/InvoicesView';
import { PaymentsTransfersView } from './components/PaymentsTransfersView';
import { TransferMoneyModal, TransferSubmissionPayload } from './components/TransferMoneyModal';
import { InventoryExpensesView } from './components/InventoryExpensesView';
import { TeamRolesView } from './components/TeamRolesView';
import { SubscriptionPlansView } from './components/SubscriptionPlansView';
import { SettingsView } from './components/SettingsView';
import { PrintableInvoiceModal } from './components/PrintableInvoiceModal';
import { AiCopilotDrawer } from './components/AiCopilotDrawer';
import { LandingPage } from './components/LandingPage';
import {
  ACTIVE_CLIENTS_GROWTH,
  INITIAL_CLIENTS,
  INITIAL_EXPENSES,
  INITIAL_INVENTORY,
  INITIAL_SUBSCRIPTION,
  INITIAL_TEAM_MEMBERS,
  INITIAL_TRANSACTIONS,
  INITIAL_TRANSFERS,
  INITIAL_TREASURY_BALANCE_USD,
  INITIAL_WORKSPACE_SETTINGS,
  MONTHLY_FINANCIALS_2026,
  ROLE_PROFILES,
  SUBSCRIPTION_PLANS,
  USER_PROFILE,
} from './data/sampleData';
import { CURRENCY_CONFIGS } from './utils/formatters';
import {
  AuthSession,
  BusinessExpense,
  ClientAccount,
  CurrencyCode,
  InventoryItem,
  InvoiceStatus,
  NavSectionId,
  SubscriptionPlanId,
  SubscriptionState,
  TeamMember,
  TimeframeOption,
  TransactionInvoice,
  TransferRecord,
  UserRole,
  WorkspaceSettings,
} from './types/business';

const STORAGE_KEYS = {
  theme: 'nexusbiz-theme',
  role: 'nexusbiz-role-v2',
  currency: 'nexusbiz-currency-v3',
  clients: 'nexusbiz-clients-v2',
  invoices: 'nexusbiz-invoices-v2',
  expenses: 'nexusbiz-expenses-v2',
  inventory: 'nexusbiz-inventory-v2',
  team: 'nexusbiz-team-v2',
  settings: 'nexusbiz-settings-v2',
  transfers: 'nexusbiz-transfers-v1',
  subscription: 'nexusbiz-subscription-v1',
  authSession: 'nexusbiz-auth-session-v1',
};

function readFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(STORAGE_KEYS.theme) === 'dark';
  });

  const [viewMode, setViewMode] = useState<'landing' | 'workspace'>('landing');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [timeframe, setTimeframe] = useState<TimeframeOption>('12M');
  const [printableInvoice, setPrintableInvoice] = useState<TransactionInvoice | null>(null);

  // Persisted Workspace State
  const [currentRole, setCurrentRole] = useState<UserRole>(() =>
    readFromStorage<UserRole>(STORAGE_KEYS.role, 'Admin')
  );
  const [currency, setCurrency] = useState<CurrencyCode>(() =>
    readFromStorage<CurrencyCode>(STORAGE_KEYS.currency, 'USD')
  );
  const [clients, setClients] = useState<ClientAccount[]>(() =>
    readFromStorage<ClientAccount[]>(STORAGE_KEYS.clients, INITIAL_CLIENTS)
  );
  const [transactions, setTransactions] = useState<TransactionInvoice[]>(() =>
    readFromStorage<TransactionInvoice[]>(STORAGE_KEYS.invoices, INITIAL_TRANSACTIONS)
  );
  const [expenses, setExpenses] = useState<BusinessExpense[]>(() =>
    readFromStorage<BusinessExpense[]>(STORAGE_KEYS.expenses, INITIAL_EXPENSES)
  );
  const [inventory, setInventory] = useState<InventoryItem[]>(() =>
    readFromStorage<InventoryItem[]>(STORAGE_KEYS.inventory, INITIAL_INVENTORY)
  );
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() =>
    readFromStorage<TeamMember[]>(STORAGE_KEYS.team, INITIAL_TEAM_MEMBERS)
  );
  const [settings, setSettings] = useState<WorkspaceSettings>(() =>
    readFromStorage<WorkspaceSettings>(STORAGE_KEYS.settings, INITIAL_WORKSPACE_SETTINGS)
  );
  const [transfers, setTransfers] = useState<TransferRecord[]>(() =>
    readFromStorage<TransferRecord[]>(STORAGE_KEYS.transfers, INITIAL_TRANSFERS)
  );
  const [subscription, setSubscription] = useState<SubscriptionState>(() =>
    readFromStorage<SubscriptionState>(STORAGE_KEYS.subscription, INITIAL_SUBSCRIPTION)
  );
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    readFromStorage<AuthSession | null>(STORAGE_KEYS.authSession, null)
  );

  // Sync dark mode class & localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem(STORAGE_KEYS.theme, 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem(STORAGE_KEYS.theme, 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.role, JSON.stringify(currentRole));
  }, [currentRole]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.currency, JSON.stringify(currency));
  }, [currency]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.clients, JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.expenses, JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.inventory, JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.team, JSON.stringify(teamMembers));
  }, [teamMembers]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.transfers, JSON.stringify(transfers));
  }, [transfers]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEYS.subscription, JSON.stringify(subscription));
  }, [subscription]);

  useEffect(() => {
    if (authSession) {
      window.localStorage.setItem(STORAGE_KEYS.authSession, JSON.stringify(authSession));
    } else {
      window.localStorage.removeItem(STORAGE_KEYS.authSession);
    }
  }, [authSession]);

  // Live financial deltas connecting Invoices & Expenses directly to Dashboard KPIs + Chart
  const initialPaidTotal = useMemo(
    () =>
      INITIAL_TRANSACTIONS.filter((t) => t.status === 'Paid').reduce(
        (sum, t) => sum + t.totalAmount,
        0
      ),
    []
  );

  const initialExpensesTotal = useMemo(
    () => INITIAL_EXPENSES.reduce((sum, e) => sum + e.amount, 0),
    []
  );

  const currentPaidTotal = useMemo(
    () =>
      transactions
        .filter((t) => t.status === 'Paid')
        .reduce((sum, t) => sum + t.totalAmount, 0),
    [transactions]
  );

  const currentExpensesTotal = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const revenueDelta = currentPaidTotal - initialPaidTotal;
  const expensesDelta = currentExpensesTotal - initialExpensesTotal;

  // Live Available Business Balance synced to Paid Invoices and Expenses/Transfers
  const availableBalanceUsd = useMemo(
    () => Math.max(0, Number((INITIAL_TREASURY_BALANCE_USD + revenueDelta - expensesDelta).toFixed(2))),
    [revenueDelta, expensesDelta]
  );

  const activePlanSpec = useMemo(
    () => SUBSCRIPTION_PLANS.find((p) => p.id === subscription.planId) ?? SUBSCRIPTION_PLANS[1],
    [subscription.planId]
  );

  // Dynamically reflect live invoice/expense changes in December's bar/area point
  const liveMonthlyFinancials = useMemo(() => {
    return MONTHLY_FINANCIALS_2026.map((point, index) => {
      if (index !== MONTHLY_FINANCIALS_2026.length - 1) return point;
      return {
        ...point,
        revenue: Math.max(0, Math.round(point.revenue + revenueDelta)),
        expenses: Math.max(0, Math.round(point.expenses + expensesDelta)),
        invoicesIssued: point.invoicesIssued + (transactions.length - INITIAL_TRANSACTIONS.length),
      };
    });
  }, [revenueDelta, expensesDelta, transactions.length]);

  const kpiMetrics: KpiMetrics = useMemo(() => {
    const slice =
      timeframe === '6M' ? liveMonthlyFinancials.slice(-6) : liveMonthlyFinancials;
    const totalRevenue = slice.reduce((sum, item) => sum + item.revenue, 0);
    const totalExpenses = slice.reduce((sum, item) => sum + item.expenses, 0);
    const netProfit = totalRevenue - totalExpenses;
    const netMarginPercent = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;

    const activeClients = clients.filter((c) => c.status === 'Active').length;
    const pendingInvoices = transactions.filter((t) => t.status === 'Pending');
    const overdueInvoices = transactions.filter((t) => t.status === 'Overdue');
    const unpaidTotal =
      pendingInvoices.reduce((s, t) => s + t.totalAmount, 0) +
      overdueInvoices.reduce((s, t) => s + t.totalAmount, 0);

    return {
      totalRevenue,
      revenueGrowth: timeframe === '6M' ? 16.4 : 14.8,
      activeClients,
      clientsGrowth: ACTIVE_CLIENTS_GROWTH,
      pendingInvoicesAmount: unpaidTotal,
      pendingInvoicesCount: pendingInvoices.length,
      overdueInvoicesCount: overdueInvoices.length,
      pendingChangePercent: revenueDelta > 0 ? -7.8 : -4.2,
      netProfit,
      netProfitGrowth: timeframe === '6M' ? 21.2 : 18.3,
      netMarginPercent,
      periodLabel: timeframe === '6M' ? 'Last 6 months' : 'FY 2026',
    };
  }, [timeframe, liveMonthlyFinancials, clients, transactions, revenueDelta]);

  // Shared Mutations
  const handleAddClient = (
    payload: Omit<ClientAccount, 'id' | 'createdAt' | 'historicalBilled'>
  ) => {
    const nextId = `CLI-${101 + clients.length + Math.floor(Math.random() * 50)}`;
    const newClient: ClientAccount = {
      ...payload,
      id: nextId,
      createdAt: new Date().toISOString().slice(0, 10),
      historicalBilled: 0,
    };
    setClients((prev) => [newClient, ...prev]);
  };

  const handleToggleClientStatus = (clientId: string) => {
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientId
          ? { ...c, status: c.status === 'Active' ? 'Lead' : 'Active' }
          : c
      )
    );
  };

  const handleDeleteClient = (clientId: string) => {
    if (!ROLE_PROFILES[currentRole].canDeleteRecords) return;
    setClients((prev) => prev.filter((c) => c.id !== clientId));
  };

  const handleUpdateInvoiceStatus = (invoiceId: string, status: InvoiceStatus) => {
    if (!ROLE_PROFILES[currentRole].canApproveInvoices) return;
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === invoiceId ? { ...tx, status } : tx))
    );
  };

  const handleCreateInvoice = (invoice: TransactionInvoice) => {
    setTransactions((prev) => [invoice, ...prev]);
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    if (!ROLE_PROFILES[currentRole].canDeleteRecords) return;
    setTransactions((prev) => prev.filter((tx) => tx.id !== invoiceId));
  };

  const handleAddExpense = (payload: Omit<BusinessExpense, 'id' | 'recordedBy'>) => {
    const maxExpNum = expenses.reduce((max, exp) => {
      const m = exp.id.match(/(\d+)$/);
      return Math.max(max, m ? parseInt(m[1], 10) : 406);
    }, 406);
    const newExpense: BusinessExpense = {
      ...payload,
      id: `EXP-${maxExpNum + 1}`,
      recordedBy: authSession?.name ?? USER_PROFILE.name,
    };
    setExpenses((prev) => [newExpense, ...prev]);
  };

  const handleDeleteExpense = (expenseId: string) => {
    if (!ROLE_PROFILES[currentRole].canDeleteRecords) return;
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
  };

  const handleAdjustStock = (itemId: string, delta: number) => {
    if (currentRole === 'Staff') return;
    setInventory((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? { ...item, stockQty: Math.max(0, item.stockQty + delta) }
          : item
      )
    );
  };

  const handleAddInventoryItem = (item: Omit<InventoryItem, 'id' | 'lastRestocked'>) => {
    if (currentRole === 'Staff') return;
    const newItem: InventoryItem = {
      ...item,
      id: `STK-${201 + inventory.length + Math.floor(Math.random() * 50)}`,
      lastRestocked: new Date().toISOString().slice(0, 10),
    };
    setInventory((prev) => [newItem, ...prev]);
  };

  const handleDeleteInventoryItem = (itemId: string) => {
    if (!ROLE_PROFILES[currentRole].canDeleteRecords) return;
    setInventory((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleAddTeamMember = (
    member: Omit<TeamMember, 'id' | 'lastActive' | 'status'>
  ) => {
    if (currentRole === 'Staff') return;
    const newMember: TeamMember = {
      ...member,
      id: `USR-${String(teamMembers.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`,
      status: 'Invited',
      lastActive: 'Invite sent just now',
    };
    setTeamMembers((prev) => [...prev, newMember]);
  };

  const handleUpdateMemberRole = (memberId: string, role: UserRole) => {
    if (!ROLE_PROFILES[currentRole].canManageTeam) return;
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, role } : m))
    );
  };

  const handleDeleteMember = (memberId: string) => {
    if (!ROLE_PROFILES[currentRole].canManageTeam) return;
    setTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
  };

  const handleSubmitTransfer = (payload: TransferSubmissionPayload): TransferRecord | null => {
    if (currentRole === 'Staff') return null;
    if (payload.amount <= 0 || payload.amount > availableBalanceUsd) return null;

    const today = new Date().toISOString().slice(0, 10);

    // 1. Log corresponding business expense so Dashboard Expenses, Net Profit, Chart, and Balance update automatically
    const maxExpNum = expenses.reduce((max, exp) => {
      const m = exp.id.match(/(\d+)$/);
      return Math.max(max, m ? parseInt(m[1], 10) : 406);
    }, 406);
    const linkedExpenseId = `EXP-${maxExpNum + 1}`;
    const newExpense: BusinessExpense = {
      id: linkedExpenseId,
      description: `Payout (${payload.method}): ${payload.note}`,
      vendor: payload.recipientName,
      category: payload.category,
      date: today,
      amount: payload.amount,
      paymentMethod: payload.method,
      recordedBy: authSession?.name ?? USER_PROFILE.name,
    };
    setExpenses((prev) => [newExpense, ...prev]);

    // 2. Record the transfer in searchable Transfer History
    const maxTrfNum = transfers.reduce((max, t) => {
      const m = t.id.match(/(\d+)$/);
      return Math.max(max, m ? parseInt(m[1], 10) : 9012);
    }, 9012);
    const receiptSuffix = String(88500 + transfers.length + Math.floor(Math.random() * 90));
    const newTransfer: TransferRecord = {
      id: `TRF-${maxTrfNum + 1}`,
      receiptNumber: `RCP-2026-${receiptSuffix}`,
      recipientName: payload.recipientName,
      recipientType: payload.recipientType,
      accountIdentifier: payload.accountIdentifier,
      method: payload.method,
      amount: payload.amount,
      category: payload.category,
      date: today,
      note: payload.note,
      status: 'Completed',
      initiatedBy: authSession?.name ?? USER_PROFILE.name,
      linkedExpenseId,
    };
    setTransfers((prev) => [newTransfer, ...prev]);
    return newTransfer;
  };

  const handleResetAllData = () => {
    setClients(INITIAL_CLIENTS);
    setTransactions(INITIAL_TRANSACTIONS);
    setExpenses(INITIAL_EXPENSES);
    setInventory(INITIAL_INVENTORY);
    setTeamMembers(INITIAL_TEAM_MEMBERS);
    setSettings(INITIAL_WORKSPACE_SETTINGS);
    setTransfers(INITIAL_TRANSFERS);
    setSubscription(INITIAL_SUBSCRIPTION);
    setCurrency('USD');
  };

  const handleAuthenticated = (session: AuthSession) => {
    setAuthSession(session);
    setCurrentRole(session.role);
    setSettings((prev) => ({
      ...prev,
      billingEmail: session.email,
      companyName:
        session.organization && session.organization !== USER_PROFILE.organization
          ? session.organization
          : prev.companyName,
    }));
    setSubscription((prev) => ({
      ...prev,
      billingContact: session.email,
    }));
    setActiveSection('dashboard');
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignOut = () => {
    setAuthSession(null);
    setAiDrawerOpen(false);
    setTransferModalOpen(false);
    setActiveSection('dashboard');
    setViewMode('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleLaunchWorkspace = (
    section: NavSectionId = 'dashboard',
    role?: UserRole,
    selectedPlanId?: SubscriptionPlanId
  ) => {
    if (role) {
      setCurrentRole(role);
    }
    if (selectedPlanId) {
      setSubscription((prev) => ({ ...prev, planId: selectedPlanId }));
    }
    setActiveSection(section);
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const canViewProfit = ROLE_PROFILES[currentRole].canViewProfit;

  if (viewMode === 'landing') {
    return (
      <LandingPage
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        currency={currency}
        onChangeCurrency={setCurrency}
        kpiMetrics={kpiMetrics}
        monthlyFinancials={liveMonthlyFinancials}
        transactions={transactions}
        availableBalanceUsd={availableBalanceUsd}
        activeUser={authSession}
        onAuthenticated={handleAuthenticated}
        onLaunchWorkspace={handleLaunchWorkspace}
      />
    );
  }

  return (
    <>
      <div
        className={`flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 ${
          printableInvoice ? 'no-print' : ''
        }`}
      >
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          currentRole={currentRole}
          onBackToLanding={() => {
            setViewMode('landing');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopHeader
            activeSection={activeSection}
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((prev) => !prev)}
            currentRole={currentRole}
            onChangeRole={setCurrentRole}
            currency={currency}
            onChangeCurrency={setCurrency}
            activePlanId={subscription.planId}
            activePlanName={activePlanSpec.name}
            activeUser={authSession}
            onSignOut={handleSignOut}
            onOpenBilling={() => setActiveSection('billing')}
            onNavigateDashboard={() => setActiveSection('dashboard')}
            onOpenAiInsights={() => {
              setAiDrawerOpen(true);
              setSubscription((prev) => ({ ...prev, aiCreditsUsed: prev.aiCreditsUsed + 1 }));
            }}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-7xl space-y-6">
              {activeSection === 'dashboard' && (
                <>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                        Executive Dashboard
                      </h1>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {settings.companyName} · Real-time revenue, expenses, active clients, and GST invoices
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>Viewing as</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {currentRole}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                          {CURRENCY_CONFIGS[currency].label}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setTransferModalOpen(true)}
                        className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Transfer Money</span>
                      </button>
                    </div>
                  </div>

                  <KpiCardsGrid
                    metrics={kpiMetrics}
                    canViewProfit={canViewProfit}
                    currency={currency}
                  />

                  <RevenueExpensesChart
                    data={liveMonthlyFinancials}
                    timeframe={timeframe}
                    onChangeTimeframe={setTimeframe}
                    canViewProfit={canViewProfit}
                    currency={currency}
                  />

                  <TransactionsTable
                    transactions={transactions}
                    currentRole={currentRole}
                    currency={currency}
                    onUpdateStatus={handleUpdateInvoiceStatus}
                    onOpenPrintPreview={setPrintableInvoice}
                  />
                </>
              )}

              {activeSection === 'clients' && (
                <ClientsView
                  clients={clients}
                  invoices={transactions}
                  currentRole={currentRole}
                  currency={currency}
                  onAddClient={handleAddClient}
                  onToggleClientStatus={handleToggleClientStatus}
                  onDeleteClient={handleDeleteClient}
                />
              )}

              {activeSection === 'invoices' && (
                <InvoicesView
                  invoices={transactions}
                  clients={clients}
                  settings={settings}
                  currentRole={currentRole}
                  currency={currency}
                  onUpdateInvoiceStatus={handleUpdateInvoiceStatus}
                  onCreateInvoice={handleCreateInvoice}
                  onDeleteInvoice={handleDeleteInvoice}
                  onOpenPrintPreview={setPrintableInvoice}
                />
              )}

              {activeSection === 'payments' && (
                <PaymentsTransfersView
                  transfers={transfers}
                  availableBalanceUsd={availableBalanceUsd}
                  currency={currency}
                  currentRole={currentRole}
                  settings={settings}
                  onSubmitTransfer={handleSubmitTransfer}
                />
              )}

              {activeSection === 'inventory' && (
                <InventoryExpensesView
                  expenses={expenses}
                  inventory={inventory}
                  currentRole={currentRole}
                  currency={currency}
                  onAddExpense={handleAddExpense}
                  onDeleteExpense={handleDeleteExpense}
                  onAdjustStock={handleAdjustStock}
                  onAddInventoryItem={handleAddInventoryItem}
                  onDeleteInventoryItem={handleDeleteInventoryItem}
                />
              )}

              {activeSection === 'team' && (
                <TeamRolesView
                  members={teamMembers}
                  currentRole={currentRole}
                  onAddMember={handleAddTeamMember}
                  onUpdateMemberRole={handleUpdateMemberRole}
                  onDeleteMember={handleDeleteMember}
                />
              )}

              {activeSection === 'billing' && (
                <SubscriptionPlansView
                  subscription={subscription}
                  currency={currency}
                  currentRole={currentRole}
                  teamSeatCount={teamMembers.length}
                  invoicesCount={transactions.length}
                  onUpdateSubscription={setSubscription}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsView
                  settings={settings}
                  currentRole={currentRole}
                  currency={currency}
                  onChangeCurrency={setCurrency}
                  onSaveSettings={setSettings}
                  onResetAllData={handleResetAllData}
                />
              )}
            </div>
          </main>
        </div>
      </div>

      {/* Ask Nexus AI Copilot Slide-Over Drawer */}
      <AiCopilotDrawer
        open={aiDrawerOpen}
        onClose={() => setAiDrawerOpen(false)}
        kpiMetrics={kpiMetrics}
        transactions={transactions}
        clients={clients}
        expenses={expenses}
        inventory={inventory}
        currency={currency}
        currentRole={currentRole}
        onNavigate={setActiveSection}
      />

      {/* Quick Transfer Money Modal (accessible from Executive Dashboard) */}
      <TransferMoneyModal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        availableBalanceUsd={availableBalanceUsd}
        currency={currency}
        currentRole={currentRole}
        onSubmitTransfer={handleSubmitTransfer}
        onGoToPayments={() => setActiveSection('payments')}
      />

      {/* Global Printable PDF GST Invoice Modal */}
      <PrintableInvoiceModal
        invoice={printableInvoice}
        settings={settings}
        currency={currency}
        onClose={() => setPrintableInvoice(null)}
      />
    </>
  );
}
