import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Wallet, CheckCircle2, AlertCircle, Globe, Sparkles, Search } from 'lucide-react';
import { SpringSheet } from './SpringSheet';
import { useFomoStore } from '../../context/FomoStoreContext';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

const LOGO_TOKEN = 'pk_YyrD1taGSRm1CfFTQh3K-w';

const WALLET_PROVIDERS = [
  { name: 'MetaMask', domain: 'metamask.io', defaultNet: 'Ethereum', fallbackBg: 'from-orange-500 to-amber-600' },
  { name: 'Phantom', domain: 'phantom.app', defaultNet: 'Solana', fallbackBg: 'from-purple-500 to-indigo-600' },
  { name: 'Trust Wallet', domain: 'trustwallet.com', defaultNet: 'BNB Chain', fallbackBg: 'from-blue-500 to-cyan-500' },
  { name: 'Coinbase Wallet', domain: 'coinbase.com', defaultNet: 'Base', fallbackBg: 'from-blue-600 to-indigo-700' },
  { name: 'Ledger', domain: 'ledger.com', defaultNet: 'Ethereum', fallbackBg: 'from-zinc-600 to-zinc-800' },
  { name: 'WalletConnect', domain: 'walletconnect.com', defaultNet: 'Ethereum', fallbackBg: 'from-sky-500 to-blue-600' },
  { name: 'Binance', domain: 'binance.com', defaultNet: 'BNB Chain', fallbackBg: 'from-amber-500 to-yellow-600' },
  { name: 'Exodus', domain: 'exodus.com', defaultNet: 'Ethereum', fallbackBg: 'from-indigo-500 to-purple-600' },
  { name: 'SafePal', domain: 'safepal.com', defaultNet: 'BNB Chain', fallbackBg: 'from-blue-500 to-indigo-600' },
  { name: 'Xaman', domain: 'xaman.app', defaultNet: 'Ethereum', fallbackBg: 'from-sky-600 to-blue-700' },
  { name: 'Tangem', domain: 'tangem.com', defaultNet: 'Ethereum', fallbackBg: 'from-zinc-700 to-zinc-900' },
  { name: 'Arculus', domain: 'getarculus.com', defaultNet: 'Ethereum', fallbackBg: 'from-slate-600 to-slate-800' },
  { name: 'Trezor', domain: 'trezor.io', defaultNet: 'Bitcoin', fallbackBg: 'from-emerald-600 to-green-700' },
  { name: 'Atomic', domain: 'atomicwallet.io', defaultNet: 'Ethereum', fallbackBg: 'from-cyan-500 to-blue-600' },
  { name: 'Rainbow', domain: 'rainbow.me', defaultNet: 'Ethereum', fallbackBg: 'from-pink-500 to-violet-600' },
  { name: 'Kraken', domain: 'kraken.com', defaultNet: 'Ethereum', fallbackBg: 'from-violet-600 to-indigo-700' },
  { name: 'BitPay', domain: 'bitpay.com', defaultNet: 'Bitcoin', fallbackBg: 'from-blue-700 to-indigo-800' },
  { name: 'Uniswap', domain: 'uniswap.org', defaultNet: 'Ethereum', fallbackBg: 'from-pink-500 to-rose-600' },
  { name: 'Argent', domain: 'argent.xyz', defaultNet: 'Ethereum', fallbackBg: 'from-orange-500 to-red-500' },
  { name: 'imToken', domain: 'token.im', defaultNet: 'Ethereum', fallbackBg: 'from-sky-500 to-cyan-600' },
  { name: 'ZelCore', domain: 'zelcore.io', defaultNet: 'Ethereum', fallbackBg: 'from-indigo-600 to-blue-700' },
  { name: "D'Cent", domain: 'dcentwallet.com', defaultNet: 'Ethereum', fallbackBg: 'from-teal-500 to-emerald-600' },
  { name: 'Math', domain: 'mathwallet.org', defaultNet: 'Ethereum', fallbackBg: 'from-zinc-600 to-slate-700' },
  { name: 'BitPie', domain: 'bitpie.com', defaultNet: 'Bitcoin', fallbackBg: 'from-blue-500 to-sky-600' },
  { name: 'Robinhood', domain: 'robinhood.com', defaultNet: 'Ethereum', fallbackBg: 'from-emerald-500 to-green-600' },
  { name: '1inch', domain: '1inch.io', defaultNet: 'Ethereum', fallbackBg: 'from-red-500 to-rose-700' },
  { name: 'SaitaPro', domain: 'saitamatoken.com', defaultNet: 'Ethereum', fallbackBg: 'from-purple-600 to-fuchsia-700' },
  { name: 'Bitfrost', domain: 'bifrostwallet.com', defaultNet: 'Ethereum', fallbackBg: 'from-cyan-500 to-indigo-600' },
  { name: 'Ballet', domain: 'ballet.com', defaultNet: 'Bitcoin', fallbackBg: 'from-amber-600 to-orange-700' },
  { name: 'Polygon', domain: 'polygon.technology', defaultNet: 'Ethereum', fallbackBg: 'from-purple-600 to-violet-700' },
  { name: 'Nexo', domain: 'nexo.com', defaultNet: 'Ethereum', fallbackBg: 'from-blue-500 to-indigo-700' },
  { name: 'BitKeep', domain: 'bitget.com', defaultNet: 'Ethereum', fallbackBg: 'from-violet-500 to-purple-700' },
  { name: 'Tokenary', domain: 'tokenary.io', defaultNet: 'Ethereum', fallbackBg: 'from-sky-500 to-indigo-600' },
  { name: 'Infinito', domain: 'infinitowallet.io', defaultNet: 'Ethereum', fallbackBg: 'from-cyan-600 to-blue-700' },
  { name: 'Ownbit', domain: 'ownbit.io', defaultNet: 'Bitcoin', fallbackBg: 'from-emerald-600 to-teal-700' },
  { name: 'EasyPocket', domain: 'easypocket.app', defaultNet: 'Ethereum', fallbackBg: 'from-blue-500 to-cyan-600' },
  { name: 'Bridge', domain: 'bridgewallet.org', defaultNet: 'Ethereum', fallbackBg: 'from-indigo-500 to-sky-600' },
  { name: 'ViaWallet', domain: 'viawallet.com', defaultNet: 'Ethereum', fallbackBg: 'from-teal-500 to-cyan-600' },
  { name: 'Talken', domain: 'talken.io', defaultNet: 'Ethereum', fallbackBg: 'from-rose-500 to-pink-600' },
  { name: 'KEYRING', domain: 'keyring.app', defaultNet: 'Ethereum', fallbackBg: 'from-slate-600 to-zinc-800' },
  { name: 'Nash', domain: 'nash.io', defaultNet: 'Ethereum', fallbackBg: 'from-blue-600 to-violet-700' },
  { name: 'CoolWallet', domain: 'coolwallet.io', defaultNet: 'Ethereum', fallbackBg: 'from-cyan-500 to-blue-700' },
  { name: 'Other', domain: 'walletconnect.com', defaultNet: 'Ethereum', fallbackBg: 'from-zinc-600 to-zinc-700' },
] as const;

const NETWORKS = ['Ethereum', 'Solana', 'BNB Chain', 'Base', 'Bitcoin'] as const;

export const WalletConnectModal: React.FC = () => {
  const {
    walletModalOpen,
    setWalletModalOpen,
    walletConnection,
    submitWalletConnection,
  } = useFomoStore();

  const [provider, setProvider] = useState<string>(walletConnection?.provider || 'MetaMask');
  const [providerSearch, setProviderSearch] = useState<string>('');
  const [network, setNetwork] = useState<string>(walletConnection?.network || 'Ethereum');
  const [publicAddress, setPublicAddress] = useState<string>(walletConnection?.publicAddress || '');
  const [signatureProof, setSignatureProof] = useState<string>('');
  const [connectingExt, setConnectingExt] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const filteredProviders = useMemo(() => {
    const q = providerSearch.trim().toLowerCase();
    if (!q) return WALLET_PROVIDERS;
    return WALLET_PROVIDERS.filter((wp) => wp.name.toLowerCase().includes(q));
  }, [providerSearch]);

  const handleBrowserWalletConnect = async () => {
    triggerHaptic(8);
    setError('');
    setConnectingExt(true);
    try {
      const w = window as any;
      if (network === 'Solana' && w.solana?.isPhantom) {
        const resp = await w.solana.connect();
        const pubkey = resp?.publicKey?.toString?.();
        if (pubkey) {
          setPublicAddress(pubkey);
          setProvider('Phantom');
          return;
        }
      }
      if (network !== 'Solana' && network !== 'Bitcoin' && w.ethereum) {
        const accounts: string[] = await w.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts && accounts[0]) {
          setPublicAddress(accounts[0]);
          try {
            const msg = `Fomo Wallet Verification · ${accounts[0]} · ${new Date().toISOString().slice(0, 10)}`;
            const sig = await w.ethereum.request({
              method: 'personal_sign',
              params: [msg, accounts[0]],
            });
            if (sig) setSignatureProof(String(sig).slice(0, 160));
          } catch {
            // Signature optional if user declines prompt
          }
          return;
        }
      }
      setError(`No browser extension detected for ${network}. Paste your public wallet address below.`);
    } catch (err: any) {
      setError(err?.message || 'Wallet extension connection cancelled.');
    } finally {
      setConnectingExt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = publicAddress.trim();
    if (!trimmed) {
      setError('Please enter or connect your public wallet address.');
      return;
    }
    if (trimmed.split(/\s+/).length >= 6) {
      setError('Never enter a recovery phrase. Only submit your public wallet address.');
      return;
    }

    setSubmitting(true);
    const res = await submitWalletConnection({
      provider,
      network,
      publicAddress: trimmed,
      signatureProof: signatureProof || undefined,
    });
    setSubmitting(false);
    if (res.ok) {
      setWalletModalOpen(false);
    } else {
      setError(res.error || 'Could not validate public wallet address.');
    }
  };

  return (
    <SpringSheet
      open={walletModalOpen}
      onClose={() => setWalletModalOpen(false)}
      title="Connect & Verify Wallet"
      maxWidthClass="md:max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Non-custodial Safety Notice */}
        <div className="rounded-2xl bg-[#131124] border border-[#4F6BFF]/30 p-3.5 flex items-start gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-[#00D26A] shrink-0 mt-0.5" />
          <div className="text-[#C6C5DA] leading-relaxed">
            Connect your active wallet to unlock cashouts.{' '}
            <strong className="text-white">
              Never share private keys or recovery phrases
            </strong>{' '}
            — only your public wallet address is required.
          </div>
        </div>

        {walletConnection?.status === 'approved' && (
          <div className="rounded-xl bg-[#00D26A]/15 border border-[#00D26A]/35 px-3.5 py-2.5 flex items-center gap-2 text-xs font-bold text-[#00D26A]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Verified: {walletConnection.provider} ({walletConnection.network}) · Cashouts unlocked
            </span>
          </div>
        )}

        {/* Wallet Provider Grid with Logos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-[#8A899E]">Select Wallet Provider</label>
            <span className="text-[11px] text-[#6B6A7E]">{filteredProviders.length} providers</span>
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B6A7E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={providerSearch}
              onChange={(e) => setProviderSearch(e.target.value)}
              placeholder="Search wallet provider..."
              className="w-full rounded-xl bg-[#0B0916] border border-white/[0.08] pl-8 pr-3 py-2 text-xs text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
            {filteredProviders.map((wp) => {
              const active = provider === wp.name;
              return (
                <motion.button
                  key={wp.name}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    triggerHaptic(5);
                    setProvider(wp.name);
                    setNetwork(wp.defaultNet);
                    setError('');
                  }}
                  className={`flex items-center gap-2.5 rounded-xl p-2.5 border text-left transition-all ${
                    active
                      ? 'bg-[#191632] border-[#4F6BFF] text-white shadow-fomo-blue'
                      : 'bg-[#0E0C1A] border-white/[0.07] text-[#C6C5DA] hover:border-white/15'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg bg-gradient-to-br ${wp.fallbackBg} flex items-center justify-center overflow-hidden shrink-0 relative`}
                  >
                    <span className="text-[11px] font-extrabold text-white/90">
                      {wp.name.charAt(0).toUpperCase()}
                    </span>
                    <img
                      src={`https://img.logo.dev/${wp.domain}?token=${LOGO_TOKEN}`}
                      alt={wp.name}
                      className="w-full h-full object-cover absolute inset-0"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold truncate">{wp.name}</span>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Network Selector */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#8A899E] flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-[#6D85FF]" />
            <span>Select Blockchain Network</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {NETWORKS.map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => {
                  triggerHaptic(5);
                  setNetwork(net);
                  setError('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                  network === net
                    ? 'bg-[#4F6BFF] border-[#4F6BFF] text-white'
                    : 'bg-[#0E0C1A] border-white/[0.08] text-[#8A899E] hover:text-white'
                }`}
              >
                {net}
              </button>
            ))}
          </div>
        </div>

        {/* One-Click Browser Wallet Extension Connect */}
        <button
          type="button"
          disabled={connectingExt}
          onClick={handleBrowserWalletConnect}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#161428] hover:bg-[#1E1B36] border border-white/[0.1] py-2.5 text-xs font-bold text-[#93A5FF]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {connectingExt ? 'Connecting extension...' : `Auto-Connect ${provider} (${network})`}
          </span>
        </button>

        {/* Public Wallet Address Input */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[#8A899E]">
            Public Wallet Address ({network})
          </label>
          <div className="relative">
            <Wallet className="w-4 h-4 text-[#6B6A7E] absolute left-3.5 top-3.5" />
            <textarea
              required
              rows={3}
              value={publicAddress}
              onChange={(e) => {
                setPublicAddress(e.target.value);
                setError('');
              }}
              placeholder={
                network === 'Solana'
                  ? 'e.g. 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU'
                  : network === 'Bitcoin'
                  ? 'e.g. bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh'
                  : 'e.g. 0x71C7656EC7ab88b098defB751B7401B5f6d8976F'
              }
              className="w-full rounded-xl bg-[#0B0916] border border-white/[0.09] pl-10 pr-4 py-3 text-xs font-mono text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF] resize-none"
            />
          </div>
          <p className="text-[11px] text-[#8A899E] leading-relaxed">
            abandon ability able about above absent absorb abstract absurd abuse access accident
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-[#FF4D2E]/12 border border-[#FF4D2E]/30 px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-[#FF6B52]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <motion.button
          whileTap={{ scale: 0.97 }}
          transition={SPRING_SNAPPY}
          disabled={submitting || !publicAddress.trim()}
          type="submit"
          className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-extrabold text-white shadow-fomo-blue"
        >
          {submitting ? 'Submitting for Validation...' : 'Connect & Validate Wallet'}
        </motion.button>
      </form>
    </SpringSheet>
  );
};
