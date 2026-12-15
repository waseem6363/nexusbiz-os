import React, { useEffect, useRef, useState } from 'react';
import {
  Menu,
  Sun,
  Moon,
  ChevronDown,
  Check,
  Shield,
  Building2,
  Mail,
  Bot,
  Globe,
  Layers,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { AuthSession, CurrencyCode, NavSectionId, SubscriptionPlanId, UserRole } from '../types/business';
import { ROLE_PROFILES, USER_PROFILE } from '../data/sampleData';
import { CURRENCY_CONFIGS, CURRENCY_LIST } from '../utils/formatters';
import { NAV_ITEMS } from './Sidebar';
import { GoogleGIcon } from './AuthModal';

interface TopHeaderProps {
  activeSection: NavSectionId;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  activePlanId: SubscriptionPlanId;
  activePlanName: string;
  activeUser: AuthSession | null;
  onSignOut: () => void;
  onOpenBilling: () => void;
  onNavigateDashboard: () => void;
  onOpenAiInsights: () => void;
  onOpenMobileMenu: () => void;
}

const ROLES: UserRole[] = ['Admin', 'Manager', 'Staff'];

export function TopHeader({
  activeSection,
  darkMode,
  onToggleDarkMode,
  currentRole,
  onChangeRole,
  currency,
  onChangeCurrency,
  activePlanId,
  activePlanName,
  activeUser,
  onSignOut,
  onOpenBilling,
  onNavigateDashboard,
  onOpenAiInsights,
  onOpenMobileMenu,
}: TopHeaderProps) {
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const displayName = activeUser?.name ?? USER_PROFILE.name;
  const displayEmail = activeUser?.email ?? USER_PROFILE.email;
  const displayOrg = activeUser?.organization ?? USER_PROFILE.organization;
  const displayInitials = activeUser?.avatarInitials ?? USER_PROFILE.initials;
  const displayAvatarUrl = activeUser ? activeUser.avatarUrl : USER_PROFILE.avatarUrl;
  const isGoogleVerified = activeUser?.authProvider === 'Google';

  const roleMenuRef = useRef<HTMLDivElement>(null);
  const currencyMenuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const currentNav = NAV_ITEMS.find((item) => item.id === activeSection);
  const activeRoleProfile = ROLE_PROFILES[currentRole];
  const activeCurrencyConfig = CURRENCY_CONFIGS[currency] ?? CURRENCY_CONFIGS.USD;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (roleMenuRef.current && !roleMenuRef.current.contains(event.target as Node)) {
        setRoleMenuOpen(false);
      }
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(event.target as Node)) {
        setCurrencyMenuOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
        setCurrencyMenuOpen(false);
        setProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-2 sm:gap-4 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:px-6 lg:px-8">
      {/* Left: Mobile drawer button + contextual breadcrumb */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
          <button
            type="button"
            onClick={onNavigateDashboard}
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
            className="hidden md:inline cursor-pointer rounded-sm text-slate-400 transition-colors hover:text-indigo-600 dark:text-slate-500 dark:hover:text-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap"
          >
            Workspace
          </button>
          <span className="hidden md:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-slate-900 dark:text-slate-50 truncate whitespace-nowrap">
            {currentNav?.label ?? 'Dashboard'}
          </span>
        </nav>
      </div>

      {/* Right: Active Plan Badge, AI Insights, Global Currency Toggle, Role Switcher, Theme Toggle, Profile Badge */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Active Subscription Plan Badge */}
        <button
          type="button"
          onClick={onOpenBilling}
          title={`Current plan: ${activePlanName} — Click to manage or upgrade`}
          className={`hidden md:inline-flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
            activePlanId === 'enterprise'
              ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/35 dark:bg-indigo-500/15 dark:text-indigo-200 dark:hover:bg-indigo-500/25'
              : activePlanId === 'pro'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/35 dark:bg-emerald-500/15 dark:text-emerald-200 dark:hover:bg-emerald-500/25'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span>{activePlanName}</span>
        </button>

        {/* AI Insights Button */}
        <button
          type="button"
          onClick={onOpenAiInsights}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0"
          aria-label="Open AI Insights copilot"
        >
          <Bot className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">AI Insights</span>
        </button>

        {/* Global Currency Switcher (10 Global Currencies) */}
        <div className="relative" ref={currencyMenuRef}>
          <button
            type="button"
            onClick={() => {
              setCurrencyMenuOpen((prev) => !prev);
              setRoleMenuOpen(false);
              setProfileOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={currencyMenuOpen}
            aria-label={`Select currency, current ${currency}`}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0"
          >
            <Globe className="hidden sm:block h-3.5 w-3.5 text-slate-400 shrink-0" />
            <span className="font-mono">{activeCurrencyConfig.symbol}</span>
            <span className="hidden sm:inline">{currency}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                currencyMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {currencyMenuOpen && (
            <div
              role="listbox"
              aria-label="Global workspace currency"
              className="absolute right-0 mt-2 w-60 max-h-80 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900 z-50"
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
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Role Switcher Dropdown */}
        <div className="relative" ref={roleMenuRef}>
          <button
            type="button"
            onClick={() => {
              setRoleMenuOpen((prev) => !prev);
              setCurrencyMenuOpen(false);
              setProfileOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={roleMenuOpen}
            className="inline-flex h-10 items-center gap-1.5 sm:gap-2 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap shrink-0"
          >
            <Shield className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span className="hidden xl:inline text-slate-400 dark:text-slate-500 font-normal">
              Role:
            </span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {currentRole}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
                roleMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {roleMenuOpen && (
            <div
              role="listbox"
              aria-label="Switch user role"
              className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-slate-700 dark:bg-slate-900 z-50"
            >
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Workspace Role View
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Preview permissions and actions by role
                </p>
              </div>
              <div className="py-1 space-y-0.5">
                {ROLES.map((role) => {
                  const profile = ROLE_PROFILES[role];
                  const isSelected = role === currentRole;
                  return (
                    <button
                      key={role}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChangeRole(role);
                        setRoleMenuOpen(false);
                      }}
                      className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-indigo-50 text-indigo-900 dark:bg-indigo-500/15 dark:text-indigo-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/80'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold">{role}</div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {profile.accessSummary}
                        </p>
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Dark / Light Mode Toggle */}
        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
        >
          {darkMode ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>

        {/* User Profile Badge */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setRoleMenuOpen(false);
              setCurrencyMenuOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white pl-1.5 pr-1.5 md:pr-3 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
          >
            {displayAvatarUrl && !avatarError ? (
              <img
                src={displayAvatarUrl}
                alt={displayName}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-7 w-7 rounded-md object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700"
              />
            ) : (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-xs font-semibold text-white">
                {displayInitials}
              </div>
            )}
            <div className="hidden md:flex flex-col leading-tight max-w-[140px]">
              <span className="flex items-center gap-1 text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                <span className="truncate">{displayName}</span>
                {isGoogleVerified && (
                  <CheckCircle2
                    className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-label="Google Verified"
                  />
                )}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {isGoogleVerified ? 'Google Verified' : `${currentRole} · ${activeRoleProfile.department.split(' ')[0]}`}
              </span>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-76 rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900 z-50">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                {displayAvatarUrl && !avatarError ? (
                  <img
                    src={displayAvatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    className="h-11 w-11 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700 shrink-0"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-sm font-semibold text-white">
                    {displayInitials}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                    {displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activeRoleProfile.title}
                  </p>
                  {isGoogleVerified && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
                      <GoogleGIcon className="h-2.5 w-2.5 shrink-0" />
                      <span>Google Verified</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{displayEmail}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">{displayOrg}</span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Active permissions ({currentRole})
                </p>
                <p className="mt-1 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeRoleProfile.accessSummary}
                </p>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
