import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Star, SlidersHorizontal, Tag, Info, Check, Lightbulb, Trash2, ArrowUpDown, Loader2 } from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { FomoLogoMark, TokenAvatar } from '../../components/fomo/FomoIcons';
import { SpringSheet } from '../../components/fomo/SpringSheet';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

const TOKEN_SUBTABS = ['Crypto', 'Trending', 'Most held', 'Graduated', 'Bonding'] as const;
const PERP_SUBTABS = ['All', 'Crypto', 'Stocks', 'Indices', 'Bonds', 'Commodities', 'FX'] as const;
const CHAINS = [
  'All chains',
  'Solana',
  'Base',
  'BNB Chain',
  'Monad',
  'Ethereum',
  'Robinhood Chain',
  'Arc',
];

export const FomoHomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    tokens,
    perps,
    allAssets,
    priceFlashes,
    traders,
    watchlist,
    clearWatchlist,
    selectedChains,
    setSelectedChains,
    portfolioValue,
    totalPnl24h,
    setCashSheetOpen,
    walletConnection,
    setWalletModalOpen,
    setReplayTrader,
    showToast,
  } = useFomoStore();

  const [primaryTab, setPrimaryTab] = useState<'watchlist' | 'tokens' | 'perps'>('tokens');
  const [tokenSubTab, setTokenSubTab] = useState<(typeof TOKEN_SUBTABS)[number]>('Crypto');
  const [perpSubTab, setPerpSubTab] = useState<(typeof PERP_SUBTABS)[number]>('All');
  const [networkSheetOpen, setNetworkSheetOpen] = useState(false);
  const [draftChains, setDraftChains] = useState<string[]>(selectedChains);
  const [visibleCount, setVisibleCount] = useState(25);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Reset pagination to 25 whenever tab or filter changes
  useEffect(() => {
    setVisibleCount(25);
  }, [primaryTab, tokenSubTab, perpSubTab, selectedChains]);

  const whole = Math.floor(portfolioValue).toLocaleString('en-US');
  const decimals = (portfolioValue % 1).toFixed(2).substring(1);

  const toggleDraftChain = (chain: string) => {
    triggerHaptic(6);
    if (chain === 'All chains') {
      setDraftChains(['All chains']);
      return;
    }
    const withoutAll = draftChains.filter((c) => c !== 'All chains');
    if (withoutAll.includes(chain)) {
      const next = withoutAll.filter((c) => c !== chain);
      setDraftChains(next.length ? next : ['All chains']);
    } else {
      setDraftChains([...withoutAll, chain]);
    }
  };

  const applyChainFilter = () => {
    triggerHaptic(10);
    setSelectedChains(draftChains);
    setNetworkSheetOpen(false);
    showToast(
      draftChains.includes('All chains')
        ? 'Showing all networks'
        : `Filtered: ${draftChains.join(', ')}`
    );
  };

  const filteredList = (() => {
    if (primaryTab === 'watchlist') {
      return allAssets.filter((a) => watchlist.includes(a.symbol));
    }
    if (primaryTab === 'perps') {
      return perps.filter((p) => perpSubTab === 'All' || p.perpCategory === perpSubTab);
    }
    return tokens.filter((t) => {
      const catMatch = tokenSubTab === 'Crypto' ? true : t.category === tokenSubTab;
      const chainMatch =
        selectedChains.includes('All chains') || selectedChains.includes(t.chain);
      return catMatch && chainMatch;
    });
  })();

  const paginatedList = filteredList.slice(0, visibleCount);
  const hasMore = visibleCount < filteredList.length;

  // Infinite scroll-down pagination via IntersectionObserver
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => Math.min(filteredList.length, prev + 25));
        }
      },
      { rootMargin: '220px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [hasMore, filteredList.length]);

  return (
    <div className="px-4 sm:px-6 pb-6 space-y-5">
      {/* Sticky Top Header: Brand + Balance + Deposit / Cashout */}
      <div className="sticky top-0 z-30 bg-[#06040F]/92 backdrop-blur-xl pt-4 pb-3 -mx-4 px-4 sm:-mx-6 sm:px-6 border-b border-white/[0.05] space-y-3">
        <div className="flex items-center justify-between lg:hidden">
          <FomoLogoMark className="w-10 h-6 text-white" />
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#00D26A] bg-[#00D26A]/10 border border-[#00D26A]/20 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00D26A] animate-pulse" />
            Live · {allAssets.length} Markets
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-[32px] sm:text-[38px] leading-none font-bold tracking-tight tabular-nums">
              <span className="text-white">${whole}</span>
              <span className="text-[#6B6A7E]">{decimals}</span>
            </div>
            <div
              className={`mt-1 text-sm font-semibold tabular-nums ${
                totalPnl24h > 0
                  ? 'text-[#00D26A]'
                  : totalPnl24h < 0
                  ? 'text-[#FF4D2E]'
                  : 'text-[#6B6A7E]'
              }`}
            >
              {totalPnl24h === 0
                ? '-- 24h'
                : `${totalPnl24h > 0 ? '+' : ''}$${totalPnl24h.toFixed(2)} 24h`}
            </div>
            {walletConnection?.status === 'pending' && (
              <button
                type="button"
                onClick={() => setWalletModalOpen(true)}
                className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/12 border border-amber-400/30 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-400/20 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                <span>Validating assets · {walletConnection.provider}</span>
              </button>
            )}
          </div>

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              triggerHaptic(10);
              setCashSheetOpen(true);
            }}
            className="flex items-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-5 sm:px-7 py-3 text-sm sm:text-[15px] font-bold text-white shadow-fomo-blue transition-colors shrink-0"
          >
            <ArrowUpDown className="w-4 h-4 stroke-[2.4]" />
            <span>Deposit / Cashout</span>
          </motion.button>
        </div>
      </div>

      {/* Weekly Top Trades Carousel (exact match to screenshot 015) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-sm font-bold text-white/90">
          <Lightbulb className="w-4 h-4 text-[#8A899E]" />
          <span>Weekly Top Trades</span>
        </div>

        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {traders.slice(0, 6).map((t) => (
            <motion.button
              key={t.handle}
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.96 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                triggerHaptic(8);
                setReplayTrader(t);
              }}
              className="shrink-0 w-[168px] rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.07] p-3 text-left transition-colors"
            >
              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-[10px] font-extrabold text-white shrink-0 overflow-hidden`}
                >
                  {t.avatarUrl ? (
                    <img src={t.avatarUrl} alt={t.name} className="w-full h-full object-cover" />
                  ) : (
                    t.avatarText
                  )}
                </div>
                <span className="text-[13px] font-semibold text-white truncate">{t.name}</span>
              </div>
              <div className="mt-2.5 pt-2 border-t border-white/[0.05] flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-white/[0.06] flex items-center justify-center text-[9px] font-bold text-white/80 shrink-0">
                  {t.topToken.slice(0, 3)}
                </span>
                <span className="text-[13px] font-bold text-[#00D26A] tabular-nums truncate">
                  +${t.topTradePnl.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Primary Segment Tabs: ☆ Watchlist | Tokens | Perps [New] */}
      <div className="border-b border-white/[0.08]">
        <div className="flex items-center justify-between">
          {(
            [
              { id: 'watchlist', label: 'Watchlist', star: true },
              { id: 'tokens', label: 'Tokens' },
              { id: 'perps', label: 'Perps', badge: 'New' },
            ] as const
          ).map((tab) => {
            const active = primaryTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  triggerHaptic(6);
                  setPrimaryTab(tab.id);
                }}
                className={`relative flex-1 flex items-center justify-center gap-1.5 py-3 text-[15px] font-bold transition-colors ${
                  active ? 'text-white' : 'text-[#76758A] hover:text-white/80'
                }`}
              >
                {'star' in tab && tab.star && (
                  <Star
                    className={`w-4 h-4 ${
                      active ? 'fill-[#4F6BFF] text-[#4F6BFF]' : 'text-[#76758A]'
                    }`}
                  />
                )}
                <span>{tab.label}</span>
                {'badge' in tab && tab.badge && (
                  <span className="rounded-md bg-[#4F6BFF]/25 text-[#6D85FF] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide">
                    {tab.badge}
                  </span>
                )}
                {active && (
                  <motion.div
                    layoutId="home-primary-tab-underline"
                    transition={SPRING_TAB}
                    className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#4F6BFF]"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Filters Row */}
      {primaryTab === 'tokens' && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic(8);
              setDraftChains(selectedChains);
              setNetworkSheetOpen(true);
            }}
            className={`shrink-0 w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
              !selectedChains.includes('All chains')
                ? 'bg-[#4F6BFF]/20 border-[#4F6BFF] text-[#6D85FF]'
                : 'bg-[#0E0C1A] border-white/[0.08] text-white/80 hover:border-white/20'
            }`}
            title="Filter by network"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </motion.button>

          {TOKEN_SUBTABS.map((sub) => {
            const active = tokenSubTab === sub;
            return (
              <motion.button
                key={sub}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  triggerHaptic(6);
                  setTokenSubTab(sub);
                }}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-[13px] font-semibold border transition-all ${
                  active
                    ? 'bg-[#1D1B30] border-white/[0.15] text-white'
                    : 'bg-[#0B0916] border-white/[0.06] text-[#8A899E] hover:text-white'
                }`}
              >
                {sub}
              </motion.button>
            );
          })}
        </div>
      )}

      {primaryTab === 'perps' && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {PERP_SUBTABS.map((sub) => {
            const active = perpSubTab === sub;
            return (
              <motion.button
                key={sub}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  triggerHaptic(6);
                  setPerpSubTab(sub);
                }}
                className={`shrink-0 rounded-xl px-3.5 py-2 text-[13px] font-semibold border transition-all ${
                  active
                    ? 'bg-[#1D1B30] border-white/[0.15] text-white'
                    : 'bg-[#0B0916] border-white/[0.06] text-[#8A899E] hover:text-white'
                }`}
              >
                {sub}
              </motion.button>
            );
          })}
        </div>
      )}

      {primaryTab === 'watchlist' && (
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-white">Your watchlist</span>
          {watchlist.length > 0 && (
            <button
              onClick={clearWatchlist}
              className="flex items-center gap-1 text-xs font-semibold text-[#8A899E] hover:text-[#FF4D2E] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear all
            </button>
          )}
        </div>
      )}

      {/* Lowest Fees Banner (exact match to screenshot 015) */}
      {primaryTab === 'tokens' && tokenSubTab === 'Crypto' && (
        <motion.button
          whileTap={{ scale: 0.99 }}
          onClick={() => showToast('0.05% flat fee on all blue-chip crypto tokens')}
          className="w-full flex items-center justify-between rounded-2xl bg-[#0E0C1A] border border-white/[0.06] px-4 py-3 text-left hover:border-white/[0.12] transition-colors"
        >
          <div className="flex items-center gap-2.5 text-[13px]">
            <Tag className="w-4 h-4 text-[#4F6BFF] fill-[#4F6BFF]/30 shrink-0" />
            <span>
              <span className="font-bold text-[#5E78FF]">Lowest fees</span>{' '}
              <span className="text-white/85">on blue chip tokens, anywhere.</span>
            </span>
          </div>
          <Info className="w-4 h-4 text-[#6B6A7E] shrink-0" />
        </motion.button>
      )}

      {/* Token / Perp Rows */}
      <div className="divide-y divide-white/[0.04]">
        {filteredList.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <p className="text-sm font-semibold text-[#8A899E]">
              {primaryTab === 'watchlist'
                ? 'No tokens in your watchlist yet.'
                : 'No tokens match the selected network filter.'}
            </p>
            {primaryTab === 'tokens' && (
              <button
                onClick={() => setSelectedChains(['All chains'])}
                className="text-xs font-bold text-[#4F6BFF] hover:underline"
              >
                Reset network filter
              </button>
            )}
          </div>
        ) : (
          <>
            {paginatedList.map((token) => {
              const flash = priceFlashes[token.symbol];
              const isUp = token.change24h >= 0;
              const displaySymbol = token.symbol.replace('-PERP', '');

              return (
                <motion.button
                  key={token.symbol}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    triggerHaptic(6);
                    navigate(`/token/${token.symbol}`);
                  }}
                  className="w-full flex items-center justify-between py-3.5 px-2 -mx-2 rounded-2xl hover:bg-white/[0.03] transition-colors text-left"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <TokenAvatar token={token} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[16px] font-bold text-white tracking-tight">
                          {displaySymbol}
                        </span>
                        {token.isPerp && token.maxLeverage && (
                          <span className="rounded-md bg-[#1D1B30] border border-white/[0.08] px-1.5 py-0.5 text-[10px] font-extrabold text-[#6D85FF]">
                            {token.maxLeverage}x
                          </span>
                        )}
                      </div>
                      <div className="text-[13px] text-[#8A899E] font-medium mt-0.5 tabular-nums truncate max-w-[170px] sm:max-w-[260px]">
                        {token.name} · {token.isPerp ? token.volume24h : token.marketCap}
                      </div>
                    </div>
                  </div>

                  <div className="text-right tabular-nums shrink-0">
                    <div
                      className={`text-[16px] font-bold text-white tracking-tight ${
                        flash === 'up' ? 'flash-up' : flash === 'down' ? 'flash-down' : ''
                      }`}
                    >
                      $
                      {token.price.toLocaleString('en-US', {
                        minimumFractionDigits: token.price < 0.05 ? 5 : 2,
                        maximumFractionDigits: token.price < 0.05 ? 5 : token.price < 5 ? 3 : 2,
                      })}
                    </div>
                    <div
                      className={`text-[13px] font-bold mt-0.5 flex items-center justify-end gap-1 ${
                        isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                      }`}
                    >
                      <span className="text-[10px]">{isUp ? '▲' : '▼'}</span>
                      <span>{Math.abs(token.change24h).toFixed(2)}%</span>
                    </div>
                  </div>
                </motion.button>
              );
            })}

            {/* Infinite Scroll Sentinel */}
            <div ref={loadMoreRef} className="py-5 flex flex-col items-center justify-center gap-2">
              {hasMore ? (
                <button
                  onClick={() => setVisibleCount((prev) => Math.min(filteredList.length, prev + 25))}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0E0C1A] border border-white/[0.08] px-4 py-2 text-xs font-bold text-[#8A899E] hover:text-white transition-colors"
                >
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4F6BFF]" />
                  Loading more ({paginatedList.length} of {filteredList.length})
                </button>
              ) : (
                <span className="text-[11px] font-semibold text-[#6B6A7E]">
                  Showing all {filteredList.length} markets
                </span>
              )}
            </div>
          </>
        )}
      </div>

      {/* Filter by Network Draggable Sheet (exact match to screenshot 170) */}
      <SpringSheet
        open={networkSheetOpen}
        onClose={() => setNetworkSheetOpen(false)}
        title="Filter by network"
      >
        <div className="space-y-2.5">
          {CHAINS.map((chain) => {
            const checked = draftChains.includes(chain);
            return (
              <motion.button
                key={chain}
                whileTap={{ scale: 0.98 }}
                onClick={() => toggleDraftChain(chain)}
                className="w-full flex items-center justify-between rounded-2xl bg-[#131122] hover:bg-[#19162B] border border-white/[0.06] px-4 py-3.5 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-xl bg-white text-[#06040F] flex items-center justify-center text-xs font-black">
                    {chain === 'All chains' ? '≡' : chain.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="text-[15px] font-semibold text-white">{chain}</span>
                </div>
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-all ${
                    checked
                      ? 'bg-[#4F6BFF] border-[#4F6BFF] text-white'
                      : 'border-white/20 bg-transparent'
                  }`}
                >
                  {checked && <Check className="w-4 h-4 stroke-[3]" />}
                </div>
              </motion.button>
            );
          })}

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={applyChainFilter}
            className="w-full mt-3 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-[15px] font-bold text-white shadow-fomo-blue"
          >
            Save
          </motion.button>
        </div>
      </SpringSheet>
    </div>
  );
};
