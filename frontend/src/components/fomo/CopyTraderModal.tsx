import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Copy,
  CheckCircle2,
  AlertCircle,
  Wallet,
  UserPlus,
  UserMinus,
  StopCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { SpringSheet } from './SpringSheet';
import { useFomoStore } from '../../context/FomoStoreContext';
import { useAuth } from '../../context/AuthContext';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

export const CopyTraderModal: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const {
    copyTraderModalTarget: trader,
    setCopyTraderModalTarget,
    totalCash,
    followOrCopyTrader,
    setCashSheetOpen,
    showToast,
  } = useFomoStore();

  const minCopy = trader?.minCopyAmount ?? 100;
  const currentCopy = trader?.isCopying ? trader.copyAmount || 0 : 0;
  const isFollowing = !!trader?.isFollowing;
  const isCopying = !!trader?.isCopying && currentCopy > 0;

  const [amountStr, setAmountStr] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (trader) {
      const initial = currentCopy > 0 ? currentCopy : minCopy;
      setAmountStr(String(initial));
      setError(null);
      setSubmitting(false);
    }
  }, [trader, currentCopy, minCopy]);

  if (!trader) return null;

  const parsedAmount = parseFloat(amountStr) || 0;
  const deltaNeeded = Math.max(0, parsedAmount - currentCopy);
  const belowMin = parsedAmount < minCopy;
  const insufficientBalance = deltaNeeded > totalCash + 0.001;

  const presets = [
    { label: `Min ($${minCopy.toLocaleString()})`, value: minCopy },
    { label: `$${(minCopy * 2).toLocaleString()}`, value: minCopy * 2 },
    { label: `$${(minCopy * 5).toLocaleString()}`, value: minCopy * 5 },
  ];
  const maxAvailable = Math.floor(totalCash + currentCopy);
  if (maxAvailable >= minCopy && !presets.some((p) => p.value === maxAvailable)) {
    presets.push({ label: `Max ($${maxAvailable.toLocaleString()})`, value: maxAvailable });
  }

  const handleStartOrUpdateCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Sign in to copy traders');
      return;
    }
    if (belowMin) {
      setError(`Minimum copy amount for ${trader.name} is $${minCopy.toLocaleString()}.`);
      return;
    }
    if (insufficientBalance) {
      setError(`Insufficient available balance. You need $${deltaNeeded.toLocaleString('en-US', { minimumFractionDigits: 2 })} more.`);
      return;
    }
    setError(null);
    setSubmitting(true);
    const res = await followOrCopyTrader(trader.handle, {
      action: 'copy',
      copyAmount: parsedAmount,
    });
    setSubmitting(false);
    if (res.ok) {
      setCopyTraderModalTarget(null);
    } else {
      setError(res.error || 'Could not start copy trading');
    }
  };

  const handleFollowOnly = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to follow traders');
      return;
    }
    setSubmitting(true);
    const res = await followOrCopyTrader(trader.handle, { action: 'follow' });
    setSubmitting(false);
    if (res.ok) {
      setCopyTraderModalTarget(null);
    } else {
      setError(res.error || 'Could not follow trader');
    }
  };

  const handleStopCopy = async () => {
    setSubmitting(true);
    const res = await followOrCopyTrader(trader.handle, { action: 'stop_copy' });
    setSubmitting(false);
    if (res.ok) {
      setCopyTraderModalTarget(null);
    } else {
      setError(res.error || 'Could not stop copying');
    }
  };

  const handleUnfollow = async () => {
    setSubmitting(true);
    const res = await followOrCopyTrader(trader.handle, { action: 'unfollow' });
    setSubmitting(false);
    if (res.ok) {
      setCopyTraderModalTarget(null);
    } else {
      setError(res.error || 'Could not unfollow trader');
    }
  };

  return (
    <SpringSheet
      open={!!trader}
      onClose={() => setCopyTraderModalTarget(null)}
      title={isCopying ? `Manage Copy · ${trader.name}` : `Copy ${trader.name}`}
    >
      <form onSubmit={handleStartOrUpdateCopy} className="space-y-4">
        {/* Trader Summary Card */}
        <div className="rounded-2xl bg-[#110F1F] border border-white/[0.08] p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-full bg-gradient-to-br ${trader.avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden`}
            >
              {trader.avatarUrl ? (
                <img src={trader.avatarUrl} alt={trader.name} className="w-full h-full object-cover" />
              ) : (
                trader.avatarText
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold text-white truncate flex items-center gap-1.5">
                <span>{trader.name}</span>
                {trader.badge && <span className="text-xs">{trader.badge}</span>}
              </div>
              <div className="text-xs text-[#8A899E] truncate">@{trader.handle}</div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#8A899E]">7d PnL</div>
            <div
              className={`text-sm font-extrabold tabular-nums ${
                trader.pnl7d >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
              }`}
            >
              {trader.pnl7d >= 0 ? '+' : '-'}$
              {Math.abs(trader.pnl7d).toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>

        {/* Min Copy & Balance Strip */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#0B0917] border border-white/[0.07] p-3">
            <div className="text-[11px] text-[#8A899E]">Min Copy Amount</div>
            <div className="text-sm font-extrabold text-[#6D85FF] tabular-nums mt-0.5">
              ${minCopy.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0917] border border-white/[0.07] p-3">
            <div className="text-[11px] text-[#8A899E] flex items-center gap-1">
              <Wallet className="w-3 h-3" /> Available Cash
            </div>
            <div className="text-sm font-extrabold text-white tabular-nums mt-0.5">
              ${totalCash.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Copy Amount Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-[#8A899E]">
              Copy Investment Amount (USD)
            </label>
            {isCopying && (
              <span className="text-[11px] font-bold text-[#00D26A]">
                Current: ${currentCopy.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-extrabold text-[#8A899E]">
              $
            </span>
            <input
              type="number"
              step="0.01"
              min={minCopy}
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                setError(null);
              }}
              placeholder={String(minCopy)}
              className="w-full rounded-2xl bg-[#110F1F] border border-white/[0.12] focus:border-[#4F6BFF] pl-9 pr-4 py-3.5 text-lg font-extrabold text-white tabular-nums outline-none transition-colors"
            />
          </div>

          {/* Quick Amount Presets */}
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  setAmountStr(String(p.value));
                  setError(null);
                }}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-bold border transition-colors ${
                  parsedAmount === p.value
                    ? 'bg-[#4F6BFF]/20 border-[#4F6BFF]/50 text-[#6D85FF]'
                    : 'bg-[#110F1F] border-white/[0.08] text-[#B8B7CA] hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Info Banner */}
        <div className="rounded-xl bg-[#4F6BFF]/10 border border-[#4F6BFF]/25 p-3 flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#6D85FF] shrink-0 mt-0.5" />
          <p className="text-xs text-[#C6C5DA] leading-relaxed">
            When <strong className="text-white">{trader.name}</strong> executes a trade on your behalf,
            you will automatically receive an email notification with the full trade details and your
            investment amount.
          </p>
        </div>

        {/* Validation Error + Quick Deposit */}
        {(error || (insufficientBalance && parsedAmount >= minCopy)) && (
          <div className="rounded-xl bg-[#FF4D2E]/10 border border-[#FF4D2E]/30 p-3 flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 text-xs text-[#FF8A75]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#FF4D2E]" />
              <span>
                {error ||
                  `You need $${deltaNeeded.toLocaleString('en-US', { minimumFractionDigits: 2 })} more in available balance.`}
              </span>
            </div>
            {insufficientBalance && (
              <button
                type="button"
                onClick={() => {
                  setCopyTraderModalTarget(null);
                  setCashSheetOpen(true);
                }}
                className="shrink-0 rounded-lg bg-[#4F6BFF] px-2.5 py-1 text-[11px] font-bold text-white"
              >
                Deposit
              </button>
            )}
          </div>
        )}

        {/* Primary CTA */}
        <motion.button
          whileTap={{ scale: 0.97 }}
          transition={SPRING_SNAPPY}
          type="submit"
          disabled={submitting || belowMin || insufficientBalance}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-45 py-3.5 text-sm font-extrabold text-white shadow-fomo-blue transition-colors"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isCopying ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Copy className="w-4 h-4" />
          )}
          <span>
            {isCopying
              ? `Update Copy Amount ($${parsedAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })})`
              : `Follow & Copy with $${parsedAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
          </span>
        </motion.button>

        {/* Secondary Actions */}
        <div className="flex items-center gap-2 pt-1">
          {!isFollowing && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleFollowOnly}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#161426] hover:bg-[#1E1B33] border border-white/[0.08] py-2.5 text-xs font-bold text-white transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#6D85FF]" />
              Follow Only (No Copy)
            </button>
          )}
          {isCopying && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleStopCopy}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 py-2.5 text-xs font-bold text-amber-300 transition-colors"
            >
              <StopCircle className="w-3.5 h-3.5" />
              Stop Copy (Refund ${currentCopy.toLocaleString()})
            </button>
          )}
          {isFollowing && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleUnfollow}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#FF4D2E]/10 hover:bg-[#FF4D2E]/20 border border-[#FF4D2E]/30 py-2.5 text-xs font-bold text-[#FF6B52] transition-colors"
            >
              <UserMinus className="w-3.5 h-3.5" />
              Unfollow
            </button>
          )}
        </div>
      </form>
    </SpringSheet>
  );
};
