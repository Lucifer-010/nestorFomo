import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, TrendingUp, TrendingDown, ArrowUpRight, Filter } from 'lucide-react';
import { INSTRUMENTS } from '../components/traderoom/instruments';

export const MarketsPage: React.FC = () => {
  const [activeCat, setActiveCat] = useState<'all' | 'fx' | 'metals' | 'idx' | 'crypto' | 'stocks'>('all');
  const [search, setSearch] = useState('');

  const filtered = INSTRUMENTS.filter((inst) => {
    const matchCat = activeCat === 'all' || inst.cat === activeCat;
    const matchSearch =
      !search ||
      inst.s.toLowerCase().includes(search.toLowerCase()) ||
      inst.d.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Global Liquidity</div>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white">Market Directory & Live Spreads</h1>
        <p className="mt-2 text-sm text-slate-400 max-w-2xl">
          Direct institutional execution across 50+ instruments with zero markup on raw ECN accounts.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Markets' },
            { id: 'fx', label: 'Forex' },
            { id: 'crypto', label: 'Cryptocurrencies' },
            { id: 'metals', label: 'Spot Metals' },
            { id: 'idx', label: 'World Indices' },
            { id: 'stocks', label: 'US Equities' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCat(cat.id as any)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeCat === cat.id
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol or market..."
            className="w-full rounded-xl border border-slate-800 bg-dark-850 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="border-b border-slate-800 bg-dark-850/80 text-[11px] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Instrument</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4 text-right">Bid</th>
                <th className="py-3.5 px-4 text-right">Ask</th>
                <th className="py-3.5 px-4 text-right">Spread</th>
                <th className="py-3.5 px-4 text-right">24h Change</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40">
              {filtered.map((inst) => {
                const spreadHalf = (inst.spr * inst.pip) / 2;
                const bid = inst.p - spreadHalf;
                const ask = inst.p + spreadHalf;
                const chg = inst.open ? ((inst.p - inst.open) / inst.open) * 100 : 0;
                const isUp = chg >= 0;

                return (
                  <tr key={inst.s} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-2">
                      <span>{inst.s}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase font-semibold text-slate-400">
                        {inst.cat}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-sans text-xs">{inst.d}</td>
                    <td className="py-3 px-4 text-right text-slate-200">{bid.toFixed(inst.dec)}</td>
                    <td className="py-3 px-4 text-right text-slate-200">{ask.toFixed(inst.dec)}</td>
                    <td className="py-3 px-4 text-right text-emerald-400 font-semibold">{inst.spr.toFixed(1)} pips</td>
                    <td className="py-3 px-4 text-right">
                      <span className={`inline-flex items-center gap-0.5 rounded px-2 py-0.5 text-[11px] font-bold ${
                        isUp ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
                      }`}>
                        {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        <span>{isUp ? '+' : ''}{chg.toFixed(2)}%</span>
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to="/traderoom"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition-all font-sans"
                      >
                        <span>Trade</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
