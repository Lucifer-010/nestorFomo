import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  TrendingUp,
  TrendingDown,
  Target,
  ShieldAlert,
  ExternalLink,
  DollarSign,
  Sliders,
} from 'lucide-react';
import { UserPosition, useFomoStore } from '../../context/FomoStoreContext';
import { TokenAvatar } from './FomoIcons';
import { SpringSheet } from './SpringSheet';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

interface PositionSellSheetProps {
  position: UserPosition | null;
  onClose: () => void;
}

export const PositionSellSheet: React.FC<PositionSellSheetProps> = ({ position, onClose }) => {
  const navigate = useNavigate();
  const { allAssets, closePosition, updatePositionTpSl } = useFomoStore();

  const [mode, setMode] = useState<'sell' | 'tpsl'>('sell');
  const [sellPct, setSellPct] = useState<number>(100);
  const [tpStr, setTpStr] = useState<string>('');
  const [slStr, setSlStr] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (position) {
      setMode('sell');
      setSellPct(100);
      setTpStr(position.tpPrice ? String(position.tpPrice) : '');
      setSlStr(position.slPrice ? String(position.slPrice) : '');
    }
  }, [position?.id]);

  if (!position) return null;

  const asset = allAssets.find((a) => a.symbol === position.symbol);
  const markPrice = asset ? asset.price : position.entryPrice;
  const isShort = position.side === 'Short';
  const rawRatio = isShort
    ? (position.entryPrice - markPrice) / position.entryPrice
    : (markPrice - position.entryPrice) / position.entryPrice;
  const pnlPct = rawRatio * 100 * position.leverage;
  const totalPnlUsd = position.investedUsd * (pnlPct / 100);
  const currentValue = Math.max(0, position.investedUsd + totalPnlUsd);
  const isUp = totalPnlUsd >= 0;

  const sellFraction = sellPct / 100;
  const sellInvested = position.investedUsd * sellFraction;
  const sellPnl = totalPnlUsd * sellFraction;
  const sellPayout = Math.max(0, sellInvested + sellPnl);
  const sellQty = position.quantity * sellFraction;

  const liqPrice =
    position.leverage > 1
      ? isShort
        ? position.entryPrice * (1 + 0.9 / position.leverage)
        : position.entryPrice * (1 - 0.9 / position.leverage)
      : null;

  const decimals = markPrice < 1 ? 5 : 2;
  const fmtPx = (v: number) =>
    `$${v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;

  const applyTpPreset = (pctGain: number) => {
    triggerHaptic(5);
    const priceDeltaPct = pctGain / Math.max(1, position.leverage);
    const target = isShort
      ? markPrice * (1 - priceDeltaPct / 100)
      : markPrice * (1 + priceDeltaPct / 100);
    setTpStr(Math.max(0.00001, target).toFixed(decimals));
  };

  const applySlPreset = (pctLoss: number) => {
    triggerHaptic(5);
    const priceDeltaPct = pctLoss / Math.max(1, position.leverage);
    const target = isShort
      ? markPrice * (1 + priceDeltaPct / 100)
      : markPrice * (1 - priceDeltaPct / 100);
    setSlStr(Math.max(0.00001, target).toFixed(decimals));
  };

  const tpNum = parseFloat(tpStr);
  const slNum = parseFloat(slStr);
  const estTpPnl =
    !isNaN(tpNum) && tpNum > 0
      ? position.investedUsd *
        position.leverage *
        (isShort
          ? (position.entryPrice - tpNum) / position.entryPrice
          : (tpNum - position.entryPrice) / position.entryPrice)
      : null;
  const estSlPnl =
    !isNaN(slNum) && slNum > 0
      ? position.investedUsd *
        position.leverage *
        (isShort
          ? (position.entryPrice - slNum) / position.entryPrice
          : (slNum - position.entryPrice) / position.entryPrice)
      : null;

  const rrRatio =
    estTpPnl !== null && estSlPnl !== null && estTpPnl > 0 && estSlPnl < 0
      ? (estTpPnl / Math.abs(estSlPnl)).toFixed(2)
      : null;

  const handleConfirmSell = async () => {
    setSubmitting(true);
    const ok = await closePosition(position.id, sellPct);
    setSubmitting(false);
    if (ok) onClose();
  };

  const handleSaveTpSl = async () => {
    setSubmitting(true);
    const ok = await updatePositionTpSl(
      position.id,
      !isNaN(slNum) && slNum > 0 ? slNum : null,
      !isNaN(tpNum) && tpNum > 0 ? tpNum : null
    );
    setSubmitting(false);
    if (ok) onClose();
  };

  return (
    <SpringSheet
      open={!!position}
      onClose={onClose}
      title={`${position.symbol.replace('-PERP', '')} Position`}
      maxWidthClass="md:max-w-lg"
    >
      <div className="space-y-4">
        {/* Asset Header & Chart Jump */}
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#131122] border border-white/[0.08] p-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {asset && <TokenAvatar token={asset} size="md" />}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-base font-extrabold text-white truncate">
                  {position.isOption ? position.name : position.symbol.replace('-PERP', '')}
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                    position.isOption
                      ? position.optionType === 'CALL'
                        ? 'bg-[#00D26A]/20 text-[#00D26A]'
                        : 'bg-[#FF4D2E]/20 text-[#FF4D2E]'
                      : position.isPerp
                      ? isShort
                        ? 'bg-[#FF4D2E]/20 text-[#FF4D2E]'
                        : 'bg-[#00D26A]/20 text-[#00D26A]'
                      : 'bg-[#4F6BFF]/20 text-[#6D85FF]'
                  }`}
                >
                  {position.isOption
                    ? `${position.contracts}x ${position.optionType}`
                    : position.isPerp
                    ? `${position.leverage}x ${position.side}`
                    : 'Spot Holding'}
                </span>
              </div>
              <div className="text-xs text-[#8A899E] tabular-nums mt-0.5">
                Mark {fmtPx(markPrice)} · Entry {fmtPx(position.entryPrice)}
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              onClose();
              navigate(`/token/${position.symbol}`);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-[#1D1B30] hover:bg-[#262340] border border-white/[0.08] px-3 py-2 text-xs font-bold text-white shrink-0"
          >
            <span>Chart</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#6D85FF]" />
          </button>
        </div>

        {/* Live Equity & PnL Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#0D0B18] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8A899E]">Current Value</div>
            <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
              ${currentValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
          <div className="rounded-xl bg-[#0D0B18] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8A899E]">Unrealized PnL</div>
            <div
              className={`text-base font-extrabold tabular-nums mt-0.5 flex items-center gap-1 ${
                isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
              }`}
            >
              {isUp ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
              <span>
                {isUp ? '+' : '-'}${Math.abs(totalPnlUsd).toFixed(2)}
              </span>
            </div>
            <div className={`text-[10px] font-bold tabular-nums ${isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
              ({isUp ? '+' : ''}{pnlPct.toFixed(2)}%)
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#0D0B18] border border-white/[0.06] p-3">
            <div className="text-[11px] text-[#8A899E]">
              {liqPrice ? 'Est. Liq Price' : 'Quantity'}
            </div>
            <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
              {liqPrice ? (
                <span className="text-amber-400">{fmtPx(liqPrice)}</span>
              ) : (
                position.quantity.toFixed(4)
              )}
            </div>
          </div>
        </div>

        {/* Mode Switcher: Sell / Close | Take Profit & Stop Loss */}
        <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#0A0815] border border-white/[0.06]">
          {(
            [
              { id: 'sell', label: 'Sell / Close', icon: DollarSign },
              { id: 'tpsl', label: 'TP / SL Targets', icon: Sliders },
            ] as const
          ).map((t) => {
            const active = mode === t.id;
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  setMode(t.id);
                }}
                className={`relative flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold rounded-xl transition-colors ${
                  active ? 'text-white' : 'text-[#8A899E] hover:text-white/80'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="pos-sheet-mode-pill"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-xl bg-[#1C1932] border border-white/[0.1]"
                  />
                )}
                <Icon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        {mode === 'sell' ? (
          <div className="space-y-4">
            {/* Quick Sell % Buttons */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#8A899E]">Amount to sell</span>
                <span className="font-extrabold text-white tabular-nums">{sellPct}%</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => {
                      triggerHaptic(5);
                      setSellPct(pct);
                    }}
                    className={`py-2 rounded-xl text-xs font-extrabold transition-colors border ${
                      sellPct === pct
                        ? 'bg-[#FF4D2E] border-[#FF4D2E] text-white'
                        : 'bg-[#131122] border-white/[0.08] text-[#9B9AB0] hover:text-white'
                    }`}
                  >
                    {pct === 100 ? '100% All' : `${pct}%`}
                  </button>
                ))}
              </div>

              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={sellPct}
                onChange={(e) => setSellPct(Number(e.target.value))}
                className="w-full accent-[#FF4D2E] cursor-pointer"
              />
            </div>

            {/* Sell Breakdown */}
            <div className="rounded-2xl bg-[#131122] border border-white/[0.07] p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Selling Quantity</span>
                <span className="font-bold text-white tabular-nums">
                  {sellQty.toFixed(4)} {position.symbol.replace('-PERP', '')}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8A899E]">Est. Realized PnL</span>
                <span className={`font-bold tabular-nums ${sellPnl >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                  {sellPnl >= 0 ? '+' : '-'}${Math.abs(sellPnl).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/[0.06] text-sm">
                <span className="font-bold text-white">Estimated Cash Payout</span>
                <span className="font-extrabold text-[#00D26A] tabular-nums">
                  ${sellPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              disabled={submitting}
              onClick={handleConfirmSell}
              className="w-full rounded-2xl bg-[#FF4D2E] hover:bg-[#FF6347] disabled:opacity-50 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#FF4D2E]/20"
            >
              {submitting
                ? 'Executing Sell...'
                : sellPct === 100
                ? `Sell 100% · Receive $${sellPayout.toFixed(2)}`
                : `Sell ${sellPct}% · Receive $${sellPayout.toFixed(2)}`}
            </motion.button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Take Profit Input + Presets */}
            <div className="rounded-2xl bg-[#131122] border border-white/[0.07] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#00D26A]">
                  <Target className="w-3.5 h-3.5" /> Take Profit (TP)
                </span>
                {estTpPnl !== null && (
                  <span className="text-xs font-extrabold text-[#00D26A] tabular-nums">
                    {estTpPnl >= 0 ? '+' : ''}${estTpPnl.toFixed(2)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  value={tpStr}
                  onChange={(e) => setTpStr(e.target.value)}
                  placeholder={`Target above ${fmtPx(markPrice)}`}
                  className="flex-1 rounded-xl bg-[#0A0815] border border-white/[0.08] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-[#00D26A]"
                />
                {tpStr && (
                  <button
                    type="button"
                    onClick={() => setTpStr('')}
                    className="px-2.5 py-2 rounded-xl bg-white/[0.05] text-xs font-bold text-[#8A899E] hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[10, 25, 50, 100].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applyTpPreset(p)}
                    className="py-1.5 rounded-lg bg-[#00D26A]/10 hover:bg-[#00D26A]/20 text-[11px] font-bold text-[#00D26A]"
                  >
                    +{p}%
                  </button>
                ))}
              </div>
            </div>

            {/* Stop Loss Input + Presets */}
            <div className="rounded-2xl bg-[#131122] border border-white/[0.07] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-[#FF4D2E]">
                  <ShieldAlert className="w-3.5 h-3.5" /> Stop Loss (SL)
                </span>
                {estSlPnl !== null && (
                  <span className="text-xs font-extrabold text-[#FF4D2E] tabular-nums">
                    {estSlPnl >= 0 ? '+' : '-'}${Math.abs(estSlPnl).toFixed(2)}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  value={slStr}
                  onChange={(e) => setSlStr(e.target.value)}
                  placeholder={`Stop below ${fmtPx(markPrice)}`}
                  className="flex-1 rounded-xl bg-[#0A0815] border border-white/[0.08] px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-[#FF4D2E]"
                />
                {slStr && (
                  <button
                    type="button"
                    onClick={() => setSlStr('')}
                    className="px-2.5 py-2 rounded-xl bg-white/[0.05] text-xs font-bold text-[#8A899E] hover:text-white"
                  >
                    Clear
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[5, 10, 20].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => applySlPreset(p)}
                    className="py-1.5 rounded-lg bg-[#FF4D2E]/10 hover:bg-[#FF4D2E]/20 text-[11px] font-bold text-[#FF4D2E]"
                  >
                    -{p}%
                  </button>
                ))}
              </div>
            </div>

            {rrRatio && (
              <div className="flex items-center justify-between rounded-xl bg-[#4F6BFF]/10 border border-[#4F6BFF]/30 px-3.5 py-2 text-xs">
                <span className="text-[#C6C5DA] font-semibold">Risk / Reward Ratio</span>
                <span className="font-extrabold text-[#6D85FF]">1 : {rrRatio}</span>
              </div>
            )}

            <motion.button
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              disabled={submitting}
              onClick={handleSaveTpSl}
              className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-50 py-3.5 text-sm font-extrabold text-white shadow-fomo-blue"
            >
              {submitting ? 'Saving...' : 'Save TP / SL Targets'}
            </motion.button>
          </div>
        )}
      </div>
    </SpringSheet>
  );
};
