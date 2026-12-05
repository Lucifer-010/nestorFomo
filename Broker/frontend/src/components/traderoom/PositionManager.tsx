import React, { useState } from 'react';
import { Position, PendingOrder } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { CheckCircle2, XCircle, TrendingUp, TrendingDown, Clock, ShieldAlert } from 'lucide-react';

interface PositionManagerProps {
  positions: Position[];
  onClosePosition: (id: number) => void;
  botTrades?: any[];
}

export const PositionManager: React.FC<PositionManagerProps> = ({
  positions,
  onClosePosition,
  botTrades = [],
}) => {
  const { updateBalance } = useAuth();
  const [activeTab, setActiveTab] = useState<'positions' | 'history' | 'bots'>('positions');
  const [closingId, setClosingId] = useState<number | null>(null);

  const handleClose = async (pos: Position) => {
    setClosingId(pos.id);
    try {
      const data = await apiRequest<{ ok: boolean; balance: number; message: string }>('/api/traderoom/close/', {
        method: 'POST',
        body: JSON.stringify({
          symbol: pos.symbol,
          side: pos.side,
          lots: pos.volume.toFixed(2),
          margin_usd: pos.margin.toFixed(2),
          pnl_usd: pos.pnl.toFixed(2),
        }),
      });

      if (data.ok) {
        updateBalance(data.balance);
        onClosePosition(pos.id);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to close trade.');
    } finally {
      setClosingId(null);
    }
  };

  const totalFloatingPnl = positions.reduce((acc, p) => acc + p.pnl, 0);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-dark-900 overflow-hidden">
      {/* Tab bar */}
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 bg-dark-850/60">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('positions')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'positions'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>Open Positions</span>
            <span className="rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-mono">
              {positions.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('bots')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'bots'
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <span>AI Bot Trades</span>
            <span className="rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] font-mono">
              {botTrades.length}
            </span>
          </button>
        </div>

        {activeTab === 'positions' && positions.length > 0 && (
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="text-slate-400">Total Net P/L:</span>
            <span className={`font-bold ${totalFloatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {totalFloatingPnl >= 0 ? '+' : ''}${totalFloatingPnl.toFixed(2)}
            </span>
          </div>
        )}
      </div>

      {/* Content Table */}
      <div className="flex-1 overflow-x-auto overflow-y-auto">
        {activeTab === 'positions' && (
          positions.length === 0 ? (
            <div className="flex h-36 flex-col items-center justify-center text-center p-6 text-slate-500">
              <Clock className="h-6 w-6 mb-2 opacity-40" />
              <p className="text-xs">No active positions open. Select an instrument and submit an order above.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800/60 bg-dark-950/40 text-[11px] text-slate-400 uppercase">
                <tr>
                  <th className="py-2 px-3">Symbol</th>
                  <th className="py-2 px-3">Side</th>
                  <th className="py-2 px-3">Volume</th>
                  <th className="py-2 px-3">Entry</th>
                  <th className="py-2 px-3">Current</th>
                  <th className="py-2 px-3">Margin</th>
                  <th className="py-2 px-3">Floating P/L</th>
                  <th className="py-2 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {positions.map((p) => {
                  const isBull = p.pnl >= 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-white">{p.symbol}</td>
                      <td className="py-2.5 px-3">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                          p.side === 'buy' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
                        }`}>
                          {p.side}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">{p.volume.toFixed(2)}</td>
                      <td className="py-2.5 px-3 text-slate-300">{p.openPrice.toFixed(4)}</td>
                      <td className="py-2.5 px-3 text-slate-200">{p.currentPrice.toFixed(4)}</td>
                      <td className="py-2.5 px-3 text-slate-400">${p.margin.toFixed(2)}</td>
                      <td className={`py-2.5 px-3 font-bold ${isBull ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isBull ? '+' : ''}${p.pnl.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleClose(p)}
                          disabled={closingId === p.id}
                          className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/20 transition-all disabled:opacity-50"
                        >
                          {closingId === p.id ? 'Closing...' : 'Close'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        )}

        {activeTab === 'bots' && (
          botTrades.length === 0 ? (
            <div className="flex h-36 flex-col items-center justify-center text-center p-6 text-slate-500">
              <Clock className="h-6 w-6 mb-2 opacity-40" />
              <p className="text-xs">No automated bot trades executed yet. Activate an AI Trading Bot in the Plans tab.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-slate-800/60 bg-dark-950/40 text-[11px] text-slate-400 uppercase">
                <tr>
                  <th className="py-2 px-3">Plan / Bot</th>
                  <th className="py-2 px-3">Symbol</th>
                  <th className="py-2 px-3">Side</th>
                  <th className="py-2 px-3">Volume</th>
                  <th className="py-2 px-3">Realized P/L</th>
                  <th className="py-2 px-3 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {botTrades.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-emerald-400">{t.plan_name}</td>
                    <td className="py-2.5 px-3 font-bold text-white">{t.symbol}</td>
                    <td className="py-2.5 px-3 uppercase text-slate-300">{t.side}</td>
                    <td className="py-2.5 px-3 text-slate-300">{t.volume}</td>
                    <td className={`py-2.5 px-3 font-bold ${t.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {t.pnl >= 0 ? '+' : ''}${t.pnl.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-400">{t.executed_at}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        )}
      </div>
    </div>
  );
};
