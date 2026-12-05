import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  History,
  Star,
  Share,
  Copy,
  Zap,
  Tag,
  Info,
  Delete,
  ChevronsRight,
  Sliders,
  Target,
  ShieldAlert,
} from 'lucide-react';
import { UserPosition, useFomoStore } from '../../context/FomoStoreContext';
import { TokenAvatar } from '../../components/fomo/FomoIcons';
import { FomoChart } from '../../components/fomo/FomoChart';
import { TradingViewChart } from '../../components/fomo/TradingViewChart';
import { SpringSheet } from '../../components/fomo/SpringSheet';
import { PositionSellSheet } from '../../components/fomo/PositionSellSheet';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

export const FomoTokenDetailPage: React.FC = () => {
  const { symbol } = useParams<{ symbol: string }>();
  const navigate = useNavigate();
  const {
    allAssets,
    traders,
    watchlist,
    toggleWatchlist,
    following,
    totalCash,
    tokensCash,
    perpsCash,
    positions,
    executeBuyToken,
    executeOpenPerp,
    executeOptionTrade,
    showToast,
  } = useFomoStore();

  const token =
    allAssets.find(
      (a) =>
        a.symbol.toLowerCase() === (symbol || 'BTC').toLowerCase() ||
        a.contractAddress.toLowerCase() === (symbol || '').toLowerCase()
    ) || allAssets[0];

  const [scrubPrice, setScrubPrice] = useState<number | null>(null);
  const [chartEngine, setChartEngine] = useState<'tradingview' | 'quick'>('tradingview');
  const [detailTab, setDetailTab] = useState<'holders' | 'feed' | 'about'>('holders');
  const [friendsOnly, setFriendsOnly] = useState(false);

  // User's open position(s) on this asset
  const openAssetPositions = positions.filter(
    (p) => p.status === 'open' && p.symbol.toLowerCase() === token.symbol.toLowerCase()
  );
  const [managePosId, setManagePosId] = useState<string | null>(null);
  const [showAllLots, setShowAllLots] = useState(false);
  const managedPosition: UserPosition | null = managePosId
    ? positions.find((p) => p.id === managePosId && p.status === 'open') || null
    : null;

  // Buy Order Sheet state (Market/Limit + TP/SL)
  const [buySheetOpen, setBuySheetOpen] = useState(false);
  const [buyAmountStr, setBuyAmountStr] = useState('100');
  const [buyOrderType, setBuyOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [buyLimitPrice, setBuyLimitPrice] = useState('');
  const [buyTpSlOpen, setBuyTpSlOpen] = useState(false);
  const [buyTpPrice, setBuyTpPrice] = useState('');
  const [buySlPrice, setBuySlPrice] = useState('');

  // Perps Order Sheet state (Market/Limit + Leverage + TP/SL)
  const [perpSheetOpen, setPerpSheetOpen] = useState(false);
  const [perpSide, setPerpSide] = useState<'Long' | 'Short'>('Long');
  const [perpOrderType, setPerpOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');
  const [perpLimitPrice, setPerpLimitPrice] = useState('');
  const [perpMarginStr, setPerpMarginStr] = useState('100');
  const [leverage, setLeverage] = useState(5);
  const [slTpOpen, setSlTpOpen] = useState(true);
  const [slPrice, setSlPrice] = useState('');
  const [tpPrice, setTpPrice] = useState('');

  // Stock Options Sheet state (Calls & Puts) with custom Strike Price & Order Price ($) inputs
  const [optionsSheetOpen, setOptionsSheetOpen] = useState(false);
  const [optionType, setOptionType] = useState<'CALL' | 'PUT'>('CALL');
  const [optionExpiry, setOptionExpiry] = useState<'1D' | '7D' | '14D' | '30D'>('7D');
  const [strikeOffsetPct, setStrikeOffsetPct] = useState<number>(0);
  const [customStrikeStr, setCustomStrikeStr] = useState<string>('');
  const [optionPriceInputStr, setOptionPriceInputStr] = useState<string>('50');
  const [optionContracts, setOptionContracts] = useState<number>(1);
  const [submittingOption, setSubmittingOption] = useState(false);

  const computedStrike = Number((token.price * (1 + strikeOffsetPct / 100)).toFixed(token.price < 1 ? 4 : 2));
  const optionStrike = customStrikeStr !== '' && parseFloat(customStrikeStr) > 0 ? parseFloat(customStrikeStr) : computedStrike;
  const premiumPerContract = Math.max(1, parseFloat(optionPriceInputStr) || 0);
  const optionTotalCost = Number((premiumPerContract * optionContracts).toFixed(2));
  const optionBreakeven =
    optionType === 'CALL'
      ? optionStrike + premiumPerContract / 10
      : Math.max(0.01, optionStrike - premiumPerContract / 10);

  const handleConfirmOption = async () => {
    if (optionTotalCost <= 0) return;
    setSubmittingOption(true);
    const ok = await executeOptionTrade({
      symbol: token.symbol,
      name: token.name,
      optionType,
      strikePrice: optionStrike,
      expiryDate: optionExpiry,
      contracts: optionContracts,
      premiumPerContract,
    });
    setSubmittingOption(false);
    if (ok) setOptionsSheetOpen(false);
  };

  const isStarred = watchlist.includes(token.symbol);
  const displayPrice = scrubPrice ?? token.price;
  const isUp = token.change24h >= 0;
  const priceDelta = displayPrice * (token.change24h / 100);
  const cleanSym = token.symbol.replace('-PERP', '');

  const handleKeyPress = (key: string) => {
    triggerHaptic(6);
    setBuyAmountStr((prev) => {
      if (key === 'del') {
        const next = prev.slice(0, -1);
        return next === '' ? '0' : next;
      }
      if (key === '.') {
        return prev.includes('.') ? prev : `${prev}.`;
      }
      if (prev === '0') return key;
      if (prev.length >= 8) return prev;
      return `${prev}${key}`;
    });
  };

  const pxDecimals = token.price < 1 ? 5 : 2;
  const effectiveBuyPrice =
    buyOrderType === 'LIMIT' && parseFloat(buyLimitPrice) > 0 ? parseFloat(buyLimitPrice) : token.price;
  const buyAmountNum = parseFloat(buyAmountStr) || 0;
  const buyTpNum = parseFloat(buyTpPrice);
  const buySlNum = parseFloat(buySlPrice);
  const buyEstProfit =
    buyAmountNum > 0 && !isNaN(buyTpNum) && buyTpNum > 0
      ? buyAmountNum * ((buyTpNum - effectiveBuyPrice) / effectiveBuyPrice)
      : null;
  const buyEstLoss =
    buyAmountNum > 0 && !isNaN(buySlNum) && buySlNum > 0
      ? buyAmountNum * ((buySlNum - effectiveBuyPrice) / effectiveBuyPrice)
      : null;
  const buyRr =
    buyEstProfit !== null && buyEstLoss !== null && buyEstProfit > 0 && buyEstLoss < 0
      ? (buyEstProfit / Math.abs(buyEstLoss)).toFixed(2)
      : null;

  const handleConfirmBuy = async () => {
    const val = parseFloat(buyAmountStr);
    if (!val || val <= 0) return;
    const ok = await executeBuyToken(token, val, {
      orderType: buyOrderType,
      limitPrice: buyOrderType === 'LIMIT' && parseFloat(buyLimitPrice) > 0 ? parseFloat(buyLimitPrice) : undefined,
      tpPrice: !isNaN(buyTpNum) && buyTpNum > 0 ? buyTpNum : undefined,
      slPrice: !isNaN(buySlNum) && buySlNum > 0 ? buySlNum : undefined,
    });
    if (ok) {
      setBuySheetOpen(false);
      setBuyTpPrice('');
      setBuySlPrice('');
    }
  };

  const marginNum = parseFloat(perpMarginStr) || 0;
  const leveragedSize = marginNum * leverage;
  const effectivePerpPrice =
    perpOrderType === 'LIMIT' && parseFloat(perpLimitPrice) > 0 ? parseFloat(perpLimitPrice) : token.price;
  const liqPrice =
    perpSide === 'Long'
      ? effectivePerpPrice * (1 - 0.9 / Math.max(1, leverage))
      : effectivePerpPrice * (1 + 0.9 / Math.max(1, leverage));

  const slInvalid =
    slPrice !== '' &&
    ((perpSide === 'Long' && parseFloat(slPrice) >= effectivePerpPrice) ||
      (perpSide === 'Short' && parseFloat(slPrice) <= effectivePerpPrice));

  const perpTpNum = parseFloat(tpPrice);
  const perpSlNum = parseFloat(slPrice);
  const perpEstProfit =
    marginNum > 0 && !isNaN(perpTpNum) && perpTpNum > 0
      ? marginNum *
        leverage *
        (perpSide === 'Long'
          ? (perpTpNum - effectivePerpPrice) / effectivePerpPrice
          : (effectivePerpPrice - perpTpNum) / effectivePerpPrice)
      : null;
  const perpEstLoss =
    marginNum > 0 && !isNaN(perpSlNum) && perpSlNum > 0
      ? marginNum *
        leverage *
        (perpSide === 'Long'
          ? (perpSlNum - effectivePerpPrice) / effectivePerpPrice
          : (effectivePerpPrice - perpSlNum) / effectivePerpPrice)
      : null;
  const perpRr =
    perpEstProfit !== null && perpEstLoss !== null && perpEstProfit > 0 && perpEstLoss < 0
      ? (perpEstProfit / Math.abs(perpEstLoss)).toFixed(2)
      : null;

  const handleConfirmPerp = async () => {
    if (marginNum <= 0) return;
    const ok = await executeOpenPerp(
      token,
      marginNum,
      perpSide,
      leverage,
      slPrice ? parseFloat(slPrice) : undefined,
      tpPrice ? parseFloat(tpPrice) : undefined,
      perpOrderType,
      perpOrderType === 'LIMIT' && parseFloat(perpLimitPrice) > 0 ? parseFloat(perpLimitPrice) : undefined
    );
    if (ok) {
      setPerpSheetOpen(false);
    }
  };

  const visibleHolders = traders.filter(
    (t) => !friendsOnly || following.includes(t.handle)
  );

  return (
    <div className="px-4 sm:px-6 pt-4 pb-28 space-y-5">
      {/* Top Bar (exact match to screenshot 225) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
          >
            <ChevronLeft className="w-6 h-6" />
          </motion.button>
          <TokenAvatar token={token} size="md" />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-extrabold text-white">{cleanSym}</span>
              {token.isPerp && (
                <span className="rounded bg-[#4F6BFF]/20 text-[#6D85FF] px-1.5 py-0.5 text-[10px] font-bold">
                  {token.maxLeverage}x
                </span>
              )}
            </div>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(token.contractAddress).catch(() => {});
                showToast('Contract address copied');
              }}
              className="flex items-center gap-1 text-xs text-[#8A899E] hover:text-white transition-colors"
            >
              <span>{token.name}</span>
              <Copy className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => showToast(`Viewing ${cleanSym} trade history`)}
            className="p-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
          >
            <History className="w-5 h-5" />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.85, rotate: isStarred ? -15 : 15 }}
            transition={SPRING_SNAPPY}
            onClick={() => toggleWatchlist(token.symbol)}
            className="p-2 rounded-full hover:bg-white/[0.06]"
          >
            <Star
              className={`w-5 h-5 transition-colors ${
                isStarred ? 'fill-[#4F6BFF] text-[#4F6BFF]' : 'text-[#8A899E] hover:text-white'
              }`}
            />
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => {});
              showToast('Link copied');
            }}
            className="p-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
          >
            <Share className="w-5 h-5" />
          </motion.button>
        </div>
      </div>

      {/* Price & Market Cap Row */}
      <div className="flex items-end justify-between">
        <div>
          <div className="text-[32px] sm:text-[38px] font-extrabold leading-none tracking-tight text-white tabular-nums">
            $
            {displayPrice.toLocaleString('en-US', {
              minimumFractionDigits: displayPrice < 0.05 ? 5 : 2,
              maximumFractionDigits: displayPrice < 0.05 ? 5 : 2,
            })}
          </div>
          <div
            className={`mt-1.5 flex items-center gap-1.5 text-sm font-bold tabular-nums ${
              isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
            }`}
          >
            <span className="text-[10px]">{isUp ? '▲' : '▼'}</span>
            <span>
              ${Math.abs(priceDelta).toLocaleString('en-US', { maximumFractionDigits: 2 })} (
              {Math.abs(token.change24h).toFixed(2)}%)
            </span>
            <span className="text-[#8A899E] font-medium">1h</span>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-extrabold text-white tabular-nums">
            {token.isPerp ? token.openInterest?.replace(' OI', '') : token.marketCap.replace(' MC', '')}
          </div>
          <div className="text-xs font-medium text-[#8A899E]">
            {token.isPerp ? 'Open interest' : 'Market cap'}
          </div>
        </div>
      </div>

      {/* Compact Aggregated User Position Bar (never overflows downward even with many buys) */}
      {openAssetPositions.length > 0 && (() => {
        const totalInvested = openAssetPositions.reduce((s, p) => s + p.investedUsd, 0);
        const totalQty = openAssetPositions.reduce((s, p) => s + p.quantity, 0);
        const totalPnlUsd = openAssetPositions.reduce((s, p) => {
          const isShortPos = p.side === 'Short';
          const ratio = isShortPos
            ? (p.entryPrice - token.price) / p.entryPrice
            : (token.price - p.entryPrice) / p.entryPrice;
          return s + p.investedUsd * p.leverage * ratio;
        }, 0);
        const combinedVal = Math.max(0, totalInvested + totalPnlUsd);
        const combinedPct = totalInvested > 0 ? (totalPnlUsd / totalInvested) * 100 : 0;
        const combinedUp = totalPnlUsd >= 0;
        const avgEntry =
          totalQty > 0
            ? openAssetPositions.reduce((s, p) => s + p.entryPrice * p.quantity, 0) / totalQty
            : openAssetPositions[0].entryPrice;
        const isMulti = openAssetPositions.length > 1;

        return (
          <div className="rounded-2xl bg-[#110F22] border border-[#4F6BFF]/30 overflow-hidden">
            <div
              onClick={() => {
                triggerHaptic(6);
                if (isMulti) {
                  setShowAllLots((v) => !v);
                } else {
                  setManagePosId(openAssetPositions[0].id);
                }
              }}
              className="p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#17142D] transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#6D85FF]">
                    Your {cleanSym} {isMulti ? 'Holdings' : openAssetPositions[0].isPerp ? `${openAssetPositions[0].leverage}x ${openAssetPositions[0].side}` : 'Holding'}
                  </span>
                  {isMulti && (
                    <span className="rounded-md bg-[#4F6BFF]/20 px-1.5 py-0.5 text-[10px] font-extrabold text-[#93A5FF]">
                      {openAssetPositions.length} orders {showAllLots ? '▴' : '▾'}
                    </span>
                  )}
                  {!isMulti && openAssetPositions[0].tpPrice && (
                    <span className="rounded bg-[#00D26A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00D26A]">
                      TP ${openAssetPositions[0].tpPrice.toLocaleString()}
                    </span>
                  )}
                  {!isMulti && openAssetPositions[0].slPrice && (
                    <span className="rounded bg-[#FF4D2E]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#FF4D2E]">
                      SL ${openAssetPositions[0].slPrice.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#8A899E] tabular-nums mt-0.5 truncate">
                  {totalQty.toFixed(4)} {cleanSym} · Avg ${avgEntry.toLocaleString('en-US', { maximumFractionDigits: pxDecimals })}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right tabular-nums">
                  <div className="text-sm font-extrabold text-white">${combinedVal.toFixed(2)}</div>
                  <div className={`text-xs font-bold ${combinedUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                    {combinedUp ? '▲' : '▼'} {Math.abs(combinedPct).toFixed(2)}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerHaptic(8);
                    if (isMulti) {
                      setShowAllLots((v) => !v);
                    } else {
                      setManagePosId(openAssetPositions[0].id);
                    }
                  }}
                  className="rounded-xl bg-[#FF4D2E]/15 hover:bg-[#FF4D2E]/25 border border-[#FF4D2E]/30 px-3 py-1.5 text-xs font-bold text-[#FF6B52]"
                >
                  {isMulti ? (showAllLots ? 'Hide' : 'Manage') : 'Sell / TP-SL'}
                </button>
              </div>
            </div>

            {/* Capped Scrollable Multi-Order Drawer */}
            {isMulti && showAllLots && (
              <div className="border-t border-white/[0.06] bg-[#0B0917] max-h-52 overflow-y-auto divide-y divide-white/[0.05]">
                {openAssetPositions.map((pos, idx) => {
                  const isShortPos = pos.side === 'Short';
                  const diffPct = isShortPos
                    ? ((pos.entryPrice - token.price) / pos.entryPrice) * 100 * pos.leverage
                    : ((token.price - pos.entryPrice) / pos.entryPrice) * 100 * pos.leverage;
                  const posVal = Math.max(0, pos.investedUsd * (1 + diffPct / 100));
                  const posUp = diffPct >= 0;
                  return (
                    <div
                      key={pos.id}
                      onClick={() => {
                        triggerHaptic(6);
                        setManagePosId(pos.id);
                      }}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-white/[0.03] cursor-pointer transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap text-xs">
                          <span className="font-bold text-white">
                            #{idx + 1} · {pos.isPerp ? `${pos.leverage}x ${pos.side}` : pos.isOption ? pos.optionType : 'Spot'}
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
                        <div className="text-[11px] text-[#8A899E] tabular-nums">
                          {pos.quantity.toFixed(4)} {cleanSym} · Entry ${pos.entryPrice.toLocaleString()}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-xs font-bold text-white">${posVal.toFixed(2)}</div>
                          <div className={`text-[10px] font-bold ${posUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                            {posUp ? '▲' : '▼'} {Math.abs(diffPct).toFixed(2)}%
                          </div>
                        </div>
                        <span className="rounded-lg bg-[#FF4D2E]/15 px-2.5 py-1 text-[11px] font-bold text-[#FF6B52]">
                          Sell
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Chart Engine Switcher + Live TradingView Widget */}
      <div className="space-y-3">
        <div className="flex items-center justify-end">
          <div className="inline-flex rounded-xl bg-[#0E0C1A] border border-white/[0.08] p-0.5 text-[11px] font-bold">
            <button
              onClick={() => {
                triggerHaptic(6);
                setChartEngine('tradingview');
              }}
              className={`px-3 py-1 rounded-lg transition-colors ${
                chartEngine === 'tradingview' ? 'bg-[#4F6BFF] text-white' : 'text-[#8A899E] hover:text-white'
              }`}
            >
              TradingView Live
            </button>
            <button
              onClick={() => {
                triggerHaptic(6);
                setChartEngine('quick');
              }}
              className={`px-3 py-1 rounded-lg transition-colors ${
                chartEngine === 'quick' ? 'bg-[#1D1B30] text-white' : 'text-[#8A899E] hover:text-white'
              }`}
            >
              Quick Scrub
            </button>
          </div>
        </div>

        {chartEngine === 'tradingview' ? (
          <TradingViewChart
            tvSymbol={token.tvSymbol || `BINANCE:${cleanSym}USDT`}
            symbolName={cleanSym}
            height={380}
          />
        ) : (
          <FomoChart
            basePrice={token.price}
            isPositive={isUp}
            onScrubPrice={setScrubPrice}
          />
        )}
      </div>

      {/* Detail Tabs: Holders | Feed | About */}
      <div className="border-b border-white/[0.08] flex">
        {(
          [
            { id: 'holders', label: `Holders (${token.holdersCount})` },
            { id: 'feed', label: 'Feed' },
            { id: 'about', label: 'About' },
          ] as const
        ).map((tab) => {
          const active = detailTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                triggerHaptic(6);
                setDetailTab(tab.id);
              }}
              className={`relative flex-1 py-3 text-sm font-bold transition-colors ${
                active ? 'text-white' : 'text-[#76758A] hover:text-white/80'
              }`}
            >
              {tab.label}
              {active && (
                <motion.div
                  layoutId="token-detail-tab"
                  transition={SPRING_TAB}
                  className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full bg-[#4F6BFF]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {detailTab === 'holders' && (
        <div className="space-y-4">
          {/* Friends Toggle Switch */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                triggerHaptic(6);
                setFriendsOnly((v) => !v);
              }}
              className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                friendsOnly ? 'bg-[#4F6BFF]' : 'bg-[#1D1B30] border border-white/15'
              }`}
            >
              <motion.div
                layout
                transition={SPRING_SNAPPY}
                className={`w-5 h-5 rounded-full bg-white shadow ${
                  friendsOnly ? 'ml-auto' : 'ml-0'
                }`}
              />
            </button>
            <span className="text-sm font-semibold text-white/80">Friends</span>
          </div>

          {/* Holders List */}
          <div className="space-y-3">
            {visibleHolders.map((t, i) => (
              <motion.button
                key={t.handle}
                whileTap={{ scale: 0.985 }}
                onClick={() => navigate(`/trader/${t.handle}`)}
                className="w-full rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.06] p-3.5 text-left transition-colors space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-xs font-extrabold text-white`}
                    >
                      {t.avatarText}
                    </div>
                    <div>
                      <div className="text-[15px] font-bold text-white">{t.name}</div>
                      <div className="text-xs text-[#8A899E]">
                        Avg. entry: {t.positions[0]?.avgEntry || token.marketCap}
                      </div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-[15px] font-bold text-white">
                      ${t.portfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div
                      className={`text-xs font-bold ${
                        t.pnl24h >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                      }`}
                    >
                      {t.pnl24h >= 0 ? '▲' : '▼'} {Math.abs(t.topTradePct / 10).toFixed(2)}%
                    </div>
                  </div>
                </div>
                {i === 0 && (
                  <div className="pl-12 text-xs text-white/80 leading-relaxed border-l-2 border-white/10 ml-5">
                    {cleanSym}: Watching breakout level and holding with high conviction.
                  </div>
                )}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {detailTab === 'feed' && (
        <div className="space-y-3">
          {traders.slice(0, 4).map((t) => (
            <div
              key={t.handle}
              className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-9 h-9 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-xs font-extrabold text-white`}
                >
                  {t.avatarText}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    {t.name}{' '}
                    <span className="text-[#00D26A] font-semibold">
                      {token.isPerp ? `opened ${token.maxLeverage}x Long` : 'bought'}
                    </span>
                  </div>
                  <div className="text-xs text-[#8A899E]">
                    $12.5K at ${token.price.toLocaleString()} · 5m ago
                  </div>
                </div>
              </div>
              <button
                onClick={() => navigate(`/trader/${t.handle}`)}
                className="text-xs font-bold text-[#4F6BFF]"
              >
                View
              </button>
            </div>
          ))}
        </div>
      )}

      {detailTab === 'about' && (
        <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-5 space-y-4">
          <p className="text-sm text-white/85 leading-relaxed">{token.about}</p>
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/[0.06] text-xs">
            <div>
              <div className="text-[#8A899E]">Network</div>
              <div className="font-bold text-white mt-0.5">{token.chain}</div>
            </div>
            <div>
              <div className="text-[#8A899E]">24h Volume</div>
              <div className="font-bold text-white mt-0.5">{token.volume24h}</div>
            </div>
            <div>
              <div className="text-[#8A899E]">Holders</div>
              <div className="font-bold text-white mt-0.5">{token.holdersCount}</div>
            </div>
            <div>
              <div className="text-[#8A899E]">Trading Fee</div>
              <div className="font-bold text-[#00D26A] mt-0.5">0.05%</div>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Bottom Trade Action Bar (exact match to screenshot 225) */}
      <div className="fixed bottom-20 lg:bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none">
        <div className="w-full max-w-3xl bg-gradient-to-t from-[#06040F] via-[#06040F]/95 to-transparent pt-6 pb-4 px-4 sm:px-6 pointer-events-auto">
          <div className="flex items-center justify-center gap-1.5 text-xs mb-2.5">
            <Tag className="w-3.5 h-3.5 text-[#4F6BFF]" />
            <span className="font-bold text-[#5E78FF]">Lowest fees: 0.05%</span>
            <Info className="w-3.5 h-3.5 text-[#6B6A7E]" />
          </div>

          {token.isPerp ? (
            <div className="grid grid-cols-3 gap-2.5">
              <motion.button
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(10);
                  setPerpSide('Long');
                  setPerpSheetOpen(true);
                }}
                className="rounded-2xl bg-[#00D26A] hover:bg-[#10E07A] py-3.5 text-sm sm:text-[15px] font-extrabold text-[#06040F] shadow-[0_8px_28px_rgba(0,210,106,0.3)]"
              >
                Long
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(10);
                  setPerpSide('Short');
                  setPerpSheetOpen(true);
                }}
                className="rounded-2xl bg-[#FF4D2E] hover:bg-[#FF6347] py-3.5 text-sm sm:text-[15px] font-extrabold text-white shadow-[0_8px_28px_rgba(255,77,46,0.3)]"
              >
                Short
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(10);
                  setOptionsSheetOpen(true);
                }}
                className="rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-sm sm:text-[15px] font-extrabold text-white shadow-fomo-blue"
              >
                Options
              </motion.button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(10);
                  setBuySheetOpen(true);
                }}
                className="flex-1 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-[15px] font-bold text-white shadow-fomo-blue"
              >
                {totalCash > 0 ? `Buy ${cleanSym}` : 'Deposit to buy'}
              </motion.button>
              {openAssetPositions.length > 0 && (
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    triggerHaptic(10);
                    setManagePosId(openAssetPositions[0].id);
                  }}
                  className="px-5 py-3.5 rounded-2xl bg-[#FF4D2E] hover:bg-[#FF6347] text-sm font-extrabold text-white shadow-[0_8px_24px_rgba(255,77,46,0.28)]"
                >
                  Sell
                </motion.button>
              )}
              <motion.button
                whileTap={{ scale: 0.94 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(8);
                  setOptionsSheetOpen(true);
                }}
                className="px-4 py-3.5 rounded-2xl bg-[#161426] hover:bg-[#1E1C33] border border-white/[0.08] text-xs font-extrabold text-[#6D85FF]"
              >
                Options
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                transition={SPRING_SNAPPY}
                onClick={() => executeBuyToken(token, 50)}
                title="Instant $50 Quick Buy"
                className="px-3.5 py-3.5 rounded-2xl bg-[#161426] hover:bg-[#1E1C33] border border-white/[0.08] flex items-center justify-center text-white"
              >
                <Zap className="w-5 h-5 fill-white" />
              </motion.button>
            </div>
          )}
        </div>
      </div>

      {/* ================= PRO SPOT BUY ORDER SHEET (Market/Limit + TP/SL + R:R) ================= */}
      <SpringSheet open={buySheetOpen} onClose={() => setBuySheetOpen(false)} title={`Buy ${cleanSym}`}>
        <div className="space-y-4">
          {/* Token Summary Header + Order Type */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <TokenAvatar token={token} size="sm" />
              <div>
                <div className="text-sm font-extrabold text-white">{cleanSym}</div>
                <div className="text-xs text-[#8A899E] tabular-nums">
                  ${token.price.toLocaleString('en-US', { maximumFractionDigits: pxDecimals })}
                </div>
              </div>
            </div>
            <div className="inline-flex p-0.5 rounded-xl bg-[#0A0815] border border-white/[0.08] text-xs font-bold">
              {(['MARKET', 'LIMIT'] as const).map((ot) => (
                <button
                  key={ot}
                  type="button"
                  onClick={() => {
                    triggerHaptic(5);
                    setBuyOrderType(ot);
                    if (ot === 'LIMIT' && !buyLimitPrice) {
                      setBuyLimitPrice(token.price.toFixed(pxDecimals));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    buyOrderType === ot ? 'bg-[#4F6BFF] text-white' : 'text-[#8A899E] hover:text-white'
                  }`}
                >
                  {ot === 'MARKET' ? 'Market' : 'Limit'}
                </button>
              ))}
            </div>
          </div>

          {/* Limit Price Input when LIMIT selected */}
          {buyOrderType === 'LIMIT' && (
            <div className="rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#8A899E]">Limit Price ($)</span>
              <input
                type="number"
                step="any"
                value={buyLimitPrice}
                onChange={(e) => setBuyLimitPrice(e.target.value)}
                className="w-36 bg-transparent text-right text-sm font-extrabold text-white outline-none tabular-nums"
              />
            </div>
          )}

          {/* Direct Amount Input */}
          <div className="rounded-2xl bg-[#110F1E] border border-white/[0.08] p-4 text-center space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8A899E]">
              Order Amount (USD)
            </div>
            <div className="inline-flex items-baseline justify-center">
              <span className="text-3xl font-extrabold text-[#6B6A7E]">$</span>
              <input
                type="number"
                step="any"
                min="0"
                value={buyAmountStr}
                onChange={(e) => setBuyAmountStr(e.target.value)}
                className="w-40 bg-transparent text-center text-4xl font-extrabold text-white outline-none tabular-nums"
              />
            </div>
            {buyAmountNum > 0 && (
              <div className="text-xs font-semibold text-[#8A899E] tabular-nums">
                ≈ {(buyAmountNum / effectiveBuyPrice).toFixed(4)} {cleanSym}
              </div>
            )}
          </div>

          {/* Quick Amount & Balance % Pills */}
          <div className="grid grid-cols-5 gap-1.5">
            {['50', '100', '500'].map((p) => (
              <motion.button
                key={p}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  setBuyAmountStr(p);
                }}
                className={`rounded-xl py-2 text-xs font-bold tabular-nums border transition-colors ${
                  buyAmountStr === p
                    ? 'bg-white text-[#06040F] border-white'
                    : 'bg-[#141224] text-white border-white/[0.06]'
                }`}
              >
                ${p}
              </motion.button>
            ))}
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setBuyAmountStr(Math.max(10, Math.floor(tokensCash * 0.5)).toString());
              }}
              className="rounded-xl py-2 text-xs font-bold bg-[#141224] text-[#6D85FF] border border-white/[0.06]"
            >
              50%
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setBuyAmountStr(Math.max(10, Math.floor(tokensCash)).toString());
              }}
              className="rounded-xl py-2 text-xs font-bold bg-[#4F6BFF]/20 text-[#6D85FF] border border-[#4F6BFF]/30"
            >
              MAX
            </motion.button>
          </div>

          {/* Expandable TP / SL Section */}
          <div className="rounded-2xl bg-[#110F1E] border border-white/[0.08] p-3.5 space-y-3">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(5);
                setBuyTpSlOpen((v) => !v);
              }}
              className="w-full flex items-center justify-between text-xs font-bold"
            >
              <span className="flex items-center gap-1.5 text-white">
                <Sliders className="w-3.5 h-3.5 text-[#4F6BFF]" />
                Take Profit / Stop Loss (Optional)
              </span>
              <span className="text-[#6D85FF]">{buyTpSlOpen ? 'Hide' : 'Configure'}</span>
            </button>

            {buyTpSlOpen && (
              <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 font-bold text-[#00D26A]">
                      <Target className="w-3 h-3" /> Take Profit ($)
                    </span>
                    {buyEstProfit !== null && (
                      <span className="font-bold text-[#00D26A] tabular-nums">
                        +${buyEstProfit.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    value={buyTpPrice}
                    onChange={(e) => setBuyTpPrice(e.target.value)}
                    placeholder={`Above $${effectiveBuyPrice.toFixed(pxDecimals)}`}
                    className="w-full rounded-xl bg-[#0A0815] border border-white/10 focus:border-[#00D26A] px-3 py-2 text-xs font-bold text-white outline-none"
                  />
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 25, 50, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() =>
                          setBuyTpPrice((effectiveBuyPrice * (1 + pct / 100)).toFixed(pxDecimals))
                        }
                        className="py-1 rounded-lg bg-[#00D26A]/10 hover:bg-[#00D26A]/20 text-[10px] font-bold text-[#00D26A]"
                      >
                        +{pct}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="flex items-center gap-1 font-bold text-[#FF4D2E]">
                      <ShieldAlert className="w-3 h-3" /> Stop Loss ($)
                    </span>
                    {buyEstLoss !== null && (
                      <span className="font-bold text-[#FF4D2E] tabular-nums">
                        -${Math.abs(buyEstLoss).toFixed(2)}
                      </span>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    value={buySlPrice}
                    onChange={(e) => setBuySlPrice(e.target.value)}
                    placeholder={`Below $${effectiveBuyPrice.toFixed(pxDecimals)}`}
                    className="w-full rounded-xl bg-[#0A0815] border border-white/10 focus:border-[#FF4D2E] px-3 py-2 text-xs font-bold text-white outline-none"
                  />
                  <div className="grid grid-cols-3 gap-1.5">
                    {[5, 10, 20].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() =>
                          setBuySlPrice((effectiveBuyPrice * (1 - pct / 100)).toFixed(pxDecimals))
                        }
                        className="py-1 rounded-lg bg-[#FF4D2E]/10 hover:bg-[#FF4D2E]/20 text-[10px] font-bold text-[#FF4D2E]"
                      >
                        -{pct}%
                      </button>
                    ))}
                  </div>
                </div>

                {buyRr && (
                  <div className="flex items-center justify-between rounded-lg bg-[#4F6BFF]/10 px-3 py-1.5 text-[11px]">
                    <span className="text-[#9B9AB0]">Risk / Reward</span>
                    <span className="font-extrabold text-[#6D85FF]">1 : {buyRr}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Balance & Confirm CTA */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#8A899E] px-1">
              <span>Available Cash</span>
              <span className="font-bold text-white tabular-nums">
                ${totalCash.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={buyAmountNum <= 0}
              onClick={handleConfirmBuy}
              className={`w-full flex items-center justify-between rounded-2xl p-1.5 transition-all ${
                buyAmountNum > 0
                  ? 'bg-[#4F6BFF] hover:bg-[#5E78FF] text-white shadow-fomo-blue'
                  : 'bg-[#141224] text-[#6B6A7E] border border-white/[0.06]'
              }`}
            >
              <span className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <ChevronsRight className="w-5 h-5" />
              </span>
              <span className="text-[15px] font-bold">
                {buyAmountNum > 0
                  ? `Confirm ${buyOrderType === 'LIMIT' ? 'Limit ' : ''}Buy $${buyAmountNum.toLocaleString()} ${cleanSym}`
                  : 'Enter an amount'}
              </span>
              <span className="w-11" />
            </motion.button>
          </div>
        </div>
      </SpringSheet>

      {/* ================= PERPS LEVERAGED ORDER & SL/TP SHEET ================= */}
      <SpringSheet open={perpSheetOpen} onClose={() => setPerpSheetOpen(false)}>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <TokenAvatar token={token} size="sm" />
              <div>
                <div className="text-sm font-extrabold text-white">{cleanSym}</div>
                <div className="text-xs text-[#8A899E] tabular-nums">
                  Mark ${token.price.toLocaleString('en-US', { maximumFractionDigits: pxDecimals })}
                </div>
              </div>
            </div>
            <div className="inline-flex p-0.5 rounded-xl bg-[#0A0815] border border-white/[0.08] text-xs font-bold">
              {(['MARKET', 'LIMIT'] as const).map((ot) => (
                <button
                  key={ot}
                  type="button"
                  onClick={() => {
                    triggerHaptic(5);
                    setPerpOrderType(ot);
                    if (ot === 'LIMIT' && !perpLimitPrice) {
                      setPerpLimitPrice(token.price.toFixed(pxDecimals));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg transition-colors ${
                    perpOrderType === ot ? 'bg-[#4F6BFF] text-white' : 'text-[#8A899E] hover:text-white'
                  }`}
                >
                  {ot === 'MARKET' ? 'Market' : 'Limit'}
                </button>
              ))}
            </div>
          </div>

          {perpOrderType === 'LIMIT' && (
            <div className="rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#8A899E]">Entry Limit Price ($)</span>
              <input
                type="number"
                step="any"
                value={perpLimitPrice}
                onChange={(e) => setPerpLimitPrice(e.target.value)}
                className="w-36 bg-transparent text-right text-sm font-extrabold text-white outline-none tabular-nums"
              />
            </div>
          )}

          {/* Leveraged Size */}
          <div className="text-center space-y-1">
            <div className="text-xs text-[#8A899E]">
              Leveraged size{' '}
              <span className="text-white font-bold tabular-nums">
                ${leveragedSize.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
            <div className="inline-flex items-baseline justify-center">
              <span className="text-4xl font-extrabold text-[#6B6A7E]">$</span>
              <input
                type="number"
                value={perpMarginStr}
                onChange={(e) => setPerpMarginStr(e.target.value)}
                className="w-44 bg-transparent text-center text-5xl font-extrabold text-white outline-none tabular-nums"
              />
            </div>
          </div>

          {/* Leverage Slider */}
          <div className="space-y-2 rounded-2xl bg-[#121020] border border-white/[0.06] p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#8A899E] font-semibold">Leverage</span>
              <span className="text-[#4F6BFF] font-extrabold text-sm tabular-nums">{leverage}x</span>
            </div>
            <input
              type="range"
              min={1}
              max={token.maxLeverage || 50}
              value={leverage}
              onChange={(e) => {
                triggerHaptic(4);
                setLeverage(Number(e.target.value));
              }}
              className="w-full accent-[#4F6BFF] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-[#6B6A7E] font-mono">
              <span>1x</span>
              <span>5x</span>
              <span>10x</span>
              <span>{token.maxLeverage || 50}x</span>
            </div>
          </div>

          {/* Liquidation & SL/TP row */}
          <div className="flex items-center justify-between text-xs px-1">
            <div>
              <div className="text-[#8A899E]">Est. Liquidation</div>
              <div className="font-bold text-amber-400 tabular-nums mt-0.5">
                {leverage > 1 ? `$${liqPrice.toFixed(pxDecimals)}` : 'None'}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[#8A899E]">Stop Loss / Take Profit</div>
              <button
                type="button"
                onClick={() => setSlTpOpen((v) => !v)}
                className="mt-0.5 font-bold text-[#4F6BFF] hover:underline flex items-center gap-1 ml-auto"
              >
                <Sliders className="w-3 h-3" />
                {slTpOpen ? 'Hide SL/TP' : slPrice || tpPrice ? 'Edit SL/TP' : 'Add SL/TP'}
              </button>
            </div>
          </div>

          {/* Expandable Stop Loss and Take Profit panel with % presets & R:R */}
          {slTpOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="rounded-2xl bg-[#110F1E] border border-white/[0.08] p-3.5 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-bold text-[#00D26A]">
                    <Target className="w-3 h-3" /> Take Profit ($)
                  </span>
                  {perpEstProfit !== null && (
                    <span className="font-bold text-[#00D26A] tabular-nums">
                      +${perpEstProfit.toFixed(2)}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="any"
                  value={tpPrice}
                  onChange={(e) => setTpPrice(e.target.value)}
                  placeholder="TP Price"
                  className="w-full rounded-xl bg-[#0B0916] border border-white/10 focus:border-[#00D26A] px-3 py-2 text-xs font-bold text-white outline-none"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {[25, 50, 100].map((roe) => (
                    <button
                      key={roe}
                      type="button"
                      onClick={() => {
                        const move = roe / Math.max(1, leverage) / 100;
                        const px =
                          perpSide === 'Long'
                            ? effectivePerpPrice * (1 + move)
                            : effectivePerpPrice * (1 - move);
                        setTpPrice(Math.max(0.00001, px).toFixed(pxDecimals));
                      }}
                      className="py-1 rounded-lg bg-[#00D26A]/10 hover:bg-[#00D26A]/20 text-[10px] font-bold text-[#00D26A]"
                    >
                      +{roe}% ROE
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 font-bold text-[#FF4D2E]">
                    <ShieldAlert className="w-3 h-3" /> Stop Loss ($)
                  </span>
                  {perpEstLoss !== null && (
                    <span className="font-bold text-[#FF4D2E] tabular-nums">
                      -${Math.abs(perpEstLoss).toFixed(2)}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="any"
                  value={slPrice}
                  onChange={(e) => setSlPrice(e.target.value)}
                  placeholder="SL Price"
                  className={`w-full rounded-xl bg-[#0B0916] border px-3 py-2 text-xs font-bold text-white outline-none ${
                    slInvalid ? 'border-[#FF4D2E]' : 'border-white/10 focus:border-[#FF4D2E]'
                  }`}
                />
                {slInvalid && (
                  <div className="text-[11px] font-semibold text-[#FF4D2E]">
                    {perpSide === 'Long' ? 'Must be < entry price' : 'Must be > entry price'}
                  </div>
                )}
                <div className="grid grid-cols-3 gap-1.5">
                  {[15, 25, 50].map((roe) => (
                    <button
                      key={roe}
                      type="button"
                      onClick={() => {
                        const move = roe / Math.max(1, leverage) / 100;
                        const px =
                          perpSide === 'Long'
                            ? effectivePerpPrice * (1 - move)
                            : effectivePerpPrice * (1 + move);
                        setSlPrice(Math.max(0.00001, px).toFixed(pxDecimals));
                      }}
                      className="py-1 rounded-lg bg-[#FF4D2E]/10 hover:bg-[#FF4D2E]/20 text-[10px] font-bold text-[#FF4D2E]"
                    >
                      -{roe}% ROE
                    </button>
                  ))}
                </div>
              </div>

              {perpRr && (
                <div className="flex items-center justify-between rounded-lg bg-[#4F6BFF]/10 px-3 py-1.5 text-[11px]">
                  <span className="text-[#9B9AB0]">Risk / Reward</span>
                  <span className="font-extrabold text-[#6D85FF]">1 : {perpRr}</span>
                </div>
              )}
            </motion.div>
          )}

          {/* Quick Margin & Cash % Presets */}
          <div className="grid grid-cols-5 gap-1.5">
            {['25', '100', '300'].map((p) => (
              <motion.button
                key={p}
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => setPerpMarginStr(p)}
                className={`rounded-xl py-2 text-xs font-bold tabular-nums border ${
                  perpMarginStr === p
                    ? 'bg-white text-[#06040F] border-white'
                    : 'bg-[#141224] text-white border-white/[0.06]'
                }`}
              >
                ${p}
              </motion.button>
            ))}
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => setPerpMarginStr(Math.max(10, Math.floor((perpsCash || totalCash) * 0.5)).toString())}
              className="rounded-xl py-2 text-xs font-bold bg-[#141224] text-[#6D85FF] border border-white/[0.06]"
            >
              50%
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={() => setPerpMarginStr(Math.max(10, Math.floor(perpsCash || totalCash)).toString())}
              className="rounded-xl py-2 text-xs font-bold bg-[#4F6BFF]/20 text-[#6D85FF] border border-[#4F6BFF]/30"
            >
              MAX
            </motion.button>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={marginNum <= 0 || slInvalid}
            onClick={handleConfirmPerp}
            className={`w-full rounded-2xl py-3.5 text-[15px] font-extrabold transition-colors disabled:opacity-40 ${
              perpSide === 'Long'
                ? 'bg-[#00D26A] text-[#06040F]'
                : 'bg-[#FF4D2E] text-white'
            }`}
          >
            Open {leverage}x {perpSide} · ${leveragedSize.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </motion.button>
        </div>
      </SpringSheet>

      {/* Holding Detail, Partial/Full Sell & TP/SL Editor Sheet */}
      <PositionSellSheet
        position={managedPosition}
        onClose={() => setManagePosId(null)}
      />

      {/* ================= STOCK / ASSET OPTIONS CHAIN SHEET (CALLS & PUTS) ================= */}
      <SpringSheet
        open={optionsSheetOpen}
        onClose={() => setOptionsSheetOpen(false)}
        title={`${cleanSym} Options Chain`}
      >
        <div className="space-y-4">
          {/* CALL / PUT Switcher */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#121020] p-1 border border-white/[0.06]">
            {(['CALL', 'PUT'] as const).map((t) => (
              <button
                key={t}
                onClick={() => {
                  triggerHaptic(6);
                  setOptionType(t);
                }}
                className={`rounded-xl py-2.5 text-sm font-extrabold transition-all ${
                  optionType === t
                    ? t === 'CALL'
                      ? 'bg-[#00D26A] text-[#06040F]'
                      : 'bg-[#FF4D2E] text-white'
                    : 'text-[#8A899E] hover:text-white'
                }`}
              >
                {t === 'CALL' ? 'Buy Call (Bullish)' : 'Buy Put (Bearish)'}
              </button>
            ))}
          </div>

          {/* Expiry Selector */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#8A899E]">Expiration</div>
            <div className="grid grid-cols-4 gap-2">
              {(['1D', '7D', '14D', '30D'] as const).map((exp) => (
                <button
                  key={exp}
                  onClick={() => setOptionExpiry(exp)}
                  className={`rounded-xl py-2 text-xs font-bold border transition-colors ${
                    optionExpiry === exp
                      ? 'bg-white text-[#06040F] border-white'
                      : 'bg-[#121020] text-[#8A899E] border-white/[0.06]'
                  }`}
                >
                  {exp}
                </button>
              ))}
            </div>
          </div>

          {/* Strike Price Input + Quick Ladder */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-[#8A899E]">
              <span className="font-semibold">Strike Price ($)</span>
              <span>Spot: ${token.price.toLocaleString()}</span>
            </div>
            <input
              type="number"
              step="any"
              value={customStrikeStr !== '' ? customStrikeStr : String(computedStrike)}
              onChange={(e) => setCustomStrikeStr(e.target.value)}
              placeholder={`Strike price (Spot $${token.price})`}
              className="w-full rounded-xl bg-[#121020] border border-white/[0.1] px-3.5 py-2.5 text-sm font-extrabold text-white outline-none focus:border-[#4F6BFF] tabular-nums"
            />
            <div className="grid grid-cols-5 gap-1.5">
              {[-5, -2, 0, 2, 5].map((pct) => {
                const st = Number((token.price * (1 + pct / 100)).toFixed(token.price < 1 ? 4 : 2));
                const active = customStrikeStr === '' && strikeOffsetPct === pct;
                return (
                  <button
                    key={pct}
                    onClick={() => {
                      triggerHaptic(6);
                      setStrikeOffsetPct(pct);
                      setCustomStrikeStr('');
                    }}
                    className={`rounded-xl py-1.5 text-[11px] font-bold border transition-all ${
                      active
                        ? 'bg-[#4F6BFF]/20 border-[#4F6BFF] text-white'
                        : 'bg-[#121020] border-white/[0.06] text-[#8A899E] hover:text-white'
                    }`}
                  >
                    {pct === 0 ? 'ATM' : `${pct > 0 ? '+' : ''}${pct}%`}
                    <div className="text-[9px] opacity-75 tabular-nums">${st}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Option Price / Investment Input ($) */}
          <div className="rounded-2xl bg-[#121020] border border-white/[0.08] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#8A899E]">Price per Contract (USD)</span>
              <span className="text-[11px] text-[#8A899E]">Available: ${totalCash.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-extrabold text-[#6B6A7E]">$</span>
              <input
                type="number"
                step="any"
                min="1"
                value={optionPriceInputStr}
                onChange={(e) => setOptionPriceInputStr(e.target.value)}
                placeholder="50.00"
                className="flex-1 bg-transparent text-2xl font-extrabold text-white outline-none tabular-nums"
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {['25', '50', '100', '250', '500'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => {
                    triggerHaptic(6);
                    setOptionPriceInputStr(preset);
                  }}
                  className={`rounded-lg py-1.5 text-[11px] font-bold tabular-nums border ${
                    optionPriceInputStr === preset
                      ? 'bg-white text-[#06040F] border-white'
                      : 'bg-[#1A182D] text-white border-white/[0.06]'
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          {/* Contracts & Summary */}
          <div className="rounded-2xl bg-[#121020] border border-white/[0.06] p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8A899E] font-semibold">Contracts</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 5, 10].map((c) => (
                  <button
                    key={c}
                    onClick={() => setOptionContracts(c)}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      optionContracts === c ? 'bg-white text-[#06040F]' : 'bg-[#1D1B30] text-white'
                    }`}
                  >
                    {c}x
                  </button>
                ))}
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-[#8A899E]">Breakeven Price</span>
              <span className="font-bold text-white tabular-nums">${optionBreakeven.toFixed(2)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-white/[0.06] text-sm">
              <span className="font-bold text-white">Total Cost</span>
              <span className="font-extrabold text-white tabular-nums">${optionTotalCost.toFixed(2)}</span>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={submittingOption || optionTotalCost <= 0}
            onClick={handleConfirmOption}
            className={`w-full rounded-2xl py-3.5 text-sm font-extrabold transition-colors disabled:opacity-40 ${
              optionType === 'CALL'
                ? 'bg-[#00D26A] text-[#06040F]'
                : 'bg-[#FF4D2E] text-white'
            }`}
          >
            {submittingOption
              ? 'Placing Option...'
              : `Buy ${optionContracts}x $${optionStrike} ${optionType} · $${optionTotalCost.toFixed(2)}`}
          </motion.button>
        </div>
      </SpringSheet>
    </div>
  );
};
