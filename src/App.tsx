import { useCallback, useEffect, useState } from 'react';
import { AboutView } from './components/AboutView.tsx';
import { AccountView } from './components/AccountView.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { CheckoutView } from './components/CheckoutView.tsx';
import { ContactView } from './components/ContactView.tsx';
import { Footer } from './components/Footer.tsx';
import { Header, type PageRoute } from './components/Header.tsx';
import { HomeView } from './components/HomeView.tsx';
import { ProductDetailView } from './components/ProductDetailView.tsx';
import { ShopView } from './components/ShopView.tsx';
import type {
  CartItem,
  Category,
  Product,
  PromoCode,
  PublicUser,
  Review,
  SiteContent,
  WeightOption,
} from './types.ts';

interface StorefrontData {
  categories: Category[];
  products: Product[];
  reviews: Review[];
  promoCodes: PromoCode[];
  siteContent: SiteContent;
}

const CART_STORAGE_KEY = 'th_cart_v1';

export default function App() {
  const [route, setRoute] = useState<PageRoute>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [trackPrefill, setTrackPrefill] = useState<{ orderId: string; phone: string } | null>(null);

  const [storefront, setStorefront] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [user, setUser] = useState<PublicUser | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const loadStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Failed to load storefront');
      const data = (await res.json()) as StorefrontData;
      setStorefront(data);
      setLoadError('');
    } catch {
      setLoadError('Unable to load Turbat Harvest catalog. Please refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStorefront();
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        if (d.user) setUser(d.user);
      })
      .catch(() => {});
  }, [loadStorefront]);

  const navigate = (nextRoute: PageRoute) => {
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewProduct = (productId: string) => {
    setSelectedProductId(productId);
    navigate('product');
  };

  const handleAddToCart = (product: Product, weight: WeightOption, quantity: number) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.weight === weight);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + quantity };
        return copy;
      }
      return [...prev, { productId: product.id, weight, quantity }];
    });
  };

  const handleUpdateQty = (productId: string, weight: WeightOption, quantity: number) => {
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.weight === weight
          ? { ...item, quantity: Math.max(1, quantity) }
          : item
      )
    );
  };

  const handleRemoveItem = (productId: string, weight: WeightOption) => {
    setCart((prev) =>
      prev.filter((item) => !(item.productId === productId && item.weight === weight))
    );
  };

  const handleClearCart = () => setCart([]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  const handleTrackOrder = (orderId: string, phone: string) => {
    setTrackPrefill({ orderId, phone });
    navigate('track');
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (loading && !storefront) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-2xl font-semibold text-[#1C1512]">Turbat Harvest</p>
          <p className="text-sm text-[#665B52]">Loading fresh Balochistan harvest...</p>
        </div>
      </div>
    );
  }

  if (loadError || !storefront) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="bg-white border border-[#E5DFD5] rounded-xl p-8 max-w-md text-center space-y-4">
          <h1 className="font-display text-2xl font-semibold text-[#1C1512]">
            Connection Interrupted
          </h1>
          <p className="text-sm text-[#5C4D42]">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadStorefront()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1E5631] rounded-lg cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const featuredProducts = storefront.products.filter((p) => p.featured);
  const selectedProduct =
    storefront.products.find((p) => p.id === selectedProductId) || storefront.products[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#1C1512]">
      <Header
        currentRoute={route}
        onNavigate={navigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        promoBannerText={storefront.siteContent.promoBannerText}
        promoBannerActive={storefront.siteContent.promoBannerActive}
        user={user}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomeView
            siteContent={storefront.siteContent}
            featuredProducts={featuredProducts.length > 0 ? featuredProducts : storefront.products}
            reviews={storefront.reviews}
            onNavigate={navigate}
            onViewProduct={handleViewProduct}
            onAddToCart={handleAddToCart}
          />
        )}

        {route === 'shop' && (
          <ShopView
            categories={storefront.categories}
            products={storefront.products}
            onViewProduct={handleViewProduct}
            onAddToCart={handleAddToCart}
          />
        )}

        {route === 'product' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            reviews={storefront.reviews.filter((r) => r.productId === selectedProduct.id)}
            user={user}
            onBackToShop={() => navigate('shop')}
            onAddToCart={handleAddToCart}
            onReviewAdded={(rev) =>
              setStorefront((prev) =>
                prev ? { ...prev, reviews: [rev, ...prev.reviews] } : prev
              )
            }
            onGoToAccount={() => navigate('account')}
          />
        )}

        {route === 'about' && (
          <AboutView siteContent={storefront.siteContent} onNavigate={navigate} />
        )}

        {route === 'contact' && <ContactView siteContent={storefront.siteContent} />}

        {(route === 'cart' || route === 'checkout') && (
          <CheckoutView
            mode={route}
            cart={cart}
            products={storefront.products}
            promoCodes={storefront.promoCodes}
            user={user}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onClearCart={handleClearCart}
            onSwitchMode={(m) => navigate(m)}
            onBackToShop={() => navigate('shop')}
            onOrderCreated={() => {
              void loadStorefront();
            }}
            onTrackOrder={handleTrackOrder}
          />
        )}

        {(route === 'account' || route === 'track') && (
          <AccountView
            initialTab={route === 'track' ? 'track' : 'account'}
            initialTrackQuery={trackPrefill}
            user={user}
            onAuthSuccess={(u) => setUser(u)}
            onLogout={() => void handleLogout()}
            onUserUpdated={(u) => setUser(u)}
          />
        )}

        {route === 'admin' && (
          <AdminDashboard
            user={user}
            onAdminLogin={(u) => setUser(u)}
            onStoreUpdated={() => void loadStorefront()}
          />
        )}
      </main>

      <Footer siteContent={storefront.siteContent} onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={storefront.products}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onProceedToCart={() => navigate('cart')}
        onProceedToCheckout={() => navigate('checkout')}
      />
    </div>
  );
}
