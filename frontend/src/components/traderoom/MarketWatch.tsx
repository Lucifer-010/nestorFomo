import React, { useState } from 'react';
import { MarketInstrument } from '../../types';
import { Search, TrendingUp, TrendingDown } from 'lucide-react';

interface MarketWatchProps {
  instruments: MarketInstrument[];
  selectedSymbol: string;
  onSelect: (instrument: MarketInstrument) => void;
}

export const MarketWatch: React.FC<MarketWatchProps> = ({
  instruments,
  selectedSymbol,
  onSelect,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'fx' | 'metals' | 'idx' | 'crypto' | 'stocks'>('all');
  const [search, setSearch] = useState('');

  const filtered = instruments.filter((inst) => {
    const matchesTab = activeTab === 'all' || inst.cat === activeTab;
    const matchesSearch =
      !search ||
      inst.s.toLowerCase().includes(search.toLowerCase()) ||
      inst.d.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden">
      {/* Header & Search */}
      <div className="p-3 border-b border-slate-800 space-y-2.5 bg-dark-850/60">
        <div className="flex items-center justify-between">
          <span className="font-display font-bold text-xs uppercase tracking-wider text-slate-200">
            Market Watch
          </span>
          <span className="text-[11px] font-mono text-emerald-400 font-semibold">
            {instruments.length} Pairs
          </span>
        </div>

        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol, currency, coin..."
            className="w-full rounded-xl border border-slate-800 bg-dark-900 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        {/* Categories Tab pills */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar text-[11px]">
          {[
            { id: 'all', label: 'All' },
            { id: 'fx', label: 'Forex' },
            { id: 'crypto', label: 'Crypto' },
            { id: 'metals', label: 'Metals' },
            { id: 'idx', label: 'Indices' },
            { id: 'stocks', label: 'Stocks' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`rounded-lg px-2.5 py-1 font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-emerald-500/20 text-emerald-400 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Instruments List */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-800/40">
        {filtered.map((inst) => {
          const isSelected = inst.s === selectedSymbol;
          const spreadHalf = (inst.spr * inst.pip) / 2;
          const bid = inst.p - spreadHalf;
          const ask = inst.p + spreadHalf;
          const chg = inst.open ? ((inst.p - inst.open) / inst.open) * 100 : 0;
          const isUp = chg >= 0;

          return (
            <div
              key={inst.s}
              onClick={() => onSelect(inst)}
              className={`flex items-center justify-between p-2.5 cursor-pointer transition-all ${
                isSelected
                  ? 'bg-emerald-500/10 border-l-2 border-emerald-400'
                  : 'hover:bg-slate-800/40'
              }`}
            >
              <div className="flex flex-col">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-slate-100">{inst.s}</span>
                  <span className="text-[10px] text-slate-500 uppercase">{inst.cat}</span>
                </div>
                <span className="text-[10px] text-slate-400 truncate max-w-[110px]">{inst.d}</span>
              </div>

              <div className="flex items-center gap-2 text-right font-mono">
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-slate-200">
                    {bid.toFixed(inst.dec)}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    Spr: {inst.spr.toFixed(1)}
                  </span>
                </div>

                <div className={`flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  isUp ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
                }`}>
                  {isUp ? <TrendingUp className="h-2.5 w-2.5" /> : <TrendingDown className="h-2.5 w-2.5" />}
                  <span>{isUp ? '+' : ''}{chg.toFixed(2)}%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
