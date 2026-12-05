import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Server,
  Zap,
  Globe2,
  Users,
  Building2,
  CheckCircle2,
  HelpCircle,
  Briefcase,
  Mail,
  Send,
  Phone,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../services/api';

export const AboutPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-16">
    <div className="text-center max-w-3xl mx-auto space-y-4">
      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">About NovaVest</div>
      <h1 className="text-4xl sm:text-5xl font-display font-extrabold text-white">
        Redefining Prime Brokerage for the Modern Era
      </h1>
      <p className="text-sm text-slate-400 leading-relaxed">
        Founded by veteran institutional trading executives and quantitative engineers, NovaVest Safe Capital was built with a single objective: to deliver transparent, institutional-grade execution and liquidity to global active traders.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <div className="text-emerald-400 font-bold text-lg font-display">Deep Tier-1 Liquidity</div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Aggregated feeds from top global banks and non-bank liquidity providers ensure deep market depth and competitive pricing even during major market releases.
        </p>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <div className="text-cyan-400 font-bold text-lg font-display">Ultra-Low Latency Core</div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Hardware matching co-located in London LD4 and New York NY4 guarantees order execution speeds averaging under 12 milliseconds with minimal slippage.
        </p>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <div className="text-indigo-400 font-bold text-lg font-display">Client Asset Security</div>
        <p className="text-xs text-slate-400 leading-relaxed">
          100% of retail and institutional client balances are held in segregated accounts with AA-rated banks, protected by institutional insurance covenants.
        </p>
      </div>
    </div>
  </div>
);

export const InfrastructurePage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
    <div className="text-center max-w-3xl mx-auto space-y-4">
      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Global Architecture</div>
      <h1 className="text-4xl font-display font-extrabold text-white">Low-Latency Global Financial Grid</h1>
      <p className="text-sm text-slate-400">
        Engineered with optical fiber connectivity between London LD4, New York NY4, and Tokyo TY3.
      </p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <Server className="h-8 w-8 text-emerald-400" />
        <h3 className="font-bold text-white text-base">Equinix LD4 (London)</h3>
        <p className="text-xs text-slate-400">Primary European matching engine for FX & Spot Metals.</p>
        <span className="text-[11px] font-mono text-emerald-400 font-bold">Latency: 1.2ms</span>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <Server className="h-8 w-8 text-cyan-400" />
        <h3 className="font-bold text-white text-base">Equinix NY4 (New York)</h3>
        <p className="text-xs text-slate-400">US Equities and Crypto derivative matching hubs.</p>
        <span className="text-[11px] font-mono text-cyan-400 font-bold">Latency: 2.8ms</span>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <Server className="h-8 w-8 text-indigo-400" />
        <h3 className="font-bold text-white text-base">Equinix TY3 (Tokyo)</h3>
        <p className="text-xs text-slate-400">Asia-Pacific cross-connect engine for Asian session coverage.</p>
        <span className="text-[11px] font-mono text-indigo-400 font-bold">Latency: 3.5ms</span>
      </div>
    </div>
  </div>
);

export const SecurityPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
    <div className="text-center max-w-3xl mx-auto space-y-4">
      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Enterprise Protection</div>
      <h1 className="text-4xl font-display font-extrabold text-white">Bank-Grade Capital Safeguards</h1>
      <p className="text-sm text-slate-400">Our multi-layered security infrastructure guarantees safety of deposits and data.</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <ShieldCheck className="h-7 w-7 text-emerald-400" />
        <h3 className="font-bold text-white text-base">Segregated Bank Accounts</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          Your capital is segregated in Tier-1 banks, isolated from corporate operating funds, and cannot be used for any company liabilities.
        </p>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <ShieldCheck className="h-7 w-7 text-cyan-400" />
        <h3 className="font-bold text-white text-base">Cold Storage Digital Vaults</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          98% of all digital cryptocurrency deposits are stored in multi-signature offline hardware vaults with physical air-gapped security.
        </p>
      </div>
    </div>
  </div>
);

export const PricingPage: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
    <div className="text-center max-w-3xl mx-auto space-y-4">
      <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Account Tiers</div>
      <h1 className="text-4xl font-display font-extrabold text-white">Transparent, Institutional Spreads</h1>
      <p className="text-sm text-slate-400">Choose the optimal tier tailored to your trading style and volume.</p>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-8 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Standard</span>
          <h3 className="text-2xl font-bold font-display text-white mt-1">Zero Commission</h3>
          <p className="text-xs text-slate-400 mt-2">Ideal for retail traders seeking all-inclusive pricing.</p>
        </div>
        <div className="font-mono text-xs space-y-2 border-y border-slate-800 py-4 text-slate-300">
          <div>Spreads: <b>From 0.8 pips</b></div>
          <div>Commission: <b>$0 / Lot</b></div>
          <div>Min Deposit: <b>$100</b></div>
          <div>Leverage: <b>Up to 1:500</b></div>
        </div>
        <Link to="/signup" className="block w-full text-center rounded-xl bg-slate-800 hover:bg-slate-700 py-3 text-xs font-bold text-white">
          Open Standard Account
        </Link>
      </div>

      <div className="rounded-2xl border border-emerald-500/40 bg-dark-800 p-8 space-y-6 relative shadow-2xl shadow-emerald-500/10">
        <span className="absolute -top-3 right-6 rounded-full bg-emerald-500 px-3 py-1 text-[10px] font-bold text-white uppercase tracking-wider">
          Most Popular
        </span>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Raw Spread</span>
          <h3 className="text-2xl font-bold font-display text-white mt-1">Direct ECN</h3>
          <p className="text-xs text-slate-400 mt-2">Raw interbank spreads directly from liquidity providers.</p>
        </div>
        <div className="font-mono text-xs space-y-2 border-y border-slate-800 py-4 text-slate-300">
          <div>Spreads: <b className="text-emerald-400">From 0.0 pips</b></div>
          <div>Commission: <b>$3.50 / Lot</b></div>
          <div>Min Deposit: <b>$500</b></div>
          <div>Leverage: <b>Up to 1:500</b></div>
        </div>
        <Link to="/signup" className="block w-full text-center rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400">
          Open Raw Spread Account
        </Link>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-8 space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">VIP Institutional</span>
          <h3 className="text-2xl font-bold font-display text-white mt-1">Prime Solutions</h3>
          <p className="text-xs text-slate-400 mt-2">Custom liquidity feeds, FIX API, and personal relationship manager.</p>
        </div>
        <div className="font-mono text-xs space-y-2 border-y border-slate-800 py-4 text-slate-300">
          <div>Spreads: <b>From 0.0 pips</b></div>
          <div>Commission: <b>Custom / Volume discounted</b></div>
          <div>Min Deposit: <b>$25,000</b></div>
          <div>Leverage: <b>Tailored</b></div>
        </div>
        <Link to="/contact" className="block w-full text-center rounded-xl bg-slate-800 hover:bg-slate-700 py-3 text-xs font-bold text-white">
          Contact Institutional Desk
        </Link>
      </div>
    </div>
  </div>
);

export const FaqPage: React.FC = () => {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: 'How fast are account deposits and withdrawals processed?',
      a: 'Cryptocurrency deposits (Bitcoin, Ethereum, USDT, Solana) are credited automatically after 1 network confirmation (typically 2-10 minutes). Fiat wire transfers and card deposits are processed instant to same-day.',
    },
    {
      q: 'What is the minimum deposit to start trading?',
      a: 'The minimum initial deposit starts at $50 for standard accounts, and $100 for copy trading and automated algorithmic trading plans.',
    },
    {
      q: 'How does social copy trading work?',
      a: 'You choose a verified master trader from our copy trading directory. When they execute a buy or sell order, the system mirrors the exact trade in your account proportionally. You retain full control to stop copying and withdraw funds at any time.',
    },
    {
      q: 'Are client funds segregated?',
      a: 'Yes, 100% of client funds are held in segregated bank accounts with Tier-1 international institutions, strictly separated from corporate operating accounts.',
    },
    {
      q: 'What leverage levels are available?',
      a: 'We offer flexible leverage ranging from 1:50 up to 1:500 depending on your asset class and account risk preferences.',
    },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-8">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-display font-extrabold text-white">Frequently Asked Questions</h1>
        <p className="text-xs text-slate-400">Everything you need to know about accounts, trading conditions, and withdrawals.</p>
      </div>

      <div className="space-y-3">
        {faqs.map((f, i) => (
          <div key={i} className="rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden">
            <button
              onClick={() => setOpenIdx(openIdx === i ? null : i)}
              className="w-full flex items-center justify-between p-4 text-left text-xs font-semibold text-white hover:bg-slate-800/40 transition-colors"
            >
              <span>{f.q}</span>
              <span className="text-emerald-400 text-lg font-mono">{openIdx === i ? '−' : '+'}</span>
            </button>
            {openIdx === i && (
              <div className="p-4 pt-0 text-xs text-slate-400 leading-relaxed border-t border-slate-800/40">
                {f.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    topic: 'General question',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const data = await apiRequest<{ ok: boolean; message: string }>('/api/contact/', {
        method: 'POST',
        body: JSON.stringify(formData),
      });
      if (data.ok) {
        setSuccess(true);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to submit inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">Contact Us</div>
        <h1 className="text-3xl sm:text-4xl font-display font-extrabold text-white">
          24/7 Global Support & Advisory Desk
        </h1>
        <p className="text-xs text-slate-400">
          Our specialized multi-lingual team is standing by to assist with institutional onboarding, technical queries, and account management.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-3">
            <MapPin className="h-5 w-5 text-emerald-400" />
            <h4 className="text-xs font-bold text-white uppercase">Headquarters</h4>
            <p className="text-xs text-slate-400">12 Finsbury Square, London EC2A 1AS, United Kingdom</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-3">
            <Mail className="h-5 w-5 text-cyan-400" />
            <h4 className="text-xs font-bold text-white uppercase">Client Support</h4>
            <p className="text-xs text-slate-400">support@novavestsafecapital.com</p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-dark-900 p-5 space-y-3">
            <Phone className="h-5 w-5 text-indigo-400" />
            <h4 className="text-xs font-bold text-white uppercase">Telephone</h4>
            <p className="text-xs text-slate-400">+44 20 7946 0192</p>
          </div>
        </div>

        <div className="md:col-span-2 rounded-3xl border border-slate-800 bg-dark-900 p-8 shadow-2xl">
          {success ? (
            <div className="text-center py-12 space-y-4">
              <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
              <h3 className="text-lg font-bold text-white">Inquiry Received</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Thank you for contacting NovaVest Safe Capital. One of our desk specialists will review your message and reply via email shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
                  {errorMsg}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={formData.first_name}
                    onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Last Name</label>
                  <input
                    type="text"
                    required
                    value={formData.last_name}
                    onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                    className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Inquiry Topic</label>
                <select
                  value={formData.topic}
                  onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
                  className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="General question">General question</option>
                  <option value="Account opening">Account opening & verification</option>
                  <option value="Deposits & withdrawals">Deposits & withdrawals</option>
                  <option value="Technical support">Technical & WebTrader support</option>
                  <option value="Partnerships">Institutional / IB Partnerships</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-slate-300 block mb-1">Message (at least 10 characters)</label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="How can our support desk assist you today?"
                  className="w-full rounded-xl border border-slate-800 bg-dark-850 p-3.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-500/20 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
              >
                {submitting ? 'Sending Inquiry...' : 'Submit Support Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export const EducationPage: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 space-y-10">
    <div className="text-center space-y-2">
      <h1 className="text-3xl font-display font-extrabold text-white">Trading Academy & Market Insights</h1>
      <p className="text-xs text-slate-400">Master risk management, algorithmic indicators, and macro economic trading.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <Sparkles className="h-6 w-6 text-emerald-400" />
        <h3 className="font-bold text-white text-base">Introduction to STP/ECN Trading</h3>
        <p className="text-xs text-slate-400">Understand how straight-through processing functions and why raw spreads yield better execution.</p>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-3">
        <Sparkles className="h-6 w-6 text-cyan-400" />
        <h3 className="font-bold text-white text-base">Margin & Leverage Risk Calculation</h3>
        <p className="text-xs text-slate-400">Learn to properly calculate required margin, stop out levels, and position sizing.</p>
      </div>
    </div>
  </div>
);

export const CareersPage: React.FC = () => (
  <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-8 text-center">
    <h1 className="text-3xl font-display font-extrabold text-white">Join Our Quantitative Engineering Team</h1>
    <p className="text-xs text-slate-400 max-w-md mx-auto">
      We are actively looking for talent across quantitative research, low-latency C++/Python systems, and client services.
    </p>
    <div className="rounded-2xl border border-slate-800 bg-dark-850 p-8 space-y-4">
      <h3 className="text-base font-bold text-white">Open Roles: London & Remote</h3>
      <p className="text-xs text-slate-400">Send your resume and GitHub profile to <b>careers@novavestsafecapital.com</b>.</p>
    </div>
  </div>
);

export const PartnersPage: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 sm:px-6 py-12 space-y-12">
    <div className="text-center space-y-3">
      <h1 className="text-3xl font-display font-extrabold text-white">Introducing Broker (IB) & Affiliate Partner Program</h1>
      <p className="text-xs text-slate-400 max-w-xl mx-auto">
        Earn continuous rebates and institutional revenue share by introducing active traders to NovaVest Safe Capital.
      </p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-2">
        <div className="text-2xl font-bold font-mono text-emerald-400">Up to $15</div>
        <div className="text-xs text-slate-300 font-semibold">Per Traded Lot Rebate</div>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-2">
        <div className="text-2xl font-bold font-mono text-cyan-400">Daily Payouts</div>
        <div className="text-xs text-slate-300 font-semibold">Automated Settlement</div>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-dark-850 p-6 space-y-2">
        <div className="text-2xl font-bold font-mono text-indigo-400">Live Portal</div>
        <div className="text-xs text-slate-300 font-semibold">Multi-Tier Sub-Affiliates</div>
      </div>
    </div>
  </div>
);
