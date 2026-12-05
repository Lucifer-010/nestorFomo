import React, { useState } from 'react';
import { MarketInstrument } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { ShieldCheck, ArrowUpRight, ArrowDownRight, Info } from 'lucide-react';

interface OrderTicketProps {
  instrument: MarketInstrument;
  onOrderPlaced?: (position: any) => void;
}

export const OrderTicket: React.FC<OrderTicketProps> = ({ instrument, onOrderPlaced }) => {
  const { user, updateBalance } = useAuth();
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'stop'>('market');
  const [volume, setVolume] = useState<number>(0.10);
  const [leverage, setLeverage] = useState<number>(200);
  const [slEnabled, setSlEnabled] = useState(false);
  const [tpEnabled, setTpEnabled] = useState(false);
  const [slPrice, setSlPrice] = useState<string>('');
  const [tpPrice, setTpPrice] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const spreadHalf = (instrument.spr * instrument.pip) / 2;
  const bid = instrument.p - spreadHalf;
  const ask = instrument.p + spreadHalf;

  // Margin calculation: (Volume * Contract Size * Price) / Leverage
  const notional = volume * instrument.size * instrument.p;
  const requiredMargin = Math.max(1, notional / leverage);

  const handlePlaceOrder = async () => {
    setErrorMsg(null);
    if (!user) {
      setErrorMsg('Please log in to place trades.');
      return;
    }

    if (user.profile.balance < requiredMargin) {
      setErrorMsg(`Insufficient balance ($${user.profile.balance.toFixed(2)} available, $${requiredMargin.toFixed(2)} margin required). Please deposit funds.`);
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest<{ ok: boolean; balance: number; margin: number; message: string }>('/api/traderoom/order/', {
        method: 'POST',
        body: JSON.stringify({
          symbol: instrument.s,
          side,
          volume: volume.toFixed(2),
          margin_usd: requiredMargin.toFixed(2),
        }),
      });

      if (data.ok) {
        updateBalance(data.balance);
        const position = {
          id: Date.now(),
          symbol: instrument.s,
          side,
          volume,
          openPrice: side === 'buy' ? ask : bid,
          currentPrice: side === 'buy' ? ask : bid,
          margin: requiredMargin,
          pnl: 0,
          openTime: new Date().toLocaleTimeString(),
          tp: tpEnabled ? parseFloat(tpPrice) : undefined,
          sl: slEnabled ? parseFloat(slPrice) : undefined,
        };
        onOrderPlaced?.(position);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Order execution rejected.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-dark-900 p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <span className="font-display font-bold text-sm text-white">Order Execution</span>
          <p className="text-[11px] text-slate-400">Institutional STP/ECN Desk</p>
        </div>
        <div className="flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono text-emerald-400 font-semibold border border-emerald-500/20">
          <ShieldCheck className="h-3 w-3" />
          <span>Lev 1:{leverage}</span>
        </div>
      </div>

      {/* Buy / Sell Quick Buttons */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setSide('sell')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
            side === 'sell'
              ? 'border-rose-500 bg-rose-500/20 text-rose-400 shadow-lg shadow-rose-500/10'
              : 'border-slate-800 bg-dark-850/60 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider">
            <ArrowDownRight className="h-3.5 w-3.5" />
            <span>SELL</span>
          </div>
          <span className="font-mono text-base font-extrabold text-white mt-1">
            {bid.toFixed(instrument.dec)}
          </span>
          <span className="text-[10px] text-slate-400">Bid Price</span>
        </button>

        <button
          onClick={() => setSide('buy')}
          className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-all ${
            side === 'buy'
              ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400 shadow-lg shadow-emerald-500/10'
              : 'border-slate-800 bg-dark-850/60 text-slate-400 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-1 text-xs font-bold uppercase tracking-wider">
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>BUY</span>
          </div>
          <span className="font-mono text-base font-extrabold text-white mt-1">
            {ask.toFixed(instrument.dec)}
          </span>
          <span className="text-[10px] text-slate-400">Ask Price</span>
        </button>
      </div>

      {/* Spread Indicator */}
      <div className="flex items-center justify-between px-2 text-[11px] text-slate-400">
        <span>Spread: <b className="text-slate-200">{instrument.spr.toFixed(1)} pips</b></span>
        <span>Contract: <b className="text-slate-200 font-mono">{instrument.size.toLocaleString()} units</b></span>
      </div>

      {/* Volume Controls */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-slate-300">
          <span>Volume (Lots)</span>
          <span className="font-mono text-[11px] text-slate-400">${notional.toLocaleString(undefined, { maximumFractionDigits: 0 })} notional</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVolume(Math.max(0.01, parseFloat((volume - 0.05).toFixed(2))))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-dark-850 font-mono text-sm text-slate-300 hover:bg-slate-800"
          >
            -
          </button>
          <input
            type="number"
            step="0.01"
            min="0.01"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Math.max(0.01, parseFloat(e.target.value) || 0.01))}
            className="flex-1 rounded-xl border border-slate-800 bg-dark-850 py-2 text-center font-mono text-sm font-bold text-white focus:border-emerald-500 focus:outline-none"
          />
          <button
            onClick={() => setVolume(parseFloat((volume + 0.05).toFixed(2)))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-dark-850 font-mono text-sm text-slate-300 hover:bg-slate-800"
          >
            +
          </button>
        </div>
        {/* Quick volume chips */}
        <div className="flex items-center gap-1.5 pt-1">
          {[0.05, 0.10, 0.25, 0.50, 1.00].map((v) => (
            <button
              key={v}
              onClick={() => setVolume(v)}
              className={`flex-1 rounded-md py-1 font-mono text-[10px] font-semibold border transition-colors ${
                volume === v
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                  : 'border-slate-800/80 bg-dark-850 text-slate-400 hover:text-white'
              }`}
            >
              {v.toFixed(2)}
            </button>
          ))}
        </div>
      </div>

      {/* Leverage Selector */}
      <div className="space-y-1.5">
        <label className="text-xs text-slate-300">Account Leverage</label>
        <select
          value={leverage}
          onChange={(e) => setLeverage(Number(e.target.value))}
          className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="50">1:50 (Conservative STP)</option>
          <option value="100">1:100 (Standard)</option>
          <option value="200">1:200 (Pro Trader Recommended)</option>
          <option value="500">1:500 (Maximum Dynamic)</option>
        </select>
      </div>

      {/* Margin Breakdown */}
      <div className="rounded-xl border border-slate-800/80 bg-dark-850/80 p-3 space-y-1.5 text-xs font-mono">
        <div className="flex items-center justify-between text-slate-400">
          <span>Required Margin:</span>
          <b className="text-emerald-400">${requiredMargin.toFixed(2)}</b>
        </div>
        <div className="flex items-center justify-between text-slate-400">
          <span>Available Balance:</span>
          <b className="text-slate-200">
            ${user ? user.profile.balance.toFixed(2) : '0.00'}
          </b>
        </div>
      </div>

      {/* Error alert */}
      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs text-rose-400 flex items-start gap-2">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Submit Button */}
      <button
        onClick={handlePlaceOrder}
        disabled={submitting}
        className={`w-full rounded-xl py-3 text-xs font-bold uppercase tracking-wider text-white shadow-xl transition-all ${
          side === 'buy'
            ? 'bg-gradient-to-r from-emerald-600 to-teal-500 shadow-emerald-500/20 hover:from-emerald-500 hover:to-teal-400'
            : 'bg-gradient-to-r from-rose-600 to-pink-600 shadow-rose-500/20 hover:from-rose-500 hover:to-pink-500'
        } disabled:opacity-50`}
      >
        {submitting ? 'Executing Order...' : `Place ${side.toUpperCase()} Order (${volume} Lots)`}
      </button>
    </div>
  );
};
