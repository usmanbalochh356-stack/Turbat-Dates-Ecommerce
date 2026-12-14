import {
  BarChart3,
  Download,
  FileText,
  Layers,
  LayoutDashboard,
  MessageSquare,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  Category,
  ContactInquiry,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  PromoCode,
  PublicUser,
  SiteContent,
  WeightOption,
} from '../types.ts';
import { formatPKR } from '../utils/pricing.ts';

interface AdminDashboardProps {
  user: PublicUser | null;
  onAdminLogin: (user: PublicUser) => void;
  onStoreUpdated: () => void;
}

interface AdminData {
  metrics: {
    totalOrders: number;
    totalProducts: number;
    totalCustomers: number;
    totalSales: number;
    pendingOrders: number;
    completedOrders: number;
    dailySales: number;
    weeklySales: number;
    monthlySales: number;
  };
  bestSellers: {
    productId: string;
    name: string;
    kgSold: number;
    revenue: number;
    orders: number;
  }[];
  orders: Order[];
  products: Product[];
  categories: Category[];
  customers: PublicUser[];
  promoCodes: PromoCode[];
  siteContent: SiteContent;
  inquiries: ContactInquiry[];
}

type AdminSection =
  | 'overview'
  | 'products'
  | 'orders'
  | 'customers'
  | 'reports'
  | 'content';

const IMAGE_PRESETS = [
  { label: 'Begum Jangi Bowl', url: '/src/assets/images/product_begum_jangi_1797262665256.jpg' },
  { label: 'Muzawati Dark', url: '/src/assets/images/product_muzawati_dates_1797262667129.jpg' },
  { label: 'Aseel & Rabai Basket', url: '/src/assets/images/product_rabai_aseel_1797262667248.jpg' },
  { label: 'Walnut Gift Box', url: '/src/assets/images/product_gift_box_1797262667542.jpg' },
  { label: 'Kech Oasis Harvest', url: '/src/assets/images/story_kech_oasis_1797262666849.jpg' },
];

export function AdminDashboard({
  user,
  onAdminLogin,
  onStoreUpdated,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Admin Login Form
  const [loginEmail, setLoginEmail] = useState('admin@turbatharvest.pk');
  const [loginPass, setLoginPass] = useState('TurbatAdmin2026!');
  const [loginErr, setLoginErr] = useState('');

  // Product Form state (Add or Edit)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showProductForm, setShowProductForm] = useState(false);
  const [pName, setPName] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pVariety, setPVariety] = useState('');
  const [pOrigin, setPOrigin] = useState('Turbat, District Kech, Balochistan');
  const [pDesc, setPDesc] = useState('');
  const [pPrice, setPPrice] = useState('1400');
  const [pStock, setPStock] = useState('100');
  const [pImage, setPImage] = useState(IMAGE_PRESETS[0].url);
  const [pFeatured, setPFeatured] = useState(true);

  // Category add state
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Order filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');

  // Content CMS state
  const [cms, setCms] = useState<SiteContent | null>(null);
  const [cmsSavedMsg, setCmsSavedMsg] = useState('');

  // Promo add state
  const [promoCode, setPromoCode] = useState('');
  const [promoPct, setPromoPct] = useState('10');
  const [promoMin, setPromoMin] = useState('2500');

  const fetchAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/overview');
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Could not load admin dashboard.');
      } else {
        setData(json);
        setCms(json.siteContent);
        if (!pCatId && json.categories.length > 0) {
          setPCatId(json.categories[0].id);
        }
      }
    } catch {
      setError('Network error loading admin dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      void fetchAdminData();
    }
  }, [user]);

  const handleAdminSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPass }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginErr(json.error || 'Invalid credentials.');
      } else if (json.user.role !== 'admin') {
        setLoginErr('This account does not have store admin privileges.');
      } else {
        onAdminLogin(json.user);
      }
    } catch {
      setLoginErr('Network error during sign in.');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#E5DFD5] rounded-xl p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#665B52]">Turbat Harvest Owner Portal</p>
            <h1 className="font-display text-2xl font-semibold text-[#1C1512] mt-1">
              Admin Dashboard Sign In
            </h1>
            <p className="text-xs text-[#5C4D42] mt-2">
              Protected portal for managing inventory, PKR pricing, customer orders, sales reports, and storefront content.
            </p>
          </div>

          <form onSubmit={handleAdminSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#4A3E35] mb-1">Owner Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A3E35] mb-1">Password</label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
              />
            </div>
            {loginErr && (
              <p className="text-xs text-[#9F2D20] bg-[#9F2D20]/10 px-3 py-2 rounded-lg">
                {loginErr}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-3 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
            >
              Open Admin Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-[#5C4D42]">
        Loading Turbat Harvest store operations...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-sm text-[#9F2D20]">
        {error || 'Unable to load dashboard.'}
      </div>
    );
  }

  const openNewProductForm = () => {
    setEditingProductId(null);
    setPName('');
    setPCatId(data.categories[0]?.id || '');
    setPVariety('');
    setPOrigin('Turbat, District Kech, Balochistan');
    setPDesc('');
    setPPrice('1400');
    setPStock('100');
    setPImage(IMAGE_PRESETS[0].url);
    setPFeatured(true);
    setShowProductForm(true);
  };

  const openEditProductForm = (p: Product) => {
    setEditingProductId(p.id);
    setPName(p.name);
    setPCatId(p.categoryId);
    setPVariety(p.variety);
    setPOrigin(p.origin);
    setPDesc(p.description);
    setPPrice(String(p.pricePerKg));
    setPStock(String(p.stockKg));
    setPImage(p.imageUrl);
    setPFeatured(p.featured);
    setShowProductForm(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: pName,
      categoryId: pCatId,
      variety: pVariety,
      origin: pOrigin,
      description: pDesc,
      pricePerKg: Number(pPrice),
      stockKg: Number(pStock),
      imageUrl: pImage,
      featured: pFeatured,
      weights: ['500g', '1kg', '2kg', '5kg'] as WeightOption[],
    };
    const url = editingProductId
      ? `/api/admin/products/${editingProductId}`
      : '/api/admin/products';
    const method = editingProductId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setShowProductForm(false);
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleDeleteProduct = async (id: string) => {
    const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleQuickStockDelta = async (p: Product, delta: number) => {
    const nextStock = Math.max(0, p.stockKg + delta);
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stockKg: nextStock }),
    });
    if (res.ok) {
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newCatName, description: newCatDesc }),
    });
    if (res.ok) {
      setNewCatName('');
      setNewCatDesc('');
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleDeleteCategory = async (id: string) => {
    const res = await fetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    updates: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleSaveCms = async (e: FormEvent) => {
    e.preventDefault();
    if (!cms) return;
    setCmsSavedMsg('');
    const res = await fetch('/api/admin/content', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cms),
    });
    if (res.ok) {
      setCmsSavedMsg('Website content saved and published.');
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleAddPromo = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/promos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: promoCode,
        discountPercent: Number(promoPct),
        minSubtotal: Number(promoMin),
      }),
    });
    if (res.ok) {
      setPromoCode('');
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleTogglePromo = async (code: string) => {
    const res = await fetch(`/api/admin/promos/${encodeURIComponent(code)}/toggle`, {
      method: 'PUT',
    });
    if (res.ok) {
      await fetchAdminData();
      onStoreUpdated();
    }
  };

  const handleToggleInquiry = async (id: string, current: 'New' | 'Responded') => {
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: current === 'New' ? 'Responded' : 'New' }),
    });
    if (res.ok) await fetchAdminData();
  };

  const handleDownloadCsv = () => {
    const header = ['Order ID', 'Date', 'Customer', 'City', 'Payment Method', 'Payment Status', 'Order Status', 'Total PKR'];
    const rows = data.orders.map((o) => [
      o.id,
      o.createdAt.slice(0, 10),
      `"${o.customerName.replace(/"/g, '""')}"`,
      `"${o.city}"`,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.totalAmount,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `turbat-harvest-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrders =
    orderStatusFilter === 'ALL'
      ? data.orders
      : data.orders.filter((o) => o.orderStatus === orderStatusFilter);

  const navButtons: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'products', label: 'Products & Stock', icon: Package },
    { id: 'orders', label: 'Orders', icon: ShoppingCart },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'reports', label: 'Sales Reports', icon: BarChart3 },
    { id: 'content', label: 'Website & Promos', icon: FileText },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Sidebar */}
      <aside className="lg:col-span-3 bg-white border border-[#E5DFD5] rounded-xl p-4 space-y-1">
        <div className="px-3 py-2 mb-2 border-b border-[#EFEAE1]">
          <p className="text-xs font-semibold text-[#1E5631]">Store Owner Portal</p>
          <p className="text-sm font-semibold text-[#1C1512] truncate">{user.fullName}</p>
        </div>
        {navButtons.map((btn) => {
          const Icon = btn.icon;
          const active = section === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSection(btn.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#1E5631] text-white'
                  : 'text-[#4A3E35] hover:bg-[#F3F0EB]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{btn.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 space-y-8 min-w-0">
        {section === 'overview' && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1C1512]">
                Business Overview
              </h1>
              <p className="text-xs text-[#665B52] mt-1">
                Live operational metrics across Turbat inventory, nationwide orders, and revenue.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {[
                { label: 'Total Sales', value: formatPKR(data.metrics.totalSales) },
                { label: 'Total Orders', value: String(data.metrics.totalOrders) },
                { label: 'Pending / Active', value: String(data.metrics.pendingOrders) },
                { label: 'Delivered Orders', value: String(data.metrics.completedOrders) },
                { label: 'Active Products', value: String(data.metrics.totalProducts) },
                { label: 'Registered Customers', value: String(data.metrics.totalCustomers) },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-[#E5DFD5] rounded-xl p-5">
                  <p className="text-xs text-[#665B52]">{kpi.label}</p>
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-[#1C1512] tabular-nums mt-1.5">
                    {kpi.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                  Best-Selling Varieties
                </h2>
                <div className="space-y-3">
                  {data.bestSellers.slice(0, 5).map((item) => (
                    <div key={item.productId} className="flex items-center justify-between text-xs border-b border-[#EFEAE1] pb-2.5 last:border-0">
                      <div>
                        <p className="font-semibold text-[#1C1512]">{item.name}</p>
                        <p className="text-[#665B52] tabular-nums">{item.kgSold} kg sold</p>
                      </div>
                      <span className="font-mono font-semibold text-[#1C1512] tabular-nums">
                        {formatPKR(item.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                    Recent Customer Inquiries
                  </h2>
                  <MessageSquare className="w-4 h-4 text-[#665B52]" />
                </div>
                <div className="space-y-3">
                  {data.inquiries.slice(0, 4).map((inq) => (
                    <div key={inq.id} className="text-xs border-b border-[#EFEAE1] pb-2.5 last:border-0 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#1C1512]">
                          {inq.name} · {inq.inquiryType}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleInquiry(inq.id, inq.status)}
                          className={`font-semibold cursor-pointer ${
                            inq.status === 'Responded' ? 'text-[#1E5631]' : 'text-[#B5822C]'
                          }`}
                        >
                          {inq.status}
                        </button>
                      </div>
                      <p className="text-[#5C4D42] line-clamp-2">{inq.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {section === 'products' && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#1C1512]">
                  Products & Inventory
                </h1>
                <p className="text-xs text-[#665B52] mt-0.5">
                  Add varieties, adjust PKR/kg pricing, and update available harvest stock.
                </p>
              </div>
              <button
                type="button"
                onClick={openNewProductForm}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Product</span>
              </button>
            </div>

            {showProductForm && (
              <form
                onSubmit={handleSaveProduct}
                className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                    {editingProductId ? 'Edit Date Product' : 'New Date Product'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowProductForm(false)}
                    className="text-xs text-[#665B52] hover:text-[#1C1512] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Category *</label>
                    <select
                      value={pCatId}
                      onChange={(e) => setPCatId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    >
                      {data.categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Variety</label>
                    <input
                      type="text"
                      value={pVariety}
                      onChange={(e) => setPVariety(e.target.value)}
                      placeholder="Begum Jangi"
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Price / kg (PKR) *</label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={pPrice}
                      onChange={(e) => setPPrice(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Stock (kg) *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={pStock}
                      onChange={(e) => setPStock(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Origin</label>
                    <input
                      type="text"
                      value={pOrigin}
                      onChange={(e) => setPOrigin(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Product Image</label>
                    <select
                      value={pImage}
                      onChange={(e) => setPImage(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    >
                      {IMAGE_PRESETS.map((img) => (
                        <option key={img.url} value={img.url}>{img.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Description</label>
                  <textarea
                    rows={2}
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1512]">
                    <input
                      type="checkbox"
                      checked={pFeatured}
                      onChange={(e) => setPFeatured(e.target.checked)}
                    />
                    <span>Feature on Homepage</span>
                  </label>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
                  >
                    {editingProductId ? 'Save Changes' : 'Create Product'}
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-[#E5DFD5] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD5] text-[#665B52]">
                    <th className="py-3 px-4 font-semibold">Product</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold text-right">Price/kg</th>
                    <th className="py-3 px-4 font-semibold text-right">Stock (kg)</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1]">
                  {data.products.map((p) => (
                    <tr key={p.id} className="hover:bg-[#FAF9F6]">
                      <td className="py-3 px-4 font-semibold text-[#1C1512]">{p.name}</td>
                      <td className="py-3 px-4 text-[#5C4D42]">{p.categoryName}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{formatPKR(p.pricePerKg)}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuickStockDelta(p, -10)}
                            className="px-1.5 py-0.5 bg-[#F3F0EB] rounded hover:bg-[#E5DFD5] cursor-pointer"
                          >
                            -10
                          </button>
                          <span className={p.stockKg <= 15 ? 'text-[#9F2D20] font-semibold' : ''}>
                            {p.stockKg}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQuickStockDelta(p, 10)}
                            className="px-1.5 py-0.5 bg-[#F3F0EB] rounded hover:bg-[#E5DFD5] cursor-pointer"
                          >
                            +10
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditProductForm(p)}
                          className="font-semibold text-[#1E5631] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id)}
                          className="font-semibold text-[#9F2D20] hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Category Manager */}
            <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#1E5631]" />
                <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                  Product Categories ({data.categories.length})
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.categories.map((c) => (
                  <div key={c.id} className="p-3 bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1C1512] truncate">{c.name}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c.id)}
                      aria-label={`Delete ${c.name}`}
                      className="text-[#8E8276] hover:text-[#9F2D20] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category name"
                  className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg flex-1"
                />
                <input
                  type="text"
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Short description"
                  className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg flex-1"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Add Category
                </button>
              </form>
            </div>
          </div>
        )}

        {section === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#1C1512]">
                  Order Management
                </h1>
                <p className="text-xs text-[#665B52] mt-0.5">
                  Confirm availability, update dispatch status, and verify payments.
                </p>
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="px-3 py-2 text-xs bg-white border border-[#D8CFC2] rounded-lg"
              >
                <option value="ALL">All Statuses ({data.orders.length})</option>
                {(['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="space-y-4">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="bg-white border border-[#E5DFD5] rounded-xl p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EFEAE1] pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-semibold text-[#1C1512]">{ord.id}</span>
                        <span className="text-xs text-[#665B52] tabular-nums">
                          · {new Date(ord.createdAt).toLocaleString('en-PK')}
                        </span>
                      </div>
                      <p className="text-xs text-[#4A3E35] mt-1">
                        <span className="font-semibold">{ord.customerName}</span> · {ord.customerPhone} · {ord.city}, {ord.province}
                      </p>
                      <p className="text-xs text-[#665B52]">{ord.address}</p>
                    </div>

                    <div className="text-right">
                      <p className="font-mono text-base font-semibold text-[#1C1512] tabular-nums">
                        {formatPKR(ord.totalAmount)}
                      </p>
                      <p className="text-xs text-[#665B52]">
                        {ord.paymentMethod} {ord.transactionRef ? `(${ord.transactionRef})` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-[#4A3E35] space-y-1">
                    {ord.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{it.productName} ({it.weight}) × {it.quantity}</span>
                        <span className="font-mono tabular-nums">{formatPKR(it.subtotal)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFEAE1]">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#665B52]">Order Status:</label>
                      <select
                        value={ord.orderStatus}
                        onChange={(e) =>
                          handleUpdateOrder(ord.id, { orderStatus: e.target.value as OrderStatus })
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-[#FAF9F6] border border-[#D8CFC2] rounded-md"
                      >
                        {(['Pending', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Cancelled'] as OrderStatus[]).map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#665B52]">Payment:</label>
                      <select
                        value={ord.paymentStatus}
                        onChange={(e) =>
                          handleUpdateOrder(ord.id, { paymentStatus: e.target.value as PaymentStatus })
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-[#FAF9F6] border border-[#D8CFC2] rounded-md"
                      >
                        {(['Pending', 'Paid', 'Failed'] as PaymentStatus[]).map((ps) => (
                          <option key={ps} value={ps}>{ps}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'customers' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#1C1512]">
                Customer Directory
              </h1>
              <p className="text-xs text-[#665B52] mt-0.5">
                Registered customer accounts and order summaries.
              </p>
            </div>

            <div className="bg-white border border-[#E5DFD5] rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5DFD5] text-[#665B52]">
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Phone</th>
                    <th className="py-3 px-4 font-semibold">City</th>
                    <th className="py-3 px-4 font-semibold text-right">Orders</th>
                    <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1]">
                  {data.customers.map((c) => {
                    const custOrders = data.orders.filter(
                      (o) =>
                        o.orderStatus !== 'Cancelled' &&
                        (o.userId === c.id || o.customerEmail.toLowerCase() === c.email.toLowerCase())
                    );
                    const totalSpent = custOrders.reduce((s, o) => s + o.totalAmount, 0);
                    return (
                      <tr key={c.id} className="hover:bg-[#FAF9F6]">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#1C1512]">{c.fullName}</p>
                          <p className="text-[#665B52]">{c.email}</p>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">{c.phone}</td>
                        <td className="py-3 px-4">{c.city}, {c.province}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">{custOrders.length}</td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                          {formatPKR(totalSpent)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {section === 'reports' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#1C1512]">
                  Sales & Revenue Reports
                </h1>
                <p className="text-xs text-[#665B52] mt-0.5">
                  Daily, weekly, and monthly revenue performance in PKR.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C1512] bg-white border border-[#D8CFC2] hover:bg-[#F3F0EB] rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Orders CSV</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-[#E5DFD5] rounded-xl p-5">
                <p className="text-xs text-[#665B52]">Last 24 Hours</p>
                <p className="font-mono text-2xl font-semibold text-[#1C1512] tabular-nums mt-1">
                  {formatPKR(data.metrics.dailySales)}
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD5] rounded-xl p-5">
                <p className="text-xs text-[#665B52]">Last 7 Days</p>
                <p className="font-mono text-2xl font-semibold text-[#1C1512] tabular-nums mt-1">
                  {formatPKR(data.metrics.weeklySales)}
                </p>
              </div>
              <div className="bg-white border border-[#E5DFD5] rounded-xl p-5">
                <p className="text-xs text-[#665B52]">Last 30 Days</p>
                <p className="font-mono text-2xl font-semibold text-[#1C1512] tabular-nums mt-1">
                  {formatPKR(data.metrics.monthlySales)}
                </p>
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                Revenue by Date Variety
              </h2>
              <div className="space-y-3">
                {data.bestSellers.map((item) => {
                  const maxRev = data.bestSellers[0]?.revenue || 1;
                  const pct = Math.max(6, Math.round((item.revenue / maxRev) * 100));
                  return (
                    <div key={item.productId} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-[#1C1512]">
                          {item.name} ({item.kgSold} kg)
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {formatPKR(item.revenue)}
                        </span>
                      </div>
                      <div className="h-2 bg-[#F3F0EB] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1E5631] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {section === 'content' && cms && (
          <div className="space-y-8">
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#1C1512]">
                Website Content & Promotions
              </h1>
              <p className="text-xs text-[#665B52] mt-0.5">
                Update homepage banners, About Us narrative, contact info, and discount codes.
              </p>
            </div>

            <form onSubmit={handleSaveCms} className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                Storefront Copy & Contact Details
              </h2>

              <div>
                <label className="block text-xs font-medium text-[#4A3E35] mb-1">Homepage Hero Headline</label>
                <input
                  type="text"
                  value={cms.heroHeadline}
                  onChange={(e) => setCms({ ...cms, heroHeadline: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3E35] mb-1">Hero Supporting Text</label>
                <textarea
                  rows={2}
                  value={cms.heroSubtext}
                  onChange={(e) => setCms({ ...cms, heroSubtext: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Promotional Top Banner</label>
                  <input
                    type="text"
                    value={cms.promoBannerText}
                    onChange={(e) => setCms({ ...cms, promoBannerText: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1512] pt-4">
                  <input
                    type="checkbox"
                    checked={cms.promoBannerActive}
                    onChange={(e) => setCms({ ...cms, promoBannerActive: e.target.checked })}
                  />
                  <span>Show Top Promo Strip</span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A3E35] mb-1">About Us Story</label>
                <textarea
                  rows={3}
                  value={cms.aboutStory}
                  onChange={(e) => setCms({ ...cms, aboutStory: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Phone</label>
                  <input
                    type="text"
                    value={cms.phone}
                    onChange={(e) => setCms({ ...cms, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">WhatsApp</label>
                  <input
                    type="text"
                    value={cms.whatsapp}
                    onChange={(e) => setCms({ ...cms, whatsapp: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Email</label>
                  <input
                    type="email"
                    value={cms.email}
                    onChange={(e) => setCms({ ...cms, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
              </div>

              {cmsSavedMsg && <p className="text-xs text-[#1E5631]">{cmsSavedMsg}</p>}
              <button
                type="submit"
                className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
              >
                Save Website Content
              </button>
            </form>

            {/* Promo Codes */}
            <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                Promotional Discount Codes
              </h2>
              <div className="divide-y divide-[#EFEAE1] text-xs">
                {data.promoCodes.map((p) => (
                  <div key={p.code} className="py-2.5 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono font-semibold text-[#1C1512]">{p.code}</span>
                      <span className="mx-2 text-[#9C9083]" aria-hidden="true">·</span>
                      <span className="text-[#5C4D42]">
                        {p.discountPercent}% off above {formatPKR(p.minSubtotal)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTogglePromo(p.code)}
                      className={`font-semibold cursor-pointer ${
                        p.active ? 'text-[#1E5631]' : 'text-[#8E8276]'
                      }`}
                    >
                      {p.active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddPromo} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. EID20)"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  className="px-3 py-2 text-xs font-mono uppercase bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                />
                <input
                  type="number"
                  required
                  min={1}
                  max={80}
                  placeholder="Discount %"
                  value={promoPct}
                  onChange={(e) => setPromoPct(e.target.value)}
                  className="px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Min PKR"
                  value={promoMin}
                  onChange={(e) => setPromoMin(e.target.value)}
                  className="px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                />
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
                >
                  Save Promo
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
