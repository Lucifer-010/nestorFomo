import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Heart,
  Pin,
  Share,
  FileText,
  Plus,
  Send,
  Newspaper,
  CalendarDays,
  Activity,
  Sparkles,
} from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { FomoFeedItem } from '../../data/fomoData';
import { FomoLogoMark, VerifiedBadge } from '../../components/fomo/FomoIcons';
import { SpringSheet } from '../../components/fomo/SpringSheet';
import {
  TradingViewMarketNews,
  TradingViewEconomicCalendar,
} from '../../components/fomo/TradingViewFeedWidgets';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

type FeedFilter = 'all' | 'news' | 'calendar' | 'activities' | 'theses';

const FeedAvatar: React.FC<{
  avatarUrl?: string | null;
  avatarBg: string;
  author: string;
  onClick: () => void;
}> = ({ avatarUrl, avatarBg, author, onClick }) => (
  <button
    onClick={onClick}
    className={`w-9 h-9 rounded-full bg-gradient-to-br ${avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden border border-white/10`}
  >
    {avatarUrl ? (
      <img src={avatarUrl} alt={author} className="w-full h-full object-cover" />
    ) : (
      author.slice(0, 2).toUpperCase()
    )}
  </button>
);

export const FomoFeedPage: React.FC = () => {
  const navigate = useNavigate();
  const { feed, following, likedPosts, toggleLikePost, publishThesis, addComment, showToast } =
    useFomoStore();

  const [tab, setTab] = useState<'global' | 'friends'>('global');
  const [filter, setFilter] = useState<FeedFilter>('all');
  const [expandedRecap, setExpandedRecap] = useState(true);
  const [activeThesisId, setActiveThesisId] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  const [thesisSymbol, setThesisSymbol] = useState('BTC');
  const [thesisText, setThesisText] = useState('');
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);

  const activeThesis = activeThesisId ? feed.find((f) => f.id === activeThesisId) || null : null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thesisText.trim()) return;
    setPosting(true);
    const ok = await publishThesis(thesisSymbol, thesisText.trim());
    setPosting(false);
    if (ok) {
      setThesisText('');
      setComposeOpen(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThesis || !commentText.trim()) return;
    const ok = await addComment(activeThesis.id, commentText.trim());
    if (ok) setCommentText('');
  };

  const visibleFeed = feed.filter((item) => {
    if (tab === 'friends') {
      const isFriend =
        item.pinned || following.includes(item.authorHandle) || item.authorHandle === 'you';
      if (!isFriend) return false;
    }
    if (filter === 'activities') return item.type === 'trade' || item.type === 'perp';
    if (filter === 'theses') return item.type === 'thesis' || item.type === 'recap';
    return true;
  });

  const renderFeedCard = (item: FomoFeedItem) => {
    const isLiked = likedPosts.includes(item.id);

    if (item.type === 'recap') {
      return (
        <div key={item.id} className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#4F6BFF] flex items-center justify-center">
                <FomoLogoMark className="w-4 h-3 text-white" />
              </div>
              <span className="text-sm font-bold text-white">{item.author}</span>
              <VerifiedBadge className="w-3.5 h-3.5" />
              <span className="text-xs text-[#8A899E]">{item.timeAgo}</span>
            </div>
            {item.pinned && (
              <span className="flex items-center gap-1 text-xs text-[#8A899E]">
                <Pin className="w-3.5 h-3.5" />
                Pinned
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <FileText className="w-4 h-4 text-white/80" />
              <span>{item.title}</span>
            </div>
            <p className="text-[13.5px] text-white/85 whitespace-pre-line leading-relaxed">
              {expandedRecap ? item.fullContent || item.content : item.content}
            </p>
            <div className="flex items-center gap-2 flex-wrap pt-1">
              {['MET', 'STRK', 'BTC'].map((sym) => (
                <button
                  key={sym}
                  onClick={() => navigate(`/token/${sym}`)}
                  className="text-xs font-bold text-[#4F6BFF] bg-[#4F6BFF]/10 px-2.5 py-1 rounded-lg hover:bg-[#4F6BFF]/20 transition-colors"
                >
                  ${sym}
                </button>
              ))}
            </div>
            <button
              onClick={() => setExpandedRecap((v) => !v)}
              className="text-xs font-bold text-[#4F6BFF] hover:underline"
            >
              {expandedRecap ? 'Read less' : 'Read more'}
            </button>
          </div>

          <div className="flex items-center gap-4 pl-1">
            <motion.button
              whileTap={{ scale: 0.8 }}
              onClick={() => toggleLikePost(item.id)}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#8A899E] hover:text-white"
            >
              <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#FF4D2E] text-[#FF4D2E]' : ''}`} />
              <span className="tabular-nums">{item.likes}</span>
            </motion.button>
          </div>
        </div>
      );
    }

    if (item.type === 'thesis') {
      const isUp = (item.pnlPct ?? 0) >= 0;
      return (
        <div key={item.id} className="border-t border-white/[0.06] pt-4 space-y-2.5">
          <div className="flex items-start gap-3">
            <FeedAvatar
              avatarUrl={item.avatarUrl}
              avatarBg={item.avatarBg}
              author={item.author}
              onClick={() => navigate(`/trader/${item.authorHandle}`)}
            />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/trader/${item.authorHandle}`)}
                  className="text-sm font-bold text-white hover:underline"
                >
                  {item.author}
                </button>
                <span className="rounded bg-[#4F6BFF]/20 text-[#6D85FF] px-1.5 py-0.5 text-[10px] font-bold">
                  Thesis
                </span>
                <span className="text-xs text-[#8A899E]">{item.timeAgo}</span>
              </div>

              {item.symbol && (
                <button
                  onClick={() => navigate(`/token/${item.symbol}`)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0E0C1A] border border-white/[0.06] px-3 py-1.5 text-xs"
                >
                  <span className="font-bold text-white">{item.tokenName || item.symbol}</span>
                  <VerifiedBadge className="w-3.5 h-3.5" />
                  {item.positionValue !== undefined && (
                    <span className="font-bold text-white tabular-nums">
                      ${item.positionValue?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </span>
                  )}
                  <span
                    className={`font-bold tabular-nums ${
                      isUp ? 'text-[#00D26A]' : 'text-[#FF4D2E]'
                    }`}
                  >
                    ({isUp ? '▲' : '▼'} {Math.abs(item.pnlPct ?? 0).toFixed(2)}%)
                  </span>
                </button>
              )}

              <p className="text-sm text-white/90 whitespace-pre-line leading-relaxed">
                {item.content}
              </p>

              <button
                onClick={() => {
                  triggerHaptic(8);
                  setActiveThesisId(item.id);
                }}
                className="text-xs font-bold text-[#4F6BFF] hover:underline"
              >
                Read more
              </button>

              <div className="flex items-center justify-between pt-1">
                <motion.button
                  whileTap={{ scale: 0.8 }}
                  onClick={() => toggleLikePost(item.id)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#8A899E] hover:text-white"
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-[#FF4D2E] text-[#FF4D2E]' : ''}`} />
                  <span className="tabular-nums">{item.likes}</span>
                </motion.button>
                <button
                  onClick={() => showToast('Link copied')}
                  className="text-[#8A899E] hover:text-white"
                >
                  <Share className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Live Trade / Perp Activity Item (with win/loss PnL badge)
    const hasPnl = item.pnlPct !== undefined && item.pnlPct !== null;
    const pnlPositive = (item.pnlPct ?? 0) >= 0;

    return (
      <motion.div
        key={item.id}
        whileHover={{ x: 2 }}
        className="border-t border-white/[0.06] pt-3.5 flex items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3 min-w-0">
          <FeedAvatar
            avatarUrl={item.avatarUrl}
            avatarBg={item.avatarBg}
            author={item.author}
            onClick={() => navigate(`/trader/${item.authorHandle}`)}
          />
          <div className="min-w-0">
            <div className="text-sm text-white flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
              <button
                onClick={() => navigate(`/trader/${item.authorHandle}`)}
                className="font-bold hover:underline"
              >
                {item.author}
              </button>
              <span
                className={`font-bold ${
                  item.action === 'Sell' || item.action === 'Short'
                    ? 'text-[#FF4D2E]'
                    : 'text-[#00D26A]'
                }`}
              >
                {item.leverage ? `opened ${item.leverage}x ${item.action}` : item.action}
              </span>
              <span className="text-xs text-[#8A899E]">{item.timeAgo}</span>
            </div>
            <div className="text-xs text-[#8A899E] mt-0.5 flex items-center flex-wrap gap-1.5">
              <button
                onClick={() => item.symbol && navigate(`/token/${item.symbol}`)}
                className="font-bold text-white hover:text-[#4F6BFF]"
              >
                {item.symbol?.replace('-PERP', '')}
              </button>
              <span>
                {item.amountUsd} at {item.atPrice}
              </span>
              {hasPnl && (
                <span
                  className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                    pnlPositive
                      ? 'bg-[#00D26A]/15 text-[#00D26A]'
                      : 'bg-[#FF4D2E]/15 text-[#FF4D2E]'
                  }`}
                >
                  {pnlPositive ? '+' : ''}
                  {(item.pnlPct ?? 0).toFixed(1)}%
                </span>
              )}
            </div>
            {item.content && (
              <p className="text-xs text-[#A5A4B8] mt-1 line-clamp-2">{item.content}</p>
            )}
          </div>
        </div>

        {item.symbol && (
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => navigate(`/token/${item.symbol}`)}
            className="shrink-0 rounded-xl bg-[#161426] hover:bg-[#1E1C33] border border-white/[0.08] px-3 py-1.5 text-xs font-bold text-white"
          >
            Trade
          </motion.button>
        )}
      </motion.div>
    );
  };

  const filterPills: { id: FeedFilter; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Mix', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'news', label: 'Market News', icon: <Newspaper className="w-3.5 h-3.5" /> },
    { id: 'calendar', label: 'Calendar', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'activities', label: 'Positions & Trades', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'theses', label: 'Theses', icon: <FileText className="w-3.5 h-3.5" /> },
  ];

  // Build mixed feed stream when filter === 'all'
  const renderMixedStream = () => {
    if (filter === 'news') {
      return <TradingViewMarketNews height={620} />;
    }
    if (filter === 'calendar') {
      return <TradingViewEconomicCalendar height={620} />;
    }

    if (filter !== 'all') {
      return (
        <div className="space-y-4">
          {visibleFeed.length === 0 ? (
            <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-8 text-center text-sm text-[#8A899E]">
              No posts in this view yet.
            </div>
          ) : (
            visibleFeed.map((item) => renderFeedCard(item))
          )}
        </div>
      );
    }

    // Interleave Market News after 2nd post and Economic Calendar after 6th post
    const elements: React.ReactNode[] = [];
    let newsInserted = false;
    let calendarInserted = false;

    visibleFeed.forEach((item, index) => {
      elements.push(renderFeedCard(item));
      if (index === 1 && !newsInserted) {
        elements.push(
          <div key="tv-market-news-inline" className="pt-1">
            <TradingViewMarketNews height={420} />
          </div>
        );
        newsInserted = true;
      }
      if (index === 5 && !calendarInserted) {
        elements.push(
          <div key="tv-econ-calendar-inline" className="pt-1">
            <TradingViewEconomicCalendar height={420} />
          </div>
        );
        calendarInserted = true;
      }
    });

    if (!newsInserted) {
      elements.push(
        <div key="tv-market-news-fallback" className="pt-1">
          <TradingViewMarketNews height={420} />
        </div>
      );
    }
    if (!calendarInserted) {
      elements.push(
        <div key="tv-econ-calendar-fallback" className="pt-1">
          <TradingViewEconomicCalendar height={420} />
        </div>
      );
    }

    return <div className="space-y-5">{elements}</div>;
  };

  return (
    <div className="px-4 sm:px-6 pt-4 pb-10 space-y-4">
      {/* Top Tabs: Global | Friends + Publish Thesis */}
      <div className="flex items-center justify-between border-b border-white/[0.08]">
        <div className="flex flex-1">
          {(['global', 'friends'] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                onClick={() => {
                  triggerHaptic(6);
                  setTab(t);
                }}
                className={`relative flex-1 py-3 text-[15px] font-bold capitalize transition-colors ${
                  active ? 'text-white' : 'text-[#76758A] hover:text-white/80'
                }`}
              >
                {t}
                {active && (
                  <motion.div
                    layoutId="feed-tab-underline"
                    transition={SPRING_TAB}
                    className="absolute bottom-0 left-6 right-6 h-[2.5px] rounded-full bg-[#4F6BFF]"
                  />
                )}
              </button>
            );
          })}
        </div>
        <motion.button
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            triggerHaptic(8);
            setComposeOpen(true);
          }}
          className="flex items-center gap-1 rounded-xl bg-[#4F6BFF]/15 border border-[#4F6BFF]/30 px-3 py-1.5 text-xs font-bold text-[#6D85FF] hover:bg-[#4F6BFF]/25 transition-colors mb-1"
        >
          <Plus className="w-3.5 h-3.5" /> Thesis
        </motion.button>
      </div>

      {/* Content Filter Pills: All Mix | Market News | Calendar | Positions & Trades | Theses */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filterPills.map((pill) => {
          const active = filter === pill.id;
          return (
            <button
              key={pill.id}
              onClick={() => {
                triggerHaptic(6);
                setFilter(pill.id);
              }}
              className={`inline-flex items-center gap-1.5 shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors border ${
                active
                  ? 'bg-[#4F6BFF] border-[#4F6BFF] text-white shadow-fomo-blue'
                  : 'bg-[#0E0C1A] border-white/[0.07] text-[#8A899E] hover:text-white'
              }`}
            >
              {pill.icon}
              {pill.label}
            </button>
          );
        })}
      </div>

      {/* Mixed Feed Stream */}
      {renderMixedStream()}

      {/* Thesis Detail Sheet */}
      <SpringSheet
        open={!!activeThesis}
        onClose={() => setActiveThesisId(null)}
        title={activeThesis ? `${activeThesis.tokenName || activeThesis.symbol} thesis` : ''}
        maxWidthClass="md:max-w-lg"
      >
        {activeThesis && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#131122] border border-white/[0.08] p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-amber-400/20 flex items-center justify-center text-lg">
                  🐕
                </div>
                <div>
                  <div className="text-[11px] text-[#8A899E] flex items-center gap-1">
                    Position <span className="w-1.5 h-1.5 rounded-full bg-[#4F6BFF]" />
                  </div>
                  <div className="text-sm font-bold text-white">
                    {activeThesis.tokenName || activeThesis.symbol}
                  </div>
                </div>
              </div>
              {activeThesis.positionValue && (
                <div className="text-right tabular-nums">
                  <div className="text-sm font-extrabold text-white">
                    ${activeThesis.positionValue?.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-xs font-bold text-[#00D26A]">
                    +${((activeThesis.positionValue || 0) * 0.96).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </div>
                </div>
              )}
            </div>

            <div className="border-l-2 border-white/10 pl-4 space-y-4 max-h-[38vh] overflow-y-auto">
              <p className="text-sm text-white/90 whitespace-pre-line leading-relaxed">
                {activeThesis.fullContent || activeThesis.content}
              </p>

              {activeThesis.comments.map((c, idx) => (
                <div key={idx} className="pt-3 border-t border-white/[0.06] space-y-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-white">{c.author}</span>
                    <span className="text-[#8A899E]">{c.time}</span>
                  </div>
                  <p className="text-sm text-white/85 whitespace-pre-line leading-relaxed">
                    {c.text}
                  </p>
                </div>
              ))}
            </div>

            <form onSubmit={handleReply} className="flex items-center gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a reply..."
                className="flex-1 rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF]"
              />
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="submit"
                className="p-2.5 rounded-xl bg-[#4F6BFF] text-white"
              >
                <Send className="w-4 h-4" />
              </motion.button>
            </form>

            {activeThesis.symbol && (
              <motion.button
                whileTap={{ scale: 0.97 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  const sym = activeThesis.symbol!;
                  setActiveThesisId(null);
                  navigate(`/token/${sym}`);
                }}
                className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-sm font-bold text-white shadow-fomo-blue"
              >
                Trade {activeThesis.tokenName || activeThesis.symbol}
              </motion.button>
            )}
          </div>
        )}
      </SpringSheet>

      {/* Publish Thesis Sheet */}
      <SpringSheet
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        title="Publish a Trade Thesis"
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-[#8A899E]">Asset Ticker</label>
            <input
              type="text"
              value={thesisSymbol}
              onChange={(e) => setThesisSymbol(e.target.value.toUpperCase())}
              placeholder="BTC, SOL, NVDA-PERP..."
              className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-4 py-2.5 text-sm font-bold uppercase text-white outline-none focus:border-[#4F6BFF]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#8A899E]">Your Conviction & Thesis</label>
            <textarea
              rows={4}
              required
              value={thesisText}
              onChange={(e) => setThesisText(e.target.value)}
              placeholder="Share your market call, target, and catalyst..."
              className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-4 py-3 text-sm text-white outline-none focus:border-[#4F6BFF] resize-none"
            />
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={posting}
            type="submit"
            className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-bold text-white shadow-fomo-blue"
          >
            {posting ? 'Publishing...' : 'Publish Thesis'}
          </motion.button>
        </form>
      </SpringSheet>
    </div>
  );
};
