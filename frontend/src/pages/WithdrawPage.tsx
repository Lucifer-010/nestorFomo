import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { WithdrawMethod } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  ArrowUpRight,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

export const WithdrawPage: React.FC = () => {
  const { user, updateBalance } = useAuth();
  const [methods, setMethods] = useState<WithdrawMethod[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<WithdrawMethod | null>(null);
  const [amount, setAmount] = useState<string>('100');
  const [destination, setDestination] = useState<string>('');
  const [recentWithdrawals, setRecentWithdrawals] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    try {
      const data = await apiRequest<{ ok: boolean; balance: number; methods: WithdrawMethod[]; recent_withdrawals: any[] }>('/api/withdrawals/');
      if (data.ok) {
        setMethods(data.methods);
        setRecentWithdrawals(data.recent_withdrawals);
        if (data.methods.length > 0 && !selectedMethod) {
          setSelectedMethod(data.methods[0]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const balance = user?.profile.balance || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) return;

    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt < selectedMethod.min_amount) {
      setErrorMsg(`Minimum withdrawal for ${selectedMethod.name} is $${selectedMethod.min_amount}.`);
      return;
    }

    if (numAmt > balance) {
      setErrorMsg(`Insufficient available balance ($${balance.toFixed(2)} available).`);
      return;
    }

    if (!destination.trim()) {
      setErrorMsg('Please specify destination wallet address or payout account.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const data = await apiRequest<{ ok: boolean; message: string; new_balance: number }>('/api/withdrawals/submit/', {
        method: 'POST',
        body: JSON.stringify({
          method: selectedMethod.code,
          amount: numAmt.toFixed(2),
          destination: destination.trim(),
        }),
      });

      if (data.ok) {
        setSuccessMsg(data.message);
        updateBalance(data.new_balance);
        setDestination('');
        loadData();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Withdrawal request submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Capital Payout</div>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Withdraw Funds</h1>
        <p className="text-xs text-slate-400 mt-1">
          Available Balance: <b className="text-emerald-400 font-mono">${balance.toFixed(2)}</b> · Processing time: Instant – 24 hours.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Method Picker */}
        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-2">
            Withdrawal Method
          </span>
          <div className="space-y-2">
            {methods.map((m) => {
              const isSelected = selectedMethod?.id === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => {
                    setSelectedMethod(m);
                    setErrorMsg('');
                    setSuccessMsg('');
                  }}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10 text-white'
                      : 'border-slate-800 bg-dark-850/60 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-lg bg-slate-800 p-1 flex items-center justify-center overflow-hidden">
                      <img src={m.icon_url} alt={m.name} className="h-6 w-6 object-contain" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{m.name}</div>
                      <div className="text-[10px] text-slate-400">{m.processing_time}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    Min ${m.min_amount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Withdrawal Form */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-dark-900 p-6 space-y-6">
          {selectedMethod && (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white font-display">{selectedMethod.name}</h3>
                  <p className="text-xs text-slate-400">
                    Limits: ${selectedMethod.min_amount} – ${selectedMethod.max_amount.toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs text-emerald-400 font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  <span>2FA Secured</span>
                </div>
              </div>

              {successMsg && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-400 flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5 text-xs">
                    <label className="font-semibold text-slate-300">Amount to Withdraw (USD)</label>
                    <span className="text-slate-400 font-mono">Available: ${balance.toFixed(2)}</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min={selectedMethod.min_amount}
                    max={balance}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-4 py-2.5 font-mono text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAmount(String(balance))}
                      className="rounded-lg px-2.5 py-1 text-[11px] font-mono font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    >
                      Max (${balance.toFixed(2)})
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    {selectedMethod.destination_label || 'Destination Address / Account'}
                  </label>
                  <input
                    type="text"
                    required
                    value={destination}
                    onChange={(e) => setDestination(e.target.value)}
                    placeholder={selectedMethod.destination_placeholder || 'Enter wallet address or account details'}
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-4 py-2.5 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || balance <= 0}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-xs font-bold text-white shadow-xl shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
                >
                  <ArrowUpRight className="h-4 w-4" />
                  <span>{submitting ? 'Processing Request...' : `Request $${amount || '0'} Withdrawal`}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Recent Withdrawals Table */}
      <div className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 bg-dark-850/60 font-bold text-xs uppercase text-white">
          Recent Withdrawal Requests
        </div>
        <div className="overflow-x-auto">
          {recentWithdrawals.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No recent withdrawal requests.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800/60 bg-dark-950/40 text-[11px] text-slate-400 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {recentWithdrawals.map((w: any) => (
                  <tr key={w.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-rose-400">-${w.amount.toFixed(2)}</td>
                    <td className="py-3 px-4 text-slate-300 font-sans">{w.note}</td>
                    <td className="py-3 px-4 text-right text-slate-500">{w.created_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
