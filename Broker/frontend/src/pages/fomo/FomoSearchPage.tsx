import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, X, ClipboardPaste, Loader2, Sparkles } from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { FomoToken } from '../../data/fomoData';
import { apiRequest } from '../../services/api';
import { FomoLogoMark, TokenAvatar } from '../../components/fomo/FomoIcons';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

const SEARCH_TABS = ['All', 'Tokens', 'Perps', 'Contract', 'Traders', 'Clans'] as const;

export const FomoSearchPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    tokens,
    perps,
    allAssets,
    traders,
    clans,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    registerOnchainToken,
    showToast,
  } = useFomoStore();

  const [tab, setTab] = useState<(typeof SEARCH_TABS)[number]>('All');
  const [query, setQuery] = useState('');
  const [onchainResults, setOnchainResults] = useState<FomoToken[]>([]);
  const [lookingUp, setLookingUp] = useState(false);

  const q = query.trim().toLowerCase();
  const isContractLike =
    /^0x[a-fA-F0-9]{10,}$/.test(query.trim()) ||
    /^[1-9A-HJ-NP-Za-km-z]{24,44}$/.test(query.trim());

  // Live debounced onchain contract / DexScreener lookup
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 3) {
      setOnchainResults([]);
      setLookingUp(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLookingUp(true);
      try {
        const res = await apiRequest<{ ok: boolean; results: FomoToken[] }>(
          `/api/fomo/token-lookup/?q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok && Array.isArray(res.results)) {
          setOnchainResults(res.results);
        }
      } catch {
        setOnchainResults([]);
      } finally {
        setLookingUp(false);
      }
    }, isContractLike ? 150 : 420);

    return () => clearTimeout(timer);
  }, [query, isContractLike]);

  const matchingTokens = tokens.filter(
    (t) =>
      !q ||
      t.symbol.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.contractAddress.toLowerCase().includes(q)
  );
  const matchingPerps = perps.filter(
    (p) =>
      !q ||
      p.symbol.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.perpCategory || '').toLowerCase().includes(q)
  );
  const matchingTraders = traders.filter(
    (tr) => !q || tr.name.toLowerCase().includes(q) || tr.handle.toLowerCase().includes(q)
  );
  const matchingClans = clans.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.tag.toLowerCase().includes(q)
  );

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setQuery(text.trim());
        showToast('Pasted contract / query');
      }
    } catch {
      showToast('Clipboard access unavailable');
    }
  };

  const openOnchainToken = (tok: FomoToken) => {
    registerOnchainToken(tok);
    addRecentSearch(tok.symbol);
    navigate(`/token/${encodeURIComponent(tok.contractAddress || tok.symbol)}`);
  };

  const recentAssets = recentSearches
    .map((sym) => allAssets.find((a) => a.symbol === sym))
    .filter(Boolean);

  return (
    <div className="px-4 sm:px-6 pt-5 pb-10 space-y-5">
      {/* Sticky Search Header */}
      <div className="sticky top-0 z-30 bg-[#06040F]/95 backdrop-blur-xl py-2 -mx-4 px-4 sm:-mx-6 sm:px-6 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex-1 flex items-center gap-2.5 rounded-full bg-[#161426] border border-white/[0.1] px-4 py-2.5 focus-within:border-[#4F6BFF] transition-colors">
            {lookingUp ? (
              <Loader2 className="w-4 h-4 text-[#4F6BFF] animate-spin shrink-0" />
            ) : (
              <Search className="w-4 h-4 text-[#8A899E] shrink-0" />
            )}
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ticker or paste SOL / ETH / BNB / Base contract..."
              autoFocus
              className="flex-1 bg-transparent text-sm text-white placeholder-[#8A899E] outline-none"
            />
            <motion.button
              whileTap={{ scale: 0.92 }}
              onClick={handlePaste}
              className="rounded-full bg-[#242138] hover:bg-[#2F2B48] px-3 py-1 text-xs font-bold text-white flex items-center gap-1 shrink-0"
            >
              <ClipboardPaste className="w-3 h-3" />
              Paste
            </motion.button>
          </div>
          {query && (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setQuery('')}
              className="w-10 h-10 rounded-full bg-[#161426] border border-white/[0.1] flex items-center justify-center text-white shrink-0"
            >
              <X className="w-4 h-4" />
            </motion.button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {SEARCH_TABS.map((t) => {
            const active = tab === t;
            return (
              <motion.button
                key={t}
                whileTap={{ scale: 0.94 }}
                onClick={() => {
                  triggerHaptic(6);
                  setTab(t);
                }}
                className={`shrink-0 rounded-xl px-3.5 py-1.5 text-[13px] font-bold border transition-all ${
                  active
                    ? 'bg-[#222038] border-white/[0.16] text-white'
                    : 'bg-[#0B0916] border-white/[0.06] text-[#8A899E] hover:text-white'
                }`}
              >
                {t}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Live Onchain Contract Address Results (Solana, ETH, BNB, Base, Arbitrum) */}
      {(onchainResults.length > 0 || (isContractLike && lookingUp)) && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6D85FF]">
              <Sparkles className="w-3.5 h-3.5" />
              Live Onchain Contract Lookup (SOL / ETH / BNB / Base)
            </span>
            {lookingUp && <span className="text-[11px] text-[#8A899E]">Resolving...</span>}
          </div>

          <div className="space-y-2">
            {onchainResults.map((tok, idx) => {
              const isUp = tok.change24h >= 0;
              return (
                <motion.button
                  key={`${tok.contractAddress}-${idx}`}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.985 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => openOnchainToken(tok)}
                  className="w-full flex items-center justify-between rounded-2xl bg-[#100E22] hover:bg-[#171430] border border-[#4F6BFF]/30 p-3.5 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TokenAvatar token={tok} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white">{tok.symbol}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#4F6BFF]/20 text-[#6D85FF]">
                          {tok.chain}
                        </span>
                      </div>
                      <div className="text-xs text-[#8A899E] truncate max-w-[200px] sm:max-w-[320px]">
                        {tok.name} · {tok.marketCap}
                      </div>
                      <div className="text-[10px] font-mono text-[#6B6A7E] truncate max-w-[210px] sm:max-w-[340px]">
                        {tok.contractAddress}
                      </div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums shrink-0 pl-2">
                    <div className="text-sm font-bold text-white">
                      ${tok.price < 0.01 ? tok.price.toFixed(6) : tok.price.toLocaleString('en-US', { maximumFractionDigits: 4 })}
                    </div>
                    <div className={`text-xs font-bold ${isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                      {isUp ? '▲' : '▼'} {Math.abs(tok.change24h).toFixed(2)}%
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Empty Query -> Recents */}
      {!q && tab === 'All' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-[#8A899E]">Recents</span>
            {recentAssets.length > 0 && (
              <button
                onClick={clearRecentSearches}
                className="text-xs font-semibold text-[#8A899E] hover:text-white"
              >
                Clear all
              </button>
            )}
          </div>

          {recentAssets.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3 opacity-60">
              <FomoLogoMark className="w-16 h-10 text-[#6B6A7E]" />
              <p className="text-sm font-medium text-[#8A899E]">
                Search 100+ Crypto, Stocks, Indices, Bonds, FX or paste any contract address
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentAssets.map((asset) => {
                if (!asset) return null;
                const isUp = asset.change24h >= 0;
                return (
                  <motion.button
                    key={asset.symbol}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => navigate(`/token/${asset.symbol}`)}
                    className="w-full flex items-center justify-between rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.06] p-3 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <TokenAvatar token={asset} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-white">
                            {asset.symbol.replace('-PERP', '')}
                          </span>
                          {asset.isPerp && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1D1B30] text-[#6D85FF]">
                              {asset.maxLeverage}x
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8A899E]">{asset.marketCap}</div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-white">
                        ${asset.price.toLocaleString('en-US', { maximumFractionDigits: asset.price < 1 ? 5 : 2 })}
                      </div>
                      <div className={`text-xs font-bold ${isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                        {isUp ? '▲' : '▼'} {Math.abs(asset.change24h).toFixed(2)}%
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tokens & Perps Results */}
          {(tab === 'All' || tab === 'Tokens' || tab === 'Perps') && (
            <div className="space-y-2">
              {(tab === 'Perps'
                ? matchingPerps
                : tab === 'Tokens'
                ? matchingTokens
                : [...matchingTokens.slice(0, 12), ...matchingPerps.slice(0, 12)]
              ).map((asset) => {
                const isUp = asset.change24h >= 0;
                return (
                  <motion.button
                    key={asset.symbol}
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.985 }}
                    transition={SPRING_SNAPPY}
                    onClick={() => {
                      addRecentSearch(asset.symbol);
                      navigate(`/token/${asset.symbol}`);
                    }}
                    className="w-full flex items-center justify-between rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.05] p-3 text-left"
                  >
                    <div className="flex items-center gap-3">
                      <TokenAvatar token={asset} size="sm" />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-white">
                            {asset.symbol.replace('-PERP', '')}
                          </span>
                          {asset.isPerp && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#1D1B30] text-[#6D85FF]">
                              {asset.maxLeverage}x · {asset.perpCategory}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8A899E]">{asset.name}</div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-white">
                        ${asset.price.toLocaleString('en-US', { maximumFractionDigits: asset.price < 1 ? 5 : 2 })}
                      </div>
                      <div className={`text-xs font-bold ${isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}>
                        {isUp ? '▲' : '▼'} {Math.abs(asset.change24h).toFixed(2)}%
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}

          {/* Traders Results */}
          {(tab === 'All' || tab === 'Traders') && matchingTraders.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8A899E]">
                Traders
              </div>
              {matchingTraders.slice(0, 6).map((tr) => (
                <motion.button
                  key={tr.handle}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => navigate(`/trader/${tr.handle}`)}
                  className="w-full flex items-center justify-between rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.05] p-3 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-full bg-gradient-to-br ${tr.avatarBg} flex items-center justify-center text-xs font-extrabold text-white`}
                    >
                      {tr.avatarText}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{tr.name}</div>
                      <div className="text-xs text-[#8A899E]">@{tr.handle}</div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-[#00D26A]">
                      +${tr.pnl30d.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </div>
                    <div className="text-[11px] text-[#8A899E]">{tr.followers} followers</div>
                  </div>
                </motion.button>
              ))}
            </div>
          )}

          {/* Clans Results */}
          {(tab === 'All' || tab === 'Clans') && matchingClans.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8A899E]">
                Clans
              </div>
              {matchingClans.map((c) => (
                <motion.button
                  key={c.id}
                  whileTap={{ scale: 0.985 }}
                  onClick={() => navigate('/leaderboard')}
                  className="w-full flex items-center justify-between rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.05] p-3 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${c.avatarBg} flex items-center justify-center text-xs font-extrabold text-white`}
                    >
                      {c.tag}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white">{c.name}</div>
                      <div className="text-xs text-[#8A899E]">{c.membersCount} members</div>
                    </div>
                  </div>
                  <div className="text-sm font-bold text-[#00D26A] tabular-nums">
                    +${c.pnl7d.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
