import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mail,
  Lock,
  User,
  Phone,
  Globe,
  Gift,
  Eye,
  EyeOff,
  ArrowRight,
  ChevronLeft,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  Check,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFomoStore } from '../../context/FomoStoreContext';
import { apiRequest } from '../../services/api';
import { FomoLogoMark } from '../../components/fomo/FomoIcons';
import { SPRING_SNAPPY, SPRING_TAB, triggerHaptic } from '../../lib/physics';

const DEFAULT_COUNTRIES = [
  'United States',
  'United Kingdom',
  'Canada',
  'Germany',
  'France',
  'Australia',
  'Singapore',
  'United Arab Emirates',
  'Nigeria',
  'South Africa',
  'Brazil',
  'India',
];

export const FomoAuthPage: React.FC<{ initialMode?: 'login' | 'signup' }> = ({
  initialMode = 'login',
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, signup, isAuthenticated } = useAuth();
  const { refreshBackendData, traders } = useFomoStore();

  const searchParams = new URLSearchParams(location.search);
  const nextUrl = searchParams.get('next') || '/dashboard';
  const refParam = searchParams.get('ref') || '';

  const [authMode, setAuthMode] = useState<'login' | 'signup'>(initialMode);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('United States');
  const [referralCode, setReferralCode] = useState(refParam);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [countries, setCountries] = useState<string[]>(DEFAULT_COUNTRIES);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setAuthMode(initialMode);
    setError('');
  }, [initialMode]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    apiRequest<{ countries?: (string | [string, string])[] }>('/api/brand/')
      .then((d) => {
        if (Array.isArray(d.countries) && d.countries.length > 0) {
          const parsed = d.countries.map((c) => (Array.isArray(c) ? c[1] || c[0] : String(c)));
          setCountries(parsed);
        }
      })
      .catch(() => {});
  }, []);

  const switchMode = (mode: 'login' | 'signup') => {
    triggerHaptic(6);
    setError('');
    setAuthMode(mode);
    const targetPath = mode === 'login' ? '/login' : '/signup';
    if (location.pathname !== targetPath) {
      navigate(targetPath + location.search, { replace: true });
    }
  };

  const passwordScore = (() => {
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) score++;
    return score;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (authMode === 'signup' && !agreeTerms) {
      setError('Please accept the Terms of Service to create your account.');
      return;
    }

    setLoading(true);
    try {
      if (authMode === 'login') {
        await login(identifier.trim(), password);
        await refreshBackendData();
        triggerHaptic(10);
        navigate(nextUrl, { replace: true });
      } else {
        await signup({
          email: identifier.trim(),
          password,
          first_name: firstName.trim() || identifier.split('@')[0],
          last_name: lastName.trim() || 'Trader',
          phone: phone.trim(),
          country,
          referral_code: referralCode.trim(),
          agree_terms: agreeTerms,
        });
        await refreshBackendData();
        triggerHaptic(10);
        navigate('/onboarding', { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify your details.');
    } finally {
      setLoading(false);
    }
  };

  const featuredTrader = traders[0];

  return (
    <div className="min-h-screen w-full bg-[#06040F] text-white relative overflow-hidden flex flex-col lg:flex-row">
      {/* Ambient Midnight Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-32 w-[560px] h-[560px] rounded-full bg-[#4F6BFF]/14 blur-[130px]" />
        <div className="absolute -bottom-32 right-0 w-[560px] h-[440px] rounded-full bg-indigo-700/14 blur-[130px]" />
      </div>

      {/* ================= LEFT DESKTOP BRAND SHOWCASE PANEL ================= */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[48%] relative z-10 flex-col justify-between p-10 xl:p-14 border-r border-white/[0.06] bg-[#080614]/80">
        <div>
          <Link
            to="/landing"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#8A899E] hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <div className="mt-10 flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#1A1632] to-[#0D0B1B] border border-white/15 shadow-[0_12px_35px_rgba(79,107,255,0.22)] flex items-center justify-center">
              <FomoLogoMark className="w-7 h-5 text-white" />
            </div>
            <div>
              <div className="text-2xl font-extrabold tracking-tight text-white">fomo</div>
              <div className="text-xs text-[#8A899E]">Global Social Trading Terminal</div>
            </div>
          </div>

          <div className="mt-12 space-y-4">
            <h1 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.08] text-white">
              Trade 600+ markets.
              <br />
              <span className="bg-gradient-to-r from-[#6D85FF] to-[#00D26A] bg-clip-text text-transparent">
                Copy top legends.
              </span>
            </h1>
            <p className="text-sm xl:text-base text-[#9B9AB0] max-w-md leading-relaxed">
              Spot crypto, 50x perpetuals, stock options, commodities, bonds, and FX — unified with
              TradingView charts, live news, and verified social feeds.
            </p>
          </div>

          <div className="mt-8 space-y-3 max-w-md">
            {[
              'Instant access to 600+ live global instruments',
              'Copy top traders and join high-conviction clans',
              'Earn 25% lifetime fee share on every referral',
            ].map((point) => (
              <div key={point} className="flex items-center gap-2.5 text-sm text-white/90">
                <span className="w-5 h-5 rounded-full bg-[#00D26A]/15 border border-[#00D26A]/30 flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-[#00D26A] stroke-[3]" />
                </span>
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Live Featured Trader Card */}
        {featuredTrader && (
          <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.08] p-4 flex items-center justify-between gap-4 max-w-md">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-full bg-gradient-to-br ${featuredTrader.avatarBg} flex items-center justify-center text-xs font-extrabold text-white shrink-0 overflow-hidden`}
              >
                {featuredTrader.avatarUrl ? (
                  <img
                    src={featuredTrader.avatarUrl}
                    alt={featuredTrader.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  featuredTrader.avatarText
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white truncate">
                    {featuredTrader.name}
                  </span>
                  <span className="rounded bg-[#4F6BFF]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#6D85FF]">
                    Top Trader
                  </span>
                </div>
                <div className="text-xs text-[#8A899E] truncate">
                  Top trade: {featuredTrader.topToken}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0 tabular-nums">
              <div className="text-sm font-extrabold text-[#00D26A]">
                +${featuredTrader.pnl30d.toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </div>
              <div className="text-[11px] text-[#8A899E]">30d PnL</div>
            </div>
          </div>
        )}
      </div>

      {/* ================= RIGHT AUTH FORM PANEL ================= */}
      <div className="flex-1 relative z-10 flex flex-col justify-center items-center px-4 sm:px-8 py-8 sm:py-12">
        {/* Mobile Back & Brand Header */}
        <div className="w-full max-w-md flex items-center justify-between mb-6 lg:hidden">
          <Link
            to="/landing"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A899E] hover:text-white"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Home</span>
          </Link>
          <Link to="/landing" className="flex items-center gap-2">
            <FomoLogoMark className="w-6 h-4 text-white" />
            <span className="text-lg font-extrabold text-white">fomo</span>
          </Link>
          <div className="w-12" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={SPRING_SNAPPY}
          className="w-full max-w-md rounded-3xl bg-[#0E0C1A]/95 border border-white/[0.09] p-6 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.65)] space-y-6"
        >
          {/* Segmented Mode Switcher: Sign In | Create Account */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#080612] border border-white/[0.06]">
            {(['login', 'signup'] as const).map((mode) => {
              const active = authMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => switchMode(mode)}
                  className={`relative py-2.5 text-sm font-bold rounded-xl transition-colors ${
                    active ? 'text-white' : 'text-[#8A899E] hover:text-white/85'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="auth-mode-pill"
                      transition={SPRING_TAB}
                      className="absolute inset-0 rounded-xl bg-[#4F6BFF] shadow-fomo-blue"
                    />
                  )}
                  <span className="relative z-10">
                    {mode === 'login' ? 'Sign In' : 'Create Account'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Heading */}
          <div>
            <h2 className="text-2xl font-extrabold text-white tracking-tight">
              {authMode === 'login' ? 'Welcome back' : 'Open your trading account'}
            </h2>
            <p className="text-xs text-[#8A899E] mt-1">
              {authMode === 'login'
                ? 'Sign in with your email or username to access your portfolio.'
                : 'Get started in under 30 seconds — no email verification wait.'}
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#FF4D2E]/12 border border-[#FF4D2E]/30 px-3.5 py-3 text-xs font-semibold text-[#FF6B52]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {authMode === 'signup' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">
                    First Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#6B6A7E] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Alex"
                      className="w-full rounded-xl bg-[#131124] border border-white/[0.08] pl-9 pr-3 py-2.5 text-sm text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Mercer"
                    className="w-full rounded-xl bg-[#131124] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">
                {authMode === 'login' ? 'Email or Username' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#6B6A7E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={authMode === 'signup' ? 'email' : 'text'}
                  required
                  autoComplete={authMode === 'login' ? 'username' : 'email'}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={authMode === 'login' ? 'you@example.com or username' : 'you@example.com'}
                  className="w-full rounded-xl bg-[#131124] border border-white/[0.08] pl-10 pr-4 py-3 text-sm text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#6B6A7E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={authMode === 'signup' ? 6 : undefined}
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-[#131124] border border-white/[0.08] pl-10 pr-11 py-3 text-sm text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B6A7E] hover:text-white p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {authMode === 'signup' && password.length > 0 && (
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3].map((lvl) => (
                    <div
                      key={lvl}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        passwordScore >= lvl
                          ? passwordScore === 3
                            ? 'bg-[#00D26A]'
                            : passwordScore === 2
                            ? 'bg-amber-400'
                            : 'bg-[#FF4D2E]'
                          : 'bg-white/10'
                      }`}
                    />
                  ))}
                  <span className="text-[10px] font-semibold text-[#8A899E] ml-1">
                    {passwordScore === 3 ? 'Strong' : passwordScore === 2 ? 'Good' : 'Weak'}
                  </span>
                </div>
              )}
            </div>

            {authMode === 'signup' && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">
                      Phone (Optional)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-[#6B6A7E] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+1 555..."
                        className="w-full rounded-xl bg-[#131124] border border-white/[0.08] pl-9 pr-3 py-2.5 text-sm text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">
                      Country
                    </label>
                    <div className="relative">
                      <Globe className="w-4 h-4 text-[#6B6A7E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full rounded-xl bg-[#131124] border border-white/[0.08] pl-9 pr-3 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF]"
                      >
                        {countries.map((c) => (
                          <option key={c} value={c} className="bg-[#0E0C1A]">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#9B9AB0] mb-1">
                    Referral Code (Optional)
                  </label>
                  <div className="relative">
                    <Gift className="w-4 h-4 text-[#6B6A7E] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder="Enter invite code"
                      className="w-full rounded-xl bg-[#131124] border border-white/[0.08] pl-10 pr-4 py-2.5 text-sm uppercase tracking-wider text-white placeholder-[#5D5C72] outline-none focus:border-[#4F6BFF]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 pt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="mt-0.5 rounded border-white/20 bg-[#131124] text-[#4F6BFF] focus:ring-[#4F6BFF]"
                  />
                  <span className="text-[11px] text-[#8A899E] leading-relaxed">
                    I agree to the{' '}
                    <span className="text-white/85 underline">Terms of Service</span> and{' '}
                    <span className="text-white/85 underline">Privacy Policy</span>.
                  </span>
                </label>
              </>
            )}

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
              disabled={loading}
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-50 py-3.5 text-sm font-bold text-white shadow-fomo-blue mt-2"
            >
              <span>
                {loading
                  ? authMode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : authMode === 'login'
                  ? 'Sign In to Terminal'
                  : 'Create Free Account'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </form>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs text-[#8A899E]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#00D26A]" />
              Encrypted session
            </span>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 font-semibold text-[#6D85FF] hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Preview markets
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
