import { ArrowLeft, CheckCircle2, CreditCard, Minus, Plus, Tag, Trash2, Truck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import type {
  CartItem,
  Order,
  PaymentMethod,
  Product,
  PromoCode,
  PublicUser,
  WeightOption,
} from '../types.ts';
import {
  PAKISTAN_PROVINCES,
  POPULAR_CITIES_BY_PROVINCE,
  WEIGHT_KG_MAP,
  calculateDeliveryFee,
  formatPKR,
  getWeightUnitPrice,
} from '../utils/pricing.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface CheckoutViewProps {
  mode: 'cart' | 'checkout';
  cart: CartItem[];
  products: Product[];
  promoCodes: PromoCode[];
  user: PublicUser | null;
  onUpdateQty: (productId: string, weight: WeightOption, quantity: number) => void;
  onRemoveItem: (productId: string, weight: WeightOption) => void;
  onClearCart: () => void;
  onSwitchMode: (mode: 'cart' | 'checkout') => void;
  onBackToShop: () => void;
  onOrderCreated: (order: Order) => void;
  onTrackOrder: (orderId: string, phone: string) => void;
}

export function CheckoutView({
  mode,
  cart,
  products,
  promoCodes,
  user,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSwitchMode,
  onBackToShop,
  onOrderCreated,
  onTrackOrder,
}: CheckoutViewProps) {
  const [customerName, setCustomerName] = useState(user?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [province, setProvince] = useState(user?.province || 'Balochistan');
  const [city, setCity] = useState(user?.city || 'Turbat');
  const [address, setAddress] = useState(user?.address || '');
  const [postalCode, setPostalCode] = useState(user?.postalCode || '92600');
  const [orderNotes, setOrderNotes] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [transactionRef, setTransactionRef] = useState('');

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoFeedback, setPromoFeedback] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (user && !customerName) {
      setCustomerName(user.fullName);
      setCustomerPhone(user.phone);
      setCustomerEmail(user.email);
      if (user.province) setProvince(user.province);
      if (user.city) setCity(user.city);
      if (user.address) setAddress(user.address);
      if (user.postalCode) setPostalCode(user.postalCode);
    }
  }, [user, customerName]);

  const resolved = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = getWeightUnitPrice(product.pricePerKg, item.weight);
      const weightKg = (WEIGHT_KG_MAP[item.weight] ?? 1) * item.quantity;
      return { item, product, unitPrice, lineTotal: unitPrice * item.quantity, weightKg };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolved.reduce((s, r) => s + r.lineTotal, 0);
  const totalWeightKg = resolved.reduce((s, r) => s + r.weightKg, 0);

  const discountAmount =
    appliedPromo && subtotal >= appliedPromo.minSubtotal
      ? Math.round((subtotal * appliedPromo.discountPercent) / 100)
      : 0;

  const deliveryFee = calculateDeliveryFee(
    city,
    province,
    totalWeightKg,
    subtotal - discountAmount
  );
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

  const handleApplyPromo = () => {
    setPromoFeedback('');
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo(null);
      return;
    }
    const found = promoCodes.find((p) => p.code.toUpperCase() === code && p.active);
    if (!found) {
      setPromoFeedback('Promo code not found or inactive.');
      return;
    }
    if (subtotal < found.minSubtotal) {
      setPromoFeedback(`Minimum subtotal of ${formatPKR(found.minSubtotal)} required for ${found.code}.`);
      return;
    }
    setAppliedPromo(found);
    setPromoFeedback(`Applied ${found.code} (${found.discountPercent}% off).`);
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          province,
          city,
          address,
          postalCode,
          orderNotes,
          paymentMethod,
          transactionRef,
          promoCode: appliedPromo?.code || null,
          items: cart,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Could not place order.');
      } else {
        setConfirmedOrder(data.order);
        onOrderCreated(data.order);
        onClearCart();
      }
    } catch {
      setSubmitError('Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-[#E5DFD5] rounded-xl p-8 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-8 h-8 text-[#1E5631] shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-[#1E5631]">Order Confirmed</p>
              <h1 className="font-display text-3xl font-semibold text-[#1C1512] mt-1">
                Order {confirmedOrder.id} Received
              </h1>
              <p className="text-sm text-[#5C4D42] mt-2">
                Thank you, {confirmedOrder.customerName}. Our Turbat packing team has received your order and will verify stock before dispatch to {confirmedOrder.city}.
              </p>
            </div>
          </div>

          <div className="border-t border-b border-[#EFEAE1] py-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#665B52]">Order Reference</p>
              <p className="font-mono font-semibold text-[#1C1512] mt-0.5">{confirmedOrder.id}</p>
            </div>
            <div>
              <p className="text-xs text-[#665B52]">Payment Method</p>
              <p className="font-medium text-[#1C1512] mt-0.5">
                {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus})
              </p>
            </div>
            <div>
              <p className="text-xs text-[#665B52]">Total Payable</p>
              <p className="font-mono font-semibold text-[#1C1512] tabular-nums mt-0.5">
                {formatPKR(confirmedOrder.totalAmount)}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xs font-semibold text-[#1C1512]">Items Ordered</h2>
            <ul className="divide-y divide-[#EFEAE1] text-sm">
              {confirmedOrder.items.map((item, i) => (
                <li key={i} className="py-2.5 flex items-center justify-between gap-4">
                  <span>
                    {item.productName} ({item.weight}) × {item.quantity}
                  </span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatPKR(item.subtotal)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onTrackOrder(confirmedOrder.id, confirmedOrder.customerPhone)}
              className="px-5 py-3 text-xs font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
            >
              Track Order Status
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="px-5 py-3 text-xs font-semibold text-[#1C1512] bg-[#FAF9F6] border border-[#D8CFC2] hover:bg-[#F3F0EB] rounded-lg cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (resolved.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#1C1512]">
          Your Shopping Cart is Empty
        </h1>
        <p className="text-sm text-[#5C4D42]">
          Browse fresh Begum Jangi, Muzawati, Aseel, and gift boxes harvested in Turbat.
        </p>
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center px-5 py-3 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg cursor-pointer"
        >
          Explore Dates Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <button
        type="button"
        onClick={onBackToShop}
        className="inline-flex items-center gap-2 text-sm font-medium text-[#5C4D42] hover:text-[#1C1512] mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Continue Shopping</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1512]">
          {mode === 'cart' ? 'Shopping Cart' : 'Checkout & Delivery'}
        </h1>

        <div className="inline-flex items-center p-1 bg-[#F3F0EB] rounded-lg">
          <button
            type="button"
            onClick={() => onSwitchMode('cart')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'cart' ? 'bg-white text-[#1C1512] shadow-xs' : 'text-[#665B52]'
            }`}
          >
            1. Cart Review
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('checkout')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
              mode === 'checkout' ? 'bg-white text-[#1C1512] shadow-xs' : 'text-[#665B52]'
            }`}
          >
            2. Delivery & Payment
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left column: Cart Items OR Checkout Form */}
        <div className="lg:col-span-7 space-y-6">
          {mode === 'cart' ? (
            <div className="bg-white border border-[#E5DFD5] rounded-xl divide-y divide-[#EFEAE1]">
              {resolved.map(({ item, product, unitPrice, lineTotal }) => {
                const maxQty = Math.max(
                  1,
                  Math.floor(product.stockKg / (WEIGHT_KG_MAP[item.weight] ?? 1))
                );
                return (
                  <div
                    key={`${item.productId}-${item.weight}`}
                    className="p-5 flex flex-col sm:flex-row sm:items-center gap-4"
                  >
                    <div className="w-24 h-20 rounded-lg overflow-hidden bg-[#F3F0EB] shrink-0">
                      <ResilientImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="font-display text-lg font-semibold text-[#1C1512]">
                        {product.name}
                      </h2>
                      <p className="text-xs text-[#665B52]">
                        {product.variety} · Pack: {item.weight} · {formatPKR(unitPrice)} each
                      </p>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="inline-flex items-center border border-[#D8CFC2] rounded-lg bg-[#FAF9F6]">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(item.productId, item.weight, Math.max(1, item.quantity - 1))
                          }
                          aria-label="Decrease quantity"
                          className="p-2 text-[#5C4D42] hover:text-[#1C1512] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 font-mono text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQty(
                              item.productId,
                              item.weight,
                              Math.min(maxQty, item.quantity + 1)
                            )
                          }
                          aria-label="Increase quantity"
                          className="p-2 text-[#5C4D42] hover:text-[#1C1512] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-mono text-sm font-semibold text-[#1C1512] tabular-nums w-24 text-right">
                        {formatPKR(lineTotal)}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId, item.weight)}
                        aria-label={`Remove ${product.name}`}
                        className="text-[#8E8276] hover:text-[#9F2D20] p-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <form
              id="checkout-form"
              onSubmit={handlePlaceOrder}
              className="bg-white border border-[#E5DFD5] rounded-xl p-6 sm:p-8 space-y-6"
            >
              <div>
                <h2 className="font-display text-xl font-semibold text-[#1C1512]">
                  Delivery Information
                </h2>
                <p className="text-xs text-[#665B52] mt-1">
                  {user
                    ? `Signed in as ${user.email}`
                    : 'Guest checkout enabled — no account required.'}
                </p>
              </div>

              {user && user.savedAddresses.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#4A3E35]">
                    Use Saved Address
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {user.savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setProvince(addr.province);
                          setCity(addr.city);
                          setAddress(addr.address);
                          setPostalCode(addr.postalCode);
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-[#F3F0EB] hover:bg-[#E8E2D7] rounded-md text-[#1C1512] cursor-pointer"
                      >
                        {addr.label} ({addr.city})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Muhammad Bilal"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                  />
                </div>
                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-email" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Email Address (Optional for confirmation updates)
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.pk"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="chk-prov" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    Province *
                  </label>
                  <select
                    id="chk-prov"
                    value={province}
                    onChange={(e) => {
                      const nextProv = e.target.value;
                      setProvince(nextProv);
                      const cities = POPULAR_CITIES_BY_PROVINCE[nextProv];
                      if (cities && cities.length > 0) setCity(cities[0]);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                  >
                    {PAKISTAN_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="chk-city" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    City *
                  </label>
                  <input
                    id="chk-city"
                    list="city-suggestions"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Turbat, Quetta, Karachi..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                  />
                  <datalist id="city-suggestions">
                    {(POPULAR_CITIES_BY_PROVINCE[province] || []).map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="chk-postal" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                    Postal Code
                  </label>
                  <input
                    id="chk-postal"
                    type="text"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="92600"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-addr" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Complete Delivery Address *
                </label>
                <input
                  id="chk-addr"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House / Shop #, Street, Sector / Mohalla"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              <div>
                <label htmlFor="chk-notes" className="block text-xs font-medium text-[#4A3E35] mb-1.5">
                  Order Notes (Optional)
                </label>
                <textarea
                  id="chk-notes"
                  rows={2}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Delivery timing preference or gift message..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>

              {/* Payment Method */}
              <div className="pt-4 border-t border-[#EFEAE1] space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#1C1512]">
                  Payment Method
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        method: 'Cash on Delivery',
                        desc: 'Pay in cash to the courier upon doorstep arrival',
                      },
                      {
                        method: 'Bank Transfer',
                        desc: 'IBAN / RAAST transfer to Turbat Harvest HBL account',
                      },
                      {
                        method: 'Mobile Wallet',
                        desc: 'JazzCash or Easypaisa wallet transfer',
                      },
                      {
                        method: 'Online Payment',
                        desc: 'Approved Debit / Credit card checkout',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.method}
                      type="button"
                      onClick={() => setPaymentMethod(opt.method)}
                      className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        paymentMethod === opt.method
                          ? 'border-[#1E5631] bg-[#1E5631]/5'
                          : 'border-[#DED6C9] bg-[#FAF9F6] hover:border-[#B8AD9E]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#1C1512]">
                        <CreditCard className="w-4 h-4 text-[#1E5631]" />
                        <span>{opt.method}</span>
                      </div>
                      <p className="text-xs text-[#665B52] mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>

                {paymentMethod !== 'Cash on Delivery' && (
                  <div className="bg-[#F3F0EB] border border-[#E5DFD5] rounded-lg p-4 space-y-3">
                    <p className="text-xs text-[#4A3E35] leading-relaxed">
                      {paymentMethod === 'Bank Transfer' &&
                        'Habib Bank Limited (Turbat Branch) · Account Title: Turbat Harvest Dates · IBAN: PK84HABB0009260012345601'}
                      {paymentMethod === 'Mobile Wallet' &&
                        'JazzCash / Easypaisa Merchant · Account: 0321-8104590 (Usman Baloch · Turbat Harvest)'}
                      {paymentMethod === 'Online Payment' &&
                        'Approved gateway simulation: enter a reference or leave blank to auto-authorize.'}
                    </p>
                    <div>
                      <label htmlFor="chk-ref" className="block text-xs font-medium text-[#4A3E35] mb-1">
                        Transaction Reference / TID (Optional)
                      </label>
                      <input
                        id="chk-ref"
                        type="text"
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        placeholder="e.g. RAAST-884120"
                        className="w-full px-3 py-2 text-sm bg-white border border-[#D8CFC2] rounded-lg font-mono focus:outline-none focus:border-[#1E5631]"
                      />
                    </div>
                  </div>
                )}
              </div>

              {submitError && (
                <p className="text-xs text-[#9F2D20] bg-[#9F2D20]/10 px-3.5 py-2.5 rounded-lg">
                  {submitError}
                </p>
              )}
            </form>
          )}
        </div>

        {/* Right column: Order Summary */}
        <aside className="lg:col-span-5 bg-white border border-[#E5DFD5] rounded-xl p-6 sm:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-xl font-semibold text-[#1C1512]">
            Order Summary
          </h2>

          <ul className="divide-y divide-[#EFEAE1] text-sm max-h-64 overflow-y-auto">
            {resolved.map(({ item, product, lineTotal }) => (
              <li key={`${item.productId}-${item.weight}`} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#1C1512] truncate">{product.name}</p>
                  <p className="text-xs text-[#665B52]">
                    {item.weight} × {item.quantity}
                  </p>
                </div>
                <span className="font-mono text-sm font-medium text-[#1C1512] tabular-nums shrink-0">
                  {formatPKR(lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          {/* Promo Code */}
          <div className="pt-3 border-t border-[#EFEAE1] space-y-2">
            <label htmlFor="promo-code" className="block text-xs font-medium text-[#4A3E35]">
              Promotional Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-[#665B52] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="promo-code"
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="TURBAT10"
                  className="w-full pl-8 pr-3 py-2 text-xs font-mono uppercase bg-[#FAF9F6] border border-[#D8CFC2] rounded-lg focus:outline-none focus:border-[#1E5631]"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                className="px-4 py-2 text-xs font-semibold text-[#1C1512] bg-[#F3F0EB] hover:bg-[#E8E2D7] rounded-lg cursor-pointer"
              >
                Apply
              </button>
            </div>
            {promoFeedback && (
              <p className="text-xs text-[#1E5631]">{promoFeedback}</p>
            )}
          </div>

          <div className="pt-3 border-t border-[#EFEAE1] space-y-2 text-sm">
            <div className="flex justify-between text-[#5C4D42]">
              <span>Subtotal ({totalWeightKg.toFixed(1)} kg)</span>
              <span className="font-mono tabular-nums">{formatPKR(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#1E5631]">
                <span>Promo ({appliedPromo?.code})</span>
                <span className="font-mono tabular-nums">-{formatPKR(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#5C4D42]">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5" />
                <span>Delivery ({city || 'Turbat'})</span>
              </span>
              <span className="font-mono tabular-nums">
                {deliveryFee === 0 ? 'FREE' : formatPKR(deliveryFee)}
              </span>
            </div>
            <div className="pt-3 border-t border-[#EFEAE1] flex justify-between text-base font-semibold text-[#1C1512]">
              <span>Total Amount</span>
              <span className="font-mono tabular-nums">{formatPKR(totalAmount)}</span>
            </div>
          </div>

          {mode === 'cart' ? (
            <button
              type="button"
              onClick={() => onSwitchMode('checkout')}
              className="w-full py-3.5 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] rounded-lg transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
          ) : (
            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3.5 text-sm font-semibold text-white bg-[#1E5631] hover:bg-[#164225] disabled:bg-[#9BA89E] rounded-lg transition-colors cursor-pointer"
            >
              {submitting ? 'Confirming Order...' : `Confirm Order · ${formatPKR(totalAmount)}`}
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
