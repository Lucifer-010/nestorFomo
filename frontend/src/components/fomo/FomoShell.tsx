import React, { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Search,
  Users,
  Check,
  Gift,
  Settings,
  ArrowUpDown,
  TrendingUp,
  Sparkles,
  Briefcase,
  History,
} from 'lucide-react';
import { FomoLogoMark, TokenAvatar } from './FomoIcons';
import { useFomoStore } from '../../context/FomoStoreContext';
import { useAuth } from '../../context/AuthContext';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';
import { CashSheet } from './CashSheet';
import { WalletConnectModal } from './WalletConnectModal';
import { TradeReplayModal } from './TradeReplayModal';
import { CopyTraderModal } from './CopyTraderModal';

interface FomoShellProps {
  children: React.ReactNode;
  hideMobileDock?: boolean;
}

export const FomoShell: React.FC<FomoShellProps> = ({ children, hideMobileDock = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    const resetScroll = () => {
      if (mainRef.current) {
        mainRef.current.scrollTop = 0;
      }
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetScroll();
    const raf = window.requestAnimationFrame(resetScroll);
    return () => window.cancelAnimationFrame(raf);
  }, [location.pathname, location.search]);
  const {
    portfolioValue,
    totalPnl24h,
    toast,
    setCashSheetOpen,
    traders,
    tokens,
    watchlist,
    setReplayTrader,
  } = useFomoStore();

  const navItems = [
    { id: 'home', label: 'Home', path: '/dashboard', icon: Home },
    { id: 'search', label: 'Search', path: '/search', icon: Search },
    { id: 'feed', label: 'Feed', path: '/feed', icon: FomoLogoMark, isBrand: true },
    { id: 'leaderboard', label: 'Copy Trade', path: '/leaderboard', icon: Users },
    { id: 'profile', label: 'Profile', path: '/profile', icon: null, isProfile: true },
  ];

  const isActive = (path: string) => {
    if (path === '/dashboard') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname.startsWith(path);
  };

  const whole = Math.floor(portfolioValue).toLocaleString('en-US');
  const decimals = (portfolioValue % 1).toFixed(2).substring(1);

  const watchedTokens = tokens.filter((t) => watchlist.includes(t.symbol)).slice(0, 5);

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#06040F] text-white flex justify-center">
      {/* Global Floating Toast Pill (exact match to screenshot 320 "✓ Link copied") */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: -48, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -32, opacity: 0, scale: 0.92 }}
            transition={SPRING_SNAPPY}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2 rounded-full bg-[#0D1A14]/95 border border-[#00D26A]/50 px-4 py-2 text-sm font-semibold text-white shadow-[0_10px_35px_rgba(0,210,106,0.22)] backdrop-blur-xl pointer-events-none"
          >
            <Check className="w-4 h-4 text-[#00D26A] stroke-[2.5]" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Responsive Desktop + Mobile Container */}
      <div className="w-full max-w-[1440px] flex min-h-screen lg:h-screen">
        {/* ================= DESKTOP LEFT NAVIGATION RAIL (FIXED IN VIEWPORT) ================= */}
        <aside className="hidden lg:flex lg:w-[256px] xl:w-[276px] shrink-0 flex-col border-r border-white/[0.06] bg-[#06040F] h-screen overflow-y-auto px-4 py-6 justify-between">
          <div className="space-y-6">
            {/* Brand Header */}
            <Link
              to="/dashboard"
              onClick={() => triggerHaptic(6)}
              className="flex items-center gap-2.5 px-3 group"
            >
              <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}>
                <FomoLogoMark className="w-9 h-6 text-white" />
              </motion.div>
              <span className="text-2xl font-extrabold tracking-tight text-white">fomo</span>
            </Link>

            {/* Desktop Balance + Deposit Card */}
            <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 space-y-3">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#8A899E]">
                  Portfolio Balance
                </div>
                <div className="mt-1 text-2xl font-bold tracking-tight tabular-nums">
                  <span>${whole}</span>
                  <span className="text-[#6B6A7E]">{decimals}</span>
                </div>
                <div
                  className={`text-xs font-semibold tabular-nums mt-0.5 ${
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
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(10);
                  setCashSheetOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-2.5 text-sm font-bold text-white shadow-fomo-blue transition-colors"
              >
                <ArrowUpDown className="w-4 h-4 stroke-[2.4]" />
                <span>Deposit / Cashout</span>
              </motion.button>
            </div>

            {/* Primary Nav Items */}
            <nav className="space-y-1">
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    onClick={() => triggerHaptic(6)}
                    className={`relative flex items-center gap-3.5 rounded-2xl px-3.5 py-3 text-[15px] font-semibold transition-colors ${
                      active ? 'text-white' : 'text-[#8A899E] hover:text-white hover:bg-white/[0.03]'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="desktop-nav-active"
                        transition={SPRING_TAB}
                        className="absolute inset-0 rounded-2xl bg-[#161426] border border-white/[0.08]"
                      />
                    )}
                    <span className="relative z-10 flex items-center justify-center w-6 h-6">
                      {item.isProfile ? (
                        <span className="w-6 h-6 rounded-full bg-[#4F6BFF] flex items-center justify-center text-[10px] font-extrabold text-white overflow-hidden">
                          {user?.profile?.avatar ? (
                            <img src={user.profile.avatar} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                            <FomoLogoMark className="w-3.5 h-2.5 text-white" />
                          )}
                        </span>
                      ) : item.isBrand ? (
                        <FomoLogoMark className="w-6 h-4" />
                      ) : (
                        item.icon && <item.icon className="w-5 h-5" />
                      )}
                    </span>
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}

              <div className="pt-3 mt-3 border-t border-white/[0.06] space-y-1">
                <Link
                  to="/portfolio"
                  onClick={() => triggerHaptic(6)}
                  className={`flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive('/portfolio')
                      ? 'bg-[#161426] text-white'
                      : 'text-[#8A899E] hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <Briefcase className="w-5 h-5" />
                  <span>Portfolio</span>
                </Link>
                <Link
                  to="/history"
                  onClick={() => triggerHaptic(6)}
                  className={`flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive('/history')
                      ? 'bg-[#161426] text-white'
                      : 'text-[#8A899E] hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <History className="w-5 h-5" />
                  <span>History</span>
                </Link>
                <Link
                  to="/rewards"
                  onClick={() => triggerHaptic(6)}
                  className={`flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive('/rewards')
                      ? 'bg-[#4F6BFF]/15 text-[#6D85FF]'
                      : 'text-[#8A899E] hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <Gift className="w-5 h-5" />
                  <span>Rewards</span>
                  <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#4F6BFF]/20 text-[#6D85FF]">
                    25%
                  </span>
                </Link>
                <Link
                  to="/settings"
                  onClick={() => triggerHaptic(6)}
                  className={`flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                    isActive('/settings')
                      ? 'bg-[#161426] text-white'
                      : 'text-[#8A899E] hover:text-white hover:bg-white/[0.03]'
                  }`}
                >
                  <Settings className="w-5 h-5" />
                  <span>Settings</span>
                </Link>
              </div>
            </nav>
          </div>

          {/* Bottom User Chip */}
          {user ? (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => navigate('/profile')}
              className="flex items-center gap-3 rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-3 hover:border-white/[0.12] transition-colors text-left"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#4F6BFF] to-indigo-700 flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden">
                {user?.profile?.avatar ? (
                  <img src={user.profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  user?.profile?.initials || user?.username?.slice(0, 2).toUpperCase() || 'FM'
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">
                  {user?.first_name || user?.username || 'Trader'}
                </div>
                <div className="text-xs text-[#8A899E] truncate">
                  @{user?.username || 'fomo_trader'}
                </div>
              </div>
            </motion.button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate('/login')}
                className="rounded-xl bg-[#0E0C1A] hover:bg-[#161428] border border-white/[0.08] py-2.5 text-xs font-bold text-white"
              >
                Sign In
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => navigate('/signup')}
                className="rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-2.5 text-xs font-bold text-white shadow-fomo-blue"
              >
                Sign Up
              </motion.button>
            </div>
          )}
        </aside>

        {/* ================= CENTER MAIN CONTENT COLUMN (DEDICATED SCROLL PANE) ================= */}
        <main ref={mainRef} className="flex-1 min-w-0 pb-28 lg:pb-10 lg:h-screen lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </main>

        {/* ================= DESKTOP RIGHT LIVE RAIL (FIXED IN VIEWPORT) ================= */}
        <aside className="hidden xl:flex xl:w-[340px] shrink-0 flex-col border-l border-white/[0.06] bg-[#06040F] h-screen overflow-y-auto px-5 py-6 space-y-6">
          {/* Quick Search Trigger */}
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => navigate('/search')}
            className="w-full flex items-center justify-between rounded-2xl bg-[#0E0C1A] border border-white/[0.07] px-4 py-3 text-sm text-[#8A899E] hover:border-white/[0.14] transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <Search className="w-4 h-4" />
              Search tokens, perps, traders...
            </span>
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-white/60">
              /
            </kbd>
          </motion.button>

          {/* Top Weekly Trades Live Card */}
          <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold text-white">
                <Sparkles className="w-4 h-4 text-[#4F6BFF]" />
                Weekly Top Trades
              </span>
              <Link to="/leaderboard" className="text-xs font-semibold text-[#4F6BFF] hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-2.5">
              {traders.slice(0, 4).map((t) => (
                <motion.button
                  key={t.handle}
                  whileHover={{ x: 2 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setReplayTrader(t)}
                  className="w-full flex items-center justify-between rounded-xl bg-[#141222]/80 hover:bg-[#1A182E] p-2.5 border border-white/[0.04] transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-[11px] font-extrabold text-white shrink-0 overflow-hidden`}
                    >
                      {t.avatarUrl ? (
                        <img src={t.avatarUrl} alt={t.name} className="w-full h-full object-cover" />
                      ) : (
                        t.avatarText
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{t.name}</div>
                      <div className="text-[11px] text-[#8A899E] truncate">{t.topToken}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-[#00D26A] tabular-nums">
                      +${t.topTradePnl.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div className="text-[10px] text-[#00D26A]/80 tabular-nums">
                      ▲ {t.topTradePct.toFixed(1)}%
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>

          {/* Live Watchlist Widget */}
          <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-sm font-bold text-white">
                <TrendingUp className="w-4 h-4 text-[#00D26A]" />
                Your Watchlist
              </span>
              <span className="text-[11px] text-[#8A899E]">{watchedTokens.length} tracked</span>
            </div>
            {watchedTokens.length === 0 ? (
              <p className="text-xs text-[#8A899E] py-3 text-center">
                Star any token to track it live here.
              </p>
            ) : (
              <div className="space-y-2">
                {watchedTokens.map((tok) => (
                  <motion.button
                    key={tok.symbol}
                    whileHover={{ x: 2 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => navigate(`/token/${tok.symbol}`)}
                    className="w-full flex items-center justify-between rounded-xl p-2 hover:bg-white/[0.04] transition-colors text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <TokenAvatar token={tok} size="sm" />
                      <div>
                        <div className="text-xs font-bold text-white">{tok.symbol}</div>
                        <div className="text-[11px] text-[#8A899E]">{tok.marketCap}</div>
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-xs font-bold text-white">
                        ${tok.price.toLocaleString('en-US', { maximumFractionDigits: tok.price < 1 ? 4 : 2 })}
                      </div>
                      <div
                        className={`text-[11px] font-semibold ${
                          tok.change24h >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                        }`}
                      >
                        {tok.change24h >= 0 ? '▲' : '▼'} {Math.abs(tok.change24h).toFixed(2)}%
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* ================= MOBILE FLOATING LIQUID-GLASS 5-TAB DOCK (< lg) ================= */}
      {!hideMobileDock && (
        <div className="fixed bottom-4 left-0 right-0 z-40 flex justify-center px-4 lg:hidden pointer-events-none">
          <nav className="fomo-glass-dock pointer-events-auto flex items-center justify-between w-full max-w-[390px] rounded-full p-1.5">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.id}
                  to={item.path}
                  onClick={() => triggerHaptic(8)}
                  className="relative flex-1 flex items-center justify-center h-12 rounded-full"
                >
                  {active && (
                    <motion.div
                      layoutId="fomo-mobile-dock-pill"
                      transition={SPRING_TAB}
                      className="absolute inset-0 rounded-full bg-white/[0.12] border border-white/[0.14] shadow-inner"
                    />
                  )}
                  <motion.div
                    whileTap={{ scale: 0.86 }}
                    transition={SPRING_SNAPPY}
                    className={`relative z-10 flex items-center justify-center transition-colors ${
                      active ? 'text-white' : 'text-[#8A899E]'
                    }`}
                  >
                    {item.isProfile ? (
                      <div
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-all overflow-hidden ${
                          active
                            ? 'bg-[#7AC7FF] ring-2 ring-white'
                            : 'bg-[#7AC7FF]/85'
                        }`}
                      >
                        {user?.profile?.avatar ? (
                          <img src={user.profile.avatar} alt="Profile" className="w-full h-full object-cover" />
                        ) : (
                          <FomoLogoMark className="w-4 h-3 text-[#06040F]" />
                        )}
                      </div>
                    ) : item.isBrand ? (
                      <FomoLogoMark
                        className={`w-7 h-5 ${active ? 'text-white' : 'text-[#8A899E]'}`}
                      />
                    ) : (
                      item.icon && <item.icon className="w-6 h-6 stroke-[2]" />
                    )}
                  </motion.div>
                </Link>
              );
            })}
          </nav>
        </div>
      )}

      {/* Global Interactive Sheets & Modals */}
      <CashSheet />
      <WalletConnectModal />
      <TradeReplayModal />
      <CopyTraderModal />
    </div>
  );
};
