import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';
import { ShieldCheck, Award, Lock, Globe, Server, ArrowUpRight } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-dark-950 text-slate-400 text-xs">
      {/* Top badges */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 border-b border-slate-800/60">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">Tier-1 Segregation</div>
              <div className="text-[11px] text-slate-500">Client assets in major custodian banks</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Server className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">LD4 Equinix Engine</div>
              <div className="text-[11px] text-slate-500">Sub-millisecond execution matching</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">Bank-Grade 256-Bit SSL</div>
              <div className="text-[11px] text-slate-500">Military security & cold storage</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <div className="font-semibold text-slate-200 text-sm">24/7 Global Access</div>
              <div className="text-[11px] text-slate-500">Multi-lingual prime client desk</div>
            </div>
          </div>
        </div>
      </div>

      {/* Links grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2 space-y-4">
            <BrandLogo size="lg" />
            <p className="text-slate-400 text-xs leading-relaxed max-w-sm">
              NovaVest Safe Capital is a multi-asset prime liquidity provider and execution broker. Offering direct market access to Forex, Commodities, Equities, Indices, and Digital Assets.
            </p>
            <div className="text-slate-500 text-[11px]">
              London Headquarters: 12 Finsbury Square, London EC2A 1AS, United Kingdom
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-4">Trading & Assets</h4>
            <ul className="space-y-2">
              <li><Link to="/markets" className="hover:text-emerald-400 transition-colors">Forex Currencies</Link></li>
              <li><Link to="/markets" className="hover:text-emerald-400 transition-colors">Digital Cryptos</Link></li>
              <li><Link to="/markets" className="hover:text-emerald-400 transition-colors">Spot Gold & Metals</Link></li>
              <li><Link to="/markets" className="hover:text-emerald-400 transition-colors">Global Indices</Link></li>
              <li><Link to="/markets" className="hover:text-emerald-400 transition-colors">US Tech Equities</Link></li>
              <li><Link to="/traderoom" className="hover:text-emerald-400 transition-colors">WebTrader Terminal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-4">Services & Bots</h4>
            <ul className="space-y-2">
              <li><Link to="/copy-trading" className="hover:text-emerald-400 transition-colors">Social Copy Trading</Link></li>
              <li><Link to="/plans" className="hover:text-emerald-400 transition-colors">AI Trading Bots</Link></li>
              <li><Link to="/mining" className="hover:text-emerald-400 transition-colors">Cloud Mining Rigs</Link></li>
              <li><Link to="/accounts" className="hover:text-emerald-400 transition-colors">Account Types</Link></li>
              <li><Link to="/pricing" className="hover:text-emerald-400 transition-colors">Raw Spreads</Link></li>
              <li><Link to="/partners" className="hover:text-emerald-400 transition-colors">IB Partner Program</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-200 uppercase tracking-wider text-[11px] mb-4">Company & Legal</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="hover:text-emerald-400 transition-colors">About NovaVest</Link></li>
              <li><Link to="/infrastructure" className="hover:text-emerald-400 transition-colors">Infrastructure & Speeds</Link></li>
              <li><Link to="/security" className="hover:text-emerald-400 transition-colors">Funds Protection</Link></li>
              <li><Link to="/contact" className="hover:text-emerald-400 transition-colors">Contact Support</Link></li>
              <li><Link to="/terms" className="hover:text-emerald-400 transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-emerald-400 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/risk-disclosure" className="hover:text-emerald-400 transition-colors">Risk Disclosure</Link></li>
              <li><Link to="/aml-policy" className="hover:text-emerald-400 transition-colors">AML & KYC Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* Regulatory Disclaimer */}
        <div className="mt-12 pt-8 border-t border-slate-800/60 text-[11px] text-slate-500 space-y-3 leading-relaxed">
          <p>
            <b>High Risk Investment Notice:</b> Trading Contracts for Difference (CFDs), Foreign Exchange (Forex), and Cryptocurrencies on margin carries a high level of risk and may not be suitable for all investors. The high degree of leverage can work against you as well as for you. Before deciding to trade, you should carefully consider your investment objectives, level of experience, and risk appetite.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 text-slate-400 text-xs">
            <div>© 2026 NovaVest Safe Capital Ltd. All rights reserved.</div>
            <div className="flex items-center gap-4">
              <Link to="/terms" className="hover:text-white">Terms</Link>
              <Link to="/privacy" className="hover:text-white">Privacy</Link>
              <Link to="/cookies" className="hover:text-white">Cookies</Link>
              <Link to="/aml-policy" className="hover:text-white">AML</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
