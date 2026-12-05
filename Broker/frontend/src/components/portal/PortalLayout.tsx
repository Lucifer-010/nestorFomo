import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo } from '../common/BrandLogo';
import { NotificationDrawer } from '../common/NotificationDrawer';
import {
  LayoutDashboard,
  LineChart,
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Bot,
  History,
  Share2,
  Settings,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  ChevronRight,
  ShieldCheck,
  CreditCard,
  ExternalLink,
  ChevronDown,
} from 'lucide-react';

interface PortalLayoutProps {
  children: React.ReactNode;
}

export const PortalLayout: React.FC<PortalLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const isTradeRoom = location.pathname.startsWith('/traderoom');

  const navigation = [
    {
      name: 'Overview',
      path: '/dashboard',
      icon: LayoutDashboard,
      badge: undefined,
    },
    {
      name: 'WebTrader',
      path: '/traderoom',
      icon: LineChart,
      badge: 'Live',
      badgeColor: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    },
    {
      name: 'Deposit Funds',
      path: '/deposit',
      icon: ArrowDownLeft,
      badge: undefined,
    },
    {
      name: 'Withdrawal',
      path: '/withdraw',
      icon: ArrowUpRight,
      badge: undefined,
    },
    {
      name: 'Copy Trading',
      path: '/copy-trading',
      icon: Users,
      badge: 'Pro',
      badgeColor: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    },
    {
      name: 'AI Bots & Plans',
      path: '/plans',
      icon: Bot,
      badge: 'Auto',
      badgeColor: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    },
    {
      name: 'Transactions',
      path: '/transactions',
      icon: History,
      badge: undefined,
    },
    {
      name: 'Referrals',
      path: '/referrals',
      icon: Share2,
      badge: undefined,
    },
    {
      name: 'Settings',
      path: '/settings',
      icon: Settings,
      badge: undefined,
    },
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const getPageTitle = () => {
    const item = navigation.find((nav) => nav.path === location.pathname);
    if (item) return item.name;
    if (location.pathname.startsWith('/trading-plans') || location.pathname.startsWith('/mining')) {
      return 'Trading & Mining Plans';
    }
    return 'Client Portal';
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-dark-900 text-slate-100 antialiased">
      {/* 1. Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* 2. Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800/80 bg-dark-950 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header / Brand */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 px-6">
          <Link
            to="/dashboard"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center gap-2 group"
          >
            <BrandLogo />
          </Link>
          <button
            type="button"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Account Quick Card in Sidebar */}
        <div className="px-4 py-3 border-b border-slate-800/60 bg-dark-900/40">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3 shadow-inner">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span>Account Equity</span>
              <span className="flex items-center gap-1 text-emerald-400 font-bold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Verified
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-lg font-bold font-mono text-white">
                ${(user?.profile?.balance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <Link
                to="/deposit"
                onClick={() => setMobileMenuOpen(false)}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
              >
                + Fund
              </Link>
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-800/60 pt-2 text-[10px] text-slate-400">
              <span>ID: NV-{user?.id ? String(user.id).padStart(6, '0') : '000001'}</span>
              <span className="font-mono text-slate-300 uppercase">{user?.profile?.country || 'US'}</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Trading & Accounts
          </div>
          {navigation.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path === '/plans' && (location.pathname === '/trading-plans' || location.pathname === '/mining'));
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 font-semibold shadow-sm border border-emerald-500/20'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      item.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}

          <div className="pt-6 px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Public Website
          </div>
          <Link
            to="/markets"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 transition-colors"
          >
            <span>Live Markets</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </Link>
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 transition-colors"
          >
            <span>Broker Homepage</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </Link>
        </div>

        {/* Sidebar Footer User Info */}
        <div className="border-t border-slate-800/80 p-3 bg-dark-900/50">
          <div className="flex items-center justify-between rounded-xl bg-slate-900/50 p-2.5">
            <Link
              to="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 font-bold text-white shadow-md text-xs">
                {user?.profile?.initials || user?.username?.slice(0, 2).toUpperCase() || 'TR'}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <div className="truncate text-xs font-bold text-slate-200">
                  {user?.full_name || user?.username}
                </div>
                <div className="truncate text-[11px] text-slate-500 font-mono">
                  {user?.email}
                </div>
              </div>
            </Link>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="ml-2 rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* 3. Main Portal Canvas (Header + Content) */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-dark-950/90 px-4 sm:px-6 backdrop-blur-md">
          {/* Left: Mobile hamburger + Breadcrumb */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-300 truncate">
              <span className="hidden sm:inline text-slate-500">Portal</span>
              <ChevronRight className="hidden sm:inline h-3.5 w-3.5 text-slate-600" />
              <span className="text-white font-bold">{getPageTitle()}</span>
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Quick Balance + Deposit Button */}
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-1.5 shadow-sm">
              <span className="text-[11px] text-slate-400 uppercase font-semibold">Balance:</span>
              <span className="font-mono text-sm font-bold text-emerald-400">
                ${(user?.profile?.balance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              <Link
                to="/deposit"
                className="ml-1 inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-bold text-dark-950 hover:bg-emerald-400 transition-colors shadow-sm"
              >
                <CreditCard className="h-3 w-3" />
                Deposit
              </Link>
            </div>

            {/* Mobile deposit button */}
            <Link
              to="/deposit"
              className="sm:hidden inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-bold text-dark-950 hover:bg-emerald-400 transition-colors shadow-sm"
            >
              + Deposit
            </Link>

            {/* Theme Toggle */}
            <button
              onClick={toggleMode}
              className="rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-400 hover:text-white hover:border-slate-700 transition-colors shadow-sm"
              title={mode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {mode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notification Drawer */}
            <NotificationDrawer />

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 p-1.5 sm:px-2.5 sm:py-1.5 text-left hover:border-slate-700 transition-colors shadow-sm"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-700 font-bold text-white text-xs">
                  {user?.profile?.initials || user?.username?.slice(0, 2).toUpperCase() || 'TR'}
                </div>
                <div className="hidden md:block">
                  <div className="text-xs font-semibold text-slate-200 truncate max-w-[100px]">
                    {user?.first_name || user?.username}
                  </div>
                </div>
                <ChevronDown className="hidden md:block h-3.5 w-3.5 text-slate-400" />
              </button>

              {userDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setUserDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-800 bg-dark-950 p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="border-b border-slate-800 px-3 py-2 text-left">
                      <p className="text-xs font-bold text-white">{user?.full_name || user?.username}</p>
                      <p className="text-[11px] text-slate-400 truncate font-mono">{user?.email}</p>
                      <p className="mt-1 text-[10px] text-emerald-400 font-medium">
                        ID: NV-{user?.id ? String(user.id).padStart(6, '0') : '000001'}
                      </p>
                    </div>

                    <div className="py-1">
                      <Link
                        to="/settings"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
                      >
                        <Settings className="h-3.5 w-3.5 text-slate-400" />
                        Account Security & KYC
                      </Link>
                      <Link
                        to="/referrals"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
                      >
                        <Share2 className="h-3.5 w-3.5 text-slate-400" />
                        Affiliate & Referrals
                      </Link>
                      <Link
                        to="/transactions"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
                      >
                        <History className="h-3.5 w-3.5 text-slate-400" />
                        Statement & Ledgers
                      </Link>
                    </div>

                    <div className="border-t border-slate-800 pt-1">
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          handleLogout();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Dynamic Scrollable Content (No Marketing Footer) */}
        <main
          className={`flex-1 overflow-y-auto ${
            isTradeRoom ? 'p-0 h-[calc(100vh-4rem)]' : 'p-4 sm:p-6 lg:p-8'
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};
export default PortalLayout;
