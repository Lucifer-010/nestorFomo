import React from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShieldCheck,
  Zap,
  Award,
  Users,
  Bot,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  BarChart2,
  CheckCircle,
  Globe2,
} from 'lucide-react';
import { INSTRUMENTS } from '../components/traderoom/instruments';

export const HomePage: React.FC = () => {
  const topMarkets = INSTRUMENTS.slice(0, 8);

  return (
    <div className="space-y-24 pb-20">
      {/* Hero Section */}
      <section className="relative pt-12 lg:pt-20 overflow-hidden">
        {/* Ambient background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-gradient-to-tr from-emerald-500/15 via-teal-500/10 to-transparent blur-[120px] pointer-events-none rounded-full"></div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-400 mb-6 backdrop-blur-sm animate-pulse">
            <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
            <span>Next-Gen Prime Liquidity & Execution Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1]">
            Institutional Precision. <br />
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              Global Multi-Asset Access.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Trade Forex, Cryptos, Indices, Commodities, and Equities with raw institutional spreads from 0.0 pips, sub-millisecond execution, and automated AI trading algorithms.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/signup"
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400 hover:scale-[1.02] transition-all"
            >
              <span>Open Live Account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/traderoom"
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-dark-850 px-7 py-3.5 text-sm font-semibold text-slate-200 hover:text-white hover:bg-slate-800 hover:border-slate-700 transition-all"
            >
              <span>Launch WebTrader</span>
              <ArrowUpRight className="h-4 w-4 text-emerald-400" />
            </Link>
          </div>

          {/* Metrics strip */}
          <div className="mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto border border-slate-800/80 rounded-2xl bg-dark-850/60 p-6 backdrop-blur-md">
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display text-white">$12.4B+</div>
              <div className="text-xs text-slate-400 mt-1">Monthly Volume</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display text-emerald-400">&lt; 12ms</div>
              <div className="text-xs text-slate-400 mt-1">Average Execution Speed</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display text-white">0.0 Pips</div>
              <div className="text-xs text-slate-400 mt-1">Raw Spreads from</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold font-display text-emerald-400">180+</div>
              <div className="text-xs text-slate-400 mt-1">Global Countries Served</div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Market Watch Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">Live Pricing Engine</div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">Institutional Market Quotes</h2>
          </div>
          <Link
            to="/markets"
            className="flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
          >
            <span>View All 50+ Global Markets</span>
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {topMarkets.map((inst) => {
            const spreadHalf = (inst.spr * inst.pip) / 2;
            const bid = inst.p - spreadHalf;
            const ask = inst.p + spreadHalf;
            const chg = inst.open ? ((inst.p - inst.open) / inst.open) * 100 : 0;
            const isUp = chg >= 0;

            return (
              <div
                key={inst.s}
                className="group relative rounded-2xl border border-slate-800 bg-dark-850 p-4 transition-all hover:border-emerald-500/40 hover:bg-dark-800/80 hover:shadow-xl hover:shadow-emerald-500/5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white font-display">{inst.s}</span>
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase font-semibold text-slate-400">
                        {inst.cat}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 truncate block mt-0.5">{inst.d}</span>
                  </div>
                  <span className={`rounded-md px-2 py-0.5 text-xs font-mono font-bold ${
                    isUp ? 'text-emerald-400 bg-emerald-500/10' : 'text-rose-400 bg-rose-500/10'
                  }`}>
                    {isUp ? '+' : ''}{chg.toFixed(2)}%
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between font-mono">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Bid</span>
                    <span className="text-sm font-bold text-slate-200">{bid.toFixed(inst.dec)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block">Ask</span>
                    <span className="text-sm font-bold text-slate-200">{ask.toFixed(inst.dec)}</span>
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Spread: {inst.spr.toFixed(1)} pips</span>
                  <Link
                    to={`/traderoom`}
                    className="text-emerald-400 font-semibold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5"
                  >
                    <span>Trade</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Advantages */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">Engineered For Reliability</div>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white">Why Pro Traders Choose NovaVest</h2>
          <p className="mt-3 text-sm text-slate-400">
            Institutional liquidity aggregation, ultra-fast matching, and segregated custodian protection.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Zap className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-display">Equinix LD4 Ultra Latency</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Direct fiber cross-connections to London LD4 and New York NY4 data centers eliminate slippage, delivering consistent sub-millisecond execution.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <Bot className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-display">Automated AI Trading Bots</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Deploy institutional trading algorithms that scan markets 24/7, executing precision trades with fixed or dynamic daily target returns.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-white font-display">Segregated Tier-1 Custody</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Client balances are held strictly in segregated accounts with Tier-1 international banks, completely separated from company operational assets.
            </p>
          </div>
        </div>
      </section>

      {/* Social Copy Trading Showcase */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-800 bg-gradient-to-r from-dark-850 via-dark-800 to-dark-850 p-8 sm:p-12 relative overflow-hidden">
          <div className="absolute right-0 top-0 -mt-10 -mr-10 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none"></div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400">
                <Users className="h-3.5 w-3.5" />
                <span>Social Copy Trading</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-white leading-tight">
                Mirror Top-Ranked Traders in One Click.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Automatically replicate the strategies of verified veteran traders. Monitor live win rates, historical P/L, and risk metrics. Keep full control to allocate or withdraw funds at any time.
              </p>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="h-4 w-4 text-emerald-400" />
                  <span>20+ Verified elite traders across FX, Crypto, and Indices</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="h-4 w-4 text-emerald-400" />
                  <span>Transparent audited track records and win ratios</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-300">
                  <CheckCircle className="h-4 w-4 text-emerald-400" />
                  <span>Instant stop and balance return whenever you choose</span>
                </div>
              </div>
              <div>
                <Link
                  to="/copy-trading"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 transition-all"
                >
                  <span>Explore Copy Traders</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Preview card */}
            <div className="rounded-2xl border border-slate-700/60 bg-dark-900/90 p-6 space-y-4 shadow-2xl backdrop-blur-md">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-white text-sm">
                    #1
                  </div>
                  <div>
                    <div className="font-bold text-white text-sm">Elena Rostova</div>
                    <div className="text-[11px] text-slate-400">Algorithmic Trend · 1,420 Copiers</div>
                  </div>
                </div>
                <span className="rounded-lg bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-1 text-xs font-mono font-bold text-emerald-400">
                  +38.4% Weekly
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                <div className="bg-slate-800/40 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Win Rate</div>
                  <div className="font-bold text-emerald-400 text-sm mt-0.5">88.4%</div>
                </div>
                <div className="bg-slate-800/40 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Risk Score</div>
                  <div className="font-bold text-cyan-400 text-sm mt-0.5">3 / 10</div>
                </div>
                <div className="bg-slate-800/40 p-2.5 rounded-xl border border-slate-800">
                  <div className="text-slate-400 text-[10px]">Total AUM</div>
                  <div className="font-bold text-slate-200 text-sm mt-0.5">$480K</div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  to="/copy-trading"
                  className="w-full flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 py-2.5 text-xs font-bold text-white transition-colors"
                >
                  Allocate & Copy Trader
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
        <div className="rounded-3xl border border-emerald-500/20 bg-gradient-to-b from-dark-850 to-dark-900 p-10 sm:p-16 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-white">
            Ready to Experience Institutional Execution?
          </h2>
          <p className="text-sm text-slate-400 max-w-xl mx-auto">
            Open an account in under 2 minutes. Benefit from raw spreads, multi-currency funding, and round-the-clock prime support.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <Link
              to="/signup"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400 transition-all"
            >
              Get Started Now
            </Link>
            <Link
              to="/contact"
              className="rounded-xl border border-slate-800 px-8 py-3.5 text-sm font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-all"
            >
              Contact Sales Desk
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
