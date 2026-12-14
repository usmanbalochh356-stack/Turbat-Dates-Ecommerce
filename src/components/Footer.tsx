import type { SiteContent } from '../types.ts';
import type { PageRoute } from './Header.tsx';

interface FooterProps {
  siteContent: SiteContent;
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ siteContent, onNavigate }: FooterProps) {
  return (
    <footer className="bg-[#1C1512] text-[#E8E2D9] border-t border-[#322721]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-white">Turbat Harvest</h3>
          <p className="text-sm text-[#BFB5A9] leading-relaxed">
            {siteContent.aboutVision}
          </p>
          <p className="text-xs text-[#9C9083] pt-1">
            Turbat · District Kech · Balochistan, Pakistan
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-white">Shop & Explore</h4>
          <ul className="space-y-2 text-sm text-[#BFB5A9]">
            <li>
              <button type="button" onClick={() => onNavigate('shop')} className="hover:text-white transition-colors cursor-pointer">
                All Date Varieties
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors cursor-pointer">
                Our Orchard Story
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('track')} className="hover:text-white transition-colors cursor-pointer">
                Track Your Order
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('cart')} className="hover:text-white transition-colors cursor-pointer">
                Shopping Bag & Checkout
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-white">Customer Support</h4>
          <ul className="space-y-2 text-sm text-[#BFB5A9]">
            <li>Phone: {siteContent.phone}</li>
            <li>Email: {siteContent.email}</li>
            <li>
              <a
                href={`https://wa.me/${siteContent.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Assalam-o-Alaikum, I would like to inquire about Turbat dates.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D4A44D] hover:underline"
              >
                Order via WhatsApp
              </a>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors cursor-pointer">
                Wholesale & Corporate Gifting
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-white">Orchard Location</h4>
          <p className="text-sm text-[#BFB5A9] leading-relaxed">
            {siteContent.businessAddress}
          </p>
          <div className="flex items-center gap-4 pt-2 text-xs text-[#9C9083]">
            <button type="button" onClick={() => onNavigate('account')} className="hover:text-white cursor-pointer">
              Customer Account
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" onClick={() => onNavigate('admin')} className="hover:text-white cursor-pointer">
              Owner Portal
            </button>
          </div>
        </div>
      </div>

      <div className="border-t border-[#322721]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9C9083]">
          <p>© {new Date().getFullYear()} Turbat Harvest. Sourced in District Kech, Balochistan.</p>
          <p>Cash on Delivery · Bank Transfer · Mobile Wallet · Nationwide Pakistan Shipping</p>
        </div>
      </div>
    </footer>
  );
}
