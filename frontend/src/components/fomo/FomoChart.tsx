import React, { useMemo, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Activity, BarChart2 } from 'lucide-react';
import { SPRING_TAB, triggerHaptic } from '../../lib/physics';

interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
}

interface FomoChartProps {
  basePrice: number;
  isPositive: boolean;
  onScrubPrice?: (price: number | null) => void;
}

const TIMEFRAMES = ['1H', '1D', '7D', '1M', '3M', '6M', 'ALL'] as const;

export const FomoChart: React.FC<FomoChartProps> = ({
  basePrice,
  isPositive,
  onScrubPrice,
}) => {
  const [tf, setTf] = useState<(typeof TIMEFRAMES)[number]>('1H');
  const [chartType, setChartType] = useState<'candles' | 'line'>('candles');
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Deterministic realistic candlestick series seeded by timeframe + basePrice
  const candles: Candle[] = useMemo(() => {
    const count = 48;
    const tfSeed = TIMEFRAMES.indexOf(tf) + 1;
    const arr: Candle[] = [];
    let p = basePrice * (isPositive ? 0.94 : 1.04);
    for (let i = 0; i < count; i++) {
      const wave = Math.sin((i + tfSeed * 7) * 0.42) * 0.012 + Math.cos((i * 1.3 + tfSeed) * 0.25) * 0.008;
      const drift = (basePrice - p) * (i / count) * 0.25;
      const o = p;
      const c = i === count - 1 ? basePrice : Math.max(0.00001, o * (1 + wave) + drift);
      const spread = Math.abs(c - o) + basePrice * 0.004;
      const h = Math.max(o, c) + spread * 0.55;
      const l = Math.max(0.00001, Math.min(o, c) - spread * 0.55);
      arr.push({ o, h, l, c });
      p = c;
    }
    return arr;
  }, [basePrice, tf, isPositive]);

  const minP = Math.min(...candles.map((c) => c.l));
  const maxP = Math.max(...candles.map((c) => c.h));
  const range = Math.max(maxP - minP, basePrice * 0.0001);

  const W = 600;
  const H = 220;
  const padY = 16;

  const toY = (val: number) => H - padY - ((val - minP) / range) * (H - padY * 2);
  const stepX = (W - 76) / candles.length;

  const linePath = candles
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${i * stepX + stepX / 2} ${toY(c.c)}`)
    .join(' ');

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const xRatio = (e.clientX - rect.left) / rect.width;
    const idx = Math.max(0, Math.min(candles.length - 1, Math.floor(xRatio * candles.length)));
    setScrubIdx(idx);
    onScrubPrice?.(candles[idx].c);
  };

  const handlePointerLeave = () => {
    setScrubIdx(null);
    onScrubPrice?.(null);
  };

  const activePrice = scrubIdx !== null ? candles[scrubIdx].c : basePrice;
  const activeY = toY(activePrice);
  const accentColor = isPositive ? '#00D26A' : '#FF4D2E';

  return (
    <div className="w-full select-none">
      {/* Chart Canvas with Dot-Matrix Background (exact match to screenshot 225) */}
      <div className="relative h-[230px] sm:h-[270px] w-full fomo-dot-grid rounded-2xl overflow-hidden">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="w-full h-full cursor-crosshair touch-none"
        >
          {/* Current Price Dashed Line */}
          <line
            x1="0"
            y1={activeY}
            x2={W}
            y2={activeY}
            stroke={accentColor}
            strokeOpacity="0.4"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {chartType === 'candles' ? (
            candles.map((c, i) => {
              const x = i * stepX + stepX / 2;
              const up = c.c >= c.o;
              const color = up ? '#00D26A' : '#FF4D2E';
              const top = toY(Math.max(c.o, c.c));
              const bottom = toY(Math.min(c.o, c.c));
              const bodyH = Math.max(2.5, bottom - top);
              return (
                <g key={i} opacity={scrubIdx === null || scrubIdx === i ? 1 : 0.45}>
                  <line
                    x1={x}
                    y1={toY(c.h)}
                    x2={x}
                    y2={toY(c.l)}
                    stroke={color}
                    strokeWidth="1.6"
                  />
                  <rect
                    x={x - Math.max(2.5, stepX * 0.34)}
                    y={top}
                    width={Math.max(5, stepX * 0.68)}
                    height={bodyH}
                    rx="1.2"
                    fill={color}
                  />
                </g>
              );
            })
          ) : (
            <>
              <defs>
                <linearGradient id="fomoLineGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accentColor} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d={`${linePath} L ${(candles.length - 1) * stepX + stepX / 2} ${H} L ${stepX / 2} ${H} Z`}
                fill="url(#fomoLineGrad)"
              />
              <path
                d={linePath}
                fill="none"
                stroke={accentColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Scrub Vertical Hairline */}
          {scrubIdx !== null && (
            <g>
              <line
                x1={scrubIdx * stepX + stepX / 2}
                y1="0"
                x2={scrubIdx * stepX + stepX / 2}
                y2={H}
                stroke="rgba(255,255,255,0.28)"
                strokeDasharray="3 3"
              />
              <circle
                cx={scrubIdx * stepX + stepX / 2}
                cy={activeY}
                r="5"
                fill={accentColor}
                stroke="#06040F"
                strokeWidth="2"
              />
            </g>
          )}
        </svg>

        {/* Right Floating Live Price Pill (exact match to screenshot 225) */}
        <div
          className="absolute right-2 -translate-y-1/2 rounded-lg px-2 py-0.5 text-[11px] font-bold text-white tabular-nums shadow-lg pointer-events-none transition-all duration-100"
          style={{
            top: `${(activeY / H) * 100}%`,
            backgroundColor: accentColor,
          }}
        >
          ${activePrice.toLocaleString('en-US', { maximumFractionDigits: activePrice < 1 ? 5 : 2 })}
        </div>
      </div>

      {/* Timeframe & Chart Mode Bar */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {TIMEFRAMES.map((item) => {
            const active = tf === item;
            return (
              <button
                key={item}
                onClick={() => {
                  triggerHaptic(6);
                  setTf(item);
                }}
                className={`relative px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                  active ? 'text-white' : 'text-[#8A899E] hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="chart-tf-pill"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-lg bg-[#1C1A2E] border border-white/[0.08]"
                  />
                )}
                <span className="relative z-10">{item}</span>
              </button>
            );
          })}
        </div>

        {/* Toggle Line / Candles */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            triggerHaptic(8);
            setChartType((t) => (t === 'candles' ? 'line' : 'candles'));
          }}
          title="Switch chart type"
          className="p-2 rounded-xl bg-[#161426] border border-white/[0.07] text-[#00D26A] hover:bg-[#1E1C33] transition-colors shrink-0"
        >
          {chartType === 'candles' ? (
            <Activity className="w-4 h-4" />
          ) : (
            <BarChart2 className="w-4 h-4" />
          )}
        </motion.button>
      </div>
    </div>
  );
};
