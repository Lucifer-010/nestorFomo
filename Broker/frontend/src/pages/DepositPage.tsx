import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { DepositMethod, DepositRequestItem } from '../types';
import {
  Wallet,
  QrCode,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowDownLeft,
} from 'lucide-react';

export const DepositPage: React.FC = () => {
  const [methods, setMethods] = useState<DepositMethod[]>([]);
  const [selectedMethod, setSelectedMethod] = useState<DepositMethod | null>(null);
  const [amount, setAmount] = useState<string>('500');
  const [reference, setReference] = useState<string>('');
  const [recentDeposits, setRecentDeposits] = useState<DepositRequestItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const loadMethods = async () => {
    try {
      const data = await apiRequest<{ ok: boolean; methods: DepositMethod[]; recent_deposits: DepositRequestItem[] }>('/api/deposits/');
      if (data.ok) {
        setMethods(data.methods);
        setRecentDeposits(data.recent_deposits);
        if (data.methods.length > 0 && !selectedMethod) {
          setSelectedMethod(data.methods[0]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadMethods();
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod) return;

    const numAmt = parseFloat(amount);
    if (isNaN(numAmt) || numAmt < selectedMethod.min_amount) {
      setErrorMsg(`Minimum deposit for ${selectedMethod.name} is $${selectedMethod.min_amount}.`);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const data = await apiRequest<{ ok: boolean; message: string }>('/api/deposits/submit/', {
        method: 'POST',
        body: JSON.stringify({
          method: selectedMethod.code,
          amount: numAmt.toFixed(2),
          reference,
        }),
      });

      if (data.ok) {
        setSuccessMsg(data.message);
        setReference('');
        loadMethods();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Deposit submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Account Funding</div>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Deposit Capital</h1>
        <p className="text-xs text-slate-400 mt-1">
          Zero funding fees. Automatic blockchain confirmation and instant credit.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Method Picker */}
        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block mb-2">
            1. Select Payment Method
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
                      <div className="text-[10px] text-slate-400">{m.network || m.category}</div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                    Min ${m.min_amount}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Deposit details & form */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-dark-900 p-6 space-y-6">
          {selectedMethod && (
            <>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white font-display">{selectedMethod.name}</h3>
                  <p className="text-xs text-slate-400">
                    {selectedMethod.network ? `Network: ${selectedMethod.network}` : selectedMethod.instructions}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs text-emerald-400 font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Segregated Tier-1 Vault</span>
                </div>
              </div>

              {/* Wallet address and QR code display */}
              {selectedMethod.account_value && (
                <div className="rounded-2xl border border-slate-800 bg-dark-850/80 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    {selectedMethod.qr_url && (
                      <div className="rounded-xl border border-slate-700 bg-white p-2.5 shrink-0 shadow-lg">
                        <img
                          src={selectedMethod.qr_url}
                          alt="QR Code"
                          className="h-32 w-32 object-contain"
                        />
                      </div>
                    )}
                    <div className="flex-1 space-y-2 w-full">
                      <label className="text-xs font-semibold text-slate-300 block">
                        {selectedMethod.account_label || 'Deposit Destination Address'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          readOnly
                          value={selectedMethod.account_value}
                          className="w-full rounded-xl border border-slate-800 bg-dark-900 px-3.5 py-2.5 font-mono text-xs text-slate-200 select-all"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopy(selectedMethod.account_value)}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white hover:bg-emerald-400 transition-colors"
                          title="Copy address"
                        >
                          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Send only {selectedMethod.name} to this address. Funds credit automatically after confirmation.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Success / Error alerts */}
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

              {/* Submit Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5 text-xs">
                    <label className="font-semibold text-slate-300">Amount to Deposit (USD)</label>
                    <span className="text-slate-400 font-mono">Min: ${selectedMethod.min_amount}</span>
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min={selectedMethod.min_amount}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-4 py-2.5 font-mono text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
                  />
                  {/* Quick amount chips */}
                  <div className="flex items-center gap-2 pt-2">
                    {[100, 500, 1000, 5000, 10000].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAmount(String(v))}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-semibold border transition-colors ${
                          amount === String(v)
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                            : 'border-slate-800 bg-dark-850 text-slate-400 hover:text-white'
                        }`}
                      >
                        ${v.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1.5">
                    Transaction Reference / Hash (Optional)
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="e.g. Tx hash, bank transfer ID, or CashApp note"
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-4 py-2.5 font-mono text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 text-xs font-bold text-white shadow-xl shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  <span>{submitting ? 'Submitting Deposit...' : `Submit $${amount || '0'} Deposit Request`}</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      {/* Recent Deposits Table */}
      <div className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 bg-dark-850/60 font-bold text-xs uppercase text-white">
          Deposit History & Status
        </div>
        <div className="overflow-x-auto">
          {recentDeposits.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No deposit requests recorded yet.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800/60 bg-dark-950/40 text-[11px] text-slate-400 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Method</th>
                  <th className="py-2.5 px-4">Amount</th>
                  <th className="py-2.5 px-4">Reference</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {recentDeposits.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-white font-sans">{d.method_name}</td>
                    <td className="py-3 px-4 font-bold text-emerald-400">${d.amount.toFixed(2)}</td>
                    <td className="py-3 px-4 text-slate-400">{d.reference || '—'}</td>
                    <td className="py-3 px-4">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                        d.status === 'approved'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : d.status === 'rejected'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {d.status_label || d.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-500">{d.created_at}</td>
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
