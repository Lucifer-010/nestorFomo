import React, { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  User,
  Contrast,
  Globe,
  Bell,
  ShieldCheck,
  Landmark,
  Scale,
  FileText,
  HelpCircle,
  MessageSquare,
  LogOut,
  Check,
  Camera,
  Loader2,
  Crown,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFomoStore } from '../../context/FomoStoreContext';
import { apiRequest, resolveApiUrl } from '../../services/api';
import { SpringSheet } from '../../components/fomo/SpringSheet';
import { CashoutPolicyModal } from '../../components/fomo/CashoutPolicyModal';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

interface AccountTierItem {
  id: number;
  level: number;
  slug: string;
  name: string;
  badgeColor: string;
  tagline: string;
  upgradeCostUsd: number;
  maxLeverage: number;
  cashoutFeePct: number;
  dailyCashoutLimitUsd: number;
  referralCommissionPct: number;
  rewardBonusPct: number;
  zeroTradingFees: boolean;
  priorityWithdrawals: boolean;
  perks: string[];
}

type SubSheet =
  | null
  | 'upgrade'
  | 'profile'
  | 'appearance'
  | 'language'
  | 'notifications'
  | 'security'
  | 'cashout_policy'
  | 'legal'
  | 'help';

const LANGUAGES = ['System', 'English (US)', 'English (UK)', 'Español', 'Français', 'Deutsch'];

export const FomoSettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout, refreshProfile } = useAuth();
  const { settings, updateSettings, setCashSheetOpen, showToast, refreshBackendData, totalCash } = useFomoStore();

  const [subSheet, setSubSheet] = useState<SubSheet>(null);
  const [tiers, setTiers] = useState<AccountTierItem[]>([]);
  const [currentTier, setCurrentTier] = useState<AccountTierItem | null>(null);
  const [upgradingTierId, setUpgradingTierId] = useState<number | null>(null);

  const loadTiers = async () => {
    try {
      const res = await apiRequest<{
        ok: boolean;
        tiers: AccountTierItem[];
        currentTier: AccountTierItem | null;
      }>('/api/fomo/tiers/');
      if (res.ok) {
        setTiers(res.tiers || []);
        setCurrentTier(res.currentTier || null);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadTiers();
  }, [user]);

  const handleUpgradeTier = async (tier: AccountTierItem) => {
    setUpgradingTierId(tier.id);
    try {
      const res = await apiRequest<any>('/api/fomo/tiers/upgrade/', {
        method: 'POST',
        body: JSON.stringify({ tierId: tier.id }),
      });
      if (res.ok) {
        setCurrentTier(res.currentTier);
        await Promise.all([refreshProfile(), refreshBackendData()]);
        triggerHaptic([12, 24, 12]);
        showToast(`Upgraded to ${tier.name} (Tier ${tier.level})!`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Upgrade failed');
    } finally {
      setUpgradingTierId(null);
    }
  };
  const [displayName, setDisplayName] = useState(user?.first_name || user?.username || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState('From ideas to digital solutions that make a real impact.');
  const [phone, setPhone] = useState(user?.profile?.phone || '');
  const [country, setCountry] = useState(user?.profile?.country || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    }
  };

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(user.first_name || user.username || '');
      setUsername(user.username || '');
      setPhone(user.profile?.phone || '');
      setCountry(user.profile?.country || '');
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await apiRequest<any>('/api/fomo/profile/update/', {
        method: 'POST',
        body: JSON.stringify({ displayName, username, bio, phone, country }),
      });
      if (res.ok) {
        await Promise.all([refreshProfile(), refreshBackendData()]);
        showToast('Profile saved to account');
        setSubSheet(null);
      }
    } catch (err: any) {
      showToast(err?.message || 'Sign in to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await apiRequest<any>('/api/fomo/security/password/', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (res.ok) {
        setCurrentPassword('');
        setNewPassword('');
        showToast('Password updated successfully');
        setSubSheet(null);
      }
    } catch (err: any) {
      showToast(err?.message || 'Password update failed');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExportTaxes = () => {
    triggerHaptic(8);
    window.open(resolveApiUrl('/api/fomo/taxes/export/'), '_blank');
    showToast('Downloading CSV tax statement...');
  };

  const handleLogout = async () => {
    triggerHaptic(12);
    await logout();
    navigate('/login', { replace: true });
  };

  const ToggleRow: React.FC<{
    label: string;
    desc: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }> = ({ label, desc, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-white/[0.06] last:border-0">
      <div>
        <div className="text-sm font-bold text-white">{label}</div>
        <div className="text-xs text-[#8A899E] mt-0.5">{desc}</div>
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full p-0.5 shrink-0 transition-colors ${
          checked ? 'bg-[#4F6BFF]' : 'bg-[#1D1B30] border border-white/15'
        }`}
      >
        <motion.div
          layout
          transition={SPRING_SNAPPY}
          className={`w-5 h-5 rounded-full bg-white shadow ${checked ? 'ml-auto' : 'ml-0'}`}
        />
      </button>
    </div>
  );

  const items = [
    {
      label: 'Account Upgrade',
      icon: Crown,
      rightText: currentTier ? `Tier ${currentTier.level} · ${currentTier.name}` : '5 Tiers',
      onClick: () => {
        loadTiers();
        setSubSheet('upgrade');
      },
    },
    { label: 'Profile and Account', icon: User, onClick: () => setSubSheet('profile') },
    { label: 'Appearance and Haptics', icon: Contrast, onClick: () => setSubSheet('appearance') },
    { label: 'Language', icon: Globe, rightText: settings.language, onClick: () => setSubSheet('language') },
    { label: 'Notifications', icon: Bell, onClick: () => setSubSheet('notifications') },
    { label: 'Security & Password', icon: ShieldCheck, onClick: () => setSubSheet('security') },
    { label: 'Deposit and Cashout', icon: Landmark, onClick: () => setCashSheetOpen(true) },
    {
      label: 'Cashout & Security Stake Policy',
      icon: ShieldCheck,
      rightText: '15% Stake · 3h',
      onClick: () => setSubSheet('cashout_policy'),
    },
    { label: 'Legal and Privacy', icon: Scale, onClick: () => setSubSheet('legal') },
    { label: 'Taxes & CSV Statement', icon: FileText, onClick: handleExportTaxes },
    { label: 'Help and Support', icon: HelpCircle, onClick: () => setSubSheet('help') },
    {
      label: 'Discord Community',
      icon: MessageSquare,
      onClick: () => {
        navigator.clipboard?.writeText('https://discord.gg/fomo').catch(() => {});
        showToast('Discord invite link copied');
      },
    },
  ];

  return (
    <div className="px-4 sm:px-6 pt-4 pb-10 space-y-4">
      <button
        onClick={() => navigate(-1)}
        className="p-2 -ml-2 rounded-full hover:bg-white/[0.06] text-[#8A899E] hover:text-white"
      >
        <ChevronLeft className="w-6 h-6" />
      </button>

      <h1 className="text-3xl font-extrabold text-white tracking-tight">Settings</h1>

      <div className="divide-y divide-white/[0.06]">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => {
                triggerHaptic(6);
                item.onClick();
              }}
              className="w-full flex items-center justify-between py-4 text-left hover:bg-white/[0.02] px-2 -mx-2 rounded-xl transition-colors"
            >
              <div className="flex items-center gap-3.5">
                <Icon className="w-5 h-5 text-white" />
                <span className="text-[15px] font-semibold text-white">{item.label}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-[#8A899E]">
                {item.rightText && <span>{item.rightText}</span>}
                <ChevronRight className="w-4 h-4 text-[#6B6A7E]" />
              </div>
            </motion.button>
          );
        })}

        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="w-full flex items-center gap-3.5 py-4 text-left px-2 -mx-2 rounded-xl text-[#FF4D2E] hover:bg-[#FF4D2E]/10 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[15px] font-bold">Logout</span>
        </motion.button>
      </div>

      {/* Edit Profile Sheet (wired to POST /api/fomo/profile/update/) */}
      <SpringSheet
        open={subSheet === 'profile'}
        onClose={() => setSubSheet(null)}
        title="Profile and Account"
      >
        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          {/* Profile Photo Upload */}
          <div className="flex items-center gap-3.5 rounded-2xl bg-[#131122] border border-white/[0.08] p-3">
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleAvatarUpload}
              className="hidden"
            />
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#4F6BFF] to-indigo-700 flex items-center justify-center text-base font-extrabold text-white shrink-0 overflow-hidden border border-white/15">
              {user?.profile?.avatar ? (
                <img src={user.profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                user?.profile?.initials || displayName.slice(0, 2).toUpperCase() || 'FM'
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-white">Profile Picture</div>
              <div className="text-[11px] text-[#8A899E]">JPG, PNG, WEBP or GIF · Max 5MB</div>
            </div>
            <button
              type="button"
              disabled={uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#4F6BFF]/20 hover:bg-[#4F6BFF]/30 border border-[#4F6BFF]/40 px-3 py-2 text-xs font-bold text-[#6D85FF] shrink-0"
            >
              {uploadingAvatar ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              {uploadingAvatar ? 'Uploading...' : 'Upload'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[#8A899E]">Display name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#8A899E]">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm font-semibold text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-[#8A899E]">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1..."
                className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#8A899E]">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="United States"
                className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF]"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-[#8A899E]">
              <label className="font-semibold">Bio</label>
              <span>{bio.length}/160</span>
            </div>
            <textarea
              rows={2}
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#4F6BFF] resize-none"
            />
          </div>

          <div className="rounded-xl bg-[#131122] border border-white/[0.06] px-4 py-2.5 text-xs text-[#8A899E]">
            Email: <span className="text-white font-semibold">{user?.email || 'Not signed in'}</span>
          </div>

          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={savingProfile}
            type="submit"
            className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-bold text-white shadow-fomo-blue"
          >
            {savingProfile ? 'Saving...' : 'Save changes'}
          </motion.button>
        </form>
      </SpringSheet>

      {/* Appearance & Haptics Sheet */}
      <SpringSheet
        open={subSheet === 'appearance'}
        onClose={() => setSubSheet(null)}
        title="Appearance and Haptics"
      >
        <div>
          <ToggleRow
            label="Use system text size"
            desc="Match text size in your device settings"
            checked={settings.systemTextSize}
            onChange={(v) => {
              updateSettings({ systemTextSize: v });
              showToast('Text size preference saved');
            }}
          />
          <ToggleRow
            label="Hide small positions"
            desc="Hide small dust positions on your portfolio"
            checked={settings.hideSmallPositions}
            onChange={(v) => {
              updateSettings({ hideSmallPositions: v });
              showToast(v ? 'Hiding small positions' : 'Showing all positions');
            }}
          />
          <ToggleRow
            label="Haptics"
            desc="Vibration feedback for taps and interactions"
            checked={settings.haptics}
            onChange={(v) => {
              updateSettings({ haptics: v });
              showToast(v ? 'Haptics enabled' : 'Haptics muted');
            }}
          />
        </div>
      </SpringSheet>

      {/* Language Selector Sheet */}
      <SpringSheet
        open={subSheet === 'language'}
        onClose={() => setSubSheet(null)}
        title="Language"
      >
        <div className="space-y-2">
          {LANGUAGES.map((lang) => {
            const active = settings.language === lang;
            return (
              <button
                key={lang}
                onClick={() => {
                  updateSettings({ language: lang });
                  showToast(`Language set to ${lang}`);
                  setSubSheet(null);
                }}
                className={`w-full flex items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-semibold border transition-colors ${
                  active
                    ? 'bg-[#4F6BFF]/15 border-[#4F6BFF] text-white'
                    : 'bg-[#131122] border-white/[0.06] text-[#8A899E] hover:text-white'
                }`}
              >
                <span>{lang}</span>
                {active && <Check className="w-4 h-4 text-[#4F6BFF]" />}
              </button>
            );
          })}
        </div>
      </SpringSheet>

      {/* Notifications Sheet */}
      <SpringSheet
        open={subSheet === 'notifications'}
        onClose={() => setSubSheet(null)}
        title="Notifications"
      >
        <div>
          <ToggleRow
            label="Enable notifications"
            desc="Receive real-time alerts on your device"
            checked={settings.notificationsEnabled}
            onChange={(v) => updateSettings({ notificationsEnabled: v })}
          />
          <ToggleRow
            label="Price alerts"
            desc="Alert when watched tokens move sharply"
            checked={settings.priceAlerts}
            onChange={(v) => updateSettings({ priceAlerts: v })}
          />
          <ToggleRow
            label="Friends' activity"
            desc="Friend buys, sells, and new theses"
            checked={settings.friendsActivity}
            onChange={(v) => updateSettings({ friendsActivity: v })}
          />
          <ToggleRow
            label="Trending activity"
            desc="Multiple top traders entering a token"
            checked={settings.trendingActivity}
            onChange={(v) => updateSettings({ trendingActivity: v })}
          />
        </div>
      </SpringSheet>

      {/* Security & Change Password Sheet */}
      <SpringSheet
        open={subSheet === 'security'}
        onClose={() => setSubSheet(null)}
        title="Security & Password"
      >
        <form onSubmit={handleChangePassword} className="space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-[#8A899E]">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-4 py-3 text-sm text-white outline-none focus:border-[#4F6BFF]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#8A899E]">New Password (min 6 chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl bg-[#131122] border border-white/[0.08] px-4 py-3 text-sm text-white outline-none focus:border-[#4F6BFF]"
            />
          </div>
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={savingPassword}
            type="submit"
            className="w-full rounded-2xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-40 py-3.5 text-sm font-bold text-white shadow-fomo-blue"
          >
            {savingPassword ? 'Updating...' : 'Update Password'}
          </motion.button>
        </form>
      </SpringSheet>

      {/* Legal & Privacy Sheet */}
      <SpringSheet
        open={subSheet === 'legal'}
        onClose={() => setSubSheet(null)}
        title="Legal and Privacy"
      >
        <div className="space-y-3 text-xs leading-relaxed text-[#8A899E]">
          <div className="rounded-2xl bg-[#131122] p-4 space-y-1">
            <div className="text-sm font-bold text-white">Terms of Service & Risk Disclosure</div>
            <p>
              Digital assets, leveraged perpetuals, and stock options carry high market risk. Always manage position sizing and stop-loss levels carefully.
            </p>
          </div>
          <div className="rounded-2xl bg-[#131122] p-4 space-y-1">
            <div className="text-sm font-bold text-white">Privacy Policy</div>
            <p>
              Your session credentials, deposit wallets, and cashout destinations are encrypted and protected by CSRF & session security.
            </p>
          </div>
        </div>
      </SpringSheet>

      {/* 5-Tier Account Upgrade Sheet */}
      <SpringSheet
        open={subSheet === 'upgrade'}
        onClose={() => setSubSheet(null)}
        title="Account Upgrade (5 Tiers)"
        maxWidthClass="md:max-w-xl"
      >
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#131122] border border-[#4F6BFF]/30 p-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider font-bold text-[#8A899E]">
                Current Tier
              </div>
              <div className="text-base font-extrabold text-white mt-0.5 flex items-center gap-2">
                <span>
                  {currentTier ? `Tier ${currentTier.level} · ${currentTier.name}` : 'Tier 1 · Starter'}
                </span>
                {currentTier && (
                  <span className="rounded-md bg-[#00D26A]/15 px-2 py-0.5 text-[10px] font-bold text-[#00D26A]">
                    {currentTier.maxLeverage}x Max
                  </span>
                )}
              </div>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-[11px] text-[#8A899E]">Available Cash</div>
              <div className="text-sm font-extrabold text-white">
                ${totalCash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="space-y-3 max-h-[58vh] overflow-y-auto pr-0.5">
            {tiers.map((t) => {
              const currentLevel = currentTier?.level ?? 1;
              const isCurrent = t.level === currentLevel;
              const isUnlocked = t.level < currentLevel;
              const canAfford = totalCash >= t.upgradeCostUsd;

              return (
                <div
                  key={t.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    isCurrent
                      ? 'bg-[#151229] border-[#4F6BFF]'
                      : 'bg-[#0E0C1A] border-white/[0.08]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl bg-gradient-to-br ${t.badgeColor} flex items-center justify-center text-xs font-extrabold text-white shrink-0 shadow`}
                      >
                        T{t.level}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-extrabold text-white">{t.name}</span>
                          {isCurrent && (
                            <span className="rounded-full bg-[#4F6BFF]/20 border border-[#4F6BFF]/40 px-2 py-0.5 text-[10px] font-extrabold text-[#93A5FF]">
                              CURRENT
                            </span>
                          )}
                          {isUnlocked && (
                            <span className="rounded-full bg-[#00D26A]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#00D26A]">
                              UNLOCKED
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#8A899E] mt-0.5">{t.tagline}</p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-base font-extrabold text-white">
                        {t.upgradeCostUsd === 0
                          ? 'Free'
                          : `$${t.upgradeCostUsd.toLocaleString('en-US', { maximumFractionDigits: 0 })}`}
                      </div>
                      <div className="text-[10px] text-[#8A899E]">One-time</div>
                    </div>
                  </div>

                  {/* Live Enforced Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    <div className="rounded-xl bg-[#0A0815] border border-white/[0.05] px-2.5 py-2">
                      <div className="text-[#8A899E]">Max Leverage</div>
                      <div className="font-extrabold text-white mt-0.5">{t.maxLeverage}x</div>
                    </div>
                    <div className="rounded-xl bg-[#0A0815] border border-white/[0.05] px-2.5 py-2">
                      <div className="text-[#8A899E]">Cashout Fee</div>
                      <div className="font-extrabold text-[#00D26A] mt-0.5">
                        {t.cashoutFeePct.toFixed(2)}%
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0A0815] border border-white/[0.05] px-2.5 py-2">
                      <div className="text-[#8A899E]">Daily Limit</div>
                      <div className="font-extrabold text-white mt-0.5">
                        ${t.dailyCashoutLimitUsd >= 1000000
                          ? `${(t.dailyCashoutLimitUsd / 1000000).toFixed(0)}M`
                          : `${(t.dailyCashoutLimitUsd / 1000).toFixed(0)}K`}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#0A0815] border border-white/[0.05] px-2.5 py-2">
                      <div className="text-[#8A899E]">Ref / Boost</div>
                      <div className="font-extrabold text-[#6D85FF] mt-0.5">
                        {t.referralCommissionPct}% / +{t.rewardBonusPct}%
                      </div>
                    </div>
                  </div>

                  {/* Perks List */}
                  {t.perks.length > 0 && (
                    <div className="space-y-1">
                      {t.perks.map((perk) => (
                        <div key={perk} className="flex items-center gap-2 text-xs text-[#C6C5DA]">
                          <Check className="w-3.5 h-3.5 text-[#00D26A] shrink-0" />
                          <span>{perk}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Action CTA */}
                  {t.level > currentLevel && (
                    canAfford ? (
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        disabled={upgradingTierId === t.id}
                        onClick={() => handleUpgradeTier(t)}
                        className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#4F6BFF] hover:bg-[#5E78FF] disabled:opacity-50 py-2.5 text-xs font-extrabold text-white shadow-fomo-blue"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>
                          {upgradingTierId === t.id
                            ? 'Upgrading...'
                            : `Upgrade to ${t.name} · $${t.upgradeCostUsd.toLocaleString()}`}
                        </span>
                      </motion.button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setSubSheet(null);
                          setCashSheetOpen(true);
                        }}
                        className="w-full rounded-xl bg-[#161428] hover:bg-[#1E1B36] border border-white/[0.1] py-2.5 text-xs font-bold text-[#93A5FF]"
                      >
                        Deposit ${(t.upgradeCostUsd - totalCash).toFixed(2)} more to unlock {t.name}
                      </button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </SpringSheet>

      {/* Full-Screen Cashout & Security Stake Policy Modal (5s reading countdown) */}
      <CashoutPolicyModal
        open={subSheet === 'cashout_policy'}
        onClose={() => setSubSheet(null)}
        minReadSeconds={5}
      />

      {/* Help & Support Sheet */}
      <SpringSheet
        open={subSheet === 'help'}
        onClose={() => setSubSheet(null)}
        title="Help and Support"
        maxWidthClass="md:max-w-lg"
      >
        <div className="space-y-3 text-xs leading-relaxed text-[#8A899E] max-h-[65vh] overflow-y-auto pr-0.5">
          <div className="rounded-2xl bg-[#131122] border border-[#4F6BFF]/30 p-4 space-y-2">
            <div className="text-sm font-bold text-white">
              15% Refundable Security Stake &amp; 3-Hour Review Period
            </div>
            <p>
              All withdrawal requests require a compatible connected wallet, a temporary 15%
              refundable security stake, and a mandatory 3-hour security review period. Once the
              3-hour review expires with no unresolved fraud report, the 15% stake becomes eligible
              for release back to your designated wallet.
            </p>
            <button
              type="button"
              onClick={() => setSubSheet('cashout_policy')}
              className="text-xs font-bold text-[#6D85FF] hover:underline"
            >
              Read full Wallet Activation &amp; Cashout Policy →
            </button>
          </div>

          <div className="rounded-2xl bg-[#131122] border border-white/[0.06] p-4 space-y-1.5">
            <div className="text-sm font-bold text-white">
              Wallet Security — Never Share Private Keys
            </div>
            <p>
              Connecting a wallet only uses public wallet addresses and cryptographic signature
              verification. Our platform will <strong className="text-white">never</strong> ask you
              to share your recovery phrase (seed phrase) or private keys.
            </p>
          </div>

          <div className="rounded-2xl bg-[#131122] border border-white/[0.06] p-4 space-y-1.5">
            <div className="text-sm font-bold text-white">
              Fraud Reporting &amp; Failed Cashout Refunds
            </div>
            <p>
              If you spot an unauthorized withdrawal during the 3-hour review window, contact
              official support immediately with the transaction reference. If an administrator marks
              a cashout as Failed, the full withdrawal amount is automatically refunded to your
              balance.
            </p>
          </div>

          <div className="rounded-2xl bg-[#131122] border border-white/[0.06] p-4 space-y-1.5">
            <div className="text-sm font-bold text-white">Account Tiers &amp; Trading</div>
            <p>
              Upgrade across 5 Account Tiers in Settings to unlock up to 50x leverage, 0% cashout
              fees, $1M daily withdrawal limits, and boosted milestone rewards.
            </p>
          </div>
        </div>
      </SpringSheet>
    </div>
  );
};
