import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import {
  getSessionSecret,
  getStore,
  hashPassword,
  saveStore,
  toPublicUser,
  verifyPassword,
} from './server/store.ts';
import type {
  CartItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  WeightOption,
} from './src/types.ts';
import {
  WEIGHT_KG_MAP,
  calculateDeliveryFee,
  getWeightUnitPrice,
} from './src/utils/pricing.ts';

const PORT = Number(process.env.PORT || 3000);
const SESSION_COOKIE = 'th_session';
const SESSION_SECRET = getSessionSecret();

interface SessionPayload {
  userId: string;
  role: 'customer' | 'admin';
  exp: number;
}

function signToken(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader?: string): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    result[key] = val;
  }
  return result;
}

interface AuthedRequest extends Request {
  authSession?: SessionPayload;
}

function extractSession(req: Request): SessionPayload | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifyToken(token);
    if (verified) return verified;
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE]) {
    return verifyToken(cookies[SESSION_COOKIE]);
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const session = extractSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authSession = session;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const session = extractSession(req);
  if (!session) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const store = getStore();
  const user = store.users.find((u) => u.id === session.userId);
  if (!user || user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  req.authSession = session;
  next();
}

function setSessionCookie(res: Response, token: string) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${7 * 24 * 60 * 60}`
  );
}

function clearSessionCookie(res: Response) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Public Storefront Bootstrap
  app.get('/api/storefront', (_req, res) => {
    const store = getStore();
    res.json({
      categories: store.categories,
      products: store.products.filter((p) => p.active),
      reviews: store.reviews,
      promoCodes: store.promoCodes.filter((p) => p.active),
      siteContent: store.siteContent,
    });
  });

  // Auth Endpoints
  app.get('/api/auth/me', (req, res) => {
    const session = extractSession(req);
    if (!session) {
      res.json({ user: null });
      return;
    }
    const store = getStore();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user) {
      res.json({ user: null });
      return;
    }
    res.json({ user: toPublicUser(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { fullName, email, phone, password, province, city, address, postalCode } = req.body ?? {};
    if (!fullName || !email || !phone || !password) {
      res.status(400).json({ error: 'Full name, email, phone, and password are required.' });
      return;
    }
    if (String(password).length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    const store = getStore();
    const normalizedEmail = String(email).trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const newUser = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      role: 'customer' as const,
      province: String(province || 'Balochistan').trim(),
      city: String(city || 'Turbat').trim(),
      address: String(address || '').trim(),
      postalCode: String(postalCode || '').trim(),
      savedAddresses: address
        ? [
            {
              id: `addr-${crypto.randomUUID().slice(0, 6)}`,
              label: 'Primary Address',
              province: String(province || 'Balochistan').trim(),
              city: String(city || 'Turbat').trim(),
              address: String(address).trim(),
              postalCode: String(postalCode || '').trim(),
            },
          ]
        : [],
      passwordHash: hashPassword(String(password)),
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);

    const token = signToken({
      userId: newUser.id,
      role: newUser.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(res, token);
    res.status(201).json({ user: toPublicUser(newUser), token });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const store = getStore();
    const normalizedEmail = String(email).trim().toLowerCase();
    const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signToken({
      userId: user.id,
      role: user.role,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    setSessionCookie(res, token);
    res.json({ user: toPublicUser(user), token });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Customer Profile & Addresses
  app.put('/api/account/profile', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.authSession!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const { fullName, phone, province, city, address, postalCode, savedAddresses } = req.body ?? {};
    if (fullName) user.fullName = String(fullName).trim();
    if (phone) user.phone = String(phone).trim();
    if (province !== undefined) user.province = String(province).trim();
    if (city !== undefined) user.city = String(city).trim();
    if (address !== undefined) user.address = String(address).trim();
    if (postalCode !== undefined) user.postalCode = String(postalCode).trim();
    if (Array.isArray(savedAddresses)) user.savedAddresses = savedAddresses;

    saveStore(store);
    res.json({ user: toPublicUser(user) });
  });

  app.get('/api/account/orders', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.authSession!.userId);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    const orders = store.orders
      .filter(
        (o) =>
          o.userId === user.id ||
          (o.customerEmail && o.customerEmail.toLowerCase() === user.email.toLowerCase())
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ orders });
  });

  // Order Placement (Guest or Authenticated)
  app.post('/api/orders', (req, res) => {
    const session = extractSession(req);
    const store = getStore();
    const {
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
      promoCode,
      items,
    } = req.body ?? {};

    if (!customerName || !customerPhone || !province || !city || !address) {
      res.status(400).json({ error: 'Customer name, mobile number, province, city, and delivery address are required.' });
      return;
    }
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const allowedPayments: PaymentMethod[] = [
      'Cash on Delivery',
      'Bank Transfer',
      'Mobile Wallet',
      'Online Payment',
    ];
    if (!allowedPayments.includes(paymentMethod)) {
      res.status(400).json({ error: 'Invalid payment method selected.' });
      return;
    }

    const orderItems: OrderItem[] = [];
    let subtotal = 0;
    let totalWeightKg = 0;

    // Validate stock and compute authoritative prices server-side
    const requestedKgByProduct = new Map<string, number>();

    for (const rawItem of items as CartItem[]) {
      const product = store.products.find((p) => p.id === rawItem.productId && p.active);
      if (!product) {
        res.status(400).json({ error: 'One or more products are no longer available.' });
        return;
      }
      const weight = rawItem.weight as WeightOption;
      if (!product.weights.includes(weight)) {
        res.status(400).json({ error: `Invalid weight option for ${product.name}.` });
        return;
      }
      const qty = Math.max(1, Math.floor(Number(rawItem.quantity) || 0));
      const weightKg = WEIGHT_KG_MAP[weight];
      const neededKg = weightKg * qty;
      const accumulatedKg = (requestedKgByProduct.get(product.id) ?? 0) + neededKg;
      if (accumulatedKg > product.stockKg) {
        res.status(400).json({
          error: `Insufficient stock for ${product.name}. Only ${product.stockKg} kg available.`,
        });
        return;
      }
      requestedKgByProduct.set(product.id, accumulatedKg);

      const unitPrice = getWeightUnitPrice(product.pricePerKg, weight);
      const itemSubtotal = unitPrice * qty;
      subtotal += itemSubtotal;
      totalWeightKg += neededKg;

      orderItems.push({
        productId: product.id,
        productName: product.name,
        variety: product.variety,
        weight,
        weightKg,
        quantity: qty,
        unitPrice,
        subtotal: itemSubtotal,
        imageUrl: product.imageUrl,
      });
    }

    // Apply promo code if valid
    let discountAmount = 0;
    let appliedPromo: string | null = null;
    if (promoCode && String(promoCode).trim()) {
      const codeUpper = String(promoCode).trim().toUpperCase();
      const promo = store.promoCodes.find((p) => p.code.toUpperCase() === codeUpper && p.active);
      if (!promo) {
        res.status(400).json({ error: 'Promo code is invalid or expired.' });
        return;
      }
      if (subtotal < promo.minSubtotal) {
        res.status(400).json({
          error: `Promo code ${promo.code} requires a minimum subtotal of PKR ${promo.minSubtotal}.`,
        });
        return;
      }
      discountAmount = Math.round((subtotal * promo.discountPercent) / 100);
      appliedPromo = promo.code;
    }

    const deliveryFee = calculateDeliveryFee(
      String(city),
      String(province),
      totalWeightKg,
      subtotal - discountAmount
    );
    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

    // Deduct stock
    for (const [productId, usedKg] of requestedKgByProduct.entries()) {
      const product = store.products.find((p) => p.id === productId);
      if (product) {
        product.stockKg = Math.max(0, Number((product.stockKg - usedKg).toFixed(2)));
      }
    }

    const orderId = `ORD-${store.nextOrderNum}`;
    store.nextOrderNum += 1;

    const paymentStatus: PaymentStatus =
      paymentMethod === 'Online Payment'
        ? 'Paid'
        : paymentMethod === 'Cash on Delivery'
        ? 'Pending'
        : transactionRef && String(transactionRef).trim().length >= 4
        ? 'Paid'
        : 'Pending';

    const now = new Date().toISOString();
    const newOrder: Order = {
      id: orderId,
      userId: session ? session.userId : null,
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: String(customerEmail || '').trim(),
      province: String(province).trim(),
      city: String(city).trim(),
      address: String(address).trim(),
      postalCode: String(postalCode || '').trim(),
      orderNotes: String(orderNotes || '').trim(),
      items: orderItems,
      subtotal,
      discountAmount,
      promoCode: appliedPromo,
      deliveryFee,
      totalAmount,
      paymentMethod,
      paymentStatus,
      transactionRef: String(transactionRef || '').trim(),
      orderStatus: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    store.orders.unshift(newOrder);
    saveStore(store);

    res.status(201).json({ order: newOrder });
  });

  // Public Order Tracking (requires Order ID + last 4 digits or full phone match)
  app.get('/api/orders/track', (req, res) => {
    const orderId = String(req.query.orderId || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').replace(/\D/g, '');
    if (!orderId || phone.length < 4) {
      res.status(400).json({ error: 'Provide both Order ID and mobile number (last 4+ digits).' });
      return;
    }
    const store = getStore();
    const order = store.orders.find((o) => o.id.toUpperCase() === orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found. Check your Order ID.' });
      return;
    }
    const orderDigits = order.customerPhone.replace(/\D/g, '');
    if (!orderDigits.endsWith(phone.slice(-4)) && orderDigits !== phone) {
      res.status(403).json({ error: 'Mobile number does not match this order.' });
      return;
    }
    res.json({ order });
  });

  // Reviews (requires authenticated customer with a non-cancelled order or verified purchase check)
  app.post('/api/products/:productId/reviews', requireAuth, (req: AuthedRequest, res) => {
    const store = getStore();
    const user = store.users.find((u) => u.id === req.authSession!.userId);
    if (!user) {
      res.status(401).json({ error: 'User not found.' });
      return;
    }
    const product = store.products.find((p) => p.id === req.params.productId);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length < 6) {
      res.status(400).json({ error: 'Please select a rating (1-5) and write at least 6 characters.' });
      return;
    }

    const hasPurchased = store.orders.some(
      (o) =>
        o.orderStatus !== 'Cancelled' &&
        (o.userId === user.id || o.customerEmail.toLowerCase() === user.email.toLowerCase()) &&
        o.items.some((item) => item.productId === product.id)
    );

    if (!hasPurchased && user.role !== 'admin') {
      res.status(403).json({
        error: 'Only customers with a completed or active order containing this date variety can submit a verified review.',
      });
      return;
    }

    const review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      userId: user.id,
      authorName: user.fullName,
      authorCity: user.city || 'Pakistan',
      rating,
      comment,
      verifiedPurchase: true,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);
    saveStore(store);
    res.status(201).json({ review });
  });

  // Contact / Bulk Wholesale Inquiry
  app.post('/api/inquiries', (req, res) => {
    const { name, phone, email, inquiryType, message } = req.body ?? {};
    if (!name || !phone || !message) {
      res.status(400).json({ error: 'Name, mobile number, and message are required.' });
      return;
    }
    const store = getStore();
    const inquiry = {
      id: `inq-${crypto.randomUUID().slice(0, 8)}`,
      name: String(name).trim(),
      phone: String(phone).trim(),
      email: String(email || '').trim(),
      inquiryType: (['General', 'Wholesale', 'Corporate Gifting'].includes(inquiryType)
        ? inquiryType
        : 'General') as 'General' | 'Wholesale' | 'Corporate Gifting',
      message: String(message).trim(),
      createdAt: new Date().toISOString(),
      status: 'New' as const,
    };
    store.inquiries.unshift(inquiry);
    saveStore(store);
    res.status(201).json({ inquiry });
  });

  // ===================== ADMIN ROUTES =====================

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = getStore();
    const activeOrders = store.orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalSales = activeOrders.reduce((acc, o) => acc + o.totalAmount, 0);
    const pendingOrders = store.orders.filter(
      (o) => o.orderStatus === 'Pending' || o.orderStatus === 'Confirmed' || o.orderStatus === 'Processing'
    ).length;
    const completedOrders = store.orders.filter((o) => o.orderStatus === 'Delivered').length;
    const customers = store.users.filter((u) => u.role === 'customer').map(toPublicUser);

    // Best-selling products
    const productStats = new Map<string, { name: string; kgSold: number; revenue: number; orders: number }>();
    for (const order of activeOrders) {
      for (const item of order.items) {
        const prev = productStats.get(item.productId) ?? {
          name: item.productName,
          kgSold: 0,
          revenue: 0,
          orders: 0,
        };
        prev.kgSold += item.weightKg * item.quantity;
        prev.revenue += item.subtotal;
        prev.orders += 1;
        productStats.set(item.productId, prev);
      }
    }
    const bestSellers = Array.from(productStats.entries())
      .map(([productId, stats]) => ({ productId, ...stats }))
      .sort((a, b) => b.revenue - a.revenue);

    // Time window sales (daily, weekly, monthly)
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const dailySales = activeOrders
      .filter((o) => now - new Date(o.createdAt).getTime() <= dayMs)
      .reduce((s, o) => s + o.totalAmount, 0);
    const weeklySales = activeOrders
      .filter((o) => now - new Date(o.createdAt).getTime() <= 7 * dayMs)
      .reduce((s, o) => s + o.totalAmount, 0);
    const monthlySales = activeOrders
      .filter((o) => now - new Date(o.createdAt).getTime() <= 30 * dayMs)
      .reduce((s, o) => s + o.totalAmount, 0);

    res.json({
      metrics: {
        totalOrders: store.orders.length,
        totalProducts: store.products.length,
        totalCustomers: customers.length,
        totalSales,
        pendingOrders,
        completedOrders,
        dailySales,
        weeklySales,
        monthlySales,
      },
      bestSellers,
      orders: store.orders,
      products: store.products,
      categories: store.categories,
      customers,
      promoCodes: store.promoCodes,
      siteContent: store.siteContent,
      inquiries: store.inquiries,
    });
  });

  // Admin Product CRUD
  app.post('/api/admin/products', requireAdmin, (req, res) => {
    const store = getStore();
    const body = req.body ?? {};
    const category = store.categories.find((c) => c.id === body.categoryId);
    if (!body.name || !category || !body.pricePerKg) {
      res.status(400).json({ error: 'Product name, valid category, and price per kg are required.' });
      return;
    }
    const newProduct: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      name: String(body.name).trim(),
      categoryId: category.id,
      categoryName: category.name,
      variety: String(body.variety || category.name).trim(),
      origin: String(body.origin || 'Turbat, Balochistan').trim(),
      description: String(body.description || '').trim(),
      pricePerKg: Math.max(100, Number(body.pricePerKg)),
      weights: Array.isArray(body.weights) && body.weights.length > 0 ? body.weights : ['500g', '1kg', '2kg', '5kg'],
      stockKg: Math.max(0, Number(body.stockKg ?? 50)),
      imageUrl: String(body.imageUrl || '/src/assets/images/product_begum_jangi_1797262665256.jpg'),
      storageInstructions: String(body.storageInstructions || 'Store in a cool, dry place or refrigerate for extended freshness.').trim(),
      packagingDetails: String(body.packagingDetails || 'Food-safe moisture-sealed carton.').trim(),
      featured: Boolean(body.featured),
      active: body.active !== undefined ? Boolean(body.active) : true,
      badgeText: body.badgeText ? String(body.badgeText).trim() : undefined,
    };
    store.products.unshift(newProduct);
    saveStore(store);
    res.status(201).json({ product: newProduct });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const product = store.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body ?? {};
    if (body.name !== undefined) product.name = String(body.name).trim();
    if (body.categoryId !== undefined) {
      const cat = store.categories.find((c) => c.id === body.categoryId);
      if (cat) {
        product.categoryId = cat.id;
        product.categoryName = cat.name;
      }
    }
    if (body.variety !== undefined) product.variety = String(body.variety).trim();
    if (body.origin !== undefined) product.origin = String(body.origin).trim();
    if (body.description !== undefined) product.description = String(body.description).trim();
    if (body.pricePerKg !== undefined) product.pricePerKg = Math.max(50, Number(body.pricePerKg));
    if (Array.isArray(body.weights) && body.weights.length > 0) product.weights = body.weights;
    if (body.stockKg !== undefined) product.stockKg = Math.max(0, Number(body.stockKg));
    if (body.imageUrl !== undefined) product.imageUrl = String(body.imageUrl);
    if (body.storageInstructions !== undefined) product.storageInstructions = String(body.storageInstructions).trim();
    if (body.packagingDetails !== undefined) product.packagingDetails = String(body.packagingDetails).trim();
    if (body.featured !== undefined) product.featured = Boolean(body.featured);
    if (body.active !== undefined) product.active = Boolean(body.active);
    if (body.badgeText !== undefined) product.badgeText = body.badgeText ? String(body.badgeText).trim() : undefined;

    saveStore(store);
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const idx = store.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    store.products.splice(idx, 1);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Category CRUD
  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const { name, description } = req.body ?? {};
    if (!name) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const store = getStore();
    const slug = String(name).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const newCat = {
      id: `cat-${crypto.randomUUID().slice(0, 6)}`,
      name: String(name).trim(),
      slug,
      description: String(description || '').trim(),
    };
    store.categories.push(newCat);
    saveStore(store);
    res.status(201).json({ category: newCat });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const store = getStore();
    if (store.products.some((p) => p.categoryId === req.params.id)) {
      res.status(400).json({ error: 'Reassign or delete products in this category first.' });
      return;
    }
    store.categories = store.categories.filter((c) => c.id !== req.params.id);
    saveStore(store);
    res.json({ ok: true });
  });

  // Admin Order Status & Payment Management
  app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const order = store.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const { orderStatus, paymentStatus } = req.body ?? {};
    const validStatuses: OrderStatus[] = [
      'Pending',
      'Confirmed',
      'Processing',
      'Packed',
      'Shipped',
      'Delivered',
      'Cancelled',
    ];
    if (orderStatus && validStatuses.includes(orderStatus)) {
      // Restore stock if transitioning to Cancelled; deduct if un-cancelling
      if (order.orderStatus !== 'Cancelled' && orderStatus === 'Cancelled') {
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.productId);
          if (prod) prod.stockKg = Number((prod.stockKg + item.weightKg * item.quantity).toFixed(2));
        }
      } else if (order.orderStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
        for (const item of order.items) {
          const prod = store.products.find((p) => p.id === item.productId);
          if (prod) prod.stockKg = Math.max(0, Number((prod.stockKg - item.weightKg * item.quantity).toFixed(2)));
        }
      }
      order.orderStatus = orderStatus;
    }
    if (paymentStatus && ['Pending', 'Paid', 'Failed'].includes(paymentStatus)) {
      order.paymentStatus = paymentStatus;
    }
    order.updatedAt = new Date().toISOString();
    saveStore(store);
    res.json({ order });
  });

  // Admin Promo Codes & Site Content
  app.post('/api/admin/promos', requireAdmin, (req, res) => {
    const { code, discountPercent, minSubtotal, description } = req.body ?? {};
    if (!code || !discountPercent) {
      res.status(400).json({ error: 'Promo code and discount percentage are required.' });
      return;
    }
    const store = getStore();
    const normalized = String(code).trim().toUpperCase();
    const existing = store.promoCodes.find((p) => p.code.toUpperCase() === normalized);
    if (existing) {
      existing.discountPercent = Math.min(80, Math.max(1, Number(discountPercent)));
      existing.minSubtotal = Math.max(0, Number(minSubtotal || 0));
      existing.description = String(description || `${existing.discountPercent}% off`).trim();
      existing.active = true;
    } else {
      store.promoCodes.push({
        code: normalized,
        discountPercent: Math.min(80, Math.max(1, Number(discountPercent))),
        minSubtotal: Math.max(0, Number(minSubtotal || 0)),
        active: true,
        description: String(description || `${discountPercent}% off`).trim(),
      });
    }
    saveStore(store);
    res.json({ promoCodes: store.promoCodes });
  });

  app.put('/api/admin/promos/:code/toggle', requireAdmin, (req, res) => {
    const store = getStore();
    const promo = store.promoCodes.find((p) => p.code.toUpperCase() === req.params.code.toUpperCase());
    if (!promo) {
      res.status(404).json({ error: 'Promo code not found.' });
      return;
    }
    promo.active = !promo.active;
    saveStore(store);
    res.json({ promoCodes: store.promoCodes });
  });

  app.put('/api/admin/content', requireAdmin, (req, res) => {
    const store = getStore();
    const body = req.body ?? {};
    store.siteContent = {
      ...store.siteContent,
      ...body,
    };
    saveStore(store);
    res.json({ siteContent: store.siteContent });
  });

  app.put('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const store = getStore();
    const inq = store.inquiries.find((i) => i.id === req.params.id);
    if (!inq) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    inq.status = req.body?.status === 'Responded' ? 'Responded' : 'New';
    saveStore(store);
    res.json({ inquiry: inq });
  });

  // Mount Vite middleware in development, static dist in production
  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Turbat Harvest server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
