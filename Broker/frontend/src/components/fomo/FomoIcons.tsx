import React from 'react';
import { FomoToken } from '../../data/fomoData';

/** Exact Fomo double-loop infinity icon mark */
export const FomoLogoMark: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-9 h-6',
  color = 'currentColor',
}) => (
  <svg viewBox="0 0 64 40" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path
      d="M15.5 6C8.8 6 4 11.2 4 19.5C4 28.2 9.4 34 16.8 34C22.2 34 26.5 31.2 29.2 26.8C31.8 31.2 36.2 34 42.2 34C51.4 34 59 27.6 59 18.8C59 10.6 52.6 6 44.2 6C38.4 6 33.6 8.8 30.8 13.1C28.2 8.7 22.8 6 15.5 6ZM17.8 14.5C21.2 14.5 23.4 16.7 23.4 20C23.4 23.4 21.1 25.6 17.6 25.6C14.1 25.6 12 23.4 12 20C12 16.6 14.3 14.5 17.8 14.5ZM43.5 14.5C47.5 14.5 50.2 16.7 50.2 20C50.2 23.5 47.4 25.7 43.3 25.7C39.2 25.7 36.4 23.5 36.4 20C36.4 16.6 39.2 14.5 43.5 14.5Z"
      fill={color}
      fillRule="evenodd"
      clipRule="evenodd"
    />
  </svg>
);

/** Fomo electric-blue verified checkmark badge */
export const VerifiedBadge: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className}>
    <circle cx="10" cy="10" r="9" fill="#4F6BFF" />
    <path
      d="M6.4 10.2L8.7 12.5L13.8 7.4"
      stroke="white"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Token Avatar powered by Logo.dev with graceful monogram fallback */
export const TokenAvatar: React.FC<{
  token: Pick<FomoToken, 'symbol' | 'bgColor' | 'color' | 'verified' | 'logoUrl'>;
  size?: 'sm' | 'md' | 'lg';
}> = ({ token, size = 'md' }) => {
  const [imgError, setImgError] = React.useState(false);
  const dims = size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-12 h-12 text-base' : 'w-11 h-11 text-sm';
  const badgeDims = size === 'sm' ? 'w-3.5 h-3.5 -bottom-0.5 -right-0.5' : 'w-4 h-4 -bottom-0.5 -right-0.5';
  const cleanSym = token.symbol.replace('-PERP', '');

  const fallbackLogoUrl = `https://img.logo.dev/${cleanSym.toLowerCase()}.com?token=pk_YyrD1taGSRm1CfFTQh3K-w`;
  const logoSrc = token.logoUrl || fallbackLogoUrl;

  const renderGlyph = () => {
    if (cleanSym === 'BTC') return <span className="font-extrabold text-lg leading-none">₿</span>;
    if (cleanSym === 'ETH') return <span className="font-bold text-lg leading-none">♦</span>;
    if (cleanSym === 'XRP') return <span className="font-black text-base leading-none">✕</span>;
    return <span className="font-extrabold tracking-tight">{cleanSym.slice(0, 3)}</span>;
  };

  return (
    <div
      className={`relative shrink-0 rounded-full flex items-center justify-center shadow-inner overflow-visible ${dims}`}
      style={{ backgroundColor: imgError ? token.bgColor : '#141224', color: token.color }}
    >
      {!imgError ? (
        <img
          src={logoSrc}
          alt={cleanSym}
          loading="lazy"
          onError={() => setImgError(true)}
          className="w-full h-full rounded-full object-cover bg-white/95 p-[1px]"
        />
      ) : (
        renderGlyph()
      )}
      {token.verified && (
        <div className={`absolute rounded-full ring-2 ring-[#06040F] ${badgeDims}`}>
          <VerifiedBadge className="w-full h-full" />
        </div>
      )}
    </div>
  );
};

/** Gold / Silver / Bronze rank laurel badge (exact match to screenshots 011 & 357) */
export const RankBadge: React.FC<{ rank: number }> = ({ rank }) => {
  if (rank === 1) {
    return (
      <div className="w-7 h-7 flex items-center justify-center rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 font-extrabold text-xs shadow-[0_0_12px_rgba(251,191,36,0.25)]">
        1
      </div>
    );
  }
  if (rank === 2) {
    return (
      <div className="w-7 h-7 flex items-center justify-center rounded-full bg-slate-300/15 border border-slate-300/40 text-slate-200 font-extrabold text-xs">
        2
      </div>
    );
  }
  if (rank === 3) {
    return (
      <div className="w-7 h-7 flex items-center justify-center rounded-full bg-orange-500/15 border border-orange-400/40 text-orange-300 font-extrabold text-xs">
        3
      </div>
    );
  }
  return (
    <span className="w-7 text-center text-sm font-semibold text-[#8A899E] tabular-nums">
      {rank}.
    </span>
  );
};
