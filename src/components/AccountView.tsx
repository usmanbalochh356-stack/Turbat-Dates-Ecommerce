import { LogOut, MapPin, Package, Plus, Search, Trash2, User as UserIcon } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type { Order, OrderStatus, PublicUser, SavedAddress } from '../types.ts';
import { PAKISTAN_PROVINCES, formatPKR } from '../utils/pricing.ts';

interface AccountViewProps {
  initialTab: 'account' | 'track';
  initialTrackQuery?: { orderId: string; phone: string } | null;
  user: PublicUser | null;
  onAuthSuccess: (user: PublicUser) => void;
  onLogout: () => void;
  onUserUpdated: (user: PublicUser) => void;
}

const ORDER_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
];

export function AccountView({
  initialTab,
  initialTrackQuery,
  user,
  onAuthSuccess,
  onLogout,
  onUserUpdated,
}: AccountViewProps) {
  const [activeTab, setActiveTab] = useState<'account' | 'track'>(initialTab);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login / Register state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Turbat');
  const [province, setProvince] = useState('Balochistan');
  const [address, setAddress] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Account data state
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [profileName, setProfileName] = useState(user?.fullName || '');
  const [profilePhone, setProfilePhone] = useState(user?.phone || '');
  const [profileProvince, setProfileProvince] = useState(user?.province || 'Balochistan');
  const [profileCity, setProfileCity] = useState(user?.city || 'Turbat');
  const [profileAddress, setProfileAddress] = useState(user?.address || '');
  const [profilePostal, setProfilePostal] = useState(user?.postalCode || '');
  const [profileMsg, setProfileMsg] = useState('');

  // New saved address form
  const [newLabel, setNewLabel] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newProvince, setNewProvince] = useState('Balochistan');
  const [newAddr, setNewAddr] = useState('');
  const [newPostal, setNewPostal] = useState('');

  // Order tracking state
  const [trackOrderId, setTrackOrderId] = useState(initialTrackQuery?.orderId || 'ORD-1001');
  const [trackPhone, setTrackPhone] = useState(initialTrackQuery?.phone || '9876');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackError, setTrackError] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialTrackQuery) {
      setTrackOrderId(initialTrackQuery.orderId);
      setTrackPhone(initialTrackQuery.phone);
      setActiveTab('track');
      void performTrack(initialTrackQuery.orderId, initialTrackQuery.phone);
    }
  }, [initialTrackQuery]);

  useEffect(() => {
    if (user) {
      setProfileName(user.fullName);
      setProfilePhone(user.phone);
      setProfileProvince(user.province);
      setProfileCity(user.city);
      setProfileAddress(user.address);
      setProfilePostal(user.postalCode);
      setOrdersLoading(true);
      fetch('/api/account/orders')
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.orders)) setOrders(d.orders);
        })
        .catch(() => {})
        .finally(() => setOrdersLoading(false));
    } else {
      setOrders([]);
    }
  }, [user]);

  const performTrack = async (id: string, ph: string) => {
    setTrackError('');
    setTrackingLoading(true);
    try {
      const res = await fetch(
        `/api/orders/track?orderId=${encodeURIComponent(id)}&phone=${encodeURIComponent(ph)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackedOrder(null);
        setTrackError(data.error || 'Could not locate order.');
      } else {
        setTrackedOrder(data.order);
      }
    } catch {
      setTrackError('Network error while checking order status.');
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleTrackSubmit = (e: FormEvent) => {
    e.preventDefault();
    void performTrack(trackOrderId, trackPhone);
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email, password }
          : { fullName, email, phone, password, province, city, address };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Authentication failed.');
      } else {
        onAuthSuccess(data.user);
      }
    } catch {
      setAuthError('Network error while authenticating.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: demoPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Sign in failed.');
      } else {
        onAuthSuccess(data.user);
      }
    } catch {
      setAuthError('Network error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: profileName,
          phone: profilePhone,
          province: profileProvince,
          city: profileCity,
          address: profileAddress,
          postalCode: profilePostal,
        }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        onUserUpdated(data.user);
        setProfileMsg('Profile updated.');
      }
    } catch {
      setProfileMsg('Could not update profile.');
    }
  };

  const handleAddSavedAddress = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newLabel || !newCity || !newAddr) return;
    const nextList: SavedAddress[] = [
      ...user.savedAddresses,
      {
        id: `addr-${Date.now()}`,
        label: newLabel,
        province: newProvince,
        city: newCity,
        address: newAddr,
        postalCode: newPostal,
      },
    ];
    const res = await fetch('/api/account/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ savedAddresses: nextList }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      onUserUpdated(data.user);
      setNewLabel('');
      setNewCity('');
      setNewAddr('');
      setNewPostal('');
    }
  };

  const handleDeleteSavedAddress = async (id: string) => {
    if (!user) return;
    const nextList = user.savedAddresses.filter((a) => a.id !== id);
    const res = await fetch('/api/account/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ savedAddresses: nextList }),
    });
    const data = await res.json();
    if (res.ok && data.user) onUserUpdated(data.user);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5DFD5] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#1C1512]">
            {activeTab === 'track' ? 'Track Your Order' : 'Customer Account'}
          </h1>
          <p className="text-xs text-[#665B52] mt-1">
            {activeTab === 'track'
              ? 'Check live packing and courier dispatch status across Pakistan.'
              : 'Manage your profile, delivery addresses, and order history.'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#F3F0EB] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('account')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
              activeTab === 'account' ? 'bg-white text-[#1C1512] shadow-xs' : 'text-[#5C4D42]'
            }`}
          >
            Account & Orders
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('track')}
            className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
              activeTab === 'track' ? 'bg-white text-[#1C1512] shadow-xs' : 'text-[#5C4D42]'
            }`}
          >
            Order Tracker
          </button>
        </div>
      </div>

      {activeTab === 'track' ? (
        <div className="max-w-3xl space-y-6">
          <form
            onSubmit={handleTrackSubmit}
            className="bg-white border border-[#E5DFD5] rounded-xl p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
          >
            <div className="sm:col-span-5">
              <label htmlFor="trk-id" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                Order Reference
              </label>
              <input
                id="trk-id"
                type="text"
                required
                value={trackOrderId}
                onChange={(e) => setTrackOrderId(e.target.value)}
                placeholder="ORD-1001"
                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="trk-phone" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                Mobile (Last 4+ Digits)
              </label>
              <input
                id="trk-phone"
                type="text"
                required
                value={trackPhone}
                onChange={(e) => setTrackPhone(e.target.value)}
                placeholder="9876"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
              />
            </div>

            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={trackingLoading}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Track</span>
              </button>
            </div>
          </form>

          {trackError && (
            <p className="text-xs text-[#9F2D20] bg-[#9F2D20]/10 px-4 py-3 rounded-lg">
              {trackError}
            </p>
          )}

          {trackedOrder && (
            <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAE1] pb-4">
                <div>
                  <p className="text-xs text-[#665B52]">Order {trackedOrder.id}</p>
                  <h2 className="font-display text-2xl font-semibold text-[#1C1512]">
                    Status: {trackedOrder.orderStatus}
                  </h2>
                </div>
                <div className="text-right text-xs text-[#5C4D42]">
                  <p className="font-mono font-semibold text-sm text-[#1C1512] tabular-nums">
                    {formatPKR(trackedOrder.totalAmount)}
                  </p>
                  <p>{trackedOrder.paymentMethod} · {trackedOrder.paymentStatus}</p>
                </div>
              </div>

              {trackedOrder.orderStatus === 'Cancelled' ? (
                <p className="text-sm text-[#9F2D20] bg-[#9F2D20]/10 p-4 rounded-lg">
                  This order was cancelled. Contact {trackedOrder.city} dispatch support if you need assistance.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                  {ORDER_STEPS.map((step, idx) => {
                    const currentIdx = ORDER_STEPS.indexOf(trackedOrder.orderStatus);
                    const reached = idx <= currentIdx;
                    return (
                      <div
                        key={step}
                        className={`p-3 rounded-lg border text-center ${
                          reached
                            ? 'border-[#1E5631] bg-[#1E5631]/10 text-[#1E5631] font-semibold'
                            : 'border-[#E5DFD5] bg-[#FAF9F6] text-[#8E8276]'
                        }`}
                      >
                        <div className="text-xs tabular-nums">{step}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm pt-2">
                <div>
                  <h3 className="text-xs font-semibold text-[#665B52] mb-1.5">Destination</h3>
                  <p className="font-medium text-[#1C1512]">{trackedOrder.customerName}</p>
                  <p className="text-[#5C4D42]">{trackedOrder.address}</p>
                  <p className="text-[#5C4D42]">
                    {trackedOrder.city}, {trackedOrder.province} {trackedOrder.postalCode}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-[#665B52] mb-1.5">Items</h3>
                  <ul className="space-y-1 text-[#4A3E35]">
                    {trackedOrder.items.map((it, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span>
                          {it.productName} ({it.weight}) × {it.quantity}
                        </span>
                        <span className="font-mono tabular-nums">{formatPKR(it.subtotal)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : !user ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 bg-white border border-[#E5DFD5] rounded-xl p-6 sm:p-8 space-y-6">
            <div className="inline-flex items-center p-1 bg-[#F3F0EB] rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError('');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                  authMode === 'login' ? 'bg-white text-[#1C1512] shadow-xs' : 'text-[#5C4D42]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError('');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md cursor-pointer ${
                  authMode === 'register' ? 'bg-white text-[#1C1512] shadow-xs' : 'text-[#5C4D42]'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'register' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-name" className="block text-xs font-medium text-[#4A3E35] mb-1">
                        Full Name *
                      </label>
                      <input
                        id="reg-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-phone" className="block text-xs font-medium text-[#4A3E35] mb-1">
                        Mobile Number *
                      </label>
                      <input
                        id="reg-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="03XX-XXXXXXX"
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-prov" className="block text-xs font-medium text-[#4A3E35] mb-1">
                        Province
                      </label>
                      <select
                        id="reg-prov"
                        value={province}
                        onChange={(e) => setProvince(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                      >
                        {PAKISTAN_PROVINCES.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="reg-city" className="block text-xs font-medium text-[#4A3E35] mb-1">
                        City
                      </label>
                      <input
                        id="reg-city"
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="reg-addr" className="block text-xs font-medium text-[#4A3E35] mb-1">
                      Default Delivery Address
                    </label>
                    <input
                      id="reg-addr"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#4A3E35] mb-1">
                  Email Address *
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.pk"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              <div>
                <label htmlFor="auth-pass" className="block text-xs font-medium text-[#4A3E35] mb-1">
                  Password *
                </label>
                <input
                  id="auth-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              {authError && (
                <p className="text-xs text-[#9F2D20] bg-[#9F2D20]/10 px-3 py-2 rounded-lg">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                  ? 'Sign In'
                  : 'Create Customer Account'}
              </button>
            </form>
          </div>

          {/* Demo Quick Access Card */}
          <div className="lg:col-span-6 bg-[#F3F0EB] border border-[#E5DFD5] rounded-xl p-6 sm:p-8 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#1C1512]">
              Quick Demo Access
            </h2>
            <p className="text-sm text-[#5C4D42] leading-relaxed">
              Sign in instantly with a sample customer profile to inspect saved addresses, order history, and verified product reviews, or sign in as the Turbat Harvest store owner.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={authLoading}
                onClick={() => handleQuickDemoLogin('ayesha.khan@example.pk', 'Customer123!')}
                className="p-4 bg-white border border-[#D8CFC2] hover:border-[#1E5631] rounded-lg text-left cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#1E5631]">Customer Demo</p>
                <p className="text-sm font-semibold text-[#1C1512] mt-0.5">Ayesha Khan</p>
                <p className="text-xs text-[#665B52] mt-1">Karachi · 2 Past Orders</p>
              </button>
              <button
                type="button"
                disabled={authLoading}
                onClick={() => handleQuickDemoLogin('admin@turbatharvest.pk', 'TurbatAdmin2026!')}
                className="p-4 bg-white border border-[#D8CFC2] hover:border-[#1E5631] rounded-lg text-left cursor-pointer"
              >
                <p className="text-xs font-semibold text-[#1E5631]">Owner / Admin Demo</p>
                <p className="text-sm font-semibold text-[#1C1512] mt-0.5">Usman Baloch</p>
                <p className="text-xs text-[#665B52] mt-1">Turbat · Full Admin Access</p>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#1E5631]/10 text-[#1E5631] flex items-center justify-center">
                <UserIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1512]">{user.fullName}</h2>
                <p className="text-xs text-[#665B52]">
                  {user.email} · {user.phone} · {user.role === 'admin' ? 'Store Owner' : 'Customer'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#1C1512] bg-[#FAF9F6] border border-[#D8CFC2] hover:bg-[#F3F0EB] rounded-lg cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Profile & Saved Addresses */}
            <div className="lg:col-span-5 space-y-6">
              <form onSubmit={handleSaveProfile} className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#1C1512]">
                  Profile & Default Address
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">Province</label>
                    <select
                      value={profileProvince}
                      onChange={(e) => setProfileProvince(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    >
                      {PAKISTAN_PROVINCES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#4A3E35] mb-1">City</label>
                    <input
                      type="text"
                      value={profileCity}
                      onChange={(e) => setProfileCity(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Street Address</label>
                  <input
                    type="text"
                    value={profileAddress}
                    onChange={(e) => setProfileAddress(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A3E35] mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={profilePostal}
                    onChange={(e) => setProfilePostal(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                </div>
                {profileMsg && <p className="text-xs text-[#1E5631]">{profileMsg}</p>}
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
                >
                  Save Profile
                </button>
              </form>

              <div className="bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#1C1512]">
                  Saved Delivery Addresses
                </h3>
                {user.savedAddresses.length === 0 ? (
                  <p className="text-xs text-[#665B52]">No saved addresses yet.</p>
                ) : (
                  <ul className="space-y-2.5">
                    {user.savedAddresses.map((addr) => (
                      <li
                        key={addr.id}
                        className="p-3 bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg flex items-start justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#1C1512] flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#1E5631]" />
                            {addr.label}
                          </p>
                          <p className="text-[#5C4D42] mt-0.5">
                            {addr.address}, {addr.city}, {addr.province}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteSavedAddress(addr.id)}
                          aria-label="Remove address"
                          className="text-[#8E8276] hover:text-[#9F2D20] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form onSubmit={handleAddSavedAddress} className="pt-3 border-t border-[#EFEAE1] space-y-2.5">
                  <p className="text-xs font-semibold text-[#1C1512]">Add New Address</p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Label (e.g. Office)"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={newProvince}
                      onChange={(e) => setNewProvince(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    >
                      {PAKISTAN_PROVINCES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Postal Code"
                      value={newPostal}
                      onChange={(e) => setNewPostal(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Street Address"
                    value={newAddr}
                    onChange={(e) => setNewAddr(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1C1512] bg-[#F3F0EB] hover:bg-[#E8E2D7] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Address</span>
                  </button>
                </form>
              </div>
            </div>

            {/* Order History */}
            <div className="lg:col-span-7 bg-white border border-[#E5DFD5] rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-[#1C1512]">
                  Order History
                </h3>
                <span className="text-xs text-[#665B52] tabular-nums">
                  {orders.length} orders
                </span>
              </div>

              {ordersLoading ? (
                <p className="text-sm text-[#665B52]">Loading your orders...</p>
              ) : orders.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Package className="w-8 h-8 text-[#9C9083] mx-auto" />
                  <p className="text-sm text-[#5C4D42]">You have not placed any orders yet.</p>
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE1]">
                  {orders.map((ord) => (
                    <div key={ord.id} className="py-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="font-mono text-sm font-semibold text-[#1C1512]">
                            {ord.id}
                          </span>
                          <span className="mx-2 text-[#9C9083]" aria-hidden="true">·</span>
                          <span className="text-xs text-[#665B52] tabular-nums">
                            {new Date(ord.createdAt).toLocaleDateString('en-PK')}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-[#1E5631]">
                            {ord.orderStatus}
                          </span>
                          <span className="font-mono text-sm font-semibold text-[#1C1512] tabular-nums">
                            {formatPKR(ord.totalAmount)}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-[#5C4D42]">
                        {ord.items.map((i) => `${i.productName} (${i.weight} × ${i.quantity})`).join(', ')}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setTrackOrderId(ord.id);
                          setTrackPhone(ord.customerPhone);
                          setActiveTab('track');
                          void performTrack(ord.id, ord.customerPhone);
                        }}
                        className="text-xs font-semibold text-[#1E5631] hover:underline cursor-pointer"
                      >
                        View Live Status Tracker
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
