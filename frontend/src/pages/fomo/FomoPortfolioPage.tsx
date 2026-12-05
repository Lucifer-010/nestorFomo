import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpDown,
  Wallet,
  TrendingUp,
  Users,
  Layers,
  History,
} from 'lucide-react';
import { UserPosition, useFomoStore } from '../../context/FomoStoreContext';
import { TokenAvatar } from '../../components/fomo/FomoIcons';
import { PositionSellSheet } from '../../components/fomo/PositionSellSheet';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

export const FomoPortfolioPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    portfolioValue,
    tokensCash,
    perpsCash,
    totalPnl24h,
    positions,
    copyTrades,
    allAssets,
    setCashSheetOpen,
  } = useFomoStore();

  const [tab, setTab] = useState<'holdings' | 'trades' | 'copy'>('holdings');
  const [selectedPosId, setSelectedPosId] = useState<string | null>(null);
  const selectedPosition: UserPosition | null = selectedPosId
    ? positions.find((p) => p.id === selectedPosId && p.status === 'open') || null
    : null;

  const spotHoldings = positions.filter((p) => p.status === 'open' && !p.isPerp && !p.isOption);
  const activeDerivatives = positions.filter((p) => p.status === 'open' && (p.isPerp || p.isOption));

  const whole = Math.floor(portfolioValue).toLocaleString('en-US');
  const decimals = (portfolioValue % 1).toFixed(2).substring(1);

  return (
    <div className="px-4 sm:px-6 pt-5 pb-10 space-y-5">
      {/* Header & Equity Summary */}
      <div className="rounded-3xl bg-gradient-to-br from-[#121024] via-[#0E0C1A] to-[#090714] border border-white/[0.08] p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#8A899E]">
              Total Portfolio Equity
            </div>
            <div className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums mt-1">
              <span className="text-white">${whole}</span>
              <span className="text-[#6B6A7E]">{decimals}</span>
            </div>
            <div
              className={`text-sm font-bold tabular-nums mt-1 ${
                totalPnl24h > 0
                  ? 'text-[#00D26A]'
                  : totalPnl24h < 0
                  ? 'text-[#FF4D2E]'
                  : 'text-[#8A899E]'
              }`}
            >
              {totalPnl24h >= 0 ? '+' : '-'}${Math.abs(totalPnl24h).toFixed(2)} Unrealized PnL
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setCashSheetOpen(true)}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-4 py-2.5 text-xs font-bold text-white shadow-fomo-blue"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Deposit / Cashout
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate('/history')}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#161426] border border-white/[0.08] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1E1B33]"
            >
              <History className="w-3.5 h-3.5" />
              History
            </motion.button>
          </div>
        </div>

        {/* Cash Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-3 border-t border-white/[0.06]">
          <div className="rounded-xl bg-[#0A0815] border border-white/[0.05] p-3">
            <div className="text-[11px] text-[#8A899E]">Tokens Cash</div>
            <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
              ${tokensCash.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="rounded-xl bg-[#0A0815] border border-white/[0.05] p-3">
            <div className="text-[11px] text-[#8A899E]">Perps Cash</div>
            <div className="text-base font-extrabold text-white tabular-nums mt-0.5">
              ${perpsCash.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl bg-[#0A0815] border border-white/[0.05] p-3">
            <div className="text-[11px] text-[#8A899E]">Open Positions</div>
            <div className="text-base font-extrabold text-[#4F6BFF] tabular-nums mt-0.5">
              {spotHoldings.length + activeDerivatives.length}
            </div>
          </div>
        </div>
      </div>

      {/* Portfolio Tabs: Holdings | Trades & Options | Copy Trades */}
      <div className="flex border-b border-white/[0.08]">
        {(
          [
            { id: 'holdings', label: `Holdings (${spotHoldings.length})`, icon: Wallet },
            { id: 'trades', label: `Trades & Options (${activeDerivatives.length})`, icon: Layers },
            { id: 'copy', label: `Copy Trades (${copyTrades.length})`, icon: Users },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                triggerHaptic(6);
                setTab(item.id);
              }}
              className={`relative flex-1 py-3 text-xs sm:text-sm font-bold transition-colors ${
                active ? 'text-white' : 'text-[#76758A] hover:text-white/80'
              }`}
            >
              {item.label}
              {active && (
                <motion.div
                  layoutId="portfolio-tab-underline"
                  transition={SPRING_TAB}
                  className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full bg-[#4F6BFF]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Spot Holdings */}
      {tab === 'holdings' && (
        <div className="space-y-2.5">
          {spotHoldings.length === 0 ? (
            <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] py-14 text-center space-y-3">
              <p className="text-sm text-[#8A899E]">No spot token holdings yet.</p>
              <button
                onClick={() => navigate('/')}
                className="rounded-xl bg-[#4F6BFF] px-5 py-2 text-xs font-bold text-white"
              >
                Explore Markets
              </button>
            </div>
          ) : (
            spotHoldings.map((pos) => {
              const asset = allAssets.find((a) => a.symbol === pos.symbol);
              const curr = asset ? asset.price : pos.entryPrice;
              const pct = ((curr - pos.entryPrice) / pos.entryPrice) * 100;
              const val = Math.max(0, pos.investedUsd * (1 + pct / 100));
              const isUp = pct >= 0;

              return (
                <motion.div
                  key={pos.id}
                  whileHover={{ x: 2 }}
                  onClick={() => {
                    triggerHaptic(6);
                    setSelectedPosId(pos.id);
                  }}
                  className="rounded-2xl bg-[#0E0C1A] hover:bg-[#131124] border border-white/[0.06] hover:border-[#4F6BFF]/35 p-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 text-left min-w-0">
                    {asset && <TokenAvatar token={asset} size="sm" />}
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-extrabold text-white">{pos.symbol}</span>
                        {pos.tpPrice && (
                          <span className="rounded bg-[#00D26A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00D26A]">
                            TP ${pos.tpPrice.toLocaleString()}
                          </span>
                        )}
                        {pos.slPrice && (
                          <span className="rounded bg-[#FF4D2E]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FF4D2E]">
                            SL ${pos.slPrice.toLocaleString()}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#8A899E] tabular-nums">
                        {pos.quantity.toFixed(4)} · Avg ${pos.entryPrice.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-white">${val.toFixed(2)}</div>
                      <div className={`text-xs font-bold ${isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                        {isUp ? '▲' : '▼'} {Math.abs(pct).toFixed(2)}%
                      </div>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHaptic(8);
                        setSelectedPosId(pos.id);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#FF4D2E]/15 border border-[#FF4D2E]/30 text-xs font-bold text-[#FF6B52] hover:bg-[#FF4D2E]/25"
                    >
                      Sell
                    </motion.button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Active Perps & Stock Options */}
      {tab === 'trades' && (
        <div className="space-y-2.5">
          {activeDerivatives.length === 0 ? (
            <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] py-14 text-center space-y-3">
              <p className="text-sm text-[#8A899E]">No open perpetuals or stock options yet.</p>
              <button
                onClick={() => navigate('/token/NVDA-PERP')}
                className="rounded-xl bg-[#4F6BFF] px-5 py-2 text-xs font-bold text-white"
              >
                Trade Stock Options & Perps
              </button>
            </div>
          ) : (
            activeDerivatives.map((pos) => {
              const asset = allAssets.find((a) => a.symbol === pos.symbol);
              const curr = asset ? asset.price : pos.entryPrice;
              const diffPct =
                pos.side === 'Long'
                  ? ((curr - pos.entryPrice) / pos.entryPrice) * 100 * pos.leverage
                  : ((pos.entryPrice - curr) / pos.entryPrice) * 100 * pos.leverage;
              const val = Math.max(0, pos.investedUsd * (1 + diffPct / 100));
              const isUp = diffPct >= 0;

              return (
                <motion.div
                  key={pos.id}
                  whileHover={{ x: 2 }}
                  onClick={() => {
                    triggerHaptic(6);
                    setSelectedPosId(pos.id);
                  }}
                  className="rounded-2xl bg-[#0E0C1A] hover:bg-[#131124] border border-white/[0.06] hover:border-[#4F6BFF]/35 p-3.5 flex items-center justify-between gap-2 cursor-pointer transition-colors"
                >
                  <div className="text-left min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-extrabold text-white">
                        {pos.isOption ? pos.name : pos.symbol.replace('-PERP', '')}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          pos.isOption
                            ? pos.optionType === 'CALL'
                              ? 'bg-[#00D26A]/20 text-[#00D26A]'
                              : 'bg-[#FF4D2E]/20 text-[#FF4D2E]'
                            : 'bg-[#4F6BFF]/20 text-[#6D85FF]'
                        }`}
                      >
                        {pos.isOption
                          ? `${pos.contracts}x ${pos.optionType} · ${pos.expiryDate}`
                          : `${pos.leverage}x ${pos.side}`}
                      </span>
                      {pos.tpPrice && (
                        <span className="rounded bg-[#00D26A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00D26A]">
                          TP ${pos.tpPrice.toLocaleString()}
                        </span>
                      )}
                      {pos.slPrice && (
                        <span className="rounded bg-[#FF4D2E]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FF4D2E]">
                          SL ${pos.slPrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#8A899E] mt-0.5 tabular-nums">
                      Invested ${pos.investedUsd.toFixed(2)} · Entry ${pos.entryPrice.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-white">${val.toFixed(2)}</div>
                      <div className={`text-xs font-bold ${isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                        {isUp ? '▲' : '▼'} {Math.abs(diffPct).toFixed(2)}%
                      </div>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.92 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerHaptic(8);
                        setSelectedPosId(pos.id);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#FF4D2E]/15 border border-[#FF4D2E]/30 text-xs font-bold text-[#FF6B52] hover:bg-[#FF4D2E]/25"
                    >
                      Sell
                    </motion.button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 3: Copy Trades */}
      {tab === 'copy' && (
        <div className="space-y-2.5">
          {copyTrades.length === 0 ? (
            <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] py-14 text-center space-y-3">
              <TrendingUp className="w-8 h-8 text-[#4F6BFF] mx-auto" />
              <p className="text-sm text-[#8A899E]">You are not copying any lead traders yet.</p>
              <button
                onClick={() => navigate('/leaderboard')}
                className="rounded-xl bg-[#4F6BFF] px-5 py-2 text-xs font-bold text-white"
              >
                Browse Top Traders
              </button>
            </div>
          ) : (
            copyTrades.map((ct) => (
              <motion.div
                key={ct.id}
                whileHover={{ x: 2 }}
                transition={SPRING_SNAPPY}
                className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-4 flex items-center justify-between"
              >
                <div>
                  <div className="text-sm font-bold text-white">{ct.traderName}</div>
                  <div className="text-xs text-[#8A899E]">
                    @{ct.traderHandle} · Allocated ${ct.allocatedAmount.toLocaleString()}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div
                    className={`text-sm font-extrabold ${
                      ct.totalPnl >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                    }`}
                  >
                    {ct.totalPnl >= 0 ? '+' : '-'}${Math.abs(ct.totalPnl).toFixed(2)}
                  </div>
                  <span className="text-[10px] font-bold text-[#00D26A]">
                    {ct.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* Holding Detail, Partial/Full Sell & TP/SL Editor Sheet */}
      <PositionSellSheet
        position={selectedPosition}
        onClose={() => setSelectedPosId(null)}
      />
    </div>
  );
};
