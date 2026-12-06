import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, QrCode, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { triggerHaptic } from '../../lib/physics';

const FomoWordmarkSvg: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 75 24"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M0.000730533 4.96351C0.000730533 1.80193 1.70048 0 5.3036 0H8.96C9.08115 0 9.17895 0.0977959 9.17895 0.218946V3.92862C9.17895 4.04977 9.08115 4.14757 8.96 4.14757H6.11954C5.20143 4.14757 4.79346 4.55554 4.79346 5.43935V6.10421C4.79346 6.22536 4.89125 6.32316 5.0124 6.32316H8.74106C8.86221 6.32316 8.96 6.42096 8.96 6.54211V10.2175C8.96 10.3386 8.86221 10.4364 8.74106 10.4364H5.0124C4.89125 10.4364 4.79346 10.5342 4.79346 10.6554V23.5776C4.79346 23.6987 4.69566 23.7965 4.57451 23.7965H0.218946C0.0977959 23.7965 0 23.6987 0 23.5776V4.96351H0.000730533Z"
      fill="#CBD0EB"
    />
    <path
      d="M8.80603 15.0597C8.80603 9.6882 12.4778 6.11938 18.0185 6.11938C23.5593 6.11938 27.2311 9.68893 27.2311 15.0597C27.2311 20.4304 23.5593 24 18.0185 24C12.4778 24 8.80603 20.4304 8.80603 15.0597ZM22.3354 15.0597C22.3354 12.1703 20.7036 10.1305 18.0178 10.1305C15.3321 10.1305 13.7009 12.1703 13.7009 15.0597C13.7009 17.949 15.3328 19.9889 18.0178 19.9889C20.7028 19.9889 22.3354 17.949 22.3354 15.0597Z"
      fill="#CBD0EB"
    />
    <path
      d="M55.4065 14.0401V23.5774C55.4065 23.6986 55.3087 23.7964 55.1875 23.7964H50.8319C50.7108 23.7964 50.613 23.6986 50.613 23.5774V14.0058C50.613 11.4901 49.6613 10.1648 47.6215 10.1648C45.5816 10.1648 44.1541 11.6602 44.222 14.3459V23.5774C44.222 23.6986 44.1242 23.7964 44.003 23.7964H39.6475C39.5263 23.7964 39.4285 23.6986 39.4285 23.5774V14.0058C39.4285 11.4901 38.4768 10.1648 36.4027 10.1648C34.3285 10.1648 33.0375 11.7288 33.0375 14.1759V23.5774C33.0375 23.6986 32.9397 23.7964 32.8185 23.7964H28.463C28.3418 23.7964 28.244 23.6986 28.244 23.5774V6.54268C28.244 6.42153 28.3418 6.32373 28.463 6.32373H32.2544C32.3551 6.32373 32.4427 6.39234 32.4668 6.4894L32.7901 7.7841C32.8236 7.91839 32.99 7.96875 33.0908 7.87387C34.087 6.94043 35.4262 6.11938 37.7616 6.11938C39.7854 6.11938 41.6837 6.7463 42.8251 8.57231C42.893 8.68032 43.0455 8.68981 43.1243 8.5891C44.3278 7.05137 46.245 6.11938 48.8775 6.11938C52.277 6.11938 55.4043 7.88701 55.4043 14.0401H55.4065Z"
      fill="#CBD0EB"
    />
    <path
      d="M56.3983 15.0597C56.3983 9.6882 60.07 6.11938 65.6108 6.11938C71.1516 6.11938 74.8233 9.68893 74.8233 15.0597C74.8233 20.4304 71.1516 24 65.6108 24C60.07 24 56.3983 20.4304 56.3983 15.0597ZM69.9277 15.0597C69.9277 12.1703 68.2958 10.1305 65.6101 10.1305C62.9244 10.1305 61.2932 12.1703 61.2932 15.0597C61.2932 17.949 62.9251 19.9889 65.6101 19.9889C68.2951 19.9889 69.9277 17.949 69.9277 15.0597Z"
      fill="#CBD0EB"
    />
  </svg>
);

const ChevronDownSvg: React.FC<{ open?: boolean }> = ({ open }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    width="12"
    height="12"
    aria-hidden="true"
    className={`transition-transform duration-200 ease-out ${open ? 'rotate-180' : ''}`}
  >
    <path
      d="m6 9 6 6 6-6"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const CRYPTO_MENU = [
  { title: 'Top gainers', desc: "Today's top crypto movers", to: '/search' },
  { title: 'Top losers', desc: "Today's top crypto losers", to: '/search' },
  { title: 'New tokens', desc: 'The newest tokens on fomo', to: '/search' },
  { title: 'All crypto prices', desc: 'Cryptocurrency prices by market cap', to: '/dashboard' },
];

const RESOURCES_MENU = [
  { title: 'fomo guide', desc: 'Product guides for the fomo app', to: '/feed' },
  { title: 'fomo news', desc: 'Announcements, launches and monthly recaps', to: '/feed' },
  { title: 'fomo comparison', desc: 'How fomo compares with other apps', to: '/leaderboard' },
  { title: 'Supported chains', desc: 'Seven chains, one cash balance', to: '/search' },
];

const BENTO_ROW_1 = [
  {
    eyebrow: 'LEADERBOARD',
    title: 'become a legend, top the leaderboard',
    image: '/images/landing/leaderboard.webp',
    imgClass: 'w-full h-full object-contain object-bottom',
    wrapClass: 'min-h-0 flex-1',
    to: '/leaderboard',
  },
  {
    eyebrow: 'FEED',
    title: 'discover and follow top traders',
    image: '/images/landing/social-static.webp',
    imgClass: 'w-full h-full object-contain',
    wrapClass: 'min-h-0 flex-1',
    to: '/feed',
  },
  {
    eyebrow: 'ALERTS',
    title: 'real time notifications for what the best are buying',
    image: '/images/landing/alerts-static.webp',
    imgClass: 'h-full w-full object-cover',
    wrapClass: 'min-h-0 flex-1 pb-8',
    to: '/dashboard',
  },
];

const BENTO_ROW_2 = [
  {
    eyebrow: 'EASY ONBOARDING',
    title: 'create an account in an instant',
    image: '/images/landing/sign-in-static.webp',
    imgClass: 'h-full w-full object-bottom object-contain',
    wrapClass: 'min-h-0 flex-1',
    to: '/signup',
  },
  {
    eyebrow: 'ZERO COMPLEXITY',
    title: 'multichain, gas covered on solana',
    image: '/images/landing/assets-static.webp',
    imgClass: 'h-full w-full object-cover',
    wrapClass: 'min-h-0 flex-1',
    to: '/search',
  },
  {
    eyebrow: 'ONE CLICK TO BUY',
    title: 'fund with apple pay',
    image: '/images/landing/apple-pay-static.webp',
    imgClass: 'h-full w-full object-contain',
    wrapClass: 'min-h-0 flex-1 pb-8',
    to: '/deposit',
  },
];

export const FomoLandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [openMenu, setOpenMenu] = useState<'crypto' | 'resources' | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleStartTrading = () => {
    triggerHaptic(8);
    navigate(isAuthenticated ? '/dashboard' : '/signup');
  };

  const handleLogin = () => {
    triggerHaptic(6);
    navigate(isAuthenticated ? '/dashboard' : '/login');
  };

  return (
    <div className="font-aeonik relative isolate flex flex-col min-h-svh bg-[#060510] text-[#f7f7f7] selection:bg-[#516af6]/40 selection:text-white overflow-x-clip">
      {/* ================= STICKY TOP HEADER ================= */}
      <header
        className={`sticky top-0 z-30 border-b transition-[background-color,border-color] duration-200 ease-out ${
          scrolled || openMenu
            ? 'bg-[#060510]/95 backdrop-blur-md border-[#cbd0eb1a]'
            : 'bg-gradient-to-b from-[#060510] to-transparent border-transparent'
        }`}
        onMouseLeave={() => setOpenMenu(null)}
      >
        <div className="flex h-[60px] items-center justify-between gap-4 px-4 min-[800px]:h-16 min-[800px]:px-5">
          {/* Left: Logo + Nav */}
          <div className="flex items-center gap-4 lg:gap-7">
            <Link
              to="/"
              aria-label="fomo home"
              className="flex min-h-10 shrink-0 items-center rounded-sm text-[#f7f7f7]"
            >
              <FomoWordmarkSvg className="h-[21px] w-[66px] min-[800px]:h-6 min-[800px]:w-[75px]" />
            </Link>

            <nav aria-label="Explore fomo" className="hidden lg:block">
              <ul className="flex items-center gap-1 lg:gap-2 text-[15px]">
                {/* Crypto Dropdown */}
                <li
                  className="relative flex items-center"
                  onMouseEnter={() => setOpenMenu('crypto')}
                >
                  <Link
                    to="/search"
                    className="flex h-10 items-center rounded-full pr-1 pl-3 whitespace-nowrap transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    Crypto
                  </Link>
                  <button
                    type="button"
                    aria-label="Crypto menu"
                    aria-expanded={openMenu === 'crypto'}
                    onClick={() => setOpenMenu(openMenu === 'crypto' ? null : 'crypto')}
                    className="flex h-10 cursor-pointer items-center rounded-full pr-3 pl-1 transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    <ChevronDownSvg open={openMenu === 'crypto'} />
                  </button>

                  <div
                    className={`absolute top-full pt-2 -left-3 transition-all duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      openMenu === 'crypto'
                        ? 'opacity-100 visible translate-y-0 pointer-events-auto'
                        : 'opacity-0 invisible -translate-y-1 pointer-events-none'
                    }`}
                  >
                    <ul className="flex w-[340px] flex-col gap-1 rounded-3xl bg-[#12111a] p-3 shadow-2xl border border-[#cbd0eb1a]">
                      {CRYPTO_MENU.map((item) => (
                        <li key={item.title}>
                          <Link
                            to={item.to}
                            onClick={() => setOpenMenu(null)}
                            className="flex w-full flex-col gap-1 rounded-xl p-3 transition-colors duration-150 hover:bg-[#cbd0eb1a]"
                          >
                            <div className="font-bold leading-5 text-[#f7f7f7]">{item.title}</div>
                            <div className="text-sm leading-5 text-[#9899a3]">{item.desc}</div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>

                <li>
                  <Link
                    to="/dashboard"
                    className="flex h-10 items-center rounded-full px-3 whitespace-nowrap transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    Perps
                  </Link>
                </li>
                <li>
                  <Link
                    to="/search"
                    className="flex h-10 items-center rounded-full px-3 whitespace-nowrap transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    Memecoins
                  </Link>
                </li>
                <li>
                  <Link
                    to="/feed"
                    className="flex h-10 items-center rounded-full px-3 whitespace-nowrap transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    Blog
                  </Link>
                </li>

                {/* Resources Dropdown */}
                <li
                  className="relative flex items-center"
                  onMouseEnter={() => setOpenMenu('resources')}
                >
                  <Link
                    to="/leaderboard"
                    className="flex h-10 items-center rounded-full pr-1 pl-3 whitespace-nowrap transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    Resources
                  </Link>
                  <button
                    type="button"
                    aria-label="Resources menu"
                    aria-expanded={openMenu === 'resources'}
                    onClick={() => setOpenMenu(openMenu === 'resources' ? null : 'resources')}
                    className="flex h-10 cursor-pointer items-center rounded-full pr-3 pl-1 transition-colors duration-150 hover:text-[#f7f7f7] text-[#9899a3]"
                  >
                    <ChevronDownSvg open={openMenu === 'resources'} />
                  </button>

                  <div
                    className={`absolute top-full pt-2 right-0 transition-all duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                      openMenu === 'resources'
                        ? 'opacity-100 visible translate-y-0 pointer-events-auto'
                        : 'opacity-0 invisible -translate-y-1 pointer-events-none'
                    }`}
                  >
                    <ul className="flex w-[340px] flex-col gap-1 rounded-3xl bg-[#12111a] p-3 shadow-2xl border border-[#cbd0eb1a]">
                      {RESOURCES_MENU.map((item) => (
                        <li key={item.title}>
                          <Link
                            to={item.to}
                            onClick={() => setOpenMenu(null)}
                            className="flex w-full flex-col gap-1 rounded-xl p-3 transition-colors duration-150 hover:bg-[#cbd0eb1a]"
                          >
                            <div className="font-bold leading-5 text-[#f7f7f7]">{item.title}</div>
                            <div className="text-sm leading-5 text-[#9899a3]">{item.desc}</div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              </ul>
            </nav>
          </div>

          {/* Right: Desktop Store Badges + Login */}
          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              aria-label="Download on the App Store"
              className="rounded-md bg-[#cbd0eb1a] backdrop-blur-md hover:opacity-80 hover:ring-1 hover:ring-[#474b52] transition-opacity duration-150"
            >
              <img
                src="/images/landing/app-store-badge.svg"
                alt="Download on the App Store"
                width={120}
                height={40}
                className="block h-10 w-auto"
              />
            </button>
            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              aria-label="Get it on Google Play"
              className="rounded-md bg-[#cbd0eb1a] backdrop-blur-md hover:opacity-80 hover:ring-1 hover:ring-[#474b52] transition-opacity duration-150"
            >
              <img
                src="/images/landing/google-play-badge.svg"
                alt="Get it on Google Play"
                width={135}
                height={40}
                className="block h-10 w-auto"
              />
            </button>
            <button
              type="button"
              onClick={handleLogin}
              className="h-10 cursor-pointer whitespace-nowrap rounded-lg bg-[#12111a] px-5 font-bold ring-1 ring-[#cbd0eb1a] hover:opacity-80 transition-all duration-150 ease-out active:scale-[0.97]"
            >
              {isAuthenticated ? 'Dashboard' : 'Login'}
            </button>
          </div>

          {/* Right: Mobile Actions */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={handleStartTrading}
              className="h-9 rounded-full bg-[#516af6] px-4 text-sm font-bold text-[#f7f7f7] active:scale-[0.97] transition-transform"
            >
              {isAuthenticated ? 'Open app' : 'Get the app'}
            </button>
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#f7f7f7] hover:bg-[#cbd0eb1a]"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* ================= MOBILE MENU DRAWER ================= */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#060510] lg:hidden">
          <div className="flex h-[60px] items-center justify-between px-4 border-b border-[#cbd0eb1a]">
            <Link to="/" onClick={() => setMobileMenuOpen(false)}>
              <FomoWordmarkSvg className="h-[21px] w-[66px]" />
            </Link>
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => setMobileMenuOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#f7f7f7] hover:bg-[#cbd0eb1a]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold uppercase tracking-widest text-[#9899a3] px-1">
                Crypto
              </div>
              <div className="flex flex-col gap-1.5">
                {CRYPTO_MENU.map((item) => (
                  <Link
                    key={item.title}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex h-10 items-center rounded-xl bg-[#12111a] px-4 text-sm text-[#f7f7f7]"
                  >
                    {item.title}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <div className="text-xs font-bold uppercase tracking-widest text-[#9899a3] px-1">
                Explore
              </div>
              <div className="flex flex-col gap-1.5">
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 items-center rounded-xl bg-[#12111a] px-4 text-sm text-[#f7f7f7]"
                >
                  Perps
                </Link>
                <Link
                  to="/leaderboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 items-center rounded-xl bg-[#12111a] px-4 text-sm text-[#f7f7f7]"
                >
                  Leaderboard
                </Link>
                <Link
                  to="/feed"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-10 items-center rounded-xl bg-[#12111a] px-4 text-sm text-[#f7f7f7]"
                >
                  Social Feed
                </Link>
              </div>
            </div>
          </nav>
          <div className="flex shrink-0 flex-col gap-3 border-t border-[#cbd0eb1a] px-4 py-4">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleStartTrading();
              }}
              className="flex h-[52px] items-center justify-center rounded-full bg-[#516af6] font-bold text-[#f7f7f7]"
            >
              {isAuthenticated ? 'Open fomo' : 'Start trading'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogin();
              }}
              className="h-[52px] cursor-pointer rounded-full border border-[#cbd0eb1a] font-bold text-[#f7f7f7]"
            >
              Log in
            </button>
          </div>
        </div>
      )}

      {/* ================= MAIN CONTENT ================= */}
      <main className="relative flex flex-col items-center">
        {/* Space backdrop */}
        <img
          src="/images/landing/space-bg.webp"
          alt=""
          aria-hidden="true"
          className="absolute top-0 left-0 w-full -z-10 pointer-events-none select-none"
        />

        {/* Hero Copy + CTAs */}
        <div className="flex flex-col items-center gap-5 min-[800px]:gap-8">
          <div className="flex flex-col gap-2 items-center text-center pt-10 px-6 min-[800px]:pt-20">
            <FomoWordmarkSvg className="w-[220px] min-[800px]:w-[360px] h-auto mb-2" />
            <h1 className="text-[24px] leading-6 min-[800px]:text-[40px] text-[#EAEDFF] text-center min-[800px]:leading-[48px] tracking-tighter font-normal">
              where traders become legends.
            </h1>
            <p className="min-[800px]:text-[22px] text-[#D1D8FF99] text-center min-[800px]:leading-6 tracking-tight">
              From crypto to perps, trade any asset in seconds.
            </p>
          </div>

          {/* Mobile Hero CTA */}
          <div className="flex gap-2 min-[800px]:hidden">
            <button
              type="button"
              onClick={handleStartTrading}
              className="text-center z-10 bg-white/12 backdrop-blur-md border border-[#cbd0eb1a] rounded-xl text-lg font-bold w-[200px] py-3"
            >
              {isAuthenticated ? 'Open app' : 'Start trading'}
            </button>
          </div>

          {/* Desktop Hero CTAs */}
          <div className="hidden min-[800px]:flex gap-3">
            <button
              type="button"
              onClick={handleStartTrading}
              className="group flex items-center justify-center overflow-hidden bg-[#606AF780] hover:bg-[#606AF7CC] backdrop-blur-md transition-[background-color,padding] duration-150 ease-out py-3 px-8 hover:px-4 min-w-[200px] whitespace-nowrap rounded-xl text-lg font-bold border border-[#cbd0eb1a] z-10"
            >
              <div>{isAuthenticated ? 'Open app' : 'Start trading'}</div>
              <div className="flex items-center justify-end overflow-hidden w-0 opacity-0 group-hover:w-8 group-hover:opacity-100 transition-all duration-150 ease-out">
                <ArrowRight className="w-5 h-5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => setDownloadModalOpen(true)}
              className="z-10 group bg-[#cbd0eb1a] hover:bg-[#161522] backdrop-blur-md transition-[background-color,padding] duration-150 ease-out px-8 hover:px-4 border border-[#cbd0eb1a] rounded-xl text-lg font-bold min-w-[200px] whitespace-nowrap flex items-center justify-center overflow-hidden"
            >
              <div className="flex items-center overflow-hidden w-0 opacity-0 group-hover:w-8 group-hover:opacity-100 transition-all duration-150 ease-out">
                <QrCode className="w-5 h-5" />
              </div>
              <div>Download app</div>
            </button>
          </div>
        </div>

        {/* Floating Astronaut */}
        <picture className="pointer-events-none select-none">
          <source srcSet="/images/landing/astronaut.webp" media="(min-width: 800px)" width="1200" height="1326" />
          <img
            src="/images/landing/astronaut-mobile.webp"
            alt=""
            width="1080"
            height="1190"
            className="-mt-16 min-[800px]:-mt-20 min-[800px]:h-[520px] min-[800px]:object-contain animate-[float_10s_ease-in-out_infinite] min-[800px]:animate-[float_4s_ease-in-out_infinite]"
          />
        </picture>

        {/* ================= DESKTOP WEB + MOBILE SHOWCASE ================= */}
        <div className="hidden min-[800px]:flex flex-col items-center py-10 px-8 gap-3">
          <div className="font-mono font-bold text-[#516af6]">NOW AVAILABLE ON WEB</div>
          <h2 className="text-[60px] leading-[56px] tracking-tight text-center font-normal text-[#f7f7f7]">
            trade from anywhere.
            <br />
            never lose a beat.
          </h2>
          <p className="text-[#EAEDFF99] text-[22px] tracking-tight">
            Open a trade on your phone, close it on your desktop — all in one app.
          </p>
          <div className="relative -mt-[60px]">
            <img
              src="/images/landing/fomo-desktop.webp"
              alt="fomo desktop trading terminal"
              loading="lazy"
              width="2889"
              height="2783"
              className="w-[64vw]"
            />
            <img
              src="/images/landing/fomo-desktop-phone.webp"
              alt="fomo mobile app"
              loading="lazy"
              width="2825"
              height="3251"
              className="w-[28vw] absolute -right-[88px] bottom-[120px] animate-[float_4s_ease-in-out_infinite]"
            />
          </div>
        </div>

        {/* ================= MOBILE SHOWCASE ================= */}
        <div className="flex min-[800px]:hidden relative text-center w-full">
          <img
            src="/images/landing/fomo-mobile-app.webp"
            alt="fomo mobile app"
            loading="lazy"
            width="1197"
            height="1164"
            className="w-full h-auto"
          />
          <div className="absolute bottom-0 inset-x-0 px-8 flex flex-col gap-3">
            <h2 className="text-[36px] leading-9 tracking-tighter text-center font-normal">
              trade from anywhere.
              <br />
              never lose a beat.
            </h2>
            <p className="tracking-tight text-[#9899a3] leading-5">
              Pick up a trade on your phone, close it on your desktop — all in one app.
            </p>
          </div>
        </div>

        {/* ================= NEVER MISS OUT AGAIN (2x3 BENTO GRID) ================= */}
        <div className="pt-8 min-[800px]:py-2 px-3 min-[800px]:px-20 flex flex-col self-stretch min-[500px]:self-center gap-[52px] max-w-[2000px] w-full">
          <div className="hidden min-[800px]:flex flex-col gap-3">
            <h2 className="text-[60px] tracking-tighter leading-[60px] font-normal text-[#f7f7f7]">
              never miss out again
            </h2>
            <p className="text-[#EAEDFF99] leading-6 text-[28px]">
              the only social-first trading app
            </p>
          </div>

          <div className="flex flex-col gap-3 min-[800px]:gap-6">
            {/* Row 1 */}
            <div className="flex flex-col min-[800px]:flex-row gap-3 min-[800px]:gap-6 items-start">
              {BENTO_ROW_1.map((card) => (
                <div
                  key={card.eyebrow}
                  onClick={() => navigate(card.to)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(card.to)}
                  className="group cursor-pointer flex-1 min-w-0 shrink pt-8 pb-0 rounded-3xl flex flex-col overflow-hidden gap-2 border border-[#cbd0eb1a] hover:border-[#474b52] transition-colors duration-300 bg-[#12111a] aspect-square w-full"
                >
                  <div className="font-mono text-[#516af6] px-8 font-bold text-sm">
                    {card.eyebrow}
                  </div>
                  <h3 className="text-[28px] leading-8 tracking-tight min-[800px]:text-[36px] min-[800px]:leading-10 px-8 font-normal text-[#f7f7f7]">
                    {card.title}
                  </h3>
                  <div className={card.wrapClass}>
                    <img
                      loading="lazy"
                      src={card.image}
                      alt=""
                      className={`${card.imgClass} transition-transform duration-300 group-hover:scale-105`}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Row 2 */}
            <div className="flex flex-col min-[800px]:flex-row gap-3 min-[800px]:gap-6 items-start">
              {BENTO_ROW_2.map((card) => (
                <div
                  key={card.eyebrow}
                  onClick={() => navigate(card.to)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(card.to)}
                  className="group cursor-pointer flex-1 min-w-0 shrink pt-8 pb-0 rounded-3xl flex flex-col overflow-hidden gap-2 border border-[#cbd0eb1a] hover:border-[#474b52] transition-colors duration-300 bg-[#12111a] aspect-square w-full"
                >
                  <div className="font-mono text-[#516af6] px-8 font-bold text-sm">
                    {card.eyebrow}
                  </div>
                  <h3 className="text-[28px] leading-8 tracking-tight min-[800px]:text-[36px] min-[800px]:leading-10 px-8 font-normal text-[#f7f7f7]">
                    {card.title}
                  </h3>
                  <div className={card.wrapClass}>
                    <img
                      loading="lazy"
                      src={card.image}
                      alt=""
                      className={`${card.imgClass} transition-transform duration-300 group-hover:scale-105`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ================= BOTTOM LEGENDS ORBITAL SECTION ================= */}
        <div className="relative self-stretch flex items-center justify-center py-40 min-[800px]:py-0">
          <img
            loading="lazy"
            src="/images/landing/legends.webp"
            alt=""
            className="absolute inset-0 w-full h-full bottom-0 object-cover"
          />
          <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#060510] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#060510] to-transparent" />

          <div className="px-8 w-[80vw]">
            <div className="flex flex-col justify-center items-center aspect-square relative">
              <div className="flex flex-col gap-3 min-[800px]:gap-6 items-center w-[70vw] relative z-10">
                <h2 className="text-[40px] leading-10 min-[800px]:text-[60px] min-[800px]:leading-[60px] tracking-tighter text-center font-normal text-[#f7f7f7]">
                  a trading app
                  <br />
                  for the rest of us
                </h2>
                <p className="min-[800px]:text-[22px] text-[#9899a3] min-[800px]:leading-7 tracking-tight text-center">
                  join 2,500,000 traders making their name on fomo
                </p>

                <div className="pt-6">
                  {/* Mobile CTA */}
                  <div className="flex gap-2 min-[800px]:hidden">
                    <button
                      type="button"
                      onClick={handleStartTrading}
                      className="text-center z-10 bg-white/12 backdrop-blur-md border border-[#cbd0eb1a] rounded-xl text-lg font-bold w-[200px] py-3"
                    >
                      {isAuthenticated ? 'Open app' : 'Start trading'}
                    </button>
                  </div>

                  {/* Desktop CTAs */}
                  <div className="hidden min-[800px]:flex gap-3">
                    <button
                      type="button"
                      onClick={handleStartTrading}
                      className="group flex items-center justify-center overflow-hidden bg-[#606AF780] hover:bg-[#606AF7CC] backdrop-blur-md transition-[background-color,padding] duration-150 ease-out py-3 px-8 hover:px-4 min-w-[200px] whitespace-nowrap rounded-xl text-lg font-bold border border-[#cbd0eb1a] z-10"
                    >
                      <div>{isAuthenticated ? 'Open app' : 'Start trading'}</div>
                      <div className="flex items-center justify-end overflow-hidden w-0 opacity-0 group-hover:w-8 group-hover:opacity-100 transition-all duration-150 ease-out">
                        <ArrowRight className="w-5 h-5" />
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDownloadModalOpen(true)}
                      className="z-10 group bg-[#cbd0eb1a] hover:bg-[#161522] backdrop-blur-md transition-[background-color,padding] duration-150 ease-out px-8 hover:px-4 border border-[#cbd0eb1a] rounded-xl text-lg font-bold min-w-[200px] whitespace-nowrap flex items-center justify-center overflow-hidden"
                    >
                      <div className="flex items-center overflow-hidden w-0 opacity-0 group-hover:w-8 group-hover:opacity-100 transition-all duration-150 ease-out">
                        <QrCode className="w-5 h-5" />
                      </div>
                      <div>Download app</div>
                    </button>
                  </div>
                </div>
              </div>

              <img
                loading="lazy"
                src="/images/landing/inner-circle.webp"
                alt=""
                className="absolute inset-0 m-auto z-[1] w-[35vw] min-[800px]:w-[30vw] animate-[spin_30s_linear_infinite_reverse] pointer-events-none select-none"
              />
              <img
                loading="lazy"
                src="/images/landing/outer-circle.webp"
                alt=""
                className="absolute inset-0 m-auto z-[1] w-screen min-[800px]:w-[55vw] animate-[spin_45s_linear_infinite] min-[800px]:max-w-[1100px] pointer-events-none select-none"
              />
            </div>
          </div>
        </div>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="relative z-10 border-t border-[#cbd0eb1a] bg-[#060510] px-6 py-14 min-[800px]:px-14">
        <div className="mx-auto max-w-[1440px] flex flex-col gap-12 lg:flex-row lg:justify-between">
          <div className="flex shrink-0 flex-col gap-4 lg:w-[260px]">
            <Link to="/" aria-label="fomo home" className="flex w-fit items-center text-[#f7f7f7]">
              <FomoWordmarkSvg className="h-6 w-[75px]" />
            </Link>
            <p className="text-[#9899a3] text-sm">where traders become legends.</p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDownloadModalOpen(true)}
                aria-label="Download on the App Store"
                className="rounded-md bg-[#cbd0eb1a] transition-opacity duration-150 hover:opacity-80"
              >
                <img
                  src="/images/landing/app-store-badge.svg"
                  alt="Download on the App Store"
                  width={120}
                  height={40}
                  className="block h-10 w-auto"
                />
              </button>
              <button
                type="button"
                onClick={() => setDownloadModalOpen(true)}
                aria-label="Get it on Google Play"
                className="rounded-md bg-[#cbd0eb1a] transition-opacity duration-150 hover:opacity-80"
              >
                <img
                  src="/images/landing/google-play-badge.svg"
                  alt="Get it on Google Play"
                  width={135}
                  height={40}
                  className="block h-10 w-auto"
                />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 min-[800px]:grid-cols-5 min-[800px]:gap-x-14">
            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f7f7f7]">Product</p>
              <ul className="flex flex-col">
                <li>
                  <Link to="/dashboard" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Perps
                  </Link>
                </li>
                <li>
                  <Link to="/feed" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Social trading
                  </Link>
                </li>
                <li>
                  <Link to="/search" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Supported chains
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f7f7f7]">Prices</p>
              <ul className="flex flex-col">
                <li>
                  <Link to="/token/BTC" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Bitcoin
                  </Link>
                </li>
                <li>
                  <Link to="/token/ETH" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Ethereum
                  </Link>
                </li>
                <li>
                  <Link to="/token/SOL" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Solana
                  </Link>
                </li>
                <li>
                  <Link to="/search" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Memecoins
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    All prices
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f7f7f7]">Learn</p>
              <ul className="flex flex-col">
                <li>
                  <Link to="/feed" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Learn
                  </Link>
                </li>
                <li>
                  <Link to="/feed" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Blog
                  </Link>
                </li>
                <li>
                  <Link to="/leaderboard" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Leaderboard
                  </Link>
                </li>
                <li>
                  <Link to="/rewards" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Rewards
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f7f7f7]">Company</p>
              <ul className="flex flex-col">
                <li>
                  <Link to="/dashboard" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/rewards" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Referral program
                  </Link>
                </li>
                <li>
                  <Link to="/signup" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Create account
                  </Link>
                </li>
                <li>
                  <Link to="/login" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Log in
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#f7f7f7]">Legal</p>
              <ul className="flex flex-col">
                <li>
                  <Link to="/terms" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Terms
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="flex min-h-8 items-center text-sm text-[#9899a3] hover:text-[#f7f7f7] transition-colors">
                    Privacy
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {/* ================= DOWNLOAD / START MODAL ================= */}
      {downloadModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setDownloadModalOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#12111a] border border-[#cbd0eb1a] p-6 text-center space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <FomoWordmarkSvg className="h-5 w-16" />
              <button
                type="button"
                aria-label="Close"
                onClick={() => setDownloadModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#9899a3] hover:bg-[#cbd0eb1a] hover:text-[#f7f7f7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-[#f7f7f7] tracking-tight">Trade on fomo web</h3>
              <p className="text-sm text-[#9899a3]">
                Start trading directly from your browser — instant onboarding, live markets, and social copy trading.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setDownloadModalOpen(false);
                  handleStartTrading();
                }}
                className="w-full rounded-xl bg-[#516af6] hover:bg-[#606AF7] py-3 text-base font-bold text-[#f7f7f7] transition-colors"
              >
                {isAuthenticated ? 'Open Dashboard' : 'Create Free Account'}
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setDownloadModalOpen(false);
                    handleLogin();
                  }}
                  className="w-full rounded-xl bg-[#cbd0eb1a] hover:bg-[#161522] border border-[#cbd0eb1a] py-3 text-base font-bold text-[#f7f7f7] transition-colors"
                >
                  Log in
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
