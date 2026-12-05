import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Layers,
  Clock,
  RefreshCw,
  CalendarDays,
  ArrowUpDown,
  X,
} from 'lucide-react';
import { useFomoStore } from '../../context/FomoStoreContext';
import { SPRING_SNAPPY, triggerHaptic } from '../../lib/physics';

type HistoryCategory = 'All' | 'Trades' | 'Options' | 'Deposits' | 'Cashouts';
type HistoryStatus = 'All' | 'Pending' | 'Completed' | 'Failed';
type DatePreset = 'all' | 'today' | '7d' | '30d' | 'custom';

interface UnifiedHistoryRow {
  id: string;
  category: 'Trades' | 'Options' | 'Deposits' | 'Cashouts';
  title: string;
  subtitle: string;
  amount: number;
  isCredit: boolean;
  status: string;
  statusBucket: 'Pending' | 'Completed' | 'Failed';
  time: string;
  timestampMs: number;
  dateKey: string; // YYYY-MM-DD in local time
  dateLabel: string;
  clockLabel: string;
  symbol?: string;
  refunded?: boolean;
}

function parseTimestamp(iso?: string): number {
  if (iso) {
    const parsed = Date.parse(iso);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return Date.now();
}

function toDateKey(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateHeading(dateKey: string): string {
  const now = new Date();
  const todayKey = toDateKey(now.getTime());
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestKey = toDateKey(yest.getTime());

  if (dateKey === todayKey) return 'Today';
  if (dateKey === yestKey) return 'Yesterday';

  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: dt.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

function formatClock(ms: number): string {
  return new Date(ms).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const FomoHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { positions, deposits, cashouts, refreshBackendData } = useFomoStore();

  const [cat, setCat] = useState<HistoryCategory>('All');
  const [statusFilter, setStatusFilter] = useState<HistoryStatus>('All');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    triggerHaptic(8);
    setRefreshing(true);
    await refreshBackendData();
    setRefreshing(false);
  };

  const rows: UnifiedHistoryRow[] = useMemo(() => {
    const out: UnifiedHistoryRow[] = [];

    positions.forEach((p) => {
      const isOpt = !!p.isOption;
      const ts = parseTimestamp(p.openedAtIso);
      const dk = toDateKey(ts);
      out.push({
        id: `pos-${p.id}`,
        category: isOpt ? 'Options' : 'Trades',
        title: isOpt
          ? `${p.contracts || 1}x ${p.symbol.replace('-PERP', '')} $${p.strikePrice} ${p.optionType}`
          : `${p.isPerp ? `${p.leverage}x ${p.side}` : 'Spot Buy'} ${p.symbol.replace('-PERP', '')}`,
        subtitle: isOpt
          ? `Expiry ${p.expiryDate} · Entry $${p.entryPrice.toLocaleString()}`
          : `Entry $${p.entryPrice.toLocaleString()} · Qty ${p.quantity.toFixed(4)}`,
        amount: p.status === 'closed' && p.closedPnl != null ? p.closedPnl : p.investedUsd,
        isCredit: p.status === 'closed' ? (p.closedPnl ?? 0) >= 0 : false,
        status: p.status === 'open' ? 'Open' : 'Closed',
        statusBucket: 'Completed',
        time: p.openedAt,
        timestampMs: ts,
        dateKey: dk,
        dateLabel: formatDateHeading(dk),
        clockLabel: formatClock(ts),
        symbol: p.symbol,
      });
    });

    deposits.forEach((d) => {
      const bucket: 'Pending' | 'Completed' | 'Failed' =
        d.status === 'approved'
          ? 'Completed'
          : d.status === 'rejected'
          ? 'Failed'
          : 'Pending';
      const ts = parseTimestamp(d.createdAtIso);
      const dk = toDateKey(ts);
      out.push({
        id: `dep-${d.id}`,
        category: 'Deposits',
        title: `Deposit · ${d.method}`,
        subtitle: `Ref: ${d.reference}`,
        amount: d.amountUsd,
        isCredit: true,
        status: d.status,
        statusBucket: bucket,
        time: d.createdAt,
        timestampMs: ts,
        dateKey: dk,
        dateLabel: formatDateHeading(dk),
        clockLabel: formatClock(ts),
      });
    });

    cashouts.forEach((c) => {
      const bucket: 'Pending' | 'Completed' | 'Failed' =
        c.status === 'completed'
          ? 'Completed'
          : c.status === 'failed' || c.status === 'rejected'
          ? 'Failed'
          : 'Pending';
      const ts = parseTimestamp(c.createdAtIso);
      const dk = toDateKey(ts);
      out.push({
        id: `co-${c.id}`,
        category: 'Cashouts',
        title: `Cashout · ${c.network}`,
        subtitle: `${c.reference} → ${c.destination.slice(0, 22)}${c.refunded ? ' · Refunded' : ''}`,
        amount: c.amountUsd,
        isCredit: !!c.refunded,
        status: c.refunded ? 'Failed (Refunded)' : c.status,
        statusBucket: bucket,
        time: c.createdAt,
        timestampMs: ts,
        dateKey: dk,
        dateLabel: formatDateHeading(dk),
        clockLabel: formatClock(ts),
        refunded: c.refunded,
      });
    });

    return out;
  }, [positions, deposits, cashouts]);

  const filteredAndSorted = useMemo(() => {
    const nowMs = Date.now();
    const todayKey = toDateKey(nowMs);
    const dayMs = 24 * 60 * 60 * 1000;

    return rows
      .filter((r) => {
        if (cat !== 'All' && r.category !== cat) return false;
        if (statusFilter !== 'All' && r.statusBucket !== statusFilter) return false;

        if (datePreset === 'today' && r.dateKey !== todayKey) return false;
        if (datePreset === '7d' && nowMs - r.timestampMs > 7 * dayMs) return false;
        if (datePreset === '30d' && nowMs - r.timestampMs > 30 * dayMs) return false;
        if (datePreset === 'custom') {
          if (fromDate && r.dateKey < fromDate) return false;
          if (toDate && r.dateKey > toDate) return false;
        }

        if (query.trim()) {
          const q = query.toLowerCase();
          if (
            !r.title.toLowerCase().includes(q) &&
            !r.subtitle.toLowerCase().includes(q) &&
            !r.dateLabel.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => (sortDesc ? b.timestampMs - a.timestampMs : a.timestampMs - b.timestampMs));
  }, [rows, cat, statusFilter, datePreset, fromDate, toDate, query, sortDesc]);

  // Group sorted rows by calendar date
  const groupedByDate = useMemo(() => {
    const groups: { dateKey: string; dateLabel: string; items: UnifiedHistoryRow[] }[] = [];
    const map = new Map<string, UnifiedHistoryRow[]>();
    for (const row of filteredAndSorted) {
      let arr = map.get(row.dateKey);
      if (!arr) {
        arr = [];
        map.set(row.dateKey, arr);
        groups.push({ dateKey: row.dateKey, dateLabel: row.dateLabel, items: arr });
      }
      arr.push(row);
    }
    return groups;
  }, [filteredAndSorted]);

  const hasActiveFilters =
    cat !== 'All' ||
    statusFilter !== 'All' ||
    datePreset !== 'all' ||
    query.trim() !== '';

  const resetFilters = () => {
    triggerHaptic(5);
    setCat('All');
    setStatusFilter('All');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
    setQuery('');
  };

  return (
    <div className="px-4 sm:px-6 pt-5 pb-10 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">History</h1>
          <p className="text-xs text-[#8A899E] mt-0.5">
            {filteredAndSorted.length} record{filteredAndSorted.length === 1 ? '' : 's'} arranged by date
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic(5);
              setSortDesc((v) => !v);
            }}
            title={sortDesc ? 'Newest first' : 'Oldest first'}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-[#0E0C1A] border border-white/[0.08] text-[11px] font-bold text-[#C6C5DA] hover:text-white"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#6D85FF]" />
            <span>{sortDesc ? 'Newest' : 'Oldest'}</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.9, rotate: 90 }}
            onClick={handleRefresh}
            className="p-2 rounded-xl bg-[#0E0C1A] border border-white/[0.08] text-[#8A899E] hover:text-white"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#4F6BFF]' : ''}`} />
          </motion.button>
        </div>
      </div>

      {/* Compact Unified Filter Toolbar */}
      <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.07] p-2.5 space-y-2">
        {/* Row 1: Search + Compact Date Select + Status Select */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
          <div className="flex items-center gap-2 flex-1 min-w-[160px] rounded-xl bg-[#080612] border border-white/[0.07] px-3 py-1.5 focus-within:border-[#4F6BFF]">
            <Search className="w-3.5 h-3.5 text-[#8A899E] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ticker, ref, wallet..."
              className="flex-1 bg-transparent text-xs text-white placeholder-[#6B6A7E] outline-none min-w-0"
            />
            {query && (
              <button onClick={() => setQuery('')} className="text-[#6B6A7E] hover:text-white">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-none">
              <CalendarDays className="w-3.5 h-3.5 text-[#6D85FF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={datePreset}
                onChange={(e) => {
                  triggerHaptic(5);
                  setDatePreset(e.target.value as DatePreset);
                }}
                aria-label="Filter by date"
                className="w-full sm:w-auto rounded-xl bg-[#080612] border border-white/[0.08] pl-7 pr-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#4F6BFF]"
              >
                <option value="all" className="bg-[#0E0C1A]">All Dates</option>
                <option value="today" className="bg-[#0E0C1A]">Today</option>
                <option value="7d" className="bg-[#0E0C1A]">Last 7D</option>
                <option value="30d" className="bg-[#0E0C1A]">Last 30D</option>
                <option value="custom" className="bg-[#0E0C1A]">Custom Range</option>
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                triggerHaptic(5);
                setStatusFilter(e.target.value as HistoryStatus);
              }}
              aria-label="Filter by status"
              className="flex-1 sm:flex-none rounded-xl bg-[#080612] border border-white/[0.08] px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-[#4F6BFF]"
            >
              <option value="All" className="bg-[#0E0C1A]">All Status</option>
              <option value="Pending" className="bg-[#0E0C1A]">Pending</option>
              <option value="Completed" className="bg-[#0E0C1A]">Completed</option>
              <option value="Failed" className="bg-[#0E0C1A]">Failed</option>
            </select>
          </div>
        </div>

        {/* Custom Date Range Pickers (only shown when Custom Range is active) */}
        {datePreset === 'custom' && (
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-white/[0.05]">
            <label className="flex items-center gap-1.5 rounded-xl bg-[#080612] border border-white/[0.07] px-2.5 py-1.5 text-[11px] text-[#8A899E]">
              <span>From</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="flex-1 bg-transparent text-xs font-semibold text-white outline-none [color-scheme:dark]"
              />
            </label>
            <label className="flex items-center gap-1.5 rounded-xl bg-[#080612] border border-white/[0.07] px-2.5 py-1.5 text-[11px] text-[#8A899E]">
              <span>To</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="flex-1 bg-transparent text-xs font-semibold text-white outline-none [color-scheme:dark]"
              />
            </label>
          </div>
        )}

        {/* Row 2: Compact Category Pills + Reset */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(['All', 'Trades', 'Options', 'Deposits', 'Cashouts'] as const).map((c) => (
              <button
                key={c}
                onClick={() => {
                  triggerHaptic(5);
                  setCat(c);
                }}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  cat === c
                    ? 'bg-[#4F6BFF] text-white'
                    : 'bg-[#161426] text-[#8A899E] hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="shrink-0 text-[11px] font-bold text-[#6D85FF] hover:underline px-1"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Date-Grouped History Stream */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.06] py-14 text-center space-y-2">
          <p className="text-sm text-[#8A899E]">No matching activity found for this filter.</p>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="text-xs font-bold text-[#6D85FF] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <div key={group.dateKey} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#9B9AB0]">
                  <CalendarDays className="w-3.5 h-3.5 text-[#4F6BFF]" />
                  <span>{group.dateLabel}</span>
                </div>
                <span className="text-[11px] font-semibold text-[#6B6A7E] tabular-nums">
                  {group.dateKey} · {group.items.length}
                </span>
              </div>

              <div className="space-y-2">
                {group.items.map((row) => {
                  const Icon =
                    row.category === 'Deposits'
                      ? ArrowDownLeft
                      : row.category === 'Cashouts'
                      ? ArrowUpRight
                      : row.category === 'Options'
                      ? Layers
                      : TrendingUp;

                  const badgeClass =
                    row.statusBucket === 'Completed'
                      ? 'bg-[#00D26A]/15 text-[#00D26A]'
                      : row.statusBucket === 'Failed'
                      ? 'bg-[#FF4D2E]/15 text-[#FF4D2E]'
                      : 'bg-amber-400/15 text-amber-300';

                  return (
                    <motion.div
                      key={row.id}
                      whileHover={{ x: 2 }}
                      transition={SPRING_SNAPPY}
                      onClick={() => row.symbol && navigate(`/token/${row.symbol}`)}
                      className={`rounded-2xl bg-[#0E0C1A] border border-white/[0.06] p-3.5 flex items-center justify-between gap-3 ${
                        row.symbol ? 'cursor-pointer hover:bg-[#141224]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-[#161426] border border-white/[0.06] flex items-center justify-center shrink-0 text-white">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-white truncate">{row.title}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${badgeClass}`}
                            >
                              {row.status}
                            </span>
                          </div>
                          <div className="text-xs text-[#8A899E] truncate mt-0.5">{row.subtitle}</div>
                          <div className="text-[10px] text-[#6B6A7E] flex items-center gap-1 mt-0.5 tabular-nums">
                            <Clock className="w-3 h-3" /> {row.clockLabel} · {row.time}
                          </div>
                        </div>
                      </div>

                      <div className="text-right tabular-nums shrink-0">
                        <div
                          className={`text-sm font-extrabold ${
                            row.isCredit ? 'text-[#00D26A]' : 'text-white'
                          }`}
                        >
                          {row.isCredit ? '+' : ''}$
                          {Math.abs(row.amount).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </div>
                        <div className="text-[10px] text-[#8A899E]">{row.category}</div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
