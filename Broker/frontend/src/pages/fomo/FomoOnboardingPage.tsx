import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Check, Users } from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { FomoLogoMark, RankBadge } from '../../components/fomo/FomoIcons';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

export const FomoOnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const { traders, following, toggleFollow } = useFomoStore();
  const [showAll, setShowAll] = useState(false);

  const displayed = showAll ? traders : traders.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#06040F] text-white flex flex-col items-center px-4 sm:px-6 py-6">
      <div className="w-full max-w-md flex-1 flex flex-col justify-between space-y-6">
        <div className="space-y-6">
          {/* Top Bar (exact match to screenshot 011) */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <FomoLogoMark className="w-9 h-6 text-white" />
            <button
              onClick={() => navigate('/')}
              className="text-sm font-semibold text-[#8A899E] hover:text-white"
            >
              Skip
            </button>
          </div>

          {/* Heading */}
          <div className="text-center space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Follow top traders
            </h1>
            <p className="text-sm text-[#8A899E]">
              Track traders with the highest 30d pnl.
            </p>
          </div>

          {/* Ranked Trader Cards */}
          <div className="space-y-2.5">
            {displayed.map((t, idx) => {
              const isFollowed = following.includes(t.handle);
              return (
                <motion.button
                  key={t.handle}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => toggleFollow(t.handle)}
                  className={`w-full flex items-center justify-between rounded-2xl p-3.5 border transition-all text-left ${
                    isFollowed
                      ? 'bg-[#121022] border-[#4F6BFF]/40'
                      : 'bg-[#0D0B18] border-white/[0.06] hover:border-white/[0.12]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <RankBadge rank={idx + 1} />
                    <div
                      className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}
                    >
                      {t.avatarText}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[15px] font-bold text-white truncate">{t.name}</div>
                      <div className="text-xs text-[#8A899E] truncate">@{t.handle}</div>
                    </div>
                  </div>

                  {isFollowed ? (
                    <motion.div
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      transition={SPRING_SNAPPY}
                      className="text-[#4F6BFF] pr-1"
                    >
                      <Check className="w-5 h-5 stroke-[2.5]" />
                    </motion.div>
                  ) : (
                    <div className="text-right tabular-nums">
                      <div className="text-sm font-bold text-[#00D26A]">
                        +${t.pnl30d.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-[11px] text-[#8A899E] flex items-center justify-end gap-1 mt-0.5">
                        <Users className="w-3 h-3" />
                        {t.followers}
                      </div>
                    </div>
                  )}
                </motion.button>
              );
            })}
          </div>

          {!showAll && (
            <div className="text-center">
              <button
                onClick={() => {
                  triggerHaptic(6);
                  setShowAll(true);
                }}
                className="rounded-xl bg-[#141224] hover:bg-[#1C1930] border border-white/[0.07] px-4 py-2 text-xs font-bold text-[#8A899E] hover:text-white transition-colors"
              >
                Show more
              </button>
            </div>
          )}
        </div>

        {/* Continue Button */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          onClick={() => {
            triggerHaptic(10);
            navigate('/');
          }}
          className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-4 text-[15px] font-bold text-white shadow-fomo-blue"
        >
          Continue
        </motion.button>
      </div>
    </div>
  );
};
