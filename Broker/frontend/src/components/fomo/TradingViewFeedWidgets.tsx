import React, { useEffect, useRef, useState } from 'react';
import { Newspaper, CalendarDays, Radio } from 'lucide-react';
import { triggerHaptic } from '../../lib/physics';

interface TradingViewWidgetProps {
  height?: number;
  compact?: boolean;
}

type NewsMarket = 'all' | 'crypto' | 'stock' | 'forex';

export const TradingViewMarketNews: React.FC<TradingViewWidgetProps> = ({
  height = 440,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [market, setMarket] = useState<NewsMarket>('all');

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.innerHTML = '';

    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';
    widgetDiv.style.height = '100%';
    widgetDiv.style.width = '100%';
    container.appendChild(widgetDiv);

    const config: Record<string, unknown> = {
      displayMode: 'regular',
      isTransparent: true,
      colorTheme: 'dark',
      locale: 'en',
      width: '100%',
      height: '100%',
    };

    if (market === 'all') {
      config.feedMode = 'all_symbols';
    } else {
      config.feedMode = 'market';
      config.market = market;
    }

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-timeline.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify(config);

    container.appendChild(script);

    return () => {
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [market]);

  const markets: { id: NewsMarket; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'crypto', label: 'Crypto' },
    { id: 'stock', label: 'Stocks' },
    { id: 'forex', label: 'FX' },
  ];

  return (
    <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.08] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-[#4F6BFF]/15 border border-[#4F6BFF]/30 flex items-center justify-center shrink-0">
            <Newspaper className="w-3.5 h-3.5 text-[#6D85FF]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-white truncate">Market News</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#00D26A]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#00D26A]">
                <Radio className="w-2.5 h-2.5 animate-pulse" /> LIVE
              </span>
            </div>
            {!compact && (
              <div className="text-[11px] text-[#8A899E]">Top stories powered by TradingView</div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {markets.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                triggerHaptic(5);
                setMarket(m.id);
              }}
              className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                market === m.id
                  ? 'bg-[#4F6BFF] text-white'
                  : 'bg-[#161426] text-[#8A899E] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="w-full bg-[#0A0814]" style={{ height: `${height}px` }}>
        <div ref={containerRef} className="tradingview-widget-container w-full h-full" />
      </div>
    </div>
  );
};

export const TradingViewEconomicCalendar: React.FC<TradingViewWidgetProps> = ({
  height = 440,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [importance, setImportance] = useState<'-1,0,1' | '0,1'>('-1,0,1');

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
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
    script.type = 'text/javascript';
    script.async = true;
    script.innerHTML = JSON.stringify({
      colorTheme: 'dark',
      isTransparent: true,
      width: '100%',
      height: '100%',
      locale: 'en',
      importanceFilter: importance,
      countryFilter: 'us,eu,gb,jp,cn,ca,au,ch',
    });

    container.appendChild(script);

    return () => {
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [importance]);

  return (
    <div className="rounded-2xl bg-[#0E0C1A] border border-white/[0.08] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.06]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
            <CalendarDays className="w-3.5 h-3.5 text-amber-400" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">Economic Calendar</div>
            {!compact && (
              <div className="text-[11px] text-[#8A899E]">Macro events, CPI, FOMC & earnings catalysts</div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => {
              triggerHaptic(5);
              setImportance('-1,0,1');
            }}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
              importance === '-1,0,1'
                ? 'bg-[#4F6BFF] text-white'
                : 'bg-[#161426] text-[#8A899E] hover:text-white'
            }`}
          >
            All
          </button>
          <button
            onClick={() => {
              triggerHaptic(5);
              setImportance('0,1');
            }}
            className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors ${
              importance === '0,1'
                ? 'bg-[#4F6BFF] text-white'
                : 'bg-[#161426] text-[#8A899E] hover:text-white'
            }`}
          >
            High Impact
          </button>
        </div>
      </div>

      <div className="w-full bg-[#0A0814]" style={{ height: `${height}px` }}>
        <div ref={containerRef} className="tradingview-widget-container w-full h-full" />
      </div>
    </div>
  );
};
