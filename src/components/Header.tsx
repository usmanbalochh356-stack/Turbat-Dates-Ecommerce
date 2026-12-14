import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import type { PublicUser } from '../types.ts';

export type PageRoute =
  | 'home'
  | 'shop'
  | 'product'
  | 'about'
  | 'contact'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'track'
  | 'admin';

interface HeaderProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  cartCount: number;
  onOpenCart: () => void;
  promoBannerText?: string;
  promoBannerActive?: boolean;
  user: PublicUser | null;
}

export function Header({
  currentRoute,
  onNavigate,
  cartCount,
  onOpenCart,
  promoBannerText,
  promoBannerActive,
  user,
}: HeaderProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: { label: string; route: PageRoute }[] = [
    { label: 'Shop', route: 'shop' },
    { label: 'About', route: 'about' },
    { label: 'Contact', route: 'contact' },
    { label: user ? 'Account' : 'Sign In', route: 'account' },
    { label: 'Admin', route: 'admin' },
  ];

  const handleNav = (route: PageRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  return (
    <div className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E5DFD5]">
      {promoBannerActive && promoBannerText && !bannerDismissed && (
        <div className="hidden sm:flex items-center justify-between bg-[#1E5631] text-[#FAF9F6] px-6 py-1.5 text-xs">
          <div className="w-5" aria-hidden="true" />
          <p className="truncate text-center font-medium">{promoBannerText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="text-[#FAF9F6]/80 hover:text-white p-0.5 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="max-w-7xl mx-auto flex items-center justify-between gap-8 px-4 sm:px-6 lg:px-8 h-16">
        {/* Zone 1: Single-element Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1512] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E5631] rounded"
        >
          Turbat Harvest
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C4D42]" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.route === 'shop' && currentRoute === 'product') ||
              (item.route === 'account' && currentRoute === 'track');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-[#1C1512] border-[#1E5631] font-semibold'
                    : 'border-transparent hover:text-[#1C1512] hover:border-[#C9BFA9]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Bag CTA + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E5631]"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Bag</span>
            <span className="tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#E5DFD5] text-[#1C1512] hover:bg-[#F3F0EB] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#E5DFD5] bg-[#FAF9F6] px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleNav(item.route)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                currentRoute === item.route
                  ? 'bg-[#EDE9E0] text-[#1C1512] font-semibold'
                  : 'text-[#5C4D42] hover:bg-[#F3F0EB]'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleNav('track')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#5C4D42] hover:bg-[#F3F0EB] cursor-pointer"
          >
            Track Order
          </button>
        </div>
      )}
    </div>
  );
}
