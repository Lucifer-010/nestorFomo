import React, { useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  Share,
  History,
  Settings,
  Gift,
  Briefcase,
  Clock,
  ArrowLeftRight,
  Calendar,
  Camera,
  Loader2,
  Send,
  ArrowRight,
  X,
  Copy,
  Users,
} from 'lucide-react';
import { UserPosition, useFomoStore } from '../../context/FomoStoreContext';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { PositionSellSheet } from '../../components/fomo/PositionSellSheet';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

const TIMEFRAMES = ['24h', '7d', '30d', 'All'] as const;

export const FomoProfilePage: React.FC = () => {
  const { handle } = useParams<{ handle?: string }>();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const {
    traders,
    following,
    fomoFollows,
    setCopyTraderModalTarget,
    followOrCopyTrader,
    portfolioValue,
    totalCash,
    totalPnl24h,
    positions,
    allAssets,
    closePosition,
    setCashSheetOpen,
    showToast,
  } = useFomoStore();

  const isOwnProfile = !handle || handle === user?.username;
  const externalTrader = !isOwnProfile
    ? traders.find((t) => t.handle.toLowerCase() === handle?.toLowerCase()) || traders[0]
    : null;

  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>('24h');
  const [profileSection, setProfileSection] = useState<'positions' | 'following'>('positions');
  const [posStatus, setPosStatus] = useState<'open' | 'closed'>('open');
  const [posFilter, setPosFilter] = useState<'All' | 'Tokens' | 'Perps'>('All');
  const [selectedPosId, setSelectedPosId] = useState<string | null>(null);
  const selectedPosition: UserPosition | null = selectedPosId
    ? positions.find((p) => p.id === selectedPosId && p.status === 'open') || null
    : null;

  const displayName = isOwnProfile
    ? user?.first_name || user?.username || 'fomo_trader'
    : externalTrader!.name;
  const displayHandle = isOwnProfile
    ? user?.username || 'fomo_trader'
    : externalTrader!.handle;
  const bio = isOwnProfile
    ? 'From ideas to digital solutions that make a real impact.'
    : externalTrader!.bio;

  const equity = isOwnProfile ? portfolioValue : externalTrader!.portfolioValue;
  const pnl = isOwnProfile
    ? totalPnl24h
    : tf === '24h'
    ? externalTrader!.pnl24h
    : tf === '7d'
    ? externalTrader!.pnl7d
    : externalTrader!.pnl30d;

  const whole = Math.floor(equity).toLocaleString('en-US');
  const decimals = (equity % 1).toFixed(2).substring(1);
  const isFollowing = externalTrader ? following.includes(externalTrader.handle) : false;
  const isCopyingExternal = !!(externalTrader?.isCopying && (externalTrader.copyAmount || 0) > 0);
  const activeCopyFollows = fomoFollows.filter((f) => f.isCopying && f.copyAmount > 0);
  const followingOnlyList = fomoFollows.filter((f) => !f.isCopying || f.copyAmount <= 0);
  const totalFollowingCount = Math.max(following.length, fomoFollows.length);

  const ownFilteredPositions = positions.filter((p) => {
    if (p.status !== posStatus) return false;
    if (posFilter === 'Tokens') return !p.isPerp;
    if (posFilter === 'Perps') return p.isPerp;
    return true;
  });

  const extFilteredPositions = (externalTrader?.positions || []).filter((p) => {
    if (p.status !== posStatus) return false;
    if (posFilter === 'Tokens') return !p.isPerp;
    if (posFilter === 'Perps') return !!p.isPerp;
    return true;
  });

  const activePositionsCount = isOwnProfile
    ? ownFilteredPositions.length
    : extFilteredPositions.length;

  // Mini equity sparkline path
  const lineColor = pnl >= 0 ? '#00D26A' : '#FF4D2E';
  const chartD =
    pnl >= 0
      ? 'M 0 80 Q 45 75 90 65 T 180 58 T 270 35 T 340 24'
      : 'M 0 42 Q 60 54 120 48 T 210 68 T 290 25 T 340 32';

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await apiRequest<{ ok: boolean; avatarUrl?: string }>('/api/fomo/profile/avatar/', {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        await refreshProfile();
        triggerHaptic(10);
        showToast('Profile picture updated');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload image');
    } finally {
      setUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const avatarUrl = isOwnProfile ? user?.profile?.avatar : externalTrader?.avatarUrl;

  return (
    <div className="pb-10">
      {/* Top Banner + Floating Action Buttons (exact match to screenshots 320 & 376) */}
      <div
        className={`relative h-28 sm:h-36 w-full ${
          isOwnProfile
            ? 'bg-gradient-to-b from-[#161329] to-[#06040F]'
            : 'bg-gradient-to-r from-blue-900/70 via-indigo-900/60 to-cyan-900/60'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-[#06040F] via-transparent to-transparent" />
        <div className="relative z-10 flex items-center justify-between px-4 sm:px-6 pt-4">
          {!isOwnProfile ? (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white"
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).catch(() => {});
                showToast('Link copied');
              }}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/70"
            >
              <Share className="w-4 h-4" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => navigate('/history')}
              className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/70"
            >
              <History className="w-4 h-4" />
            </motion.button>
            {isOwnProfile && (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => navigate('/settings')}
                className="w-10 h-10 rounded-full bg-black/50 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/70"
              >
                <Settings className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Main Profile Body */}
      <div className="px-4 sm:px-6 -mt-10 relative z-10 space-y-5">
        {/* Avatar + Rewards / Follow Button Row */}
        <div className="flex items-end justify-between">
          <div className="relative">
            {isOwnProfile && (
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleAvatarChange}
                className="hidden"
              />
            )}
            <div
              onClick={() => isOwnProfile && fileInputRef.current?.click()}
              className={`w-20 h-20 rounded-full border-4 border-[#06040F] flex items-center justify-center text-2xl font-extrabold text-white shadow-xl overflow-hidden ${
                isOwnProfile
                  ? 'bg-gradient-to-br from-stone-500 to-stone-700 cursor-pointer'
                  : `bg-gradient-to-br ${externalTrader!.avatarBg}`
              }`}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
              ) : isOwnProfile ? (
                user?.profile?.initials || displayName.slice(0, 2).toUpperCase()
              ) : (
                externalTrader!.avatarText
              )}
            </div>
            {isOwnProfile && (
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                title="Upload profile picture"
                className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#4F6BFF] hover:bg-[#5E78FF] border-2 border-[#06040F] flex items-center justify-center text-white shadow"
              >
                {uploadingAvatar ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {isOwnProfile ? (
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(8);
                  navigate('/portfolio');
                }}
                className="flex items-center gap-2 rounded-xl bg-[#161426] hover:bg-[#1F1C36] border border-white/[0.1] px-4 py-2.5 text-sm font-bold text-white"
              >
                <Briefcase className="w-4 h-4 text-[#6D85FF]" />
                <span>Open Portfolio</span>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => navigate('/rewards')}
                className="flex items-center gap-2 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-4 py-2.5 text-sm font-bold text-white shadow-fomo-blue"
              >
                <Gift className="w-4 h-4" />
                <span>Rewards</span>
              </motion.button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={() => showToast(`Sent wave to @${displayHandle}`)}
                className="w-10 h-10 rounded-xl bg-[#161426] border border-white/[0.08] flex items-center justify-center text-white"
              >
                <Send className="w-4 h-4" />
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.95 }}
                transition={SPRING_SNAPPY}
                onClick={() => setCopyTraderModalTarget(externalTrader!)}
                className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold transition-all ${
                  isCopyingExternal
                    ? 'bg-[#00D26A]/15 border border-[#00D26A]/40 text-[#00D26A]'
                    : isFollowing
                    ? 'bg-[#161426] border border-white/15 text-white'
                    : 'bg-[#4F6BFF] text-white shadow-fomo-blue'
                }`}
              >
                <Copy className="w-4 h-4" />
                <span>
                  {isCopyingExternal
                    ? `Copying $${(externalTrader!.copyAmount || 0).toLocaleString()}`
                    : isFollowing
                    ? 'Following · Copy'
                    : 'Follow & Copy'}
                </span>
              </motion.button>
            </div>
          )}
        </div>

        {/* Name, Handle, Bio, Stats */}
        <div className="space-y-2.5">
          <div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">{displayName}</h1>
            <p className="text-sm text-[#8A899E]">@{displayHandle}</p>
          </div>
          <p className="text-sm text-white/90">{bio}</p>

          <div className="flex flex-wrap items-center gap-4 text-sm">
            <button
              type="button"
              onClick={() => isOwnProfile && setProfileSection('following')}
              className={isOwnProfile ? 'hover:opacity-80 transition-opacity' : 'cursor-default'}
            >
              <strong className="text-white font-bold">
                {isOwnProfile ? totalFollowingCount : externalTrader!.following}
              </strong>{' '}
              <span className="text-[#8A899E]">Following</span>
            </button>
            {isOwnProfile ? (
              <button
                type="button"
                onClick={() => setProfileSection('following')}
                className="hover:opacity-80 transition-opacity"
              >
                <strong className="text-[#00D26A] font-bold">{activeCopyFollows.length}</strong>{' '}
                <span className="text-[#8A899E]">Copying</span>
              </button>
            ) : (
              <>
                <span>
                  <strong className="text-white font-bold">{externalTrader!.followers}</strong>{' '}
                  <span className="text-[#8A899E]">Followers</span>
                </span>
                <span className="rounded-full bg-[#4F6BFF]/15 border border-[#4F6BFF]/30 px-2.5 py-0.5 text-xs font-bold text-[#6D85FF]">
                  Min Copy: ${(externalTrader!.minCopyAmount ?? 100).toLocaleString()}
                </span>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#8A899E] pt-1">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {isOwnProfile ? 'No hold time' : `${externalTrader!.avgHold} avg. hold`}
            </span>
            <span className="flex items-center gap-1">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {isOwnProfile ? `${positions.length} trades` : `${externalTrader!.tradesCount} trades`}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Joined {isOwnProfile ? 'Oct 2026' : externalTrader!.joined}
            </span>
          </div>
        </div>

        {/* Portfolio Value & Dot-Grid Equity Chart */}
        <div className="pt-2 border-t border-white/[0.06] space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-3xl font-extrabold tracking-tight tabular-nums">
                <span className="text-white">${whole}</span>
                <span className="text-[#6B6A7E]">{decimals}</span>
              </div>
              <div
                className={`text-sm font-bold tabular-nums mt-0.5 ${
                  pnl > 0 ? 'text-[#00D26A]' : pnl < 0 ? 'text-[#FF4D2E]' : 'text-[#6B6A7E]'
                }`}
              >
                {pnl === 0
                  ? '--'
                  : `${pnl > 0 ? '+' : '-'}$${Math.abs(pnl).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })} ${tf}`}
              </div>
            </div>

            <div className="flex items-center gap-1">
              {TIMEFRAMES.map((item) => {
                const active = tf === item;
                return (
                  <button
                    key={item}
                    onClick={() => {
                      triggerHaptic(6);
                      setTf(item);
                    }}
                    className={`relative px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                      active ? 'text-white' : 'text-[#8A899E]'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="profile-tf-pill"
                        transition={SPRING_TAB}
                        className="absolute inset-0 rounded-lg bg-[#1C1A2E]"
                      />
                    )}
                    <span className="relative z-10">{item}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="h-36 w-full fomo-dot-grid rounded-2xl flex items-center justify-center relative overflow-hidden">
            {equity > 0 ? (
              <svg viewBox="0 0 340 100" className="w-full h-full overflow-visible px-2">
                <path
                  d={chartD}
                  fill="none"
                  stroke={lineColor}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <circle
                  cx="340"
                  cy={pnl >= 0 ? 24 : 32}
                  r="5"
                  fill={lineColor}
                />
              </svg>
            ) : (
              <span className="text-sm font-medium text-[#6B6A7E]">No positions yet</span>
            )}
          </div>
        </div>

        {/* Total Cash Row (clickable on own profile -> opens CashSheet) */}
        <motion.button
          whileTap={{ scale: 0.99 }}
          onClick={() => isOwnProfile && setCashSheetOpen(true)}
          className="w-full flex items-center gap-3.5 py-2 text-left"
        >
          <div className="w-11 h-11 rounded-full bg-[#161426] border border-white/[0.08] flex items-center justify-center text-lg font-bold text-white">
            $
          </div>
          <div>
            <div className="text-xs font-medium text-[#8A899E]">Total cash</div>
            <div className="text-lg font-extrabold text-white tabular-nums">
              $
              {(isOwnProfile ? totalCash : externalTrader!.totalCash).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </div>
          </div>
        </motion.button>

        {/* Own Profile Section Switcher: Positions | Following & Copy Traders */}
        {isOwnProfile && (
          <div className="flex border-b border-white/[0.08]">
            {(
              [
                { id: 'positions', label: `Positions (${positions.filter((p) => p.status === 'open').length})` },
                { id: 'following', label: `Following & Copy (${totalFollowingCount})` },
              ] as const
            ).map((item) => {
              const active = profileSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    triggerHaptic(6);
                    setProfileSection(item.id);
                  }}
                  className={`relative flex-1 py-3 text-sm font-bold transition-colors ${
                    active ? 'text-white' : 'text-[#76758A] hover:text-white/80'
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.div
                      layoutId="profile-section-underline"
                      transition={SPRING_TAB}
                      className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#4F6BFF]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Following & Copy Traders View (Own Profile) */}
        {isOwnProfile && profileSection === 'following' && (
          <div className="space-y-5">
            {fomoFollows.length === 0 ? (
              <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] py-12 px-4 text-center space-y-3">
                <Users className="w-8 h-8 text-[#4F6BFF] mx-auto opacity-80" />
                <div className="text-sm font-bold text-white">You aren't following or copying any traders yet</div>
                <p className="text-xs text-[#8A899E] max-w-xs mx-auto">
                  Explore top traders on the Leaderboard and choose your copy-trade investment amount.
                </p>
                <button
                  onClick={() => navigate('/leaderboard')}
                  className="rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-5 py-2 text-xs font-bold text-white"
                >
                  Explore Top Traders
                </button>
              </div>
            ) : (
              <>
                {/* Active Copy Traders */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#00D26A]">
                      Active Copy Traders ({activeCopyFollows.length})
                    </h2>
                    <button
                      onClick={() => navigate('/leaderboard')}
                      className="text-xs font-bold text-[#6D85FF] hover:underline"
                    >
                      + Add Trader
                    </button>
                  </div>
                  {activeCopyFollows.length === 0 ? (
                    <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-4 text-xs text-[#8A899E]">
                      No active copy allocations yet. Click <strong className="text-white">Start Copy</strong> on any followed trader below to allocate funds.
                    </div>
                  ) : (
                    activeCopyFollows.map((item) => {
                      const matchedTrader = traders.find(
                        (t) => t.handle.toLowerCase() === item.traderHandle.toLowerCase()
                      );
                      return (
                        <div
                          key={item.id}
                          onClick={() => navigate(`/trader/${item.traderHandle}`)}
                          className="cursor-pointer rounded-2xl bg-[#0E0C1A] hover:bg-[#131124] border border-[#00D26A]/25 p-4 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-11 h-11 rounded-full bg-gradient-to-br ${item.avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden`}
                            >
                              {item.avatarUrl ? (
                                <img src={item.avatarUrl} alt={item.traderName} className="w-full h-full object-cover" />
                              ) : (
                                item.avatarText
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-extrabold text-white truncate flex items-center gap-1.5">
                                <span>{item.traderName}</span>
                                <span className="rounded-md bg-[#00D26A]/15 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00D26A]">
                                  ACTIVE COPY
                                </span>
                              </div>
                              <div className="text-xs text-[#8A899E] mt-0.5">
                                @{item.traderHandle} · Min ${item.minCopyAmount.toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-right">
                              <div className="text-sm font-extrabold text-white tabular-nums">
                                ${item.copyAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </div>
                              <div
                                className={`text-[11px] font-bold tabular-nums ${
                                  item.pnl7d >= 0 ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                                }`}
                              >
                                7d: {item.pnl7d >= 0 ? '+' : '-'}$
                                {Math.abs(item.pnl7d).toLocaleString('en-US', { maximumFractionDigits: 0 })}
                              </div>
                            </div>
                            {matchedTrader && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCopyTraderModalTarget(matchedTrader);
                                }}
                                className="rounded-xl bg-[#161426] hover:bg-[#1E1B33] border border-white/[0.1] px-3 py-1.5 text-xs font-bold text-white"
                              >
                                Manage
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Following Only */}
                {followingOnlyList.length > 0 && (
                  <div className="space-y-2.5">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#8A899E]">
                      Following ({followingOnlyList.length})
                    </h2>
                    {followingOnlyList.map((item) => {
                      const matchedTrader = traders.find(
                        (t) => t.handle.toLowerCase() === item.traderHandle.toLowerCase()
                      );
                      return (
                        <div
                          key={item.id}
                          onClick={() => navigate(`/trader/${item.traderHandle}`)}
                          className="cursor-pointer rounded-2xl bg-[#0E0C1A] hover:bg-[#131124] border border-white/[0.07] p-3.5 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-full bg-gradient-to-br ${item.avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden`}
                            >
                              {item.avatarUrl ? (
                                <img src={item.avatarUrl} alt={item.traderName} className="w-full h-full object-cover" />
                              ) : (
                                item.avatarText
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">{item.traderName}</div>
                              <div className="text-xs text-[#8A899E]">
                                @{item.traderHandle} · Min ${item.minCopyAmount.toLocaleString()}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {matchedTrader && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCopyTraderModalTarget(matchedTrader);
                                }}
                                className="rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-3 py-1.5 text-xs font-bold text-white"
                              >
                                Start Copy
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                followOrCopyTrader(item.traderHandle, { action: 'unfollow' });
                              }}
                              className="rounded-xl bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1.5 text-xs font-bold text-[#B8B7CA]"
                            >
                              Unfollow
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Positions Header + Open/Closed Toggle */}
        {(!isOwnProfile || profileSection === 'positions') && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-white">
              Positions ({activePositionsCount})
            </h2>

            <div className="inline-flex rounded-xl bg-[#110F1E] border border-white/[0.06] p-0.5 text-xs font-bold">
              {(['open', 'closed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setPosStatus(st)}
                  className={`px-3 py-1 rounded-lg capitalize transition-colors ${
                    posStatus === st
                      ? 'bg-[#1D1B30] text-[#6D85FF]'
                      : 'text-[#8A899E]'
                  }`}
                >
                  {st} {st === 'open' && posStatus === 'open' && '•'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(['All', 'Tokens', 'Perps'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setPosFilter(f)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                  posFilter === f
                    ? 'bg-[#1D1B30] border-white/15 text-white'
                    : 'bg-[#0B0916] border-white/[0.06] text-[#8A899E]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Positions List OR First-Token Promo Card */}
          {isOwnProfile ? (
            ownFilteredPositions.length === 0 ? (
              <div className="space-y-3 pt-1">
                {/* Exact match to screenshot 376 Apple Pay promo card */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/token/BTC')}
                  className="w-full rounded-2xl bg-gradient-to-r from-[#110F1F] via-[#151228] to-[#1A1633] border border-white/[0.08] p-5 text-left flex items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="text-base font-extrabold text-white">
                      Get your first token with Pay
                    </div>
                    <div className="text-xs text-[#8A899E]">
                      $0 fee on your first purchase
                    </div>
                    <div className="inline-flex items-center gap-1 text-sm font-bold text-[#4F6BFF] pt-1">
                      Buy now <ArrowRight className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#4F6BFF]/30 to-cyan-400/20 border border-white/10 flex items-center justify-center text-3xl shrink-0">
                    🐧
                  </div>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setCashSheetOpen(true)}
                  className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-[15px] font-bold text-white shadow-fomo-blue"
                >
                  Deposit / Cashout
                </motion.button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {ownFilteredPositions.map((pos) => {
                  const asset = allAssets.find((a) => a.symbol === pos.symbol);
                  const curr = asset ? asset.price : pos.entryPrice;
                  const diffPct =
                    pos.side === 'Long'
                      ? ((curr - pos.entryPrice) / pos.entryPrice) * 100 * pos.leverage
                      : ((pos.entryPrice - curr) / pos.entryPrice) * 100 * pos.leverage;
                  const val = Math.max(0, pos.investedUsd * (1 + diffPct / 100));
                  const isUp = diffPct >= 0;

                  return (
                    <div
                      key={pos.id}
                      onClick={() => {
                        if (pos.status === 'open') {
                          triggerHaptic(6);
                          setSelectedPosId(pos.id);
                        } else {
                          navigate(`/token/${pos.symbol}`);
                        }
                      }}
                      className="rounded-2xl bg-[#0E0C1A] hover:bg-[#131124] border border-white/[0.06] hover:border-[#4F6BFF]/35 p-3.5 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <div className="text-left min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-extrabold text-white">
                            {pos.symbol.replace('-PERP', '')}
                          </span>
                          {pos.isPerp && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#4F6BFF]/20 text-[#6D85FF]">
                              {pos.leverage}x {pos.side}
                            </span>
                          )}
                          {pos.tpPrice && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#00D26A]/15 text-[#00D26A]">
                              TP ${pos.tpPrice.toLocaleString()}
                            </span>
                          )}
                          {pos.slPrice && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FF4D2E]/15 text-[#FF4D2E]">
                              SL ${pos.slPrice.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#8A899E] mt-0.5 tabular-nums">
                          {pos.quantity.toFixed(4)} · Entry ${pos.entryPrice.toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right tabular-nums">
                          <div className="text-sm font-bold text-white">
                            ${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </div>
                          <div
                            className={`text-xs font-bold ${
                              isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                            }`}
                          >
                            {isUp ? '▲' : '▼'} {Math.abs(diffPct).toFixed(2)}%
                          </div>
                        </div>
                        {pos.status === 'open' && (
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
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : (
            <div className="space-y-2.5">
              {extFilteredPositions.map((pos, i) => {
                const isUp = pos.pnlPct >= 0;
                return (
                  <motion.button
                    key={i}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => navigate(`/token/${pos.symbol}`)}
                    className="w-full rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.06] p-3.5 flex items-center justify-between text-left"
                  >
                    <div>
                      <div className="text-sm font-bold text-white">{pos.name}</div>
                      <div className="text-xs text-[#8A899E] mt-0.5">{pos.amount}</div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-white">
                        ${pos.value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                      <div
                        className={`text-xs font-bold ${
                          isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                        }`}
                      >
                        {isUp ? '▲' : '▼'} {Math.abs(pos.pnlPct).toFixed(2)}%
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>
        )}
      </div>

      <PositionSellSheet
        position={selectedPosition}
        onClose={() => setSelectedPosId(null)}
      />
    </div>
  );
};
