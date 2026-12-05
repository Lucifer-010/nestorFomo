import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, Maximize2 } from 'lucide-react';
import { SPRING_TAB, triggerHaptic } from '../../lib/physics';

interface TradingViewChartProps {
  tvSymbol: string;
  symbolName: string;
  height?: number;
}

const INTERVALS = [
  { label: '15m', value: '15' },
  { label: '1H', value: '60' },
  { label: '4H', value: '240' },
  { label: '1D', value: 'D' },
  { label: '1W', value: 'W' },
] as const;

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  tvSymbol,
  symbolName,
  height = 380,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [interval, setInterval] = useState<string>('60');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    widgetDiv.style.height = '100%';
    widgetDiv.style.width = '100%';
    container.appendChild(widgetDiv);

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: tvSymbol,
      interval,
      timezone: 'Etc/UTC',
      theme: 'dark',
      style: '1',
      locale: 'en',
      backgroundColor: '#06040F',
      gridColor: 'rgba(255, 255, 255, 0.04)',
      hide_top_toolbar: false,
      hide_legend: false,
      allow_symbol_change: false,
      save_image: false,
      calendar: false,
      hide_volume: false,
      support_host: 'https://www.tradingview.com',
    });

    container.appendChild(script);

    return () => {
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [tvSymbol, interval]);

  const activeHeight = expanded ? 520 : height;

  return (
    <div className="w-full space-y-2.5">
      {/* TradingView Widget Container */}
      <div
        className="w-full rounded-2xl overflow-hidden border border-white/[0.08] bg-[#06040F] transition-all duration-300"
        style={{ height: `${activeHeight}px` }}
      >
        <div
          ref={containerRef}
          className="tradingview-widget-container w-full h-full"
        />
      </div>

      {/* Quick Interval & Expand Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {INTERVALS.map((item) => {
            const active = interval === item.value;
            return (
              <button
                key={item.value}
                onClick={() => {
                  triggerHaptic(6);
                  setInterval(item.value);
                }}
                className={`relative px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                  active ? 'text-white' : 'text-[#8A899E] hover:text-white'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="tv-interval-pill"
                    transition={SPRING_TAB}
                    className="absolute inset-0 rounded-lg bg-[#1C1A2E] border border-white/[0.08]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#00D26A]">
            <Activity className="w-3.5 h-3.5" />
            TradingView · {symbolName}
          </span>
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              triggerHaptic(6);
              setExpanded((v) => !v);
            }}
            title={expanded ? 'Compact chart' : 'Expand chart'}
            className="p-2 rounded-xl bg-[#161426] border border-white/[0.08] text-[#8A899E] hover:text-white transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </motion.button>
        </div>
      </div>
    </div>
  );
};
