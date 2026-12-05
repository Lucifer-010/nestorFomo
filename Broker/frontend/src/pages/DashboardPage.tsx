import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import {
  Wallet,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  LineChart,
  Users,
  Bot,
  Cpu,
  History,
  ShieldCheck,
  Clock,
  ChevronRight,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [profileData, setProfileData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/api/profile/')
      .then((data) => {
        if (data.ok) setProfileData(data);
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, []);

  const balance = profileData?.balance ?? user?.profile.balance ?? 0;
  const equity = profileData?.equity ?? balance;
  const totalAllocated = profileData?.total_allocated ?? 0;
  const recentTxs = profileData?.recent_transactions || [];
  const pendingDeposits = profileData?.pending_deposits || [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Client Portfolio</span>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white mt-1">
            Welcome back, {user?.first_name || user?.username || 'Trader'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Account ID: <span className="font-mono text-slate-300">NV-{user?.id ? String(user.id).padStart(6, '0') : '000001'}</span> · Referral Code: <span className="font-mono text-emerald-400 font-bold">{user?.profile.referral_code}</span>
          </p>
        </div>

        {/* Quick action buttons */}
        <div className="flex items-center gap-2.5">
          <Link
            to="/deposit"
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all"
          >
            <ArrowDownLeft className="h-4 w-4" />
            <span>Deposit</span>
          </Link>
          <Link
            to="/withdraw"
            className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-dark-850 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowUpRight className="h-4 w-4" />
            <span>Withdraw</span>
          </Link>
          <Link
            to="/traderoom"
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-colors"
          >
            <LineChart className="h-4 w-4" />
            <span>WebTrader</span>
          </Link>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Available Balance</span>
            <Wallet className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-white">
            ${balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
            <span>Immediate trading margin</span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Total Portfolio Equity</span>
            <TrendingUp className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-cyan-400">
            ${equity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400">
            Includes active investments
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Allocated Capital</span>
            <Bot className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-white">
            ${totalAllocated.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-slate-400">
            Active in Bots & Mining
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Subscriptions</span>
            <Users className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-mono font-extrabold text-amber-400">
            {(profileData?.active_trading_bots || 0) + (profileData?.active_mining_rigs || 0) + (profileData?.active_copy_traders || 0)}
          </div>
          <div className="text-[11px] text-slate-400">
            Bots, rigs & copy trades
          </div>
        </div>
      </div>

      {/* Pending Deposits Alert */}
      {pendingDeposits.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
            <Clock className="h-4 w-4" />
            <span>Pending Deposit Requests ({pendingDeposits.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {pendingDeposits.map((d: any) => (
              <div key={d.id} className="rounded-xl border border-amber-500/20 bg-dark-900 p-3 text-xs font-mono">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{d.method}</span>
                  <span className="text-amber-400 font-bold">${d.amount.toFixed(2)}</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">Ref: {d.reference || 'N/A'}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{d.created_at}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Navigation Hub */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/traderoom"
          className="group rounded-2xl border border-slate-800 bg-dark-900 p-6 hover:border-emerald-500/40 hover:bg-dark-850 transition-all shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400">
              <LineChart className="h-6 w-6" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-emerald-400 transition-colors" />
          </div>
          <h3 className="font-display font-bold text-base text-white mt-4">WebTrader Terminal</h3>
          <p className="text-xs text-slate-400 mt-1">
            Access 50+ live markets, real-time candlestick charts, and instant STP order execution.
          </p>
        </Link>

        <Link
          to="/copy-trading"
          className="group rounded-2xl border border-slate-800 bg-dark-900 p-6 hover:border-cyan-500/40 hover:bg-dark-850 transition-all shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
              <Users className="h-6 w-6" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-cyan-400 transition-colors" />
          </div>
          <h3 className="font-display font-bold text-base text-white mt-4">Social Copy Trading</h3>
          <p className="text-xs text-slate-400 mt-1">
            Mirror verified elite traders with audited track records. Real-time automatic position mirroring.
          </p>
        </Link>

        <Link
          to="/plans"
          className="group rounded-2xl border border-slate-800 bg-dark-900 p-6 hover:border-indigo-500/40 hover:bg-dark-850 transition-all shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400">
              <Bot className="h-6 w-6" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-500 group-hover:text-indigo-400 transition-colors" />
          </div>
          <h3 className="font-display font-bold text-base text-white mt-4">AI Trading Bots & Mining</h3>
          <p className="text-xs text-slate-400 mt-1">
            Activate institutional trading algorithms or cloud mining rigs for automated daily payouts.
          </p>
        </Link>
      </div>

      {/* Recent Activity Table */}
      <div className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-800 p-4 bg-dark-850/60">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-emerald-400" />
            <span className="font-display font-bold text-xs uppercase tracking-wider text-white">
              Recent Transactions
            </span>
          </div>
          <Link
            to="/transactions"
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1"
          >
            <span>View All History</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {recentTxs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No transactions recorded yet. Deposits, withdrawals, and trade payouts appear here.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800/60 bg-dark-950/40 text-[11px] text-slate-400 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Note</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {recentTxs.map((tx: any) => {
                  const isPositive = tx.amount >= 0;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-bold text-white font-sans">{tx.kind_label}</td>
                      <td className={`py-3 px-4 font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? '+' : ''}${Math.abs(tx.amount).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-slate-400 font-sans">{tx.note || '—'}</td>
                      <td className="py-3 px-4 text-right text-slate-500">{tx.created_at}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
