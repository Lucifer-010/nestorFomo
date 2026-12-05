import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, X, Clock, CheckCircle2, Lock } from 'lucide-react';
import {
  CASHOUT_POLICY_SECTIONS,
  CASHOUT_POLICY_SUBTITLE,
  CASHOUT_POLICY_TITLE,
} from '../../data/cashoutPolicy';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

interface CashoutPolicyModalProps {
  open: boolean;
  onClose: () => void;
  onAccept?: () => void;
  withdrawalAmount?: number;
  minReadSeconds?: number;
}

export const CashoutPolicyModal: React.FC<CashoutPolicyModalProps> = ({
  open,
  onClose,
  onAccept,
  withdrawalAmount,
  minReadSeconds = 5,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(minReadSeconds);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(minReadSeconds);

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [open, minReadSeconds]);

  const canClose = secondsLeft === 0;
  const progressPct = ((minReadSeconds - secondsLeft) / Math.max(1, minReadSeconds)) * 100;

  const handleClose = () => {
    if (!canClose) return;
    triggerHaptic(6);
    onClose();
  };

  const handleAccept = () => {
    if (!canClose) return;
    triggerHaptic(10);
    if (onAccept) {
      onAccept();
    } else {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[95] bg-[#06040F] text-white flex flex-col"
        >
          {/* Sticky Full-Screen Header */}
          <div className="shrink-0 border-b border-white/[0.08] bg-[#0B0917]/95 backdrop-blur-xl px-4 sm:px-8 py-4">
            <div className="mx-auto max-w-4xl flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#4F6BFF]/20 border border-[#4F6BFF]/40 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#6D85FF]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6D85FF]">
                    {CASHOUT_POLICY_SUBTITLE}
                  </div>
                  <h2 className="text-sm sm:text-lg font-extrabold text-white truncate">
                    {CASHOUT_POLICY_TITLE}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                disabled={!canClose}
                onClick={handleClose}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border transition-all shrink-0 ${
                  canClose
                    ? 'bg-[#161428] hover:bg-[#221F3B] border-white/15 text-white cursor-pointer'
                    : 'bg-[#110F1E] border-white/[0.06] text-[#6B6A7E] cursor-not-allowed'
                }`}
              >
                {canClose ? (
                  <>
                    <X className="w-4 h-4" />
                    <span className="hidden sm:inline">Close</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 text-amber-400" />
                    <span className="tabular-nums text-amber-300">{secondsLeft}s</span>
                  </>
                )}
              </button>
            </div>

            {/* Reading Countdown Progress Bar */}
            <div className="mx-auto max-w-4xl mt-3">
              <div className="h-1 w-full rounded-full bg-white/[0.07] overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-[#4F6BFF] to-[#00D26A]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                />
              </div>
            </div>
          </div>

          {/* Scrollable Full Policy Content */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
            <div className="mx-auto max-w-4xl space-y-5">
              {/* Highlight Summary Banner */}
              <div className="rounded-3xl bg-gradient-to-br from-[#15122C] via-[#100E22] to-[#0B0917] border border-[#4F6BFF]/35 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-[#6D85FF] uppercase tracking-wider">
                      Mandatory Withdrawal Protection Overview
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-white mt-1">
                      15% Refundable Security Stake
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00D26A]/15 border border-[#00D26A]/35 px-3 py-1 text-xs font-bold text-[#00D26A]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    100% Refundable After Review
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                  <div className="rounded-2xl bg-[#090715] border border-white/[0.07] p-3.5">
                    <div className="text-xs text-[#8A899E]">Security Review Period</div>
                    <div className="text-lg font-extrabold text-white mt-1 flex items-center justify-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#6D85FF]" /> 3 Hours
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#090715] border border-white/[0.07] p-3.5">
                    <div className="text-xs text-[#8A899E]">Required Security Stake</div>
                    <div className="text-lg font-extrabold text-[#6D85FF] mt-1 tabular-nums">
                      {withdrawalAmount && withdrawalAmount > 0
                        ? `$${(withdrawalAmount * 0.15).toFixed(2)} (15%)`
                        : '15% of Withdrawal'}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#090715] border border-white/[0.07] p-3.5">
                    <div className="text-xs text-[#8A899E]">Private Keys / Seed Phrase</div>
                    <div className="text-lg font-extrabold text-[#00D26A] mt-1">Never Required</div>
                  </div>
                </div>
              </div>

              {/* All Policy Sections */}
              <div className="grid gap-4">
                {CASHOUT_POLICY_SECTIONS.map((sec) => (
                  <div
                    key={sec.number}
                    className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-5 space-y-2.5"
                  >
                    <h4 className="text-sm sm:text-base font-extrabold text-white">
                      {sec.number}. {sec.title}
                    </h4>
                    <div className="space-y-2 text-xs sm:text-sm text-[#A6A5BC] leading-relaxed">
                      {sec.body.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                      {sec.bullets && (
                        <ul className="list-disc pl-5 space-y-1.5 text-[#D2D1E5] pt-1">
                          {sec.bullets.map((b, idx) => (
                            <li key={idx}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="shrink-0 border-t border-white/[0.08] bg-[#0B0917]/95 backdrop-blur-xl px-4 sm:px-8 py-4">
            <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-[#8A899E] text-center sm:text-left">
                {canClose
                  ? 'You may now close this policy or confirm acceptance to proceed.'
                  : `Please review the withdrawal protection policy (${secondsLeft}s remaining before close unlocks).`}
              </div>

              <motion.button
                whileTap={canClose ? { scale: 0.97 } : undefined}
                transition={SPRING_SNAPPY}
                disabled={!canClose}
                onClick={handleAccept}
                className={`w-full sm:w-auto min-w-[240px] rounded-2xl px-6 py-3.5 text-sm font-extrabold transition-all ${
                  canClose
                    ? 'bg-[#4F6BFF] hover:bg-[#5E78FF] text-white shadow-fomo-blue cursor-pointer'
                    : 'bg-[#161426] border border-white/[0.08] text-[#6B6A7E] cursor-not-allowed'
                }`}
              >
                {canClose
                  ? onAccept
                    ? 'I Understand & Accept Policy'
                    : 'Close Policy'
                  : `Please wait ${secondsLeft}s...`}
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
