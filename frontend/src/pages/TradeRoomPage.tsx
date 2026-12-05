import React, { useState, useEffect } from 'react';
import { INSTRUMENTS } from '../components/traderoom/instruments';
import { MarketInstrument, Position } from '../types';
import { MarketWatch } from '../components/traderoom/MarketWatch';
import { CandleChart } from '../components/traderoom/CandleChart';
import { OrderTicket } from '../components/traderoom/OrderTicket';
import { PositionManager } from '../components/traderoom/PositionManager';
import { apiRequest } from '../services/api';

export const TradeRoomPage: React.FC = () => {
  const [instruments, setInstruments] = useState<MarketInstrument[]>(INSTRUMENTS);
  const [currentInst, setCurrentInst] = useState<MarketInstrument>(INSTRUMENTS[0]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [botTrades, setBotTrades] = useState<any[]>([]);

  // Load bot trades
  useEffect(() => {
    apiRequest('/api/traderoom/bot-trades/')
      .then((data) => {
        if (data.ok && data.bot_trades) {
          setBotTrades(data.bot_trades);
        }
      })
      .catch(() => {});
  }, []);

  const handlePriceTick = (newPrice: number) => {
    // Update active instrument price in list
    setInstruments((prev) =>
      prev.map((i) => (i.s === currentInst.s ? { ...i, p: newPrice } : i))
    );

    // Update floating P/L on positions matching this symbol
    setPositions((prev) =>
      prev.map((pos) => {
        if (pos.symbol === currentInst.s) {
          const delta = pos.side === 'buy' ? newPrice - pos.openPrice : pos.openPrice - newPrice;
          const pnl = delta * pos.volume * currentInst.size;
          return {
            ...pos,
            currentPrice: newPrice,
            pnl: Math.round(pnl * 100) / 100,
          };
        }
        return pos;
      })
    );
  };

  const handleOrderPlaced = (newPos: Position) => {
    setPositions((prev) => [newPos, ...prev]);
  };

  const handleClosePosition = (posId: number) => {
    setPositions((prev) => prev.filter((p) => p.id !== posId));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] w-full overflow-hidden bg-dark-950 p-2 sm:p-3 gap-2 sm:gap-3">
      {/* Upper workspace: Market Watch (left) + Chart (center) + Order Ticket (right) */}
      <div className="flex flex-1 min-h-0 gap-2 sm:gap-3">
        {/* Market Watch (Sidebar) */}
        <div className="hidden lg:block w-72 h-full shrink-0">
          <MarketWatch
            instruments={instruments}
            selectedSymbol={currentInst.s}
            onSelect={(inst) => setCurrentInst(inst)}
          />
        </div>

        {/* Center: Candlestick Chart */}
        <div className="flex-1 h-full min-w-0">
          <CandleChart
            instrument={currentInst}
            onPriceTick={handlePriceTick}
          />
        </div>

        {/* Right: Order Ticket */}
        <div className="w-80 h-full shrink-0 overflow-y-auto">
          <OrderTicket
            instrument={currentInst}
            onOrderPlaced={handleOrderPlaced}
          />
        </div>
      </div>

      {/* Lower workspace: Position Manager */}
      <div className="h-56 shrink-0 w-full">
        <PositionManager
          positions={positions}
          onClosePosition={handleClosePosition}
          botTrades={botTrades}
        />
      </div>
    </div>
  );
};
