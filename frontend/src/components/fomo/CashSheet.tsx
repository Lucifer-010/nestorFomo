import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeftRight,
  Plus,
  ArrowUp,
  History,
  ChevronLeft,
  CreditCard,
  Wallet,
  Building2,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Copy,
  FileText,
} from 'lucide-react';
import { SpringSheet } from './SpringSheet';
import { CashoutPolicyModal } from './CashoutPolicyModal';
import { CashoutRecord, useFomoStore } from '../../context/FomoStoreContext';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

type CashMode = 'overview' | 'deposit' | 'cashout' | 'receipt' | 'transfer' | 'history';

const CRYPTO_NETWORKS = ['Solana (USDC/SOL)', 'Ethereum (ERC-20)', 'Base (USDC)', 'Bitcoin (BTC)'];

export const CashSheet: React.FC = () => {
  const {
    cashSheetOpen,
    setCashSheetOpen,
    totalCash,
    tokensCash,
    perpsCash,
    deposits,
    depositWallets,
    cashouts,
    transactions,
    depositFunds,
    cashoutFunds,
    transferCash,
    walletConnection,
    setWalletModalOpen,
    showToast,
  } = useFomoStore();

  const isWalletApproved = walletConnection?.status === 'approved';
  const isWalletPending = walletConnection?.status === 'pending';

  const [mode, setMode] = useState<CashMode>('overview');
  const [amountStr, setAmountStr] = useState('100');
  const [selectedWalletId, setSelectedWalletId] = useState<number | null>(null);
  const [depositRef, setDepositRef] = useState('');

  const activeWallet =
    depositWallets.find((w) => w.id === selectedWalletId) || depositWallets[0] || null;

  // Cashout flow states
  const [cashoutMethod, setCashoutMethod] = useState<'crypto' | 'bank' | 'card'>('crypto');
  const [cashoutNetwork, setCashoutNetwork] = useState(CRYPTO_NETWORKS[0]);
  const [destination, setDestination] = useState('');
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [policyModalOpen, setPolicyModalOpen] = useState(false);
  const [receipt, setReceipt] = useState<CashoutRecord | null>(null);

  const [transferDir, setTransferDir] = useState<'tokens' | 'perps'>('tokens');
  const [submitting, setSubmitting] = useState(false);

  const closeAndReset = () => {
    setCashSheetOpen(false);
    setTimeout(() => {
      setMode('overview');
      setAmountStr('100');
      setDestination('');
      setPolicyAccepted(false);
      setPolicyModalOpen(false);
      setReceipt(null);
    }, 250);
  };

  const handleDeposit = async () => {
    const val = parseFloat(amountStr);
    if (!val || val <= 0) return;
    setSubmitting(true);
    const label = activeWallet ? `${activeWallet.label} (${activeWallet.network})` : 'Crypto';
    const ok = await depositFunds(val, label, depositRef.trim() || undefined);
    setSubmitting(false);
    if (ok) {
      setDepositRef('');
      closeAndReset();
    }
  };

  const cashoutAmount = parseFloat(amountStr) || 0;
  const cashoutFee =
    cashoutMethod === 'crypto'
      ? Math.max(1, Number((cashoutAmount * 0.005).toFixed(2)))
      : cashoutMethod === 'card'
      ? Math.max(1.5, Number((cashoutAmount * 0.015).toFixed(2)))
      : 0;
  const netReceive = Math.max(0, Number((cashoutAmount - cashoutFee).toFixed(2)));

  const handleCashout = async () => {
    if (cashoutAmount < 10 || !destination.trim()) return;
    setSubmitting(true);
    const rec = await cashoutFunds({
      amountUsd: cashoutAmount,
      method: cashoutMethod,
      network:
        cashoutMethod === 'crypto'
          ? cashoutNetwork
          : cashoutMethod === 'bank'
          ? 'ACH / Wire Transfer'
          : 'Visa Direct Instant',
      destination: destination.trim(),
    });
    setSubmitting(false);
    if (rec) {
      setReceipt(rec);
      setMode('receipt');
    }
  };

  const handleTransfer = async () => {
    const val = parseFloat(amountStr);
    if (!val || val <= 0) return;
    setSubmitting(true);
    await transferCash(transferDir, val);
    setSubmitting(false);
    setMode('overview');
  };

  return (
    <>
    <SpringSheet open={cashSheetOpen} onClose={closeAndReset}>
      <AnimatePresence mode="wait">
        {/* ================= OVERVIEW ================= */}
        {mode === 'overview' && (
          <motion.div
            key="overview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={SPRING_SNAPPY}
            className="space-y-5"
          >
            <div className="text-center pt-1">
              <div className="text-xs font-medium text-[#8A899E]">Total cash</div>
              <div className="text-3xl font-extrabold tracking-tight text-white tabular-nums mt-1">
                ${totalCash.toLocaleString('en-US', { minimumFractionDigits: totalCash % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}
              </div>
            </div>

            <div className="rounded-2xl bg-[#121020] border border-white/[0.07] p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#8A899E] font-medium">Tokens cash</span>
                <span className="font-bold text-white tabular-nums">
                  ${tokensCash.toLocaleString('en-US', { minimumFractionDigits: tokensCash % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#8A899E] font-medium">Perps cash</span>
                <span className="font-bold text-white tabular-nums">
                  ${perpsCash.toLocaleString('en-US', { minimumFractionDigits: perpsCash % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => {
                  triggerHaptic(8);
                  setMode('transfer');
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1D1B30] hover:bg-[#25223D] py-2.5 text-sm font-bold text-white transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Transfer cash
              </motion.button>
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                triggerHaptic(8);
                setMode('deposit');
              }}
              className="w-full flex items-center justify-between rounded-2xl bg-[#121020] hover:bg-[#171529] border border-white/[0.06] p-4 text-left transition-colors"
            >
              <div>
                <div className="text-base font-bold text-white">Deposit</div>
                <div className="text-xs text-[#8A899E] mt-0.5">
                  Crypto, Apple Pay, Debit card, or bank account
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-white text-[#06040F] flex items-center justify-center shrink-0">
                <Plus className="w-4 h-4 stroke-[2.8]" />
              </div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                triggerHaptic(8);
                setAmountStr(totalCash > 0 ? String(Math.min(100, totalCash)) : '50');
                setMode('cashout');
                if (!policyAccepted) {
                  setPolicyModalOpen(true);
                }
              }}
              className="w-full flex items-center justify-between rounded-2xl bg-[#121020] hover:bg-[#171529] border border-white/[0.06] p-4 text-left transition-colors"
            >
              <div>
                <div className="text-base font-bold text-white">Cashout / Withdraw</div>
                <div className="text-xs text-[#8A899E] mt-0.5">
                  Crypto wallet, bank account, or instant debit card
                </div>
              </div>
              <div className="w-8 h-8 rounded-full bg-white text-[#06040F] flex items-center justify-center shrink-0">
                <ArrowUp className="w-4 h-4 stroke-[2.8]" />
              </div>
            </motion.button>

            <button
              onClick={() => setMode('history')}
              className="w-full flex items-center justify-center gap-2 py-2 text-sm font-bold text-[#4F6BFF] hover:text-[#6D85FF] transition-colors"
            >
              <History className="w-4 h-4" />
              View transfer & cashout history ({cashouts.length + transactions.length})
            </button>
          </motion.div>
        )}

        {/* ================= DEPOSIT (GENERAL & CUSTOM USER WALLETS · PENDING BY DEFAULT) ================= */}
        {mode === 'deposit' && (
          <motion.div
            key="deposit"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={SPRING_SNAPPY}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <button
                onClick={() => setMode('overview')}
                className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-white">Deposit Funds</h3>
              <div className="w-9" />
            </div>

            {/* Deposit Wallet Selector (Custom User Wallets + General Wallets) */}
            {depositWallets.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#8A899E]">
                  Select Deposit Wallet
                </div>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {depositWallets.map((w) => {
                    const active = activeWallet?.id === w.id;
                    return (
                      <button
                        key={w.id}
                        onClick={() => setSelectedWalletId(w.id)}
                        className={`shrink-0 rounded-xl px-3 py-2 text-xs font-bold border transition-all flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#4F6BFF]/20 border-[#4F6BFF] text-white'
                            : 'bg-[#121020] border-white/[0.06] text-[#8A899E]'
                        }`}
                      >
                        <span>{w.assetSymbol}</span>
                        <span className="text-[10px] opacity-75">{w.network}</span>
                        {w.isCustom && (
                          <span className="rounded bg-[#00D26A]/20 text-[#00D26A] px-1 text-[9px]">
                            Personal
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeWallet && (
                  <div className="rounded-2xl bg-[#121020] border border-white/[0.08] p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-white">{activeWallet.label}</span>
                      <span className="text-[11px] text-[#8A899E]">Min ${activeWallet.minDeposit}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-[#090714] border border-white/[0.06] px-3 py-2">
                      <span className="text-xs font-mono text-white/90 truncate">
                        {activeWallet.address}
                      </span>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => {
                          navigator.clipboard?.writeText(activeWallet.address).catch(() => {});
                          showToast('Deposit address copied');
                        }}
                        className="shrink-0 flex items-center gap-1 rounded-lg bg-[#4F6BFF]/20 text-[#6D85FF] px-2.5 py-1 text-[11px] font-bold"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </motion.button>
                    </div>
                    {activeWallet.memoTag && (
                      <div className="text-[11px] text-amber-300 font-mono">
                        Memo / Tag: {activeWallet.memoTag}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Amount & TX Reference */}
            <div className="rounded-2xl bg-[#121020] border border-white/[0.07] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#8A899E]">Deposit Amount (USD)</span>
                <div className="flex gap-1.5">
                  {['50', '100', '500', '1500'].map((preset) => (
                    <button
                      key={preset}
                      onClick={() => setAmountStr(preset)}
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        amountStr === preset ? 'bg-white text-[#06040F]' : 'bg-[#1D1B30] text-white'
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-[#6B6A7E]">$</span>
                <input
                  type="number"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="flex-1 bg-transparent text-2xl font-extrabold text-white outline-none tabular-nums"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#8A899E]">
                Transaction Hash / Reference (Optional)
              </label>
              <input
                type="text"
                value={depositRef}
                onChange={(e) => setDepositRef(e.target.value)}
                placeholder="Paste TX hash after sending..."
                className="mt-1 w-full rounded-xl bg-[#121020] border border-white/[0.08] px-3.5 py-2.5 text-xs font-mono text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={submitting || !parseFloat(amountStr)}
              onClick={handleDeposit}
              className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-bold text-white shadow-fomo-blue transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting ? 'Submitting...' : `Submit Deposit · $${Number(amountStr || 0).toLocaleString()}`}
            </motion.button>
          </motion.div>
        )}

        {/* ================= FULL CASHOUT FLOW ================= */}
        {mode === 'cashout' && (
          <motion.div
            key="cashout"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={SPRING_SNAPPY}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <button
                onClick={() => setMode('overview')}
                className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-white">Cashout Funds</h3>
              <div className="w-9" />
            </div>

            {/* Payout Method Tabs */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'crypto', label: 'Crypto', icon: Wallet },
                  { id: 'bank', label: 'Bank', icon: Building2 },
                  { id: 'card', label: 'Instant Card', icon: CreditCard },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = cashoutMethod === m.id;
                return (
                  <motion.button
                    key={m.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setCashoutMethod(m.id)}
                    className={`flex flex-col items-center gap-1 rounded-xl py-2.5 px-2 text-xs font-bold border transition-all ${
                      active
                        ? 'bg-[#4F6BFF]/15 border-[#4F6BFF] text-white'
                        : 'bg-[#121020] border-white/[0.06] text-[#8A899E]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{m.label}</span>
                  </motion.button>
                );
              })}
            </div>

            {/* Crypto Network Picker */}
            {cashoutMethod === 'crypto' && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                {CRYPTO_NETWORKS.map((net) => (
                  <button
                    key={net}
                    onClick={() => setCashoutNetwork(net)}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-[11px] font-bold border transition-colors ${
                      cashoutNetwork === net
                        ? 'bg-white text-[#06040F] border-white'
                        : 'bg-[#121020] text-[#8A899E] border-white/[0.06]'
                    }`}
                  >
                    {net}
                  </button>
                ))}
              </div>
            )}

            {/* Amount Input + MAX */}
            <div className="rounded-2xl bg-[#121020] border border-white/[0.07] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#8A899E]">Cashout Amount (min $10)</span>
                <button
                  onClick={() => setAmountStr(String(totalCash))}
                  className="font-bold text-[#4F6BFF] hover:underline tabular-nums"
                >
                  MAX: ${totalCash.toLocaleString()}
                </button>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-extrabold text-[#6B6A7E]">$</span>
                <input
                  type="number"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="flex-1 bg-transparent text-2xl font-extrabold text-white outline-none tabular-nums"
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Destination Input */}
            <div>
              <label className="text-xs font-semibold text-[#8A899E]">
                {cashoutMethod === 'crypto'
                  ? 'Destination Wallet Address'
                  : cashoutMethod === 'bank'
                  ? 'Bank Account / IBAN & Routing'
                  : 'Debit Card Number (Last 4 or Visa/MC)'}
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={
                  cashoutMethod === 'crypto'
                    ? 'e.g. 7xKX...9pQz or 0x71C...'
                    : cashoutMethod === 'bank'
                    ? 'e.g. US89 1234 5678 9012'
                    : 'e.g. Visa ending 4242'
                }
                className="mt-1 w-full rounded-xl bg-[#121020] border border-white/[0.08] px-4 py-3 text-sm text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>

            {/* Transparent Fee & Net Payout Summary */}
            <div className="rounded-2xl bg-[#0F0D1B] border border-white/[0.06] p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Processing / Network Fee</span>
                <span className="font-bold text-white tabular-nums">
                  {cashoutFee === 0 ? 'FREE ($0.00)' : `$${cashoutFee.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Estimated Arrival</span>
                <span className="font-bold text-[#00D26A]">
                  {cashoutMethod === 'bank' ? '1–2 Business Days' : 'Instant (~2 min)'}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/[0.06] text-sm">
                <span className="font-bold text-white">You Receive</span>
                <span className="font-extrabold text-[#00D26A] tabular-nums">
                  ${netReceive.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Wallet Security Verification & 15% Refundable Security Stake Notice */}
            <div className="rounded-2xl bg-[#131124] border border-[#4F6BFF]/30 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <ShieldCheck className="w-4 h-4 text-[#6D85FF]" />
                  <span>15% Refundable Security Stake</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(5);
                    setPolicyModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6D85FF] hover:underline"
                >
                  <FileText className="w-3 h-3" />
                  Read Full Policy
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                <div className="rounded-xl bg-[#0A0815] border border-white/[0.06] py-2 px-1.5">
                  <div className="text-[#8A899E]">Review Period</div>
                  <div className="font-extrabold text-white mt-0.5">3 Hours</div>
                </div>
                <div className="rounded-xl bg-[#0A0815] border border-white/[0.06] py-2 px-1.5">
                  <div className="text-[#8A899E]">15% Stake</div>
                  <div className="font-extrabold text-[#6D85FF] tabular-nums mt-0.5">
                    ${(cashoutAmount * 0.15).toFixed(2)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0A0815] border border-white/[0.06] py-2 px-1.5">
                  <div className="text-[#8A899E]">Stake Refund</div>
                  <div className="font-extrabold text-[#00D26A] mt-0.5">Refundable</div>
                </div>
              </div>

              <p className="text-[11px] text-[#9B9AB0] leading-relaxed">
                Provides a 3-hour review window to report unauthorized activity. Never share your
                wallet recovery phrase or private keys.
              </p>

              <label className="flex items-start gap-2 pt-0.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={policyAccepted}
                  onChange={(e) => setPolicyAccepted(e.target.checked)}
                  className="mt-0.5 rounded border-white/20 bg-[#0A0815] text-[#4F6BFF] focus:ring-[#4F6BFF]"
                />
                <span className="text-[11px] text-white/85 leading-snug">
                  I have reviewed and agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setPolicyModalOpen(true)}
                    className="text-[#6D85FF] font-bold underline"
                  >
                    Wallet Security Stake &amp; Cashout Policy
                  </button>
                  .
                </span>
              </label>
            </div>

            {/* Wallet Verification Gate Banner (required before cashout) */}
            {!isWalletApproved && (
              <div
                className={`rounded-2xl border p-3.5 space-y-2.5 text-xs ${
                  isWalletPending
                    ? 'bg-amber-400/10 border-amber-400/30'
                    : 'bg-[#161328] border-[#4F6BFF]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-extrabold flex items-center gap-1.5 ${
                      isWalletPending ? 'text-amber-300' : 'text-white'
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                    {isWalletPending
                      ? 'Validating Connected Wallet'
                      : 'Wallet Connection Required'}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isWalletPending
                        ? 'bg-amber-400/20 text-amber-200'
                        : 'bg-[#FF4D2E]/20 text-[#FF6B52]'
                    }`}
                  >
                    {isWalletPending ? 'Pending' : 'Required'}
                  </span>
                </div>
                <p className="text-[11px] text-[#C6C5DA] leading-relaxed">
                  {isWalletPending
                    ? `Your ${walletConnection?.provider} (${walletConnection?.network}) wallet is currently being validated. Cashouts unlock once approved.`
                    : 'Only users with a verified connected wallet can place cashout requests.'}
                </p>
                {!isWalletPending && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(8);
                      setCashSheetOpen(false);
                      setTimeout(() => setWalletModalOpen(true), 180);
                    }}
                    className="w-full rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-2 text-xs font-extrabold text-white shadow-fomo-blue"
                  >
                    Connect Wallet Now
                  </button>
                )}
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={
                submitting ||
                !isWalletApproved ||
                !policyAccepted ||
                cashoutAmount < 10 ||
                cashoutAmount > totalCash ||
                destination.trim().length < 4
              }
              onClick={handleCashout}
              className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-bold text-white shadow-fomo-blue transition-colors"
            >
              {!isWalletApproved
                ? isWalletPending
                  ? 'Awaiting Wallet Validation...'
                  : 'Connect Wallet to Enable Cashout'
                : submitting
                ? 'Submitting Cashout...'
                : `Confirm Cashout · $${netReceive.toFixed(2)}`}
            </motion.button>
          </motion.div>
        )}

        {/* ================= CASHOUT RECEIPT ================= */}
        {mode === 'receipt' && receipt && (
          <motion.div
            key="receipt"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={SPRING_SNAPPY}
            className="space-y-5 text-center py-2"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-[#00D26A]/15 border border-[#00D26A]/40 flex items-center justify-center">
              <ShieldCheck className="w-8 h-8 text-[#00D26A]" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-white">Cashout Processing</h3>
              <p className="text-xs text-[#8A899E] mt-1">
                Reference <span className="font-mono text-white font-bold">{receipt.reference}</span>
              </p>
            </div>
            <div className="rounded-2xl bg-[#121020] border border-white/[0.07] p-4 space-y-2.5 text-xs text-left">
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Net Payout</span>
                <span className="font-extrabold text-[#00D26A] tabular-nums">${receipt.netAmountUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Fee</span>
                <span className="font-bold text-white tabular-nums">${receipt.feeUsd.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Method / Network</span>
                <span className="font-bold text-white">{receipt.network}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Destination</span>
                <span className="font-mono text-white truncate max-w-[180px]">{receipt.destination}</span>
              </div>
            </div>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={closeAndReset}
              className="w-full rounded-2xl bg-[#4F6BFF] py-3.5 text-sm font-bold text-white shadow-fomo-blue"
            >
              Done
            </motion.button>
          </motion.div>
        )}

        {/* ================= TRANSFER ================= */}
        {mode === 'transfer' && (
          <motion.div
            key="transfer"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={SPRING_SNAPPY}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <button
                onClick={() => setMode('overview')}
                className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-white">Transfer Cash</h3>
              <div className="w-9" />
            </div>

            <div className="rounded-2xl bg-[#121020] border border-white/[0.06] p-4 flex items-center justify-between">
              <div>
                <div className="text-[11px] text-[#8A899E]">From</div>
                <div className="text-sm font-bold text-white">
                  {transferDir === 'tokens' ? `Tokens ($${tokensCash.toFixed(2)})` : `Perps ($${perpsCash.toFixed(2)})`}
                </div>
              </div>
              <motion.button
                whileTap={{ rotate: 180, scale: 0.9 }}
                onClick={() => setTransferDir((d) => (d === 'tokens' ? 'perps' : 'tokens'))}
                className="p-2.5 rounded-full bg-[#1D1B30] text-[#4F6BFF]"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </motion.button>
              <div className="text-right">
                <div className="text-[11px] text-[#8A899E]">To</div>
                <div className="text-sm font-bold text-white">
                  {transferDir === 'tokens' ? 'Perps cash' : 'Tokens cash'}
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#8A899E]">Amount (USD)</label>
              <input
                type="number"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[#121020] border border-white/[0.08] px-4 py-3 text-lg font-bold text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              onClick={handleTransfer}
              className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-sm font-bold text-white shadow-fomo-blue"
            >
              {submitting ? 'Transferring...' : 'Confirm Transfer'}
            </motion.button>
          </motion.div>
        )}

        {/* ================= TRANSFER & CASHOUT HISTORY ================= */}
        {mode === 'history' && (
          <motion.div
            key="history"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={SPRING_SNAPPY}
            className="space-y-4"
          >
            <div className="flex items-center justify-between">
              <button
                onClick={() => setMode('overview')}
                className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-white">Cashout & Transfer History</h3>
              <div className="w-9" />
            </div>

            <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
              {deposits.map((d) => (
                <div
                  key={`dep-${d.id}`}
                  className="rounded-2xl bg-[#121020] border border-white/[0.06] p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-white">Deposit · {d.method}</span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                          d.status === 'approved'
                            ? 'bg-[#00D26A]/15 text-[#00D26A]'
                            : d.status === 'rejected'
                            ? 'bg-[#FF4D2E]/15 text-[#FF4D2E]'
                            : 'bg-amber-400/15 text-amber-300'
                        }`}
                      >
                        {d.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8A899E] mt-0.5 font-mono">
                      {d.reference} · {d.createdAt}
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#00D26A] tabular-nums">
                    +${d.amountUsd.toFixed(2)}
                  </div>
                </div>
              ))}

              {cashouts.map((c) => (
                <div
                  key={`co-${c.id}`}
                  className="rounded-2xl bg-[#121020] border border-white/[0.06] p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-white">Cashout · {c.network}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-300 capitalize">
                        {c.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8A899E] mt-0.5 font-mono">
                      {c.reference} · {c.createdAt}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-[#FF4D2E]">-${c.amountUsd.toFixed(2)}</div>
                    <div className="text-[10px] text-[#8A899E]">Net ${c.netAmountUsd.toFixed(2)}</div>
                  </div>
                </div>
              ))}

              {transactions.map((tx) => (
                <div
                  key={`tx-${tx.id}`}
                  className="rounded-2xl bg-[#121020] border border-white/[0.05] p-3.5 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{tx.note || tx.kind}</div>
                    <div className="text-[11px] text-[#8A899E] flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" /> {tx.createdAt}
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      tx.amount >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                    }`}
                  >
                    {tx.amount >= 0 ? '+' : '-'}${Math.abs(tx.amount).toFixed(2)}
                  </span>
                </div>
              ))}

              {cashouts.length === 0 && transactions.length === 0 && (
                <div className="py-10 text-center text-xs text-[#8A899E]">
                  No deposits, trades, or cashouts recorded yet.
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SpringSheet>

    <CashoutPolicyModal
      open={policyModalOpen}
      withdrawalAmount={cashoutAmount}
      minReadSeconds={5}
      onClose={() => setPolicyModalOpen(false)}
      onAccept={() => {
        setPolicyAccepted(true);
        setPolicyModalOpen(false);
      }}
    />
    </>
  );
};
