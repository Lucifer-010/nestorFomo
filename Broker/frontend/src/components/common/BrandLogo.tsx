import React from 'react';
import { TrendingUp } from 'lucide-react';

interface BrandLogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = '',
  showText = true,
  size = 'md',
}) => {
  const iconSizes = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`flex items-center gap-2.5 font-display font-bold tracking-tight text-white select-none ${className}`}>
      <div className={`relative flex items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-400 p-0.5 shadow-lg shadow-emerald-500/20 ${iconSizes[size]}`}>
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-dark-900/90 backdrop-blur-sm">
          <TrendingUp className="w-4/6 h-4/6 text-emerald-400" />
        </div>
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className={`font-extrabold tracking-tight text-slate-100 dark:text-white ${textSizes[size]}`}>
            Nova<span className="text-emerald-400">Vest</span>
          </span>
          <span className="text-[10px] uppercase tracking-widest text-emerald-500 font-semibold -mt-1">
            Safe Capital
          </span>
        </div>
      )}
    </div>
  );
};
