import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { TransactionItem } from '../types';
import { History, Filter, ArrowDownLeft, ArrowUpRight, Bot, Users } from 'lucide-react';

export const TransactionsPage: React.FC = () => {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [filterKind, setFilterKind] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const fetchTxs = async () => {
    try {
      const url = `/api/transactions/${filterKind ? `?kind=${filterKind}` : ''}`;
      const data = await apiRequest<{ ok: boolean; transactions: TransactionItem[] }>(url);
      if (data.ok) {
        setTransactions(data.transactions);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTxs();
  }, [filterKind]);

  const filterOptions = [
    { id: '', label: 'All Transactions' },
    { id: 'deposit', label: 'Deposits' },
    { id: 'withdrawal', label: 'Withdrawals' },
    { id: 'copy_pnl', label: 'Copy Trading P/L' },
    { id: 'trading_plan', label: 'Bot Payouts' },
    { id: 'mining_payout', label: 'Mining Rewards' },
    { id: 'referral_bonus', label: 'Referrals' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Financial Audit</div>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Transaction Ledger</h1>
        <p className="text-xs text-slate-400 mt-1">
          Complete transparent history of deposits, withdrawals, trading profits, and automated payouts.
        </p>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-800 pb-3">
        {filterOptions.map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterKind(f.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
              filterKind === f.id
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Transactions Table */}
      <div className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          {transactions.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-500">
              No transactions match the selected filter.
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800 bg-dark-850/80 text-[11px] text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Transaction ID</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Description / Reference</th>
                  <th className="py-3 px-4 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {transactions.map((tx) => {
                  const isPositive = tx.amount >= 0;
                  return (
                    <tr key={tx.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-bold text-slate-400">#TXN-{String(tx.id).padStart(6, '0')}</td>
                      <td className="py-3 px-4 font-bold text-white font-sans">{tx.kind_label}</td>
                      <td className={`py-3 px-4 font-bold ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? '+' : ''}${Math.abs(tx.amount).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-slate-300 font-sans">{tx.note || '—'}</td>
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
