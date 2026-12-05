import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Share, ChevronDown, Users, Plus } from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { useAuth } from '../../context/AuthContext';
import { FomoClan } from '../../data/fomoData';
import { FomoLogoMark, RankBadge } from '../../components/fomo/FomoIcons';
import { SpringSheet } from '../../components/fomo/SpringSheet';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

const TIMEFRAMES = ['24h', '7d', '30d', 'All'] as const;
const CLAN_GRADIENTS = [
  'from-[#4F6BFF] to-indigo-700',
  'from-amber-400 to-yellow-600',
  'from-emerald-400 to-teal-700',
  'from-rose-500 to-pink-700',
  'from-purple-500 to-indigo-700',
];

export const FomoLeaderboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { traders, clans, following, totalPnl24h, createClan, joinClan, showToast, setCopyTraderModalTarget } = useFomoStore();

  const [tab, setTab] = useState<'friends' | 'leaderboard'>('leaderboard');
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>('7d');
  const [selectedClan, setSelectedClan] = useState<FomoClan | null>(null);
  const [createClanOpen, setCreateClanOpen] = useState(false);
  const [clanName, setClanName] = useState('');
  const [clanTag, setClanTag] = useState('');
  const [clanDesc, setClanDesc] = useState('');
  const [clanBg, setClanBg] = useState(CLAN_GRADIENTS[0]);
  const [creating, setCreating] = useState(false);

  const handleCreateClan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clanName.trim() || !clanTag.trim()) return;
    setCreating(true);
    const created = await createClan({
      name: clanName.trim(),
      tag: clanTag.trim().toUpperCase(),
      description: clanDesc.trim(),
      avatarBg: clanBg,
    });
    setCreating(false);
    if (created) {
      setClanName('');
      setClanTag('');
      setClanDesc('');
      setCreateClanOpen(false);
    }
  };

  const getTraderPnl = (t: (typeof traders)[number]) => {
    if (tf === '24h') return t.pnl24h;
    if (tf === '7d') return t.pnl7d;
    return t.pnl30d;
  };

  const sortedTraders = [...traders]
    .filter((t) => tab === 'leaderboard' || following.includes(t.handle))
    .sort((a, b) => getTraderPnl(b) - getTraderPnl(a));

  return (
    <div className="px-4 sm:px-6 pt-4 pb-10 space-y-5">
      {/* Top Tabs: Following & Copy (N) | Leaderboard */}
      <div className="flex border-b border-white/[0.08]">
        {(
          [
            { id: 'friends', label: `Following & Copy (${following.length})` },
            { id: 'leaderboard', label: 'Leaderboard' },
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
              className={`relative flex-1 py-3 text-[15px] font-bold transition-colors ${
                active ? 'text-white' : 'text-[#76758A] hover:text-white/80'
              }`}
            >
              {item.label}
              {active && (
                <motion.div
                  layoutId="leaderboard-tab-underline"
                  transition={SPRING_TAB}
                  className="absolute bottom-0 left-4 right-4 h-[2.5px] rounded-full bg-[#4F6BFF]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Clans [New] Carousel */}
      {tab === 'leaderboard' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-white">Clans</h2>
              <span className="rounded-md bg-[#4F6BFF]/20 text-[#6D85FF] px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
                New
              </span>
            </div>
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => {
                triggerHaptic(8);
                setCreateClanOpen(true);
              }}
              className="flex items-center gap-1 rounded-xl bg-[#4F6BFF]/15 border border-[#4F6BFF]/30 px-3 py-1.5 text-xs font-bold text-[#6D85FF] hover:bg-[#4F6BFF]/25 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Create Clan
            </motion.button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
            {clans.map((clan) => (
              <motion.button
                key={clan.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(8);
                  setSelectedClan(clan);
                }}
                className="shrink-0 w-[152px] rounded-2xl bg-[#0E0C1A] hover:bg-[#141224] border border-white/[0.07] p-4 flex flex-col items-center text-center space-y-2.5"
              >
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${clan.avatarBg} flex items-center justify-center text-sm font-extrabold text-white shadow-md`}
                >
                  {clan.tag}
                </div>
                <div>
                  <div className="text-sm font-bold text-white">{clan.name}</div>
                  <div className="text-[11px] text-[#8A899E] mt-0.5">
                    {clan.membersCount} members
                  </div>
                </div>
                <div className="w-full rounded-xl bg-[#161426] py-1.5 text-xs font-bold text-[#00D26A] tabular-nums">
                  +${(clan.pnl7d / 1000).toFixed(1)}K
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Filter & Timeframe Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          onClick={() => showToast('Showing All Tokens & Perps PnL')}
          className="inline-flex items-center gap-1 rounded-full bg-[#161426] border border-white/[0.08] px-3.5 py-1.5 text-xs font-bold text-white"
        >
          All <ChevronDown className="w-3.5 h-3.5 text-[#8A899E]" />
        </button>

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
                  active ? 'text-white' : 'text-[#8A899E] hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="lb-tf-pill"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-lg bg-[#1D1B30] border border-white/[0.08]"
                  />
                )}
                <span className="relative z-10">{item}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Your Rank Highlight Card */}
      <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.08] p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#7AC7FF] flex items-center justify-center overflow-hidden">
            {user?.profile?.avatar ? (
              <img src={user.profile.avatar} alt="You" className="w-full h-full object-cover" />
            ) : (
              <FomoLogoMark className="w-6 h-4 text-[#06040F]" />
            )}
          </div>
          <div>
            <div className="text-xs text-[#8A899E] font-medium">
              {tab === 'friends' ? `${user?.username || 'You'} · You` : 'Your rank'}
            </div>
            <div className="text-sm font-extrabold text-[#4F6BFF]"># -</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`text-base font-extrabold tabular-nums ${
              totalPnl24h > 0 ? 'text-[#00D26A]' : totalPnl24h < 0 ? 'text-[#FF4D2E]' : 'text-white'
            }`}
          >
            {totalPnl24h >= 0 ? `$${totalPnl24h.toFixed(0)}` : `-$${Math.abs(totalPnl24h).toFixed(0)}`}
          </span>
          <button
            onClick={() => showToast('Rank card link copied')}
            className="p-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
          >
            <Share className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ranked Trader List */}
      <div className="space-y-1.5">
        {sortedTraders.length === 0 && tab === 'friends' ? (
          <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] py-12 px-4 text-center space-y-3">
            <Users className="w-8 h-8 text-[#4F6BFF] mx-auto opacity-80" />
            <div className="text-sm font-bold text-white">No followed or copied traders yet</div>
            <p className="text-xs text-[#8A899E] max-w-xs mx-auto">
              Follow or copy top traders from the Leaderboard and choose your copy-trade investment amount.
            </p>
            <button
              onClick={() => setTab('leaderboard')}
              className="rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-5 py-2 text-xs font-bold text-white"
            >
              Browse Leaderboard
            </button>
          </div>
        ) : (
          sortedTraders.map((t, idx) => {
            const pnl = getTraderPnl(t);
            const isUp = pnl >= 0;
            const isCopying = !!t.isCopying && (t.copyAmount || 0) > 0;
            const isFollowingTrader = !!t.isFollowing || following.includes(t.handle);
            const minCopy = t.minCopyAmount ?? 100;
            return (
              <motion.div
                key={t.handle}
                whileHover={{ x: 2 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  triggerHaptic(6);
                  navigate(`/trader/${t.handle}`);
                }}
                className="w-full cursor-pointer flex items-center justify-between gap-2 py-3 px-2.5 -mx-2 rounded-2xl hover:bg-white/[0.03] transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <RankBadge rank={idx + 1} />
                  <div
                    className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden`}
                  >
                    {t.avatarUrl ? (
                      <img src={t.avatarUrl} alt={t.name} className="w-full h-full object-cover" />
                    ) : (
                      t.avatarText
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-white truncate flex items-center gap-1.5">
                      <span className="truncate">{t.name}</span>
                      {t.badge && <span className="text-xs shrink-0">{t.badge}</span>}
                      {isCopying ? (
                        <span className="shrink-0 rounded-md bg-[#00D26A]/15 border border-[#00D26A]/35 px-1.5 py-0.5 text-[10px] font-extrabold text-[#00D26A]">
                          Copying ${(t.copyAmount || 0).toLocaleString()}
                        </span>
                      ) : isFollowingTrader ? (
                        <span className="shrink-0 rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-bold text-[#B8B7CA]">
                          Following
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-[#8A899E] truncate flex items-center gap-2">
                      <span>@{t.handle}</span>
                      <span className="text-[10px] text-[#6D85FF] font-semibold">
                        Min ${minCopy.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-right">
                    <div
                      className={`text-[14px] sm:text-[15px] font-bold tabular-nums ${
                        isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                      }`}
                    >
                      {isUp ? '+' : '-'}$
                      {Math.abs(pnl).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="mt-0.5 flex items-center justify-end -space-x-1">
                      {t.holdings.slice(0, 3).map((sym) => (
                        <span
                          key={sym}
                          className="w-4 h-4 rounded-full bg-[#1D1B30] border border-[#06040F] flex items-center justify-center text-[7px] font-extrabold text-white"
                        >
                          {sym.slice(0, 1)}
                        </span>
                      ))}
                      <span className="pl-2 text-[10px] font-bold text-[#8A899E]">
                        {t.tradesCount}+
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerHaptic(8);
                      setCopyTraderModalTarget(t);
                    }}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                      isCopying
                        ? 'bg-[#00D26A]/15 border border-[#00D26A]/35 text-[#00D26A] hover:bg-[#00D26A]/25'
                        : 'bg-[#4F6BFF] hover:bg-[#5E78FF] text-white'
                    }`}
                  >
                    {isCopying ? 'Manage' : 'Copy'}
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Clan Detail Sheet */}
      <SpringSheet
        open={!!selectedClan}
        onClose={() => setSelectedClan(null)}
        title={selectedClan ? `${selectedClan.name} Clan` : ''}
      >
        {selectedClan && (
          <div className="space-y-5">
            <div className="flex flex-col items-center text-center space-y-2">
              <div
                className={`w-16 h-16 rounded-3xl bg-gradient-to-br ${selectedClan.avatarBg} flex items-center justify-center text-xl font-extrabold text-white shadow-lg`}
              >
                {selectedClan.tag}
              </div>
              <p className="text-sm text-[#8A899E] max-w-xs">{selectedClan.description}</p>
              <div className="flex items-center gap-4 text-xs font-bold pt-1">
                <span className="flex items-center gap-1 text-white">
                  <Users className="w-3.5 h-3.5 text-[#4F6BFF]" />
                  {selectedClan.membersCount} members
                </span>
                <span className="text-[#00D26A] tabular-nums">
                  +${selectedClan.pnl7d.toLocaleString()} (7d)
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8A899E]">
                Top Clan Traders
              </div>
              {selectedClan.topMembers.map((handle) => {
                const tr = traders.find((x) => x.handle === handle);
                if (!tr) return null;
                return (
                  <button
                    key={handle}
                    onClick={() => {
                      setSelectedClan(null);
                      navigate(`/trader/${tr.handle}`);
                    }}
                    className="w-full flex items-center justify-between rounded-2xl bg-[#131122] p-3 text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-8 h-8 rounded-full bg-gradient-to-br ${tr.avatarBg} flex items-center justify-center text-[11px] font-bold text-white`}
                      >
                        {tr.avatarText}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">{tr.name}</div>
                        <div className="text-xs text-[#8A899E]">@{tr.handle}</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#00D26A] tabular-nums">
                      +${tr.pnl7d.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={async () => {
                await joinClan(selectedClan.slug || selectedClan.id);
                setSelectedClan(null);
              }}
              className={`w-full rounded-2xl py-3.5 text-sm font-bold transition-colors ${
                selectedClan.isMember
                  ? 'bg-[#161426] border border-white/15 text-white hover:bg-[#1E1C33]'
                  : 'bg-[#4F6BFF] hover:bg-[#5E78FF] text-white shadow-fomo-blue'
              }`}
            >
              {selectedClan.isMember ? 'Leave clan' : 'Join clan'}
            </motion.button>
          </div>
        )}
      </SpringSheet>

      {/* Create Clan Sheet */}
      <SpringSheet
        open={createClanOpen}
        onClose={() => setCreateClanOpen(false)}
        title="Create a Clan"
      >
        <form onSubmit={handleCreateClan} className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-[#8A899E]">Clan Name</label>
              <input
                type="text"
                required
                value={clanName}
                onChange={(e) => setClanName(e.target.value)}
                placeholder="e.g. Apex Whales"
                className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#8A899E]">Tag</label>
              <input
                type="text"
                required
                maxLength={6}
                value={clanTag}
                onChange={(e) => setClanTag(e.target.value.toUpperCase())}
                placeholder="APX"
                className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm font-bold uppercase text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#8A899E]">Description</label>
            <textarea
              rows={2}
              value={clanDesc}
              onChange={(e) => setClanDesc(e.target.value)}
              placeholder="What is your clan's trading edge?"
              className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF] resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-[#8A899E]">Emblem Theme</label>
            <div className="mt-2 flex gap-2.5">
              {CLAN_GRADIENTS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setClanBg(bg)}
                  className={`w-9 h-9 rounded-xl bg-gradient-to-br ${bg} transition-transform ${
                    clanBg === bg ? 'ring-2 ring-white scale-110' : 'opacity-70'
                  }`}
                />
              ))}
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={creating}
            type="submit"
            className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-bold text-white shadow-fomo-blue"
          >
            {creating ? 'Creating...' : 'Create Clan'}
          </motion.button>
        </form>
      </SpringSheet>
    </div>
  );
};
