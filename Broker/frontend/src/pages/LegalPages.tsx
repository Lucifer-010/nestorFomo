import React, { useState } from 'react';

export const LegalPages: React.FC<{ initialTab?: string }> = ({ initialTab = 'terms' }) => {
  const [tab, setTab] = useState(initialTab);

  const tabs = [
    { id: 'terms', label: 'Terms of Service' },
    { id: 'privacy', label: 'Privacy Policy' },
    { id: 'risk', label: 'Risk Disclosure' },
    { id: 'cookies', label: 'Cookie Policy' },
    { id: 'aml', label: 'Anti-Money Laundering (AML)' },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-extrabold text-white">Legal & Compliance Documentation</h1>
        <p className="text-xs text-slate-400 mt-1">Review our regulatory compliance terms, policies, and risk warnings.</p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-800 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              tab === t.id
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-800 bg-dark-900 p-8 text-xs text-slate-300 leading-relaxed space-y-6">
        {tab === 'terms' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">1. Terms of Service</h2>
            <p>
              By opening an account and using the services provided by NovaVest Safe Capital Ltd, you acknowledge and agree to abide by all the operating rules, margin requirements, and risk disclosures set forth herein.
            </p>
            <h3 className="text-sm font-semibold text-slate-200">Execution of Orders</h3>
            <p>
              All customer trade instructions submitted via the WebTrader platform or API are processed through Straight Through Processing (STP) liquidity aggregation protocols. While we endeavor to provide optimal execution, market volatility may result in price slippage during macro economic releases.
            </p>
            <h3 className="text-sm font-semibold text-slate-200">Account Safety & Verification</h3>
            <p>
              Users are required to maintain strict confidentiality of their credentials and two-factor authentication secrets. NovaVest Safe Capital reserves the right to request proof of identification and source of funds in compliance with international regulatory bodies.
            </p>
          </div>
        )}

        {tab === 'privacy' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Privacy Policy</h2>
            <p>
              NovaVest Safe Capital respects your privacy and is committed to protecting your personal data in accordance with the UK General Data Protection Regulation (UK GDPR) and international data privacy standards.
            </p>
            <p>
              We collect identification details, contact numbers, email addresses, and transaction history solely for account operation, fraud prevention, and regulatory reporting requirements.
            </p>
          </div>
        )}

        {tab === 'risk' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-rose-400">Risk Disclosure Statement</h2>
            <p>
              <b>Warning:</b> Leveraged foreign exchange and derivative trading involves substantial risk of loss and is not suitable for every investor. The valuation of currency pairs, digital assets, and commodities can fluctuate significantly.
            </p>
            <p>
              Past performance, trading bot results, or copy trader track records do not guarantee future returns. You should never invest funds that you cannot afford to lose.
            </p>
          </div>
        )}

        {tab === 'cookies' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Cookie Policy</h2>
            <p>
              We use functional and analytical cookies to safeguard sessions, preserve user theme preferences, and protect against cross-site request forgery attacks.
            </p>
          </div>
        )}

        {tab === 'aml' && (
          <div className="space-y-4">
            <h2 className="text-base font-bold text-white">Anti-Money Laundering (AML) & Know Your Customer (KYC)</h2>
            <p>
              NovaVest adheres to international financial action task force (FATF) recommendations. We implement automated screening against global sanctions lists, PEP databases, and suspicious transaction indicators.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
