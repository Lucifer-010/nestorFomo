import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { TradingPlan, MiningPlan, UserSubscription } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Bot,
  Cpu,
  CheckCircle2,
  AlertCircle,
  Zap,
  TrendingUp,
  Clock,
  ShieldCheck,
  Check,
} from 'lucide-react';

export const PlansPage: React.FC = () => {
  const { user, updateBalance } = useAuth();
  const [tab, setTab] = useState<'trading' | 'mining'>('trading');
  const [tradingPlans, setTradingPlans] = useState<TradingPlan[]>([]);
  const [miningPlans, setMiningPlans] = useState<MiningPlan[]>([]);
  const [userTradingSubs, setUserTradingSubs] = useState<UserSubscription[]>([]);
  const [userMiningSubs, setUserMiningSubs] = useState<UserSubscription[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [investAmount, setInvestAmount] = useState<string>('500');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadPlans = async () => {
    try {
      const data = await apiRequest<{
        ok: boolean;
        trading_plans: TradingPlan[];
        mining_plans: MiningPlan[];
        user_trading_subscriptions: UserSubscription[];
        user_mining_subscriptions: UserSubscription[];
      }>('/api/plans/');
      if (data.ok) {
        setTradingPlans(data.trading_plans);
        setMiningPlans(data.mining_plans);
        setUserTradingSubs(data.user_trading_subscriptions);
        setUserMiningSubs(data.user_mining_subscriptions);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const handleSubscribe = async (plan: any, isMining = false) => {
    setSelectedPlan(plan);
    const amt = parseFloat(investAmount) || plan.min_deposit;
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const endpoint = isMining
        ? '/api/plans/subscribe/mining/'
        : '/api/plans/subscribe/trading/';
      const data = await apiRequest<{ ok: boolean; message: string; new_balance: number }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          plan_id: plan.id,
          amount: amt,
        }),
      });

      if (data.ok) {
        setSuccessMsg(data.message);
        updateBalance(data.new_balance);
        await loadPlans();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Subscription failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Automated Portfolios</div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">AI Trading Bots & Cloud Mining</h1>
          <p className="text-xs text-slate-400 mt-1">
            Institutional algorithms executing multi-cycle trades with fixed and target daily payouts.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-dark-900 p-1">
          <button
            onClick={() => setTab('trading')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              tab === 'trading'
                ? 'bg-emerald-500/20 text-emerald-400 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Bot className="h-4 w-4" />
            <span>AI Trading Bots</span>
          </button>
          <button
            onClick={() => setTab('mining')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
              tab === 'mining'
                ? 'bg-emerald-500/20 text-emerald-400 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Cpu className="h-4 w-4" />
            <span>Cloud Mining Rigs</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400 flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Active Subscriptions Section */}
      {tab === 'trading' && userTradingSubs.length > 0 && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-400 uppercase tracking-wider">
            <Zap className="h-4 w-4" />
            <span>Your Active Trading Bots ({userTradingSubs.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {userTradingSubs.map((sub) => (
              <div key={sub.id} className="rounded-xl border border-slate-800 bg-dark-900 p-4 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between font-sans">
                  <span className="font-bold text-white">{sub.plan_name}</span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-400 font-bold uppercase">
                    Active
                  </span>
                </div>
                <div className="text-slate-400">Invested: <b className="text-white">${sub.amount_invested.toFixed(2)}</b></div>
                <div className="text-slate-400">Daily Payout: <b className="text-emerald-400">+${sub.daily_payout.toFixed(2)}/day</b></div>
                <div className="text-slate-400">Total Earned: <b className="text-cyan-400">${sub.total_earned.toFixed(2)}</b></div>
                <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                  Ends: {sub.ends_at}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'mining' && userMiningSubs.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-400 uppercase tracking-wider">
            <Cpu className="h-4 w-4" />
            <span>Your Active Mining Rigs ({userMiningSubs.length})</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {userMiningSubs.map((sub) => (
              <div key={sub.id} className="rounded-xl border border-slate-800 bg-dark-900 p-4 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between font-sans">
                  <span className="font-bold text-white">{sub.plan_name}</span>
                  <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-400 font-bold uppercase">
                    Hashing
                  </span>
                </div>
                <div className="text-slate-400">Invested: <b className="text-white">${sub.amount_invested.toFixed(2)}</b></div>
                <div className="text-slate-400">Daily Mining: <b className="text-amber-400">+${sub.daily_payout.toFixed(2)}/day</b></div>
                <div className="text-slate-400">Mined: <b className="text-cyan-400">${sub.total_earned.toFixed(2)}</b></div>
                <div className="text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                  Ends: {sub.ends_at}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Available Plans Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tab === 'trading' ? (
          tradingPlans.map((p) => (
            <div
              key={p.id}
              className="rounded-3xl border border-slate-800 bg-dark-900 p-6 space-y-6 flex flex-col justify-between hover:border-emerald-500/40 transition-all shadow-xl"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-400 uppercase font-mono">
                    {p.tier} Tier
                  </span>
                  <span className="text-xs text-slate-400 font-mono">{p.duration_days} Days Term</span>
                </div>

                <div>
                  <h3 className="text-xl font-bold font-display text-white">{p.name}</h3>
                  <p className="text-xs text-slate-400 mt-1">{p.strategy}</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-dark-850 p-4 text-center font-mono space-y-1">
                  <div className="text-xs text-slate-400">Daily Return Rate</div>
                  <div className="text-3xl font-extrabold text-emerald-400">
                    {p.daily_return_pct}% <span className="text-xs font-normal text-slate-400">/ day</span>
                  </div>
                  {p.fixed_pnl_usd && (
                    <div className="text-[11px] text-cyan-400 font-bold">+${p.fixed_pnl_usd.toFixed(2)} Fixed Bonus</div>
                  )}
                </div>

                <div className="space-y-2 text-xs text-slate-300">
                  {p.features && p.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800/80">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>Minimum: <b>${p.min_deposit.toLocaleString()}</b></span>
                  <span>Maximum: <b>${p.max_deposit.toLocaleString()}</b></span>
                </div>

                <button
                  onClick={() => handleSubscribe(p, false)}
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Activating...' : `Activate for $${p.min_deposit}`}
                </button>
              </div>
            </div>
          ))
        ) : (
          miningPlans.map((m) => (
            <div
              key={m.id}
              className="rounded-3xl border border-slate-800 bg-dark-900 p-6 space-y-6 flex flex-col justify-between hover:border-amber-500/40 transition-all shadow-xl"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 text-[11px] font-bold text-amber-400 uppercase font-mono">
                    {m.asset} Mining
                  </span>
                  <span className="text-xs text-slate-400 font-mono">{m.duration_days} Days</span>
                </div>

                <div>
                  <h3 className="text-xl font-bold font-display text-white">{m.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 font-mono">Hashrate: {m.hashrate}</p>
                </div>

                <div className="rounded-2xl border border-slate-800 bg-dark-850 p-4 text-center font-mono space-y-1">
                  <div className="text-xs text-slate-400">Mining Daily Payout</div>
                  <div className="text-3xl font-extrabold text-amber-400">
                    {m.daily_return_pct}% <span className="text-xs font-normal text-slate-400">/ day</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>Instant ASIC rig deployment</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>Automated daily wallet payouts</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>100% green renewable hydro-powered</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800/80">
                <div className="flex justify-between text-xs font-mono text-slate-400">
                  <span>Min: <b>${m.min_deposit.toLocaleString()}</b></span>
                  <span>Max: <b>${m.max_deposit.toLocaleString()}</b></span>
                </div>

                <button
                  onClick={() => handleSubscribe(m, true)}
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 py-3 text-xs font-bold text-white shadow-xl shadow-amber-500/20 hover:from-amber-400 hover:to-orange-400 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Connecting Rig...' : `Deploy Rig for $${m.min_deposit}`}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
