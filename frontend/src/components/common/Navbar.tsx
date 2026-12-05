import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandLogo } from './BrandLogo';
import { NotificationDrawer } from './NotificationDrawer';
import {
  Menu,
  X,
  Sun,
  Moon,
  ChevronDown,
  LayoutDashboard,
  LineChart,
  Wallet,
  ArrowUpRight,
  LogOut,
  Settings,
  Users,
  Cpu,
  Bot,
  History,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { mode, toggleMode } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const isPortal = [
    '/dashboard',
    '/traderoom',
    '/deposit',
    '/withdraw',
    '/transactions',
    '/copy-trading',
    '/plans',
    '/mining',
    '/referrals',
    '/settings',
  ].some(path => location.pathname.startsWith(path));

  const navLinks = [
    { label: 'Markets', path: '/markets' },
    { label: 'Trade Room', path: isAuthenticated ? '/traderoom' : '/login?next=/traderoom' },
    { label: 'Copy Trading', path: isAuthenticated ? '/copy-trading' : '/login?next=/copy-trading' },
    { label: 'AI Bots & Plans', path: isAuthenticated ? '/plans' : '/login?next=/plans' },
    { label: 'Platforms', path: '/platforms' },
    { label: 'About', path: '/about' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-dark-900/80 backdrop-blur-md">
      {/* Top micro ticker */}
      <div className="hidden lg:flex items-center justify-between border-b border-slate-800/40 px-6 py-1 text-xs text-slate-400">
        <div className="flex items-center gap-6 overflow-hidden">
          <span className="flex items-center gap-1.5 font-medium text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            Markets Live
          </span>
          <div className="flex items-center gap-6 font-mono text-[11px]">
            <span className="flex items-center gap-1">EUR/USD <b className="text-emerald-400">1.08420</b> <span className="text-emerald-400 text-[10px]">+0.18%</span></span>
            <span className="flex items-center gap-1">BTC/USD <b className="text-emerald-400">67,480.0</b> <span className="text-emerald-400 text-[10px]">+2.45%</span></span>
            <span className="flex items-center gap-1">XAU/USD <b className="text-emerald-400">2,341.20</b> <span className="text-emerald-400 text-[10px]">+0.62%</span></span>
            <span className="flex items-center gap-1">US500 <b className="text-rose-400">5,321.4</b> <span className="text-rose-400 text-[10px]">-0.12%</span></span>
            <span className="flex items-center gap-1">NVDA <b className="text-emerald-400">142.50</b> <span className="text-emerald-400 text-[10px]">+3.10%</span></span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-400">Ultra-Low Latency LD4/NY4</span>
          <span className="text-slate-600">|</span>
          <Link to="/contact" className="hover:text-emerald-400 transition-colors">Client Support</Link>
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center">
            <BrandLogo />
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  location.pathname === link.path
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Right side tools & auth */}
        <div className="flex items-center gap-3">
          <button
            onClick={toggleMode}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
            title={`Switch to ${mode === 'dark' ? 'Light' : 'Dark'} mode`}
          >
            {mode === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-300" />}
          </button>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              <NotificationDrawer />
              
              <Link
                to="/deposit"
                className="hidden sm:flex items-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25 transition-all"
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>${user.profile.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </Link>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-800/40 p-1.5 pr-2.5 hover:border-slate-700 transition-colors"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 text-xs font-bold text-white shadow-sm overflow-hidden">
                    {user.profile.avatar ? (
                      <img src={user.profile.avatar} alt="Avatar" className="h-full w-full object-cover" />
                    ) : (
                      user.profile.initials
                    )}
                  </div>
                  <span className="hidden md:inline text-xs font-medium text-slate-200">
                    {user.first_name || user.username}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {userDropdownOpen && (
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-800 bg-dark-850 p-1.5 shadow-2xl z-50 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-100"
                    onClick={() => setUserDropdownOpen(false)}
                  >
                    <div className="px-3 py-2 border-b border-slate-800/60 mb-1">
                      <div className="text-xs font-semibold text-slate-200">{user.full_name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-emerald-400">
                        <span>Balance:</span>
                        <b>${user.profile.balance.toFixed(2)}</b>
                      </div>
                    </div>

                    <Link
                      to="/dashboard"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4 text-emerald-400" />
                      Client Dashboard
                    </Link>
                    <Link
                      to="/traderoom"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <LineChart className="h-4 w-4 text-cyan-400" />
                      WebTrader Terminal
                    </Link>
                    <Link
                      to="/copy-trading"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <Users className="h-4 w-4 text-indigo-400" />
                      Copy Trading
                    </Link>
                    <Link
                      to="/plans"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <Bot className="h-4 w-4 text-emerald-400" />
                      Trading Bot Plans
                    </Link>
                    <Link
                      to="/mining"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <Cpu className="h-4 w-4 text-amber-400" />
                      Cloud Mining Rigs
                    </Link>
                    <Link
                      to="/transactions"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <History className="h-4 w-4 text-purple-400" />
                      Transaction Ledger
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors"
                    >
                      <Settings className="h-4 w-4 text-slate-400" />
                      Account Settings
                    </Link>

                    <div className="my-1 border-t border-slate-800/60"></div>

                    <button
                      onClick={async () => {
                        await logout();
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800/60 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all"
              >
                <span>Get Started</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800/60"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-800 bg-dark-950 px-4 pt-2 pb-6 space-y-1">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          {isAuthenticated && (
            <>
              <div className="pt-2 border-t border-slate-800 text-xs font-semibold text-slate-500 uppercase px-3">
                Client Portal
              </div>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-emerald-400 hover:bg-slate-800"
              >
                Dashboard Overview
              </Link>
              <Link
                to="/deposit"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Deposit Funds
              </Link>
              <Link
                to="/withdraw"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Withdraw Funds
              </Link>
              <button
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await logout();
                  navigate('/');
                }}
                className="block w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-rose-400 hover:bg-slate-800"
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      )}
    </header>
  );
};
