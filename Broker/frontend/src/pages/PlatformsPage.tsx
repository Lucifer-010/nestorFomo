import React from 'react';
import { Link } from 'react-router-dom';
import { Server, Cpu, ShieldCheck, Zap, Monitor, Smartphone, Globe } from 'lucide-react';

export const PlatformsPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Institutional Tech Suite</div>
        <h1 className="text-4xl sm:text-5xl font-display font-extrabold text-white">
          Engineered for Precision & Speed
        </h1>
        <p className="text-slate-400 text-sm leading-relaxed">
          Access our institutional multi-asset engine through our browser WebTrader, mobile companion apps, or direct low-latency FIX/REST API protocols.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="rounded-3xl border border-slate-800 bg-dark-850 p-8 space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
            <Monitor className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold font-display text-white">NovaVest WebTrader</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Zero installation required. Complete with multi-timeframe candlestick charting, depth of market, one-click order execution, and integrated risk controls.
          </p>
          <div className="pt-2">
            <Link
              to="/traderoom"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 hover:text-emerald-300"
            >
              Launch Terminal &rarr;
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-dark-850 p-8 space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
            <Smartphone className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold font-display text-white">Mobile Companion App</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Manage your open positions, monitor copy trading performance, receive instant margin notifications, and deposit or withdraw on the go.
          </p>
          <div className="pt-2">
            <span className="text-xs font-semibold text-slate-500">iOS & Android Ready</span>
          </div>
        </div>

        <div className="rounded-3xl border border-slate-800 bg-dark-850 p-8 space-y-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <Server className="h-6 w-6" />
          </div>
          <h3 className="text-xl font-bold font-display text-white">REST & FIX 4.4 Protocols</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Connect your custom automated algorithms, quantitative models, and external bridges directly to our Equinix LD4 matching core.
          </p>
          <div className="pt-2">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              Request API Access &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
