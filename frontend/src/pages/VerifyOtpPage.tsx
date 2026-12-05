import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { ShieldCheck, ArrowRight, RotateCcw, AlertCircle } from 'lucide-react';

export const VerifyOtpPage: React.FC = () => {
  const { verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const emailParam = searchParams.get('email') || '';

  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMsg, setResendMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [countdown, setCountdown] = useState(60);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpCode.length < 6) {
      setErrorMsg('Please enter the full 6-digit code.');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      await verifyOtp(otpCode, emailParam);
      navigate('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendMsg('');
    setErrorMsg('');
    try {
      const res = await resendOtp(emailParam);
      setResendMsg(res?.message || 'A new 6-digit code has been dispatched to your email.');
      setCountdown(60);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to resend code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-dark-900 p-8 shadow-2xl space-y-6 text-center">
        <BrandLogo className="justify-center mb-2" />

        <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
          <ShieldCheck className="h-6 w-6" />
        </div>

        <div>
          <h1 className="text-2xl font-display font-extrabold text-white">Verify Your Account</h1>
          <p className="text-xs text-slate-400 mt-1.5">
            We sent a 6-digit security code to your registered email {emailParam && <b>({emailParam})</b>}.
          </p>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400 text-left">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resendMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400 text-left">
            {resendMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              maxLength={6}
              autoFocus
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
              className="w-full rounded-2xl border border-slate-800 bg-dark-850 py-3.5 text-center font-mono text-2xl font-extrabold tracking-[0.4em] text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading || otpCode.length < 6}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Verifying...' : 'Complete Verification'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="pt-2 text-xs text-slate-400">
          Didn't receive code?{' '}
          {countdown > 0 ? (
            <span className="font-mono text-slate-500">Resend in {countdown}s</span>
          ) : (
            <button
              onClick={handleResend}
              disabled={resending}
              className="font-bold text-emerald-400 hover:underline disabled:opacity-50"
            >
              {resending ? 'Sending...' : 'Click to Resend'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
