import React, { useRef, useEffect, useState } from 'react';
import { MarketInstrument, Candle } from '../../types';
import { BarChart3, TrendingUp, Maximize2, RotateCcw } from 'lucide-react';

interface CandleChartProps {
  instrument: MarketInstrument;
  onPriceTick?: (price: number) => void;
}

const TF_SECS: Record<string, number> = {
  '1M': 60,
  '5M': 300,
  '15M': 900,
  '1H': 3600,
  '4H': 14400,
  '1D': 86400,
};

export const CandleChart: React.FC<CandleChartProps> = ({ instrument, onPriceTick }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [timeframe, setTimeframe] = useState<string>('5M');
  const [chartType, setChartType] = useState<'candles' | 'line'>('candles');
  const [candles, setCandles] = useState<Candle[]>([]);
  const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);

  // Generate initial candle history
  useEffect(() => {
    const count = 65;
    const stepSec = TF_SECS[timeframe] || 300;
    const now = Math.floor(Date.now() / 1000 / stepSec) * stepSec;
    const arr: Candle[] = [];
    let px = instrument.p;
    const scale = instrument.vol * Math.sqrt(stepSec / 15);

    const deltas: number[] = [];
    for (let k = 0; k < count - 1; k++) {
      deltas.push((Math.random() - 0.495) * scale * 2.2);
    }
    let startPx = px - deltas.reduce((a, b) => a + b, 0);

    for (let k = 0; k < count - 1; k++) {
      const o = startPx;
      const c = Math.max(instrument.pip, o + deltas[k]);
      const wiggle = Math.abs(deltas[k]) * (0.4 + Math.random() * 0.9) + scale * 0.35;
      const h = Math.max(o, c) + wiggle * Math.random();
      const l = Math.max(instrument.pip, Math.min(o, c) - wiggle * Math.random());
      arr.push({ t: (now - (count - 1 - k) * stepSec) * 1000, o, h, l, c });
      startPx = c;
    }

    const lastO = arr.length ? arr[arr.length - 1].c : px;
    arr.push({
      t: now * 1000,
      o: lastO,
      h: Math.max(lastO, px) + scale * 0.2,
      l: Math.min(lastO, px) - scale * 0.2,
      c: px,
    });

    setCandles(arr);
  }, [instrument.s, timeframe]);

  // Tick simulation loop
  useEffect(() => {
    const timer = setInterval(() => {
      setCandles((prev) => {
        if (!prev.length) return prev;
        const last = { ...prev[prev.length - 1] };
        const change = (Math.random() - 0.49) * instrument.vol * 0.8;
        const newClose = Math.max(instrument.pip, last.c + change);
        last.c = newClose;
        last.h = Math.max(last.h, newClose);
        last.l = Math.min(last.l, newClose);

        instrument.p = newClose;
        onPriceTick?.(newClose);

        return [...prev.slice(0, prev.length - 1), last];
      });
    }, 1100);

    return () => clearInterval(timer);
  }, [instrument]);

  // Canvas drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !candles.length) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    // Padding
    const padTop = 25;
    const padBottom = 30;
    const padRight = 65;
    const chartW = w - padRight;
    const chartH = h - padTop - padBottom;

    // Min & Max Price
    let minP = Math.min(...candles.map((c) => c.l));
    let maxP = Math.max(...candles.map((c) => c.h));
    const range = maxP - minP || 1;
    minP -= range * 0.05;
    maxP += range * 0.05;

    const getY = (price: number) => padTop + chartH - ((price - minP) / (maxP - minP)) * chartH;
    const getX = (index: number) => (index / (candles.length - 1 || 1)) * (chartW - 20) + 10;

    // Grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    const gridRows = 5;
    for (let i = 0; i <= gridRows; i++) {
      const y = padTop + (chartH / gridRows) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(chartW, y);
      ctx.stroke();

      const priceVal = maxP - (i / gridRows) * (maxP - minP);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.textAlign = 'left';
      ctx.fillText(priceVal.toFixed(instrument.dec), chartW + 8, y + 3);
    }

    // Render Candles or Line
    if (chartType === 'line') {
      // Area gradient
      const grad = ctx.createLinearGradient(0, padTop, 0, padTop + chartH);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

      ctx.beginPath();
      candles.forEach((c, i) => {
        const x = getX(i);
        const y = getY(c.c);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineTo(getX(candles.length - 1), padTop + chartH);
      ctx.lineTo(getX(0), padTop + chartH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Main line
      ctx.beginPath();
      candles.forEach((c, i) => {
        const x = getX(i);
        const y = getY(c.c);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      const candleWidth = Math.max(3, (chartW / candles.length) * 0.65);

      candles.forEach((c, i) => {
        const x = getX(i);
        const isBull = c.c >= c.o;
        const color = isBull ? '#10b981' : '#ef4444';

        // Wick
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, getY(c.h));
        ctx.lineTo(x, getY(c.l));
        ctx.stroke();

        // Body
        const topY = getY(Math.max(c.o, c.c));
        const botY = getY(Math.min(c.o, c.c));
        const bodyH = Math.max(2, botY - topY);

        ctx.fillStyle = color;
        ctx.fillRect(x - candleWidth / 2, topY, candleWidth, bodyH);
      });
    }

    // Current price pulse line
    const lastCandle = candles[candles.length - 1];
    const curY = getY(lastCandle.c);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(0, curY);
    ctx.lineTo(chartW, curY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Price badge on right axis
    ctx.fillStyle = '#10b981';
    ctx.fillRect(chartW + 2, curY - 9, padRight - 4, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(lastCandle.c.toFixed(instrument.dec), chartW + 6, curY + 3);

    // Crosshair if hovering
    if (mousePos && mousePos.x <= chartW) {
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';

      // Vertical line
      ctx.beginPath();
      ctx.moveTo(mousePos.x, padTop);
      ctx.lineTo(mousePos.x, padTop + chartH);
      ctx.stroke();

      // Horizontal line
      ctx.beginPath();
      ctx.moveTo(0, mousePos.y);
      ctx.lineTo(chartW, mousePos.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [candles, chartType, mousePos, instrument]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !candles.length) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMousePos({ x, y });

    const chartW = rect.width - 65;
    const index = Math.round(((x - 10) / (chartW - 20)) * (candles.length - 1));
    if (index >= 0 && index < candles.length) {
      setHoveredCandle(candles[index]);
    }
  };

  const handleMouseLeave = () => {
    setMousePos(null);
    setHoveredCandle(null);
  };

  const latest = hoveredCandle || candles[candles.length - 1] || { o: 0, h: 0, l: 0, c: 0, t: 0 };
  const changePct = latest.o ? ((latest.c - latest.o) / latest.o) * 100 : 0;

  return (
    <div className="flex h-full w-full flex-col bg-dark-900 border border-slate-800 rounded-2xl overflow-hidden">
      {/* Chart Top Controls */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800/80 px-4 py-2.5 bg-dark-850/60 text-xs">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold text-sm text-white">{instrument.s}</span>
            <span className="text-[11px] text-slate-400 hidden sm:inline">{instrument.d}</span>
          </div>

          <div className="h-4 w-px bg-slate-800"></div>

          {/* Timeframes */}
          <div className="flex items-center gap-1 bg-dark-900/60 p-0.5 rounded-lg border border-slate-800">
            {Object.keys(TF_SECS).map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-medium transition-colors ${
                  timeframe === tf ? 'bg-emerald-500/20 text-emerald-400 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Type Toggle */}
          <div className="flex items-center gap-1 bg-dark-900/60 p-0.5 rounded-lg border border-slate-800">
            <button
              onClick={() => setChartType('candles')}
              className={`p-1 rounded text-[11px] transition-colors ${
                chartType === 'candles' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white'
              }`}
              title="Candlestick Chart"
            >
              <BarChart3 className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setChartType('line')}
              className={`p-1 rounded text-[11px] transition-colors ${
                chartType === 'line' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white'
              }`}
              title="Line Chart"
            >
              <TrendingUp className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* OHLC HUD */}
        <div className="hidden md:flex items-center gap-3 font-mono text-[11px] text-slate-400">
          <span>O: <b className="text-slate-200">{latest.o.toFixed(instrument.dec)}</b></span>
          <span>H: <b className="text-slate-200">{latest.h.toFixed(instrument.dec)}</b></span>
          <span>L: <b className="text-slate-200">{latest.l.toFixed(instrument.dec)}</b></span>
          <span>C: <b className={latest.c >= latest.o ? 'text-emerald-400' : 'text-rose-400'}>{latest.c.toFixed(instrument.dec)}</b></span>
          <span className={changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
            {changePct >= 0 ? '+' : ''}{changePct.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="relative flex-1 w-full min-h-[360px]">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="absolute inset-0 h-full w-full cursor-crosshair"
        />
      </div>
    </div>
  );
};
