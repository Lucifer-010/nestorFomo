import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  TrendingUp,
  Users,
  ShieldCheck,
  Zap,
  Globe,
  BarChart3,
  Gift,
  Sparkles,
  ChevronRight,
  Activity,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFomoStore } from '../../context/FomoStoreContext';
import { FomoLogoMark, TokenAvatar, VerifiedBadge } from '../../components/fomo/FomoIcons';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

type ShowcaseCat = 'Crypto' | 'Stocks' | 'Indices' | 'Commodities' | 'Bonds' | 'FX';

const SHOWCASE_CATS: ShowcaseCat[] = ['Crypto', 'Stocks', 'Indices', 'Commodities', 'Bonds', 'FX'];

export const FomoLandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { allAssets, traders } = useFomoStore();
  const [activeCat, setActiveCat] = useState<ShowcaseCat>('Crypto');

  const tickerAssets = useMemo(() => allAssets.slice(0, 14), [allAssets]);

  const featuredByCat = useMemo(() => {
    if (activeCat === 'Crypto') {
      return allAssets.filter((a) => !a.isPerp || a.perpCategory === 'Crypto').slice(0, 6);
    }
    return allAssets.filter((a) => a.perpCategory === activeCat).slice(0, 6);
  }, [allAssets, activeCat]);

  const topTraders = useMemo(
    () => [...traders].sort((a, b) => b.pnl30d - a.pnl30d).slice(0, 4),
    [traders]
  );

  const heroAssets = useMemo(() => allAssets.slice(0, 5), [allAssets]);

  return (
    <div className="min-h-screen bg-[#06040F] text-white selection:bg-[#4F6BFF]/40 selection:text-white overflow-x-hidden">
      {/* Background Ambient Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[520px] rounded-full bg-[#4F6BFF]/14 blur-[140px]" />
        <div className="absolute top-[45%] -right-40 w-[520px] h-[520px] rounded-full bg-indigo-700/12 blur-[130px]" />
        <div className="absolute bottom-0 -left-32 w-[520px] h-[420px] rounded-full bg-[#00D26A]/8 blur-[130px]" />
      </div>

      {/* ================= STICKY TOP NAVBAR ================= */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#06040F]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <motion.div whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}>
              <FomoLogoMark className="w-8 h-5 text-white" />
            </motion.div>
            <span className="text-xl font-extrabold tracking-tight text-white">fomo</span>
            <span className="hidden sm:inline-flex items-center rounded-md bg-[#4F6BFF]/15 border border-[#4F6BFF]/30 px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6D85FF]">
              Pro
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#9B9AB0]">
            <a href="#markets" className="hover:text-white transition-colors">
              Markets
            </a>
            <a href="#traders" className="hover:text-white transition-colors">
              Copy Traders
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <button
              onClick={() => navigate('/dashboard')}
              className="hover:text-white transition-colors"
            >
              Live Terminal
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated ? (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(8);
                  navigate('/dashboard');
                }}
                className="flex items-center gap-2 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-4 py-2 text-sm font-bold text-white shadow-fomo-blue"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => triggerHaptic(6)}
                  className="rounded-xl px-4 py-2 text-sm font-bold text-white/85 hover:text-white hover:bg-white/[0.05] transition-colors"
                >
                  Sign In
                </Link>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    triggerHaptic(8);
                    navigate('/signup');
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-4 py-2 text-sm font-bold text-white shadow-fomo-blue"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= LIVE PRICE TICKER STRIP ================= */}
      {tickerAssets.length > 0 && (
        <div className="relative z-10 border-b border-white/[0.05] bg-[#0A0816]/90 overflow-hidden">
          <div className="mx-auto max-w-7xl px-4 py-2.5 flex items-center gap-6 overflow-x-auto no-scrollbar">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#00D26A] shrink-0">
              <span className="w-2 h-2 rounded-full bg-[#00D26A] animate-pulse" />
              Live
            </span>
            {tickerAssets.map((a) => {
              const up = a.change24h >= 0;
              return (
                <button
                  key={a.symbol}
                  onClick={() => navigate(`/token/${a.symbol}`)}
                  className="flex items-center gap-2 shrink-0 text-xs hover:opacity-80 transition-opacity"
                >
                  <span className="font-bold text-white">{a.symbol.replace('-PERP', '')}</span>
                  <span className="text-[#9B9AB0] tabular-nums">
                    ${a.price.toLocaleString('en-US', { maximumFractionDigits: a.price < 1 ? 4 : 2 })}
                  </span>
                  <span
                    className={`font-bold tabular-nums ${up ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}
                  >
                    {up ? '+' : ''}
                    {a.change24h.toFixed(2)}%
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= HERO SECTION ================= */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Hero Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_SNAPPY}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full bg-[#121024] border border-white/[0.09] px-3.5 py-1.5 text-xs font-semibold text-[#C6C5DA]">
              <Sparkles className="w-3.5 h-3.5 text-[#4F6BFF]" />
              <span>600+ Crypto, Stocks, Perps, Options, Bonds &amp; FX</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.06] text-white">
              Where traders{' '}
              <span className="bg-gradient-to-r from-[#6D85FF] via-[#4F6BFF] to-[#00D26A] bg-clip-text text-transparent">
                become legends.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#9B9AB0] max-w-xl leading-relaxed">
              Execute spot crypto, 50x perpetuals, stock options, commodities, and global FX in one
              lightning-fast social terminal. Mirror verified top traders and track real-time market
              catalysts.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(10);
                  navigate(isAuthenticated ? '/dashboard' : '/signup');
                }}
                className="flex items-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-7 py-4 text-[15px] font-bold text-white shadow-fomo-blue"
              >
                <span>{isAuthenticated ? `Continue as ${user?.username}` : 'Create Free Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              {!isAuthenticated && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => {
                    triggerHaptic(6);
                    navigate('/login');
                  }}
                  className="flex items-center gap-2 rounded-2xl bg-[#110F1F] hover:bg-[#18152B] border border-white/[0.1] px-6 py-4 text-[15px] font-bold text-white"
                >
                  <span>Sign In</span>
                </motion.button>
              )}

              <button
                onClick={() => navigate('/dashboard')}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-semibold text-[#8A899E] hover:text-white transition-colors"
              >
                <span>Explore Live Markets</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Trust / Scale Metrics */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/[0.07] max-w-lg">
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">600+</div>
                <div className="text-xs text-[#8A899E] mt-0.5">Tradable Markets</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#00D26A] tabular-nums">50x</div>
                <div className="text-xs text-[#8A899E] mt-0.5">Perps &amp; Options</div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#6D85FF] tabular-nums">25%</div>
                <div className="text-xs text-[#8A899E] mt-0.5">Referral Fee Share</div>
              </div>
            </div>
          </motion.div>

          {/* Right Live Terminal Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ ...SPRING_SNAPPY, delay: 0.08 }}
            className="lg:col-span-5"
          >
            <div className="rounded-3xl bg-[#0E0C1A]/95 border border-white/[0.09] p-5 shadow-[0_30px_80px_rgba(0,0,0,0.65),0_0_60px_rgba(79,107,255,0.12)] space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#4F6BFF]/20 border border-[#4F6BFF]/30 flex items-center justify-center">
                    <Activity className="w-4 h-4 text-[#6D85FF]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">Live Market Pulse</div>
                    <div className="text-[11px] text-[#8A899E]">Real-time TradingView feeds</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#00D26A]/15 px-2.5 py-1 text-[10px] font-extrabold text-[#00D26A]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#00D26A] animate-pulse" />
                  24/7 LIVE
                </span>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {heroAssets.map((tok) => {
                  const up = tok.change24h >= 0;
                  return (
                    <motion.button
                      key={tok.symbol}
                      whileHover={{ x: 3 }}
                      onClick={() => navigate(`/token/${tok.symbol}`)}
                      className="w-full py-3 flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <TokenAvatar token={tok} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 text-sm font-bold text-white truncate">
                            <span>{tok.name}</span>
                            {tok.verified && <VerifiedBadge className="w-3.5 h-3.5 shrink-0" />}
                          </div>
                          <div className="text-xs text-[#8A899E]">
                            {tok.symbol} · {tok.marketCap}
                          </div>
                        </div>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-sm font-bold text-white">
                          ${tok.price.toLocaleString('en-US', { maximumFractionDigits: tok.price < 1 ? 4 : 2 })}
                        </div>
                        <div
                          className={`text-xs font-bold ${up ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}
                        >
                          {up ? '▲' : '▼'} {Math.abs(tok.change24h).toFixed(2)}%
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              <button
                onClick={() => navigate(isAuthenticated ? '/dashboard' : '/signup')}
                className="w-full rounded-2xl bg-[#161428] hover:bg-[#1E1B36] border border-white/[0.08] py-3 text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors"
              >
                <span>Trade All 600+ Assets</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#6D85FF]" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ================= MULTI-ASSET MARKETS EXPLORER ================= */}
      <section id="markets" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#6D85FF]">
              Global Liquidity
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Every asset class, one unified account
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {SHOWCASE_CATS.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  triggerHaptic(5);
                  setActiveCat(cat);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors border ${
                  activeCat === cat
                    ? 'bg-[#4F6BFF] border-[#4F6BFF] text-white shadow-fomo-blue'
                    : 'bg-[#0E0C1A] border-white/[0.07] text-[#8A899E] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {featuredByCat.map((tok) => {
            const up = tok.change24h >= 0;
            return (
              <motion.button
                key={tok.symbol}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                onClick={() => navigate(`/token/${tok.symbol}`)}
                className="rounded-2xl bg-[#0E0C1A] hover:bg-[#131124] border border-white/[0.07] p-4 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <TokenAvatar token={tok} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{tok.name}</div>
                    <div className="text-xs text-[#8A899E] flex items-center gap-1.5">
                      <span>{tok.symbol.replace('-PERP', '')}</span>
                      {tok.maxLeverage && (
                        <span className="rounded bg-[#4F6BFF]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#6D85FF]">
                          {tok.maxLeverage}x
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <div className="text-sm font-bold text-white">
                    ${tok.price.toLocaleString('en-US', { maximumFractionDigits: tok.price < 1 ? 4 : 2 })}
                  </div>
                  <div
                    className={`text-xs font-bold ${up ? 'text-[#00D26A]' : 'text-[#FF4D2E]'}`}
                  >
                    {up ? '+' : ''}
                    {tok.change24h.toFixed(2)}%
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* ================= COPY TRADERS SHOWCASE ================= */}
      <section id="traders" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#00D26A]">
              Social Copy Trading
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
              Follow top-performing traders &amp; clans
            </h2>
          </div>
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-1 text-sm font-bold text-[#6D85FF] hover:underline"
          >
            View full leaderboard <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {topTraders.map((t) => (
            <motion.button
              key={t.handle}
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_SNAPPY}
              onClick={() => navigate(`/trader/${t.handle}`)}
              className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] hover:border-[#4F6BFF]/40 p-5 text-left space-y-4 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-sm font-extrabold text-white shrink-0 overflow-hidden`}
                >
                  {t.avatarUrl ? (
                    <img src={t.avatarUrl} alt={t.name} className="w-full h-full object-cover" />
                  ) : (
                    t.avatarText
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{t.name}</div>
                  <div className="text-xs text-[#8A899E] truncate">@{t.handle}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-end justify-between">
                <div>
                  <div className="text-[11px] text-[#8A899E]">30d PnL</div>
                  <div className="text-base font-extrabold text-[#00D26A] tabular-nums">
                    +${t.pnl30d.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#8A899E]">Top Asset</div>
                  <div className="text-xs font-bold text-white">{t.topToken}</div>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>

      {/* ================= FEATURES GRID ================= */}
      <section id="features" className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 border-t border-white/[0.06]">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[#6D85FF]">
            Built for Speed
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Institutional tools, consumer polish
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: BarChart3,
              title: 'TradingView Pro Charts & News',
              desc: 'Live TradingView charts, Market News, and Economic Calendar directly inside your trading workflow.',
            },
            {
              icon: Layers,
              title: 'Spot, Perps & Stock Options',
              desc: 'Trade on-chain tokens by contract address, 50x perpetuals, and call/put stock options from one balance.',
            },
            {
              icon: Users,
              title: 'Clans & Live Social Feed',
              desc: 'Join high-conviction clans, publish trade theses, and follow real-time trader entries and exits.',
            },
            {
              icon: Zap,
              title: 'Fast Deposit & Cashout',
              desc: 'Seamless crypto and bank funding with transparent deposit & withdrawal status tracking.',
            },
            {
              icon: Gift,
              title: '25% Referral Rewards',
              desc: 'Invite friends with your custom referral link and earn lifetime fee rebates on every trade.',
            },
            {
              icon: ShieldCheck,
              title: 'Account Security & Controls',
              desc: 'Session-protected authentication, CSV tax exports, and full portfolio audit history.',
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#4F6BFF]/15 border border-[#4F6BFF]/30 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#6D85FF]" />
                </div>
                <h3 className="text-base font-bold text-white">{f.title}</h3>
                <p className="text-sm text-[#8A899E] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================= BOTTOM CTA BANNER ================= */}
      <section className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-3xl bg-gradient-to-br from-[#161332] via-[#100E24] to-[#0B0919] border border-[#4F6BFF]/30 p-8 sm:p-12 text-center space-y-5 shadow-[0_24px_70px_rgba(79,107,255,0.16)]">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#4F6BFF]/20 border border-[#4F6BFF]/40 flex items-center justify-center">
            <FomoLogoMark className="w-9 h-6 text-white" />
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Ready to trade smarter?
          </h2>
          <p className="text-sm sm:text-base text-[#9B9AB0] max-w-lg mx-auto">
            Open your Fomo account in seconds. No hidden setup delays — jump straight into live
            markets, copy trading, and options.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => navigate(isAuthenticated ? '/dashboard' : '/signup')}
              className="flex items-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-7 py-3.5 text-sm font-bold text-white shadow-fomo-blue"
            >
              <span>{isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
            {!isAuthenticated && (
              <button
                onClick={() => navigate('/login')}
                className="rounded-2xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] px-6 py-3.5 text-sm font-bold text-white"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="relative z-10 border-t border-white/[0.06] py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8A899E]">
          <div className="flex items-center gap-2">
            <FomoLogoMark className="w-5 h-3.5 text-white" />
            <span className="font-bold text-white">fomo</span>
            <span>· Global Social Trading Terminal</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/dashboard" className="hover:text-white transition-colors">
              Markets
            </Link>
            <Link to="/leaderboard" className="hover:text-white transition-colors">
              Leaderboard
            </Link>
            <Link to="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-white transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
