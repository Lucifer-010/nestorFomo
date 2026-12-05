import React, { useState, useEffect } from 'react';
import { apiRequest } from '../services/api';
import { Users, Copy, Check, Gift, Share2, Award } from 'lucide-react';

export const ReferralsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiRequest('/api/referrals/').then((d) => {
      if (d.ok) setData(d);
    }).catch(console.error);
  }, []);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Affiliate Program</div>
        <h1 className="text-2xl sm:text-3xl font-display font-extrabold text-white">Referral Rewards Dashboard</h1>
        <p className="text-xs text-slate-400 mt-1">
          Invite fellow traders to NovaVest and earn instant bonuses for every verified account activation.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-6 space-y-2">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Total Earned</span>
            <Award className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-mono font-extrabold text-emerald-400">
            ${data ? data.total_earned.toFixed(2) : '0.00'}
          </div>
          <div className="text-[11px] text-slate-400">Credited to available balance</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-6 space-y-2">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Referred Traders</span>
            <Users className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="text-3xl font-mono font-extrabold text-white">
            {data ? data.total_referred : 0}
          </div>
          <div className="text-[11px] text-slate-400">Verified accounts registered</div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-dark-900 p-6 space-y-2">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Bonus Rate</span>
            <Gift className="h-4 w-4 text-indigo-400" />
          </div>
          <div className="text-3xl font-mono font-extrabold text-indigo-400">
            +$10.00
          </div>
          <div className="text-[11px] text-slate-400">Per verified trader activation</div>
        </div>
      </div>

      {/* Referral Link Box */}
      <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-6 space-y-4">
        <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
          <Share2 className="h-4 w-4 text-emerald-400" />
          <span>Your Unique Referral Link</span>
        </h3>
        <p className="text-xs text-slate-300">
          Share your referral link with colleagues or social channels. When they verify their phone and email, both of you receive a $10 trading credit.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={data ? data.referral_link : ''}
            className="w-full rounded-xl border border-slate-800 bg-dark-900 px-4 py-2.5 font-mono text-xs text-emerald-400 select-all"
          />
          <button
            onClick={() => data?.referral_link && handleCopy(data.referral_link)}
            className="flex h-10 px-4 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-white hover:bg-emerald-400 transition-colors"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Friends list */}
      <div className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden shadow-xl">
        <div className="p-4 border-b border-slate-800 bg-dark-850/60 font-bold text-xs uppercase text-white">
          Referred Friends History
        </div>
        <div className="overflow-x-auto">
          {(!data || data.friends.length === 0) ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No referred traders yet. Share your referral link above to start earning!
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800/60 bg-dark-950/40 text-[11px] text-slate-400 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Account Code</th>
                  <th className="py-2.5 px-4">Bonus Paid</th>
                  <th className="py-2.5 px-4 text-right">Registration Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {data.friends.map((f: any) => (
                  <tr key={f.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-white">{f.code}</td>
                    <td className="py-3 px-4 font-bold text-emerald-400">+${f.bonus.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right text-slate-500">{f.created_at}</td>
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
