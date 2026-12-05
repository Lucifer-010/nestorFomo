export interface UserProfile {
  id: number;
  phone: string;
  country: string;
  balance: number;
  referral_code: string;
  avatar: string | null;
  initials: string;
}

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  is_staff: boolean;
  profile: UserProfile;
}

export interface MarketInstrument {
  s: string;       // Symbol (e.g. 'EUR/USD')
  d: string;       // Description ('Euro vs US Dollar')
  cat: 'fx' | 'metals' | 'idx' | 'crypto' | 'stocks';
  p: number;       // Current price
  dec: number;     // Decimals
  pip: number;     // Pip value
  size: number;    // Contract size
  spr: number;     // Spread in pips
  vol: number;     // Volatility
  open: number;    // Open price
  hi: number;      // High price
  lo: number;      // Low price
  chgPct?: number; // Change %
  last?: number;
  jpy?: boolean;
}

export interface Candle {
  t: number;       // timestamp in ms
  o: number;       // open
  h: number;       // high
  l: number;       // low
  c: number;       // close
}

export interface Position {
  id: number;
  symbol: string;
  side: 'buy' | 'sell';
  volume: number;
  openPrice: number;
  currentPrice: number;
  margin: number;
  pnl: number;
  openTime: string;
  tp?: number;
  sl?: number;
}

export interface PendingOrder {
  id: number;
  symbol: string;
  side: 'buy' | 'sell';
  type: 'limit' | 'stop';
  price: number;
  volume: number;
  margin: number;
  time: string;
}

export interface DepositMethod {
  id: number;
  code: string;
  name: string;
  category: 'fiat' | 'crypto';
  network: string;
  account_label: string;
  account_value: string;
  wallet_address: string;
  instructions: string;
  min_amount: number;
  icon_url: string;
  qr_url: string | null;
}

export interface DepositRequestItem {
  id: number;
  method_code: string;
  method_name: string;
  amount: number;
  reference: string;
  status: 'pending' | 'approved' | 'rejected';
  status_label: string;
  created_at: string;
}

export interface WithdrawMethod {
  id: number;
  code: string;
  name: string;
  category: 'fiat' | 'crypto';
  min_amount: number;
  max_amount: number;
  processing_time: string;
  destination_label: string;
  destination_placeholder: string;
  icon_url: string;
}

export interface TransactionItem {
  id: number;
  kind: string;
  kind_label: string;
  amount: number;
  note: string;
  created_at: string;
}

export interface TradingPlan {
  id: number;
  name: string;
  tier: string;
  strategy: string;
  leverage_boost: string;
  win_rate_target: number;
  min_deposit: number;
  max_deposit: number;
  daily_return_pct: number;
  duration_days: number;
  features: string[];
  icon_path: string;
  fixed_pnl_usd: number | null;
}

export interface MiningPlan {
  id: number;
  name: string;
  asset: string;
  min_deposit: number;
  max_deposit: number;
  daily_return_pct: number;
  duration_days: number;
  hashrate: string;
}

export interface UserSubscription {
  id: number;
  plan_id: number;
  plan_name: string;
  plan_tier?: string;
  asset?: string;
  amount_invested: number;
  daily_payout: number;
  total_earned: number;
  status: string;
  started_at: string;
  ends_at: string;
}

export interface CopyTrader {
  id: number;
  name: string;
  handle: string;
  rank: number;
  avatar: string;
  weekly_pnl_pct: number;
  roi_pct: number;
  win_rate_pct: number;
  daily_return_pct: number;
  copiers_count: number;
  min_allocation: number;
  aum_usd: number;
  strategy: string;
  risk_score: number;
  is_copied: boolean;
  subscription?: {
    id: number;
    allocated_amount: number;
    total_pnl: number;
    started_at: string;
  };
}

export interface UserNotification {
  id: number;
  kind: string;
  title: string;
  message: string;
  amount: number | null;
  url: string;
  is_read: boolean;
  created_at: string;
}

export interface LiveChatMessage {
  id: number;
  sender_type: 'user' | 'admin' | 'system';
  sender_name: string;
  body: string;
  created_at: string;
}

export interface BrandConfig {
  brand_name: string;
  tagline: string;
  domain: string;
  address: string;
  phone: string;
  theme: string;
  default_mode: string;
  countries: [string, string][];
}
