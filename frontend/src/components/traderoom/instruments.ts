import { MarketInstrument } from '../../types';

export const INSTRUMENTS: MarketInstrument[] = [
  // Forex (11)
  { s: 'EUR/USD', d: 'Euro vs US Dollar', cat: 'fx', p: 1.08420, dec: 5, pip: 1e-4, size: 100000, spr: 0.2, vol: 3e-5, open: 1.08200, hi: 1.08650, lo: 1.08150 },
  { s: 'GBP/USD', d: 'Pound vs US Dollar', cat: 'fx', p: 1.26710, dec: 5, pip: 1e-4, size: 100000, spr: 0.4, vol: 3.5e-5, open: 1.26400, hi: 1.26980, lo: 1.26350 },
  { s: 'USD/JPY', d: 'US Dollar vs Yen', cat: 'fx', p: 155.620, dec: 3, pip: 1e-2, size: 100000, spr: 0.4, vol: 4e-3, open: 155.200, hi: 156.100, lo: 155.050, jpy: true },
  { s: 'AUD/USD', d: 'Aussie vs US Dollar', cat: 'fx', p: 0.66120, dec: 5, pip: 1e-4, size: 100000, spr: 0.5, vol: 3e-5, open: 0.65900, hi: 0.66350, lo: 0.65850 },
  { s: 'USD/CAD', d: 'US Dollar vs Canadian Dollar', cat: 'fx', p: 1.36610, dec: 5, pip: 1e-4, size: 100000, spr: 0.5, vol: 3.2e-5, open: 1.36800, hi: 1.37100, lo: 1.36500 },
  { s: 'USD/CHF', d: 'US Dollar vs Swiss Franc', cat: 'fx', p: 0.89450, dec: 5, pip: 1e-4, size: 100000, spr: 0.4, vol: 3e-5, open: 0.89200, hi: 0.89700, lo: 0.89100 },
  { s: 'NZD/USD', d: 'New Zealand vs US Dollar', cat: 'fx', p: 0.60420, dec: 5, pip: 1e-4, size: 100000, spr: 0.6, vol: 3.2e-5, open: 0.60200, hi: 0.60700, lo: 0.60150 },
  { s: 'EUR/GBP', d: 'Euro vs British Pound', cat: 'fx', p: 0.85560, dec: 5, pip: 1e-4, size: 100000, spr: 0.4, vol: 2.5e-5, open: 0.85600, hi: 0.85800, lo: 0.85400 },
  { s: 'EUR/JPY', d: 'Euro vs Japanese Yen', cat: 'fx', p: 168.720, dec: 3, pip: 1e-2, size: 100000, spr: 0.6, vol: 4.5e-3, open: 168.100, hi: 169.200, lo: 167.900, jpy: true },
  { s: 'GBP/JPY', d: 'Pound vs Japanese Yen', cat: 'fx', p: 197.180, dec: 3, pip: 1e-2, size: 100000, spr: 0.8, vol: 5.5e-3, open: 196.400, hi: 197.800, lo: 196.100, jpy: true },
  { s: 'EUR/CHF', d: 'Euro vs Swiss Franc', cat: 'fx', p: 0.96980, dec: 5, pip: 1e-4, size: 100000, spr: 0.4, vol: 2.5e-5, open: 0.96800, hi: 0.97200, lo: 0.96700 },

  // Metals (4)
  { s: 'XAU/USD', d: 'Gold Spot', cat: 'metals', p: 2341.20, dec: 2, pip: 0.1, size: 100, spr: 2.5, vol: 0.22, open: 2325.00, hi: 2355.00, lo: 2320.00 },
  { s: 'XAG/USD', d: 'Silver Spot', cat: 'metals', p: 28.410, dec: 3, pip: 0.01, size: 1000, spr: 2.0, vol: 0.015, open: 28.100, hi: 28.750, lo: 28.000 },
  { s: 'XPT/USD', d: 'Platinum Spot', cat: 'metals', p: 987.50, dec: 2, pip: 0.1, size: 10, spr: 1.5, vol: 0.12, open: 980.00, hi: 995.00, lo: 978.00 },
  { s: 'XPD/USD', d: 'Palladium Spot', cat: 'metals', p: 962.30, dec: 2, pip: 0.1, size: 10, spr: 1.8, vol: 0.14, open: 955.00, hi: 970.00, lo: 950.00 },

  // Indices (4)
  { s: 'US500', d: 'S&P 500 Index', cat: 'idx', p: 5321.4, dec: 1, pip: 1, size: 10, spr: 0.4, vol: 0.9, open: 5310.0, hi: 5335.0, lo: 5302.0 },
  { s: 'NAS100', d: 'Nasdaq 100 Index', cat: 'idx', p: 18720.5, dec: 1, pip: 1, size: 10, spr: 1.2, vol: 2.5, open: 18650.0, hi: 18810.0, lo: 18600.0 },
  { s: 'GER40', d: 'DAX 40 Index', cat: 'idx', p: 18540.2, dec: 1, pip: 1, size: 10, spr: 1.2, vol: 2.2, open: 18480.0, hi: 18620.0, lo: 18450.0 },
  { s: 'UK100', d: 'FTSE 100 Index', cat: 'idx', p: 8310.7, dec: 1, pip: 1, size: 10, spr: 1.0, vol: 1.1, open: 8290.0, hi: 8340.0, lo: 8280.0 },

  // Crypto (10)
  { s: 'BTC/USD', d: 'Bitcoin Spot', cat: 'crypto', p: 67480.0, dec: 1, pip: 1, size: 1, spr: 18, vol: 16, open: 66100.0, hi: 68200.0, lo: 65900.0 },
  { s: 'ETH/USD', d: 'Ethereum Spot', cat: 'crypto', p: 3512.40, dec: 2, pip: 0.1, size: 10, spr: 4, vol: 1.4, open: 3420.00, hi: 3560.00, lo: 3400.00 },
  { s: 'SOL/USD', d: 'Solana Spot', cat: 'crypto', p: 172.35, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.12, open: 165.00, hi: 176.50, lo: 164.20 },
  { s: 'XRP/USD', d: 'XRP Spot', cat: 'crypto', p: 0.5231, dec: 4, pip: 1e-4, size: 10000, spr: 2, vol: 0.0005, open: 0.5180, hi: 0.5340, lo: 0.5120 },
  { s: 'BNB/USD', d: 'BNB Spot', cat: 'crypto', p: 612.40, dec: 2, pip: 0.1, size: 10, spr: 2.5, vol: 0.35, open: 605.00, hi: 618.00, lo: 601.00 },
  { s: 'ADA/USD', d: 'Cardano Spot', cat: 'crypto', p: 0.4580, dec: 4, pip: 1e-4, size: 10000, spr: 2, vol: 0.0004, open: 0.4490, hi: 0.4650, lo: 0.4450 },
  { s: 'DOGE/USD', d: 'Dogecoin Spot', cat: 'crypto', p: 0.1624, dec: 4, pip: 1e-4, size: 10000, spr: 2, vol: 0.0002, open: 0.1580, hi: 0.1670, lo: 0.1560 },
  { s: 'AVAX/USD', d: 'Avalanche Spot', cat: 'crypto', p: 36.85, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.04, open: 35.80, hi: 37.60, lo: 35.40 },
  { s: 'DOT/USD', d: 'Polkadot Spot', cat: 'crypto', p: 7.14, dec: 2, pip: 0.01, size: 1000, spr: 2, vol: 0.009, open: 6.95, hi: 7.28, lo: 6.90 },
  { s: 'LINK/USD', d: 'Chainlink Spot', cat: 'crypto', p: 16.42, dec: 2, pip: 0.01, size: 1000, spr: 2, vol: 0.02, open: 15.90, hi: 16.85, lo: 15.75 },

  // Stocks (12)
  { s: 'AAPL', d: 'Apple Inc.', cat: 'stocks', p: 228.50, dec: 2, pip: 0.01, size: 100, spr: 2, vol: 0.09, open: 226.00, hi: 230.10, lo: 225.50 },
  { s: 'MSFT', d: 'Microsoft Corp.', cat: 'stocks', p: 428.90, dec: 2, pip: 0.01, size: 50, spr: 3, vol: 0.16, open: 425.00, hi: 432.00, lo: 423.50 },
  { s: 'NVDA', d: 'Nvidia Corp.', cat: 'stocks', p: 142.50, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.12, open: 138.00, hi: 144.80, lo: 137.50 },
  { s: 'TSLA', d: 'Tesla Inc.', cat: 'stocks', p: 248.30, dec: 2, pip: 0.01, size: 100, spr: 4, vol: 0.20, open: 242.00, hi: 252.00, lo: 240.00 },
  { s: 'AMZN', d: 'Amazon.com Inc.', cat: 'stocks', p: 204.60, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.10, open: 202.00, hi: 206.50, lo: 201.20 },
  { s: 'AMD', d: 'Advanced Micro Devices', cat: 'stocks', p: 156.80, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.11, open: 154.00, hi: 158.90, lo: 153.20 },
  { s: 'NFLX', d: 'Netflix Inc.', cat: 'stocks', p: 754.20, dec: 2, pip: 0.01, size: 20, spr: 5, vol: 0.32, open: 745.00, hi: 760.00, lo: 742.00 },
  { s: 'CRM', d: 'Salesforce Inc.', cat: 'stocks', p: 318.70, dec: 2, pip: 0.01, size: 50, spr: 3, vol: 0.14, open: 315.00, hi: 322.00, lo: 314.00 },
  { s: 'ORCL', d: 'Oracle Corp.', cat: 'stocks', p: 184.20, dec: 2, pip: 0.01, size: 100, spr: 3, vol: 0.09, open: 182.00, hi: 186.00, lo: 181.50 },
  { s: 'GS', d: 'Goldman Sachs', cat: 'stocks', p: 518.60, dec: 2, pip: 0.01, size: 25, spr: 4, vol: 0.20, open: 514.00, hi: 522.00, lo: 512.00 },
  { s: 'UNH', d: 'UnitedHealth Group', cat: 'stocks', p: 584.30, dec: 2, pip: 0.01, size: 25, spr: 5, vol: 0.22, open: 580.00, hi: 589.00, lo: 578.00 },
  { s: 'COST', d: 'Costco Wholesale', cat: 'stocks', p: 915.00, dec: 2, pip: 0.01, size: 20, spr: 6, vol: 0.35, open: 908.00, hi: 921.00, lo: 905.00 },
];
