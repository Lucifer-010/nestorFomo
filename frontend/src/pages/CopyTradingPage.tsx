import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { CopyTrader } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  Search,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  X,
  Play,
  Square,
  Sparkles,
} from 'lucide-react';

export const CopyTradingPage: React.FC = () => {
  const { user, updateBalance } = useAuth();
  const [traders, setTraders] = useState<CopyTrader[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedTrader, setSelectedTrader] = useState<CopyTrader | null>(null);
  const [allocAmount, setAllocAmount] = useState<string>('500');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadTraders = async () => {
    try {
      const data = await apiRequest<{ ok: boolean; traders: CopyTrader[] }>(`/api/copy-traders/?q=${encodeURIComponent(search)}`);
      if (data.ok) {
        setTraders(data.traders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTraders();
  }, [search]);

  const handleOpenModal = (t: CopyTrader) => {
    setSelectedTrader(t);
    setAllocAmount(String(t.min_allocation));
    setErrorMsg('');
    setSuccessMsg('');
    setModalOpen(true);
  };

  const handleToggleCopy = async () => {
    if (!selectedTrader) return;
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const payload: any = { trader_id: selectedTrader.id };
      if (!selectedTrader.is_copied) {
        payload.amount = parseFloat(allocAmount);
      }

      const data = await apiRequest<{
        ok: boolean;
        action: 'started' | 'stopped';
        message: string;
        new_balance: number;
      }>('/api/copy-traders/toggle/', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (data.ok) {
        setSuccessMsg(data.message);
        updateBalance(data.new_balance);
        await loadTraders();
        setTimeout(() => setModalOpen(false), 1200);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Operation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Social Trading</div>
          <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Copy Trading Directory</h1>
          <p className="text-xs text-slate-400 mt-1">
            Mirror verified elite portfolio managers. Proportional automated position execution.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search trader or strategy..."
            className="w-full rounded-xl border border-slate-800 bg-dark-850 py-2 pl-10 pr-3.5 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Grid of Traders */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {traders.map((t) => (
          <div
            key={t.id}
            className={`rounded-2xl border p-5 space-y-4 transition-all relative overflow-hidden ${
              t.is_copied
                ? 'border-emerald-500/60 bg-emerald-950/15 shadow-xl shadow-emerald-500/5'
                : 'border-slate-800 bg-dark-900 hover:border-slate-700'
            }`}
          >
            {t.is_copied && (
              <div className="absolute top-0 right-0 bg-emerald-500 text-white font-bold text-[9px] uppercase px-3 py-0.5 rounded-bl-xl tracking-wider shadow">
                Currently Copying
              </div>
            )}

            {/* Profile Bar */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="h-12 w-12 rounded-xl bg-slate-800 border border-slate-700 overflow-hidden flex items-center justify-center">
                  {t.avatar ? (
                    <img src={t.avatar} alt={t.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="font-bold text-slate-300 text-sm">#{t.rank}</span>
                  )}
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-dark-900 border border-slate-700 text-[9px] font-bold text-amber-400 font-mono">
                  {t.rank}
                </span>
              </div>

              <div>
                <div className="font-bold text-sm text-white font-display flex items-center gap-1.5">
                  <span>{t.name}</span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  @{t.handle} · <span className="text-emerald-400">{t.strategy}</span>
                </div>
              </div>
            </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
              <div className="rounded-xl border border-slate-800/80 bg-dark-850 p-2">
                <div className="text-[10px] text-slate-400">Weekly P/L</div>
                <div className="font-bold text-emerald-400 text-sm mt-0.5">
                  +{t.weekly_pnl_pct.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-dark-850 p-2">
                <div className="text-[10px] text-slate-400">Win Rate</div>
                <div className="font-bold text-cyan-400 text-sm mt-0.5">
                  {t.win_rate_pct.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-xl border border-slate-800/80 bg-dark-850 p-2">
                <div className="text-[10px] text-slate-400">Copiers</div>
                <div className="font-bold text-slate-200 text-sm mt-0.5">
                  {t.copiers_count.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Financial Details */}
            <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/60 pt-3">
              <span>Min Allocation: <b className="text-slate-200 font-mono">${t.min_allocation}</b></span>
              <span>Risk: <b className="text-amber-400 font-mono">{t.risk_score} / 10</b></span>
            </div>

            {/* Action button */}
            <button
              onClick={() => handleOpenModal(t)}
              className={`w-full flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition-all ${
                t.is_copied
                  ? 'bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                  : 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
              }`}
            >
              {t.is_copied ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span>Stop Copying ({t.subscription ? `$${t.subscription.allocated_amount}` : ''})</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Copying</span>
                </>
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Allocation / Stop Modal */}
      {modalOpen && selectedTrader && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-dark-900 p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-display font-bold text-base text-white">
                  {selectedTrader.is_copied ? 'Stop Copying Trader' : 'Allocate Capital to Copy'}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedTrader.name} (@{selectedTrader.handle})
                </p>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {successMsg && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {selectedTrader.is_copied ? (
              <div className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Are you sure you want to stop copying <b>{selectedTrader.name}</b>?
                  All allocated funds (${selectedTrader.subscription?.allocated_amount || 0}) will be immediately unlocked and returned directly to your available balance.
                </p>
                <button
                  onClick={handleToggleCopy}
                  disabled={submitting}
                  className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 py-3 text-xs font-bold text-white shadow-xl shadow-rose-600/20 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Returning Funds...' : 'Confirm Stop Copy & Return Balance'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                    <span>Amount to Allocate (USD)</span>
                    <span className="font-mono text-slate-400">Min: ${selectedTrader.min_allocation}</span>
                  </div>
                  <input
                    type="number"
                    min={selectedTrader.min_allocation}
                    value={allocAmount}
                    onChange={(e) => setAllocAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-4 py-2.5 font-mono text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 pt-2">
                    {[100, 250, 500, 1000, 2500].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAllocAmount(String(amt))}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-semibold border transition-colors ${
                          allocAmount === String(amt)
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                            : 'border-slate-800 bg-dark-850 text-slate-400 hover:text-white'
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-dark-850 p-3 text-xs text-slate-400 space-y-1 font-mono">
                  <div className="flex justify-between">
                    <span>Available Balance:</span>
                    <b className="text-white">${user?.profile.balance.toFixed(2) || '0.00'}</b>
                  </div>
                  <div className="flex justify-between">
                    <span>Strategy:</span>
                    <b className="text-emerald-400 font-sans">{selectedTrader.strategy}</b>
                  </div>
                </div>

                <button
                  onClick={handleToggleCopy}
                  disabled={submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
                >
                  {submitting ? 'Allocating Funds...' : `Confirm Allocation ($${allocAmount})`}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
