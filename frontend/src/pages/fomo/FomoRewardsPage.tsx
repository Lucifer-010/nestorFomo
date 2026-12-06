import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Gift, Share, Mail, Award, Copy, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFomoStore } from '../../context/FomoStoreContext';
import { apiRequest } from '../../services/api';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

interface Milestone {
  key: string;
  title: string;
  description: string;
  amountUsd: number;
  unlocked: boolean;
  claimed: boolean;
}

export const FomoRewardsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, updateBalance } = useAuth();
  const { showToast, refreshBackendData } = useFomoStore();

  const [data, setData] = useState<{
    totalEarned: number;
    earnedThisWeek: number;
    referralsCount: number;
    referralEarned: number;
    creatorEarned: number;
    referralCode: string;
    commissionPct: number;
    milestones: Milestone[];
  }>({
    totalEarned: 0,
    earnedThisWeek: 0,
    referralsCount: 0,
    referralEarned: 0,
    creatorEarned: 0,
    referralCode: user?.profile?.referral_code || user?.username || 'fomo_trader',
    commissionPct: 20,
    milestones: [],
  });
  const [claimingKey, setClaimingKey] = useState<string | null>(null);

  const loadRewards = useCallback(async () => {
    try {
      const res = await apiRequest<any>('/api/fomo/rewards/');
      if (res.ok) {
        setData({
          totalEarned: res.totalEarned ?? 0,
          earnedThisWeek: res.earnedThisWeek ?? 0,
          referralsCount: res.referralsCount ?? 0,
          referralEarned: res.referralEarned ?? 0,
          creatorEarned: res.creatorEarned ?? 0,
          referralCode: res.referralCode || user?.profile?.referral_code || 'fomo_trader',
          commissionPct: res.commissionPct ?? 20,
          milestones: res.milestones || [],
        });
      }
    } catch {
      // ignore
    }
  }, [user?.profile?.referral_code]);

  useEffect(() => {
    loadRewards();
  }, [loadRewards]);

  const handleClaim = async (key: string) => {
    triggerHaptic([10, 20, 10]);
    setClaimingKey(key);
    try {
      const res = await apiRequest<any>('/api/fomo/rewards/claim/', {
        method: 'POST',
        body: JSON.stringify({ milestoneKey: key }),
      });
      if (res.ok) {
        updateBalance(res.totalCash);
        showToast(`+$${res.amountUsd} credited for ${res.claimed}!`);
        await Promise.all([loadRewards(), refreshBackendData()]);
      }
    } catch (err: any) {
      showToast(err?.message || 'Sign in to claim rewards');
    } finally {
      setClaimingKey(null);
    }
  };

  const siteHost = typeof window !== 'undefined' ? window.location.host : 'fomoasset.com';
  const siteOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://fomoasset.com';
  const refPath = `/r/${data.referralCode}`;
  const fullRefUrl = `${siteOrigin}${refPath}`;
  const whole = Math.floor(data.totalEarned).toLocaleString('en-US');
  const decimals = (data.totalEarned % 1).toFixed(2).substring(1);

  const copyRefLink = async () => {
    triggerHaptic(10);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullRefUrl);
      } else {
        const el = document.createElement('textarea');
        el.value = fullRefUrl;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      showToast('Referral link copied');
    } catch {
      showToast(fullRefUrl);
    }
  };

  return (
    <div className="px-4 sm:px-6 pt-4 pb-10 space-y-6">
      <div className="flex items-center gap-2">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
        >
          <ChevronLeft className="w-6 h-6" />
        </motion.button>
      </div>

      <div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Rewards</h1>
        <div className="mt-4">
          <div className="text-xs font-medium text-[#8A899E]">Total earned</div>
          <div className="text-4xl font-extrabold tracking-tight tabular-nums mt-0.5">
            <span className="text-white">${whole}</span>
            <span className="text-[#6B6A7E]">{decimals}</span>
          </div>
          <div className="text-xs font-bold text-[#00D26A] mt-1 tabular-nums">
            +${data.earnedThisWeek.toFixed(2)} <span className="text-[#8A899E] font-medium">this week</span>
          </div>
        </div>
      </div>

      {/* Electric Blue Referral Banner Card */}
      <div className="rounded-2xl overflow-hidden border border-white/[0.08] shadow-fomo-card">
        <div className="bg-gradient-to-r from-[#4F6BFF] to-[#3B55E6] px-4 py-3 flex items-center justify-center gap-2 text-sm font-bold text-white">
          <Gift className="w-4 h-4" />
          <span>Refer and earn {data.commissionPct}% of your friends’ fees</span>
        </div>
        <motion.button
          whileTap={{ scale: 0.98 }}
          transition={SPRING_SNAPPY}
          onClick={copyRefLink}
          className="w-full bg-[#0E0C1A] hover:bg-[#141224] px-5 py-4 flex items-center justify-center gap-3 transition-colors"
        >
          <span className="text-base font-bold">
            <span className="text-[#8A899E]">{siteHost}/r/</span>
            <span className="text-white">{data.referralCode}</span>
          </span>
          <Share className="w-4 h-4 text-[#8A899E]" />
        </motion.button>
      </div>

      {/* Referrals + Milestone Rewards Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Mail className="w-4 h-4 text-[#8A899E]" />
            <span>Referrals</span>
            <span className="rounded bg-[#4F6BFF]/20 text-[#6D85FF] px-1.5 py-0.5 text-[10px]">
              {data.commissionPct}%
            </span>
          </div>
          <div className="text-2xl font-extrabold text-white tabular-nums">
            ${data.referralEarned.toFixed(0)}
          </div>
          <div className="text-xs text-[#8A899E]">{data.referralsCount} referred</div>
        </div>

        <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <Award className="w-4 h-4 text-[#8A899E]" />
            <span>Milestone bonuses</span>
          </div>
          <div className="text-2xl font-extrabold text-[#00D26A] tabular-nums">
            ${data.creatorEarned.toFixed(0)}
          </div>
          <div className="text-xs text-[#8A899E]">Credited to balance</div>
        </div>
      </div>

      {/* Claimable Milestones List */}
      <div className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#8A899E]">
          Claimable Rewards & Milestones
        </h2>
        {data.milestones.length === 0 ? (
          <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-5 text-center text-xs text-[#8A899E]">
            Sign in to unlock and claim your trading milestone rewards.
          </div>
        ) : (
          <div className="space-y-2.5">
            {data.milestones.map((m) => (
              <div
                key={m.key}
                className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>{m.title}</span>
                    <span className="text-xs font-extrabold text-[#00D26A] tabular-nums">
                      +${m.amountUsd.toFixed(0)}
                    </span>
                  </div>
                  <div className="text-xs text-[#8A899E] mt-0.5">{m.description}</div>
                </div>

                {m.claimed ? (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[#00D26A]/15 text-[#00D26A] px-3 py-1.5 text-xs font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                  </span>
                ) : m.unlocked ? (
                  <motion.button
                    whileTap={{ scale: 0.94 }}
                    disabled={claimingKey === m.key}
                    onClick={() => handleClaim(m.key)}
                    className="shrink-0 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] px-4 py-2 text-xs font-bold text-white shadow-fomo-blue"
                  >
                    {claimingKey === m.key ? 'Claiming...' : `Claim $${m.amountUsd}`}
                  </motion.button>
                ) : (
                  <span className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-white/[0.05] text-[#8A899E] px-3 py-1.5 text-xs font-bold">
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Share Action Button */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={copyRefLink}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] py-3.5 text-sm font-bold text-white shadow-fomo-blue"
      >
        <Copy className="w-4 h-4" />
        Copy invite link · Give 10% off fees
      </motion.button>
    </div>
  );
};
