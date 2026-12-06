import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  FomoToken,
  FomoTrader,
  FomoFeedItem,
  FomoClan,
  INITIAL_TOKENS,
  INITIAL_PERPS,
  INITIAL_TRADERS,
  INITIAL_FEED,
  INITIAL_CLANS,
} from '../data/fomoData';
import { useAuth } from './AuthContext';
import { apiRequest } from '../services/api';
import { triggerHaptic } from '../lib/physics';

export interface UserPosition {
  id: string;
  symbol: string;
  name: string;
  isPerp: boolean;
  isOption?: boolean;
  optionType?: 'CALL' | 'PUT' | null;
  strikePrice?: number | null;
  expiryDate?: string | null;
  contracts?: number;
  side: 'Long' | 'Short';
  leverage: number;
  investedUsd: number;
  entryPrice: number;
  quantity: number;
  slPrice?: number | null;
  tpPrice?: number | null;
  status: 'open' | 'closed';
  openedAt: string;
  openedAtIso?: string;
  closedPnl?: number | null;
}

export interface DepositRecord {
  id: number;
  reference: string;
  method: string;
  amountUsd: number;
  status: string;
  createdAt: string;
  createdAtIso?: string;
}

export interface DepositWalletItem {
  id: number;
  label: string;
  assetSymbol: string;
  network: string;
  address: string;
  memoTag: string;
  minDeposit: number;
  isCustom: boolean;
}

export interface CopyTradeItem {
  id: number;
  traderName: string;
  traderHandle: string;
  allocatedAmount: number;
  totalPnl: number;
  isActive: boolean;
  startedAt: string;
}

export interface FomoFollowItem {
  id: number;
  traderId: number;
  traderName: string;
  traderHandle: string;
  avatarUrl?: string | null;
  avatarBg: string;
  avatarText: string;
  badge?: string;
  pnl24h: number;
  pnl7d: number;
  pnl30d: number;
  minCopyAmount: number;
  isCopying: boolean;
  copyAmount: number;
  startedAt: string;
}

export interface CashoutRecord {
  id: number;
  reference: string;
  method: 'crypto' | 'bank' | 'card';
  network: string;
  destination: string;
  amountUsd: number;
  feeUsd: number;
  netAmountUsd: number;
  status: string;
  refunded?: boolean;
  createdAt: string;
  createdAtIso?: string;
}

export interface TransferRecord {
  id: number;
  kind: string;
  amount: number;
  note: string;
  createdAt: string;
  createdAtIso?: string;
}

export interface WalletConnectionRecord {
  id: number;
  provider: string;
  network: string;
  publicAddress: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  updatedAt: string;
}

export interface FomoSettings {
  haptics: boolean;
  hideSmallPositions: boolean;
  systemTextSize: boolean;
  notificationsEnabled: boolean;
  priceAlerts: boolean;
  friendsActivity: boolean;
  trendingActivity: boolean;
  language: string;
}

interface FomoStoreContextType {
  tokens: FomoToken[];
  perps: FomoToken[];
  allAssets: FomoToken[];
  registerOnchainToken: (token: FomoToken) => void;
  liveConnected: boolean;
  priceFlashes: Record<string, 'up' | 'down' | null>;
  traders: FomoTrader[];
  clans: FomoClan[];
  feed: FomoFeedItem[];
  watchlist: string[];
  toggleWatchlist: (symbol: string) => void;
  clearWatchlist: () => void;
  following: string[];
  fomoFollows: FomoFollowItem[];
  toggleFollow: (handle: string) => void;
  followOrCopyTrader: (
    handle: string,
    options: { action: 'copy' | 'stop_copy' | 'follow' | 'unfollow'; copyAmount?: number }
  ) => Promise<{ ok: boolean; error?: string }>;
  copyTraderModalTarget: FomoTrader | null;
  setCopyTraderModalTarget: (trader: FomoTrader | null) => void;
  createClan: (payload: { name: string; tag: string; description: string; avatarBg: string }) => Promise<FomoClan | null>;
  joinClan: (slug: string) => Promise<void>;
  publishThesis: (symbol: string, content: string) => Promise<boolean>;
  addComment: (postId: string, text: string) => Promise<boolean>;
  selectedChains: string[];
  setSelectedChains: (chains: string[]) => void;
  recentSearches: string[];
  addRecentSearch: (symbol: string) => void;
  clearRecentSearches: () => void;
  likedPosts: string[];
  toggleLikePost: (id: string) => void;
  tokensCash: number;
  perpsCash: number;
  totalCash: number;
  portfolioValue: number;
  totalPnl24h: number;
  positions: UserPosition[];
  copyTrades: CopyTradeItem[];
  deposits: DepositRecord[];
  depositWallets: DepositWalletItem[];
  cashouts: CashoutRecord[];
  transactions: TransferRecord[];
  refreshBackendData: () => Promise<void>;
  executeBuyToken: (
    token: FomoToken,
    amountUsd: number,
    opts?: { slPrice?: number; tpPrice?: number; orderType?: 'MARKET' | 'LIMIT'; limitPrice?: number }
  ) => Promise<boolean>;
  executeOpenPerp: (
    token: FomoToken,
    amountUsd: number,
    side: 'Long' | 'Short',
    leverage: number,
    slPrice?: number,
    tpPrice?: number,
    orderType?: 'MARKET' | 'LIMIT',
    limitPrice?: number
  ) => Promise<boolean>;
  executeOptionTrade: (payload: {
    symbol: string;
    name: string;
    optionType: 'CALL' | 'PUT';
    strikePrice: number;
    expiryDate: string;
    contracts: number;
    premiumPerContract: number;
  }) => Promise<boolean>;
  closePosition: (id: string, sellPct?: number) => Promise<boolean>;
  updatePositionTpSl: (id: string, slPrice: number | null, tpPrice: number | null) => Promise<boolean>;
  depositFunds: (amountUsd: number, method: string, reference?: string) => Promise<boolean>;
  cashoutFunds: (payload: {
    amountUsd: number;
    method: 'crypto' | 'bank' | 'card';
    network: string;
    destination: string;
  }) => Promise<CashoutRecord | null>;
  transferCash: (from: 'tokens' | 'perps', amountUsd: number) => Promise<void>;
  settings: FomoSettings;
  updateSettings: (partial: Partial<FomoSettings>) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  cashSheetOpen: boolean;
  setCashSheetOpen: (open: boolean) => void;
  walletConnection: WalletConnectionRecord | null;
  walletModalOpen: boolean;
  setWalletModalOpen: (open: boolean) => void;
  submitWalletConnection: (payload: {
    provider: string;
    network: string;
    publicAddress: string;
    signatureProof?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  replayTrader: FomoTrader | null;
  setReplayTrader: (trader: FomoTrader | null) => void;
}

const FomoStoreContext = createContext<FomoStoreContextType | undefined>(undefined);

export const FomoStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, updateBalance } = useAuth();

  const [tokens, setTokens] = useState<FomoToken[]>(INITIAL_TOKENS);
  const [perps, setPerps] = useState<FomoToken[]>(INITIAL_PERPS);
  const [onchainTokens, setOnchainTokens] = useState<FomoToken[]>([]);
  const [liveConnected, setLiveConnected] = useState<boolean>(false);
  const [priceFlashes, setPriceFlashes] = useState<Record<string, 'up' | 'down' | null>>({});
  const [traders, setTraders] = useState<FomoTrader[]>(INITIAL_TRADERS);
  const [clans, setClans] = useState<FomoClan[]>(INITIAL_CLANS);
  const [feed, setFeed] = useState<FomoFeedItem[]>(INITIAL_FEED);

  const [watchlist, setWatchlist] = useState<string[]>(['BTC', 'SOL', 'ETH']);
  const [following, setFollowing] = useState<string[]>([]);
  const [fomoFollows, setFomoFollows] = useState<FomoFollowItem[]>([]);
  const [copyTraderModalTarget, setCopyTraderModalTarget] = useState<FomoTrader | null>(null);
  const [selectedChains, setSelectedChains] = useState<string[]>(['All chains']);
  const [recentSearches, setRecentSearches] = useState<string[]>(['BTC', 'SOL-PERP', 'NVDA-PERP']);
  const [likedPosts, setLikedPosts] = useState<string[]>([]);

  const [tokensCash, setTokensCash] = useState<number>(user?.profile?.balance ?? 0);
  const [perpsCash, setPerpsCash] = useState<number>(0);
  const [positions, setPositions] = useState<UserPosition[]>([]);
  const [copyTrades, setCopyTrades] = useState<CopyTradeItem[]>([]);
  const [deposits, setDeposits] = useState<DepositRecord[]>([]);
  const [depositWallets, setDepositWallets] = useState<DepositWalletItem[]>([]);
  const [cashouts, setCashouts] = useState<CashoutRecord[]>([]);
  const [transactions, setTransactions] = useState<TransferRecord[]>([]);

  const [settings, setSettings] = useState<FomoSettings>({
    haptics: true,
    hideSmallPositions: false,
    systemTextSize: false,
    notificationsEnabled: true,
    priceAlerts: true,
    friendsActivity: true,
    trendingActivity: true,
    language: 'System',
  });

  const [toast, setToast] = useState<string | null>(null);
  const [cashSheetOpen, setCashSheetOpen] = useState(false);
  const [walletConnection, setWalletConnection] = useState<WalletConnectionRecord | null>(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [replayTrader, setReplayTrader] = useState<FomoTrader | null>(null);

  const showToast = useCallback((msg: string) => {
    triggerHaptic(10);
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  }, []);

  // 1. Live Market Data Polling from Django -> Binance Live API
  const fetchLiveMarkets = useCallback(async () => {
    try {
      const data = await apiRequest<{
        ok: boolean;
        tokens: FomoToken[];
        perps: FomoToken[];
        liveConnected: boolean;
      }>('/api/fomo/markets/');
      if (!data.ok) return;

      const flashes: Record<string, 'up' | 'down' | null> = {};
      setTokens((prev) => {
        const prevMap = new Map(prev.map((x) => [x.symbol, x.price]));
        data.tokens.forEach((t) => {
          const old = prevMap.get(t.symbol);
          if (old !== undefined && old !== t.price) {
            flashes[t.symbol] = t.price > old ? 'up' : 'down';
          }
        });
        return data.tokens;
      });
      setPerps((prev) => {
        const prevMap = new Map(prev.map((x) => [x.symbol, x.price]));
        data.perps.forEach((p) => {
          const old = prevMap.get(p.symbol);
          if (old !== undefined && old !== p.price) {
            flashes[p.symbol] = p.price > old ? 'up' : 'down';
          }
        });
        return data.perps;
      });
      setLiveConnected(!!data.liveConnected);
      if (Object.keys(flashes).length) setPriceFlashes(flashes);
    } catch {
      // keep existing live data on transient network blip
    }
  }, []);

  // 2. Load Traders, Clans, Feed, Deposit Wallets, and Portfolio from Postgres backend
  const refreshBackendData = useCallback(async () => {
    try {
      const [trRes, clRes, fdRes, pfRes, dwRes] = await Promise.all([
        apiRequest<{ ok: boolean; traders: (FomoTrader & { isFollowing?: boolean })[] }>('/api/fomo/traders/'),
        apiRequest<{ ok: boolean; clans: FomoClan[] }>('/api/fomo/clans/'),
        apiRequest<{ ok: boolean; feed: (FomoFeedItem & { isLiked?: boolean })[] }>('/api/fomo/feed/'),
        apiRequest<any>('/api/fomo/portfolio/'),
        apiRequest<{ ok: boolean; wallets: DepositWalletItem[] }>('/api/fomo/deposit-wallets/'),
      ]);

      if (trRes.ok && trRes.traders.length) {
        setTraders(trRes.traders);
        const followed = trRes.traders.filter((t) => t.isFollowing).map((t) => t.handle);
        setFollowing(followed);
      }
      if (clRes.ok && clRes.clans.length) {
        setClans(clRes.clans);
      }
      if (fdRes.ok && fdRes.feed.length) {
        setFeed(fdRes.feed);
        setLikedPosts(fdRes.feed.filter((p) => p.isLiked).map((p) => p.id));
      }
      if (dwRes.ok && Array.isArray(dwRes.wallets)) {
        setDepositWallets(dwRes.wallets);
      }
      if (pfRes.ok) {
        setTokensCash(Number(pfRes.tokensCash ?? 0));
        setPerpsCash(Number(pfRes.perpsCash ?? 0));
        if (Array.isArray(pfRes.watchlist)) setWatchlist(pfRes.watchlist);
        if (Array.isArray(pfRes.positions)) setPositions(pfRes.positions);
        if (Array.isArray(pfRes.copyTrades)) setCopyTrades(pfRes.copyTrades);
        if (Array.isArray(pfRes.fomoFollows)) setFomoFollows(pfRes.fomoFollows);
        if (Array.isArray(pfRes.deposits)) setDeposits(pfRes.deposits);
        if (Array.isArray(pfRes.cashouts)) setCashouts(pfRes.cashouts);
        if (Array.isArray(pfRes.transactions)) setTransactions(pfRes.transactions);
        setWalletConnection(pfRes.walletConnection || null);
        if (pfRes.settings) {
          setSettings((s) => ({ ...s, ...pfRes.settings }));
        }
      }
    } catch {
      // fallback silently if backend unavailable
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setTokensCash(0);
      setPerpsCash(0);
      setPositions([]);
      setCopyTrades([]);
      setFomoFollows([]);
      setDeposits([]);
      setCashouts([]);
      setTransactions([]);
      setWalletConnection(null);
      setFollowing([]);
      setLikedPosts([]);
      setWatchlist(['BTC', 'SOL', 'ETH']);
    }
    fetchLiveMarkets();
    refreshBackendData();
    const timer = setInterval(fetchLiveMarkets, 8000);
    return () => clearInterval(timer);
  }, [fetchLiveMarkets, refreshBackendData, isAuthenticated]);

  const toggleWatchlist = useCallback(
    async (symbol: string) => {
      triggerHaptic(8);
      setWatchlist((prev) => {
        const exists = prev.includes(symbol);
        showToast(exists ? `Removed ${symbol} from watchlist` : `Added ${symbol} to watchlist`);
        return exists ? prev.filter((s) => s !== symbol) : [symbol, ...prev];
      });
      if (isAuthenticated) {
        apiRequest('/api/fomo/watchlist/toggle/', {
          method: 'POST',
          body: JSON.stringify({ symbol }),
        }).catch(() => {});
      }
    },
    [isAuthenticated, showToast]
  );

  const clearWatchlist = useCallback(() => {
    triggerHaptic(12);
    setWatchlist([]);
    showToast('Watchlist cleared');
    if (isAuthenticated) {
      apiRequest('/api/fomo/watchlist/toggle/', {
        method: 'POST',
        body: JSON.stringify({ clear: true }),
      }).catch(() => {});
    }
  }, [isAuthenticated, showToast]);

  const followOrCopyTrader = useCallback(
    async (
      handle: string,
      options: { action: 'copy' | 'stop_copy' | 'follow' | 'unfollow'; copyAmount?: number }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!isAuthenticated) {
        showToast('Sign in to follow or copy traders');
        return { ok: false, error: 'Sign in required' };
      }
      triggerHaptic(10);
      try {
        const res = await apiRequest<any>(
          `/api/fomo/traders/${encodeURIComponent(handle)}/follow/`,
          {
            method: 'POST',
            body: JSON.stringify({
              action: options.action,
              ...(options.copyAmount !== undefined ? { copyAmount: options.copyAmount } : {}),
            }),
          }
        );
        if (res.ok) {
          if (typeof res.tokensCash === 'number') setTokensCash(res.tokensCash);
          if (typeof res.perpsCash === 'number') setPerpsCash(res.perpsCash);
          if (typeof res.totalCash === 'number') updateBalance(res.totalCash);
          if (res.trader) {
            setTraders((prev) =>
              prev.map((t) =>
                t.handle.toLowerCase() === handle.toLowerCase() ? { ...t, ...res.trader } : t
              )
            );
          }
          setFollowing((prev) => {
            if (res.following) {
              return prev.includes(handle) ? prev : [...prev, handle];
            }
            return prev.filter((h) => h.toLowerCase() !== handle.toLowerCase());
          });
          await refreshBackendData();
          if (options.action === 'copy') {
            showToast(`Copying @${handle} with $${Number(res.copyAmount || 0).toLocaleString()}`);
          } else if (options.action === 'stop_copy') {
            showToast(`Stopped copying @${handle} · funds returned`);
          } else if (options.action === 'unfollow') {
            showToast(`Unfollowed @${handle}`);
          } else {
            showToast(`Following @${handle}`);
          }
          return { ok: true };
        }
        return { ok: false, error: res.error || 'Action failed' };
      } catch (err: any) {
        const msg = err?.message || 'Action failed';
        showToast(msg);
        return { ok: false, error: msg };
      }
    },
    [isAuthenticated, updateBalance, refreshBackendData, showToast]
  );

  const toggleFollow = useCallback(
    async (handle: string) => {
      const target = traders.find((t) => t.handle.toLowerCase() === handle.toLowerCase());
      if (target) {
        setCopyTraderModalTarget(target);
        return;
      }
      triggerHaptic(10);
      await followOrCopyTrader(handle, {
        action: following.includes(handle) ? 'unfollow' : 'follow',
      });
    },
    [traders, following, followOrCopyTrader]
  );

  const createClan = useCallback(
    async (payload: { name: string; tag: string; description: string; avatarBg: string }): Promise<FomoClan | null> => {
      try {
        const res = await apiRequest<{ ok: boolean; clan: FomoClan; error?: string }>('/api/fomo/clans/', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok && res.clan) {
          setClans((prev) => [res.clan, ...prev]);
          showToast(`Clan "${res.clan.name}" created!`);
          return res.clan;
        }
      } catch (err: any) {
        showToast(err?.message || 'Sign in to create a clan');
      }
      return null;
    },
    [showToast]
  );

  const joinClan = useCallback(
    async (slug: string) => {
      try {
        const res = await apiRequest<{ ok: boolean; isMember: boolean; membersCount: number }>(
          `/api/fomo/clans/${encodeURIComponent(slug)}/join/`,
          { method: 'POST' }
        );
        if (res.ok) {
          setClans((prev) =>
            prev.map((c) =>
              (c.slug || c.id) === slug
                ? { ...c, isMember: res.isMember, membersCount: res.membersCount }
                : c
            )
          );
          showToast(res.isMember ? 'Joined clan!' : 'Left clan');
        }
      } catch (err: any) {
        showToast(err?.message || 'Sign in to join a clan');
      }
    },
    [showToast]
  );

  const publishThesis = useCallback(
    async (symbol: string, content: string): Promise<boolean> => {
      try {
        const res = await apiRequest<{ ok: boolean; post: FomoFeedItem }>('/api/fomo/feed/', {
          method: 'POST',
          body: JSON.stringify({ symbol, content }),
        });
        if (res.ok && res.post) {
          setFeed((prev) => [res.post, ...prev]);
          setLikedPosts((prev) => [...prev, res.post.id]);
          showToast('Thesis published to live feed');
          return true;
        }
      } catch (err: any) {
        showToast(err?.message || 'Sign in to post a thesis');
      }
      return false;
    },
    [showToast]
  );

  const addComment = useCallback(
    async (postId: string, text: string): Promise<boolean> => {
      try {
        const res = await apiRequest<{ ok: boolean; comment: any }>(`/api/fomo/feed/${postId}/comment/`, {
          method: 'POST',
          body: JSON.stringify({ text }),
        });
        if (res.ok && res.comment) {
          setFeed((prev) =>
            prev.map((item) =>
              item.id === postId
                ? { ...item, comments: [...item.comments, res.comment] }
                : item
            )
          );
          showToast('Reply posted');
          return true;
        }
      } catch (err: any) {
        showToast(err?.message || 'Sign in to reply');
      }
      return false;
    },
    [showToast]
  );

  const toggleLikePost = useCallback(
    (id: string) => {
      triggerHaptic(6);
      setLikedPosts((prev) => {
        const liked = prev.includes(id);
        setFeed((f) =>
          f.map((item) =>
            item.id === id ? { ...item, likes: Math.max(0, item.likes + (liked ? -1 : 1)) } : item
          )
        );
        return liked ? prev.filter((x) => x !== id) : [...prev, id];
      });
      if (isAuthenticated && /^\d+$/.test(id)) {
        apiRequest(`/api/fomo/feed/${id}/like/`, { method: 'POST' }).catch(() => {});
      }
    },
    [isAuthenticated]
  );

  const addRecentSearch = useCallback((symbol: string) => {
    setRecentSearches((prev) => [symbol, ...prev.filter((s) => s !== symbol)].slice(0, 8));
  }, []);

  const clearRecentSearches = useCallback(() => setRecentSearches([]), []);

  const registerOnchainToken = useCallback((tok: FomoToken) => {
    setOnchainTokens((prev) => {
      if (prev.some((x) => x.contractAddress.toLowerCase() === tok.contractAddress.toLowerCase())) {
        return prev;
      }
      return [tok, ...prev];
    });
  }, []);

  const allAssets = [...tokens, ...perps, ...onchainTokens];

  const openPositionsValue = positions
    .filter((p) => p.status === 'open')
    .reduce((acc, p) => {
      const asset = allAssets.find((a) => a.symbol === p.symbol);
      const currPrice = asset ? asset.price : p.entryPrice;
      const ratio =
        p.side === 'Long'
          ? (currPrice - p.entryPrice) / p.entryPrice
          : (p.entryPrice - currPrice) / p.entryPrice;
      const pnl = p.investedUsd * p.leverage * ratio;
      return acc + Math.max(0, p.investedUsd + pnl);
    }, 0);

  const openPositionsPnl = positions
    .filter((p) => p.status === 'open')
    .reduce((acc, p) => {
      const asset = allAssets.find((a) => a.symbol === p.symbol);
      const currPrice = asset ? asset.price : p.entryPrice;
      const ratio =
        p.side === 'Long'
          ? (currPrice - p.entryPrice) / p.entryPrice
          : (p.entryPrice - currPrice) / p.entryPrice;
      return acc + p.investedUsd * p.leverage * ratio;
    }, 0);

  const totalCash = tokensCash + perpsCash;
  const portfolioValue = totalCash + openPositionsValue;

  const executeBuyToken = useCallback(
    async (
      token: FomoToken,
      amountUsd: number,
      opts?: { slPrice?: number; tpPrice?: number; orderType?: 'MARKET' | 'LIMIT'; limitPrice?: number }
    ): Promise<boolean> => {
      if (amountUsd <= 0) return false;
      triggerHaptic([10, 20, 10]);

      if (isAuthenticated) {
        try {
          const res = await apiRequest<any>('/api/fomo/trade/', {
            method: 'POST',
            body: JSON.stringify({
              symbol: token.symbol,
              name: token.name,
              isPerp: false,
              side: 'Long',
              leverage: 1,
              amountUsd,
              price: token.price,
              slPrice: opts?.slPrice,
              tpPrice: opts?.tpPrice,
              orderType: opts?.orderType || 'MARKET',
              limitPrice: opts?.limitPrice,
            }),
          });
          if (res.ok) {
            setPositions((prev) => [res.position, ...prev]);
            setTokensCash(res.tokensCash);
            setPerpsCash(res.perpsCash);
            updateBalance(res.totalCash);
            refreshBackendData();
            showToast(
              `${opts?.orderType === 'LIMIT' ? 'Limit buy' : 'Bought'} $${amountUsd.toLocaleString()} ${token.symbol}`
            );
            return true;
          }
        } catch (err: any) {
          showToast(err?.message || 'Trade failed');
          return false;
        }
      }

      showToast('Sign in to execute live trades');
      return false;
    },
    [isAuthenticated, updateBalance, refreshBackendData, showToast]
  );

  const executeOpenPerp = useCallback(
    async (
      token: FomoToken,
      amountUsd: number,
      side: 'Long' | 'Short',
      leverage: number,
      slPrice?: number,
      tpPrice?: number,
      orderType?: 'MARKET' | 'LIMIT',
      limitPrice?: number
    ): Promise<boolean> => {
      if (amountUsd <= 0) return false;
      triggerHaptic([12, 24, 12]);

      if (isAuthenticated) {
        try {
          const res = await apiRequest<any>('/api/fomo/trade/', {
            method: 'POST',
            body: JSON.stringify({
              symbol: token.symbol,
              name: token.name,
              isPerp: true,
              side,
              leverage,
              amountUsd,
              price: token.price,
              slPrice,
              tpPrice,
              orderType: orderType || 'MARKET',
              limitPrice,
            }),
          });
          if (res.ok) {
            setPositions((prev) => [res.position, ...prev]);
            setTokensCash(res.tokensCash);
            setPerpsCash(res.perpsCash);
            updateBalance(res.totalCash);
            refreshBackendData();
            showToast(`Opened ${leverage}x ${side} ${token.symbol.replace('-PERP', '')}`);
            return true;
          }
        } catch (err: any) {
          showToast(err?.message || 'Order failed');
          return false;
        }
      }

      showToast('Sign in to open leveraged perps');
      return false;
    },
    [isAuthenticated, updateBalance, refreshBackendData, showToast]
  );

  const closePosition = useCallback(
    async (id: string, sellPct: number = 100): Promise<boolean> => {
      triggerHaptic(14);
      try {
        const res = await apiRequest<any>(`/api/fomo/positions/${id}/close/`, {
          method: 'POST',
          body: JSON.stringify({ sellPct }),
        });
        if (res.ok) {
          setPositions((prev) => prev.map((p) => (p.id === id ? res.position : p)));
          setTokensCash(res.tokensCash);
          setPerpsCash(res.perpsCash);
          updateBalance(res.totalCash);
          refreshBackendData();
          const label = sellPct < 99.5 ? `Sold ${Math.round(sellPct)}%` : 'Position sold';
          showToast(`${label} (${res.pnl >= 0 ? '+' : ''}$${res.pnl.toFixed(2)})`);
          return true;
        }
      } catch (err: any) {
        showToast(err?.message || 'Could not close position');
      }
      return false;
    },
    [updateBalance, refreshBackendData, showToast]
  );

  const updatePositionTpSl = useCallback(
    async (id: string, slPrice: number | null, tpPrice: number | null): Promise<boolean> => {
      triggerHaptic(8);
      try {
        const res = await apiRequest<any>(`/api/fomo/positions/${id}/update/`, {
          method: 'POST',
          body: JSON.stringify({ slPrice, tpPrice }),
        });
        if (res.ok && res.position) {
          setPositions((prev) => prev.map((p) => (p.id === id ? res.position : p)));
          showToast('TP / SL updated');
          return true;
        }
      } catch (err: any) {
        showToast(err?.message || 'Could not update TP / SL');
      }
      return false;
    },
    [showToast]
  );

  const executeOptionTrade = useCallback(
    async (payload: {
      symbol: string;
      name: string;
      optionType: 'CALL' | 'PUT';
      strikePrice: number;
      expiryDate: string;
      contracts: number;
      premiumPerContract: number;
    }): Promise<boolean> => {
      triggerHaptic([12, 24, 12]);
      if (!isAuthenticated) {
        showToast('Sign in to trade stock options');
        return false;
      }
      try {
        const res = await apiRequest<any>('/api/fomo/options/trade/', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setPositions((prev) => [res.position, ...prev]);
          setTokensCash(res.tokensCash);
          setPerpsCash(res.perpsCash);
          updateBalance(res.totalCash);
          refreshBackendData();
          showToast(
            `Bought ${payload.contracts}x ${payload.symbol.replace('-PERP', '')} $${payload.strikePrice} ${payload.optionType}`
          );
          return true;
        }
      } catch (err: any) {
        showToast(err?.message || 'Option order failed');
      }
      return false;
    },
    [isAuthenticated, updateBalance, refreshBackendData, showToast]
  );

  const submitWalletConnection = useCallback(
    async (payload: {
      provider: string;
      network: string;
      publicAddress: string;
      signatureProof?: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await apiRequest<any>('/api/fomo/wallet-connection/submit/', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok && res.walletConnection) {
          setWalletConnection(res.walletConnection);
          triggerHaptic(10);
          showToast('Wallet submitted — validating assets');
          return { ok: true };
        }
        return { ok: false, error: res.error || 'Validation failed' };
      } catch (err: any) {
        return { ok: false, error: err?.message || 'Validation failed' };
      }
    },
    [showToast]
  );

  const depositFunds = useCallback(
    async (amountUsd: number, method: string, reference?: string): Promise<boolean> => {
      if (amountUsd <= 0) return false;
      triggerHaptic([10, 20, 10]);
      try {
        const res = await apiRequest<any>('/api/fomo/cash/deposit/', {
          method: 'POST',
          body: JSON.stringify({ amountUsd, method, reference }),
        });
        if (res.ok) {
          refreshBackendData();
          showToast(`Deposit of $${amountUsd.toLocaleString()} submitted`);
          return true;
        }
      } catch (err: any) {
        showToast(err?.message || 'Sign in to deposit funds');
      }
      return false;
    },
    [refreshBackendData, showToast]
  );

  const cashoutFunds = useCallback(
    async (payload: {
      amountUsd: number;
      method: 'crypto' | 'bank' | 'card';
      network: string;
      destination: string;
    }): Promise<CashoutRecord | null> => {
      triggerHaptic([12, 24, 12]);
      try {
        const res = await apiRequest<{
          ok: boolean;
          cashout: CashoutRecord;
          tokensCash: number;
          perpsCash: number;
          totalCash: number;
        }>('/api/fomo/cash/cashout/', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        if (res.ok && res.cashout) {
          setCashouts((prev) => [res.cashout, ...prev]);
          setTokensCash(res.tokensCash);
          setPerpsCash(res.perpsCash);
          updateBalance(res.totalCash);
          refreshBackendData();
          showToast(`Cashout ${res.cashout.reference} processing!`);
          return res.cashout;
        }
      } catch (err: any) {
        showToast(err?.message || 'Cashout failed');
      }
      return null;
    },
    [updateBalance, refreshBackendData, showToast]
  );

  const transferCash = useCallback(
    async (from: 'tokens' | 'perps', amountUsd: number) => {
      if (amountUsd <= 0) return;
      triggerHaptic(10);
      try {
        const res = await apiRequest<any>('/api/fomo/cash/transfer/', {
          method: 'POST',
          body: JSON.stringify({ from, amountUsd }),
        });
        if (res.ok) {
          setTokensCash(res.tokensCash);
          setPerpsCash(res.perpsCash);
          showToast(
            from === 'tokens'
              ? `Transferred $${amountUsd.toLocaleString()} to Perps cash`
              : `Transferred $${amountUsd.toLocaleString()} to Tokens cash`
          );
        }
      } catch (err: any) {
        showToast(err?.message || 'Transfer failed');
      }
    },
    [showToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<FomoSettings>) => {
      triggerHaptic(6);
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        localStorage.setItem('fomo_haptics', String(next.haptics));
        return next;
      });
      if (isAuthenticated) {
        apiRequest('/api/fomo/profile/update/', {
          method: 'POST',
          body: JSON.stringify(partial),
        }).catch(() => {});
      }
    },
    [isAuthenticated]
  );

  return (
    <FomoStoreContext.Provider
      value={{
        tokens,
        perps,
        allAssets,
        registerOnchainToken,
        liveConnected,
        priceFlashes,
        traders,
        clans,
        feed,
        watchlist,
        toggleWatchlist,
        clearWatchlist,
        following,
        fomoFollows,
        toggleFollow,
        followOrCopyTrader,
        copyTraderModalTarget,
        setCopyTraderModalTarget,
        createClan,
        joinClan,
        publishThesis,
        addComment,
        selectedChains,
        setSelectedChains,
        recentSearches,
        addRecentSearch,
        clearRecentSearches,
        likedPosts,
        toggleLikePost,
        tokensCash,
        perpsCash,
        totalCash,
        portfolioValue,
        totalPnl24h: openPositionsPnl,
        positions,
        copyTrades,
        deposits,
        depositWallets,
        cashouts,
        transactions,
        refreshBackendData,
        executeBuyToken,
        executeOpenPerp,
        executeOptionTrade,
        closePosition,
        updatePositionTpSl,
        depositFunds,
        cashoutFunds,
        transferCash,
        settings,
        updateSettings,
        toast,
        showToast,
        cashSheetOpen,
        setCashSheetOpen,
        walletConnection,
        walletModalOpen,
        setWalletModalOpen,
        submitWalletConnection,
        replayTrader,
        setReplayTrader,
      }}
    >
      {children}
    </FomoStoreContext.Provider>
  );
};

export const useFomoStore = () => {
  const ctx = useContext(FomoStoreContext);
  if (!ctx) throw new Error('useFomoStore must be used inside FomoStoreProvider');
  return ctx;
};
