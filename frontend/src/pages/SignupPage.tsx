import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/common/BrandLogo';
import { User, Mail, Lock, Phone, Globe, ArrowRight, AlertCircle, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api';

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const refParam = searchParams.get('ref') || '';

  const [countries, setCountries] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    country: 'United Kingdom',
    referral_code: refParam,
    password: '',
    agree_terms: true,
  });
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    apiRequest<{ countries: string[] | [string, string][] }>('/api/brand/').then((d) => {
      if (Array.isArray(d.countries)) {
        const parsed = d.countries.map(c => (Array.isArray(c) ? c[1] || c[0] : String(c)));
        setCountries(parsed);
      }
    }).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.agree_terms) {
      setErrorMsg('You must agree to the Terms of Service.');
      return;
    }
    setLoading(true);
    setErrorMsg('');

    try {
      const res = await signup(formData);
      if (res?.requires_otp) {
        navigate(`/verify-otp?email=${encodeURIComponent(formData.email)}`);
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed. Please check form details.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-3xl border border-slate-800 bg-dark-900 p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <BrandLogo className="justify-center mb-4" />
          <h1 className="text-2xl font-display font-extrabold text-white">Create Client Account</h1>
          <p className="text-xs text-slate-400">Institutional execution, STP liquidity, and 24/7 copy trading.</p>
        </div>

        {errorMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">First Name</label>
              <input
                type="text"
                required
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                placeholder="Ada"
                className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Last Name</label>
              <input
                type="text"
                required
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                placeholder="Lovelace"
                className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="ada@example.com"
                className="w-full rounded-xl border border-slate-800 bg-dark-850 py-2.5 pl-10 pr-3.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Phone Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+44 7123 456789"
                className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">Country</label>
              <select
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3 py-2.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              >
                {countries.length > 0 ? (
                  countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))
                ) : (
                  <option value="United Kingdom">United Kingdom</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Referral Code (Optional)</label>
            <input
              type="text"
              value={formData.referral_code}
              onChange={(e) => setFormData({ ...formData, referral_code: e.target.value })}
              placeholder="e.g. VIP2026"
              className="w-full rounded-xl border border-slate-800 bg-dark-850 px-3.5 py-2.5 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none uppercase"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-1">Account Password (8+ chars)</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                minLength={8}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-slate-800 bg-dark-850 py-2.5 pl-10 pr-3.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="terms"
              checked={formData.agree_terms}
              onChange={(e) => setFormData({ ...formData, agree_terms: e.target.checked })}
              className="rounded border-slate-700 bg-slate-800 text-emerald-500 focus:ring-0"
            />
            <label htmlFor="terms" className="text-[11px] text-slate-400">
              I agree to the <Link to="/terms" className="text-emerald-400 hover:underline">Terms of Service</Link> and <Link to="/risk-disclosure" className="text-emerald-400 hover:underline">Risk Disclosure</Link>.
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3 text-xs font-bold text-white shadow-xl shadow-emerald-500/25 hover:from-emerald-400 hover:to-teal-400 transition-all disabled:opacity-50"
          >
            <span>{loading ? 'Submitting Application...' : 'Create Account & Verify OTP'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="pt-2 text-center text-xs text-slate-400">
          Already registered?{' '}
          <Link to="/login" className="font-bold text-emerald-400 hover:underline">
            Sign In Here
          </Link>
        </div>
      </div>
    </div>
  );
};
