import React from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Send,
  Package,
  ShieldCheck,
  CreditCard,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  ArrowLeft,
  X,
} from 'lucide-react';
import { NavSectionId, UserRole } from '../types/business';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  restrictedTo?: UserRole[];
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'clients', label: 'Clients & CRM', icon: Users },
  { id: 'invoices', label: 'Invoices & GST', icon: FileText },
  { id: 'payments', label: 'Payments & Transfers', icon: Send },
  { id: 'inventory', label: 'Inventory & Expenses', icon: Package },
  { id: 'team', label: 'Team & Roles', icon: ShieldCheck, restrictedTo: ['Admin', 'Manager'] },
  { id: 'billing', label: 'Subscription & Plans', icon: CreditCard },
  { id: 'settings', label: 'Settings', icon: Settings, restrictedTo: ['Admin'] },
];

interface SidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  currentRole: UserRole;
  onBackToLanding: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  currentRole,
  onBackToLanding,
}: SidebarProps) {
  const handleSelect = (id: NavSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const handleReturnToLanding = () => {
    onCloseMobile();
    onBackToLanding();
  };

  const renderBrand = (isCompact: boolean) => (
    <div
      className={`flex h-16 items-center border-b border-slate-200 dark:border-slate-800 ${
        isCompact ? 'justify-center px-3' : 'justify-between px-5'
      }`}
    >
      <button
        type="button"
        onClick={handleReturnToLanding}
        className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg cursor-pointer"
        title="NexusBiz OS — Back to Overview"
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs dark:bg-indigo-500">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-4.5 w-4.5"
            aria-hidden="true"
          >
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
        {!isCompact && (
          <span className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            NexusBiz OS
          </span>
        )}
      </button>

      {mobileOpen && (
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      )}
    </div>
  );

  const renderNavItems = (isCompact: boolean) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
      <ul className="space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const isRestricted = item.restrictedTo && !item.restrictedTo.includes(currentRole);

          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => handleSelect(item.id)}
                title={isCompact ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  isCompact ? 'justify-center px-2.5 py-2.5' : 'justify-between px-3 py-2.5'
                } ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4.5 w-4.5 shrink-0 transition-colors ${
                      isActive
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-300'
                    }`}
                  />
                  {!isCompact && (
                    <span className="truncate whitespace-nowrap">{item.label}</span>
                  )}
                </span>
                {!isCompact && isRestricted && (
                  <span className="text-[11px] font-normal text-slate-400 dark:text-slate-500 shrink-0 ml-2">
                    View
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderBrand(collapsed)}
        {renderNavItems(collapsed)}

        <div className="border-t border-slate-200 p-3 space-y-1 dark:border-slate-800">
          <button
            type="button"
            onClick={handleReturnToLanding}
            className={`flex w-full items-center rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer ${
              collapsed ? 'justify-center' : 'gap-2.5'
            }`}
            aria-label="Back to Overview"
            title="Back to Overview"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="whitespace-nowrap">Back to Overview</span>}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className={`flex w-full items-center rounded-lg px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {!collapsed && <span className="whitespace-nowrap">Collapse sidebar</span>}
            {collapsed ? (
              <PanelLeftOpen className="h-4.5 w-4.5 shrink-0" />
            ) : (
              <PanelLeftClose className="h-4.5 w-4.5 shrink-0" />
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 flex w-72 max-w-[82vw] flex-col bg-white shadow-xl dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
            {renderBrand(false)}
            {renderNavItems(false)}
            <div className="border-t border-slate-200 p-3 dark:border-slate-800">
              <button
                type="button"
                onClick={handleReturnToLanding}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Back to Overview</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
