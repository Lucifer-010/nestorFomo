import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Play, Pause, Download, Eye, EyeOff, ChevronLeft } from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { useAuth } from '../../context/AuthContext';
import { FomoLogoMark, VerifiedBadge } from './FomoIcons';
import { SPRING_SHEET, SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

export const TradeReplayModal: React.FC = () => {
  const { replayTrader, setReplayTrader, showToast } = useFomoStore();
  const { user } = useAuth();

  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [progress, setProgress] = useState(0);
  const [showPnl, setShowPnl] = useState(true);
  const [showMarkers, setShowMarkers] = useState(true);
  const [showRef, setShowRef] = useState(true);
  const [viewMode, setViewMode] = useState<'Chart' | 'Thesis'>('Chart');

  useEffect(() => {
    if (!replayTrader) return;
    setProgress(0);
    setPlaying(true);
  }, [replayTrader]);

  useEffect(() => {
    if (!replayTrader || !playing) return;
    const timer = setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : Math.min(100, p + 1.5 * speed)));
    }, 90);
    return () => clearInterval(timer);
  }, [replayTrader, playing, speed]);

  const points = [
    [10, 82],
    [34, 78],
    [58, 92],
    [82, 84],
    [108, 72],
    [136, 95],
    [164, 88],
    [194, 58],
    [224, 62],
    [252, 28],
    [282, 34],
    [310, 22],
  ];

  const visibleCount = Math.max(2, Math.round((progress / 100) * points.length));
  const pathD = points
    .slice(0, visibleCount)
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`)
    .join(' ');

  return (
    <AnimatePresence>
      {replayTrader && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setReplayTrader(null)}
            className="fixed inset-0 bg-black/85 backdrop-blur-md"
          />

          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 24 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 24 }}
            transition={SPRING_SHEET}
            className="relative z-10 w-full max-w-[390px] space-y-5"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between text-white">
              <button
                onClick={() => setReplayTrader(null)}
                className="p-2 rounded-full hover:bg-white/10"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-base font-bold">Replaying trade</span>
              <button
                onClick={() => setReplayTrader(null)}
                className="p-2 rounded-full hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Electric-Blue Framed Replay Card (exact match to screenshot 189) */}
            <div className="rounded-[26px] p-[3px] bg-gradient-to-b from-[#4F6BFF] via-[#4F6BFF] to-[#3B55E6] shadow-[0_0_50px_rgba(79,107,255,0.35)] overflow-hidden">
              <div className="rounded-[23px] bg-[#080612] overflow-hidden">
                {/* Card Inner Header */}
                <div className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-full bg-gradient-to-br ${replayTrader.avatarBg} flex items-center justify-center text-sm font-extrabold text-white`}
                    >
                      {replayTrader.avatarText}
                    </div>
                    <div>
                      <div className="text-base font-bold text-white">{replayTrader.name}</div>
                      <span className="inline-block mt-0.5 text-[11px] font-bold px-2 py-0.5 rounded bg-[#4F6BFF]/20 text-[#6D85FF]">
                        Open
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#8A899E]">Oct 8, 2026</div>
                    <FomoLogoMark className="w-6 h-4 text-[#6B6A7E] ml-auto mt-1" />
                  </div>
                </div>

                {/* Animated Replay Chart / Thesis */}
                <div className="px-4 py-2 h-40 fomo-dot-grid relative flex items-center justify-center">
                  {viewMode === 'Chart' ? (
                    <svg viewBox="0 0 320 115" className="w-full h-full overflow-visible">
                      <line
                        x1="0"
                        y1="30"
                        x2="320"
                        y2="30"
                        stroke="rgba(0,210,106,0.28)"
                        strokeDasharray="4 4"
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke="#00D26A"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {showMarkers && visibleCount >= 2 && (
                        <g transform="translate(10, 82)">
                          <circle r="9" fill="#00D26A" />
                          <text
                            textAnchor="middle"
                            dy="3.5"
                            fontSize="9"
                            fontWeight="800"
                            fill="#06040F"
                          >
                            B
                          </text>
                        </g>
                      )}
                      {showMarkers && visibleCount >= 5 && (
                        <g transform="translate(108, 72)">
                          <circle r="9" fill="#00D26A" />
                          <text
                            textAnchor="middle"
                            dy="3.5"
                            fontSize="9"
                            fontWeight="800"
                            fill="#06040F"
                          >
                            B
                          </text>
                        </g>
                      )}
                    </svg>
                  ) : (
                    <div className="text-center px-3">
                      <p className="text-sm font-medium text-white/90 leading-relaxed">
                        “{replayTrader.bio}”
                      </p>
                    </div>
                  )}
                  <div className="absolute right-3 top-4 rounded-lg bg-[#00D26A] px-2 py-0.5 text-[11px] font-extrabold text-[#06040F]">
                    +{replayTrader.topTradePct.toFixed(1)}%
                  </div>
                </div>

                {/* PnL Stat Box */}
                <div className="mx-4 mb-4 rounded-2xl bg-[#110F1E] border border-white/[0.06] p-4 text-center">
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                    <span>{replayTrader.topToken}</span>
                    <VerifiedBadge className="w-4 h-4" />
                  </div>

                  {showPnl && (
                    <div className="mt-1.5 flex items-baseline justify-center gap-2">
                      <span className="text-2xl font-extrabold text-[#00D26A] tabular-nums">
                        +${replayTrader.topTradePnl.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                      <span className="text-sm font-bold text-white/80 tabular-nums">
                        (<span className="text-[#00D26A]">▲</span> {replayTrader.topTradePct.toFixed(2)}%)
                      </span>
                    </div>
                  )}

                  <div className="mt-3 pt-3 border-t border-white/[0.06] grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-[10px] text-[#8A899E]">Invested</div>
                      <div className="text-xs font-bold text-white tabular-nums mt-0.5">$20.4K</div>
                    </div>
                    <div className="border-x border-white/[0.06]">
                      <div className="text-[10px] text-[#8A899E]">Avg. entry</div>
                      <div className="text-xs font-bold text-white tabular-nums mt-0.5">$1.57M</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-[#8A899E]">Current</div>
                      <div className="text-xs font-bold text-white tabular-nums mt-0.5">$4.82M</div>
                    </div>
                  </div>
                </div>

                {/* Blue Brand Footer */}
                {showRef && (
                  <div className="bg-[#4F6BFF] px-5 py-3.5 flex items-center justify-between">
                    <span className="text-2xl font-extrabold tracking-tight text-white">fomo</span>
                    <div className="text-right leading-tight">
                      <div className="text-[11px] text-white/80">10% off fees with code</div>
                      <div className="text-sm font-extrabold text-white">
                        {user?.username || 'fomo_pro'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Playback Controls */}
            <div className="space-y-2.5 px-1">
              <div className="flex items-center justify-between text-xs text-[#8A899E]">
                <button
                  onClick={() => {
                    triggerHaptic(6);
                    setPlaying((p) => !p);
                  }}
                  className="flex items-center gap-2 text-white font-semibold"
                >
                  {playing ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
                  <span className="tabular-nums">-0:{String(Math.max(0, Math.round((100 - progress) * 0.12))).padStart(2, '0')}</span>
                </button>
                <button
                  onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                  className="text-white font-bold px-2 py-0.5 rounded-lg bg-white/[0.08]"
                >
                  {speed}x
                </button>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full bg-white rounded-full transition-all duration-75"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* Interactive Toggle Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex rounded-full bg-[#121020] border border-white/[0.08] p-0.5 text-xs font-semibold">
                {(['Chart', 'Thesis'] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setViewMode(m)}
                    className={`px-3 py-1 rounded-full transition-colors ${
                      viewMode === m ? 'bg-white/15 text-white' : 'text-[#8A899E]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setShowPnl((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  showPnl
                    ? 'bg-[#161426] border-white/15 text-white'
                    : 'bg-transparent border-white/[0.06] text-[#8A899E]'
                }`}
              >
                {showPnl ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                PnL ($)
              </button>
              <button
                onClick={() => setShowMarkers((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  showMarkers
                    ? 'bg-[#161426] border-white/15 text-white'
                    : 'bg-transparent border-white/[0.06] text-[#8A899E]'
                }`}
              >
                {showMarkers ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                Buy/Sell
              </button>
              <button
                onClick={() => setShowRef((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  showRef
                    ? 'bg-[#161426] border-white/15 text-white'
                    : 'bg-transparent border-white/[0.06] text-[#8A899E]'
                }`}
              >
                {showRef ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                Ref code
              </button>
            </div>

            {/* Save Video CTA */}
            <motion.button
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              onClick={() => {
                showToast('Trade replay clip saved');
                setReplayTrader(null);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#161426] hover:bg-[#1E1B33] border border-white/[0.08] py-3.5 text-sm font-bold text-white"
            >
              <Download className="w-4 h-4" />
              Save video
            </motion.button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
