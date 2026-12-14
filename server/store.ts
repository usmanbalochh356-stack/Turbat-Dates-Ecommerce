import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Category,
  ContactInquiry,
  Order,
  Product,
  PromoCode,
  PublicUser,
  Review,
  SavedAddress,
  SiteContent,
  UserRole,
} from '../src/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

export interface DatabaseState {
  categories: Category[];
  products: Product[];
  users: StoredUser[];
  orders: Order[];
  reviews: Review[];
  promoCodes: PromoCode[];
  siteContent: SiteContent;
  inquiries: ContactInquiry[];
  nextOrderNum: number;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const SECRET_FILE = path.join(DATA_DIR, 'session.secret');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, 'utf8');
  return generated;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

export function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    phone: u.phone,
    role: u.role,
    province: u.province,
    city: u.city,
    address: u.address,
    postalCode: u.postalCode,
    savedAddresses: u.savedAddresses,
    createdAt: u.createdAt,
  };
}

function createInitialState(): DatabaseState {
  const categories: Category[] = [
    {
      id: 'cat-begum-jangi',
      name: 'Begum Jangi Dates',
      slug: 'begum-jangi',
      description: 'Turbat’s signature semi-soft, golden-amber cultivar prized across Balochistan for balanced honeyed sweetness.',
    },
    {
      id: 'cat-muzawati',
      name: 'Muzawati Dates',
      slug: 'muzawati',
      description: 'Rich, dark-mahogany dates with soft, melt-in-mouth flesh harvested at peak maturity.',
    },
    {
      id: 'cat-aseel',
      name: 'Aseel Dates',
      slug: 'aseel',
      description: 'Firm, chewy amber dates ideal for daily energy, baking, and natural snacking.',
    },
    {
      id: 'cat-rabai',
      name: 'Rabai Dates',
      slug: 'rabai',
      description: 'Traditional sun-cured Kech valley dates with clean caramel notes and high shelf stability.',
    },
    {
      id: 'cat-premium',
      name: 'Premium Dates',
      slug: 'premium',
      description: 'Hand-graded jumbo export selection sorted by size, moisture, and intact skin.',
    },
    {
      id: 'cat-organic',
      name: 'Organic Dates',
      slug: 'organic',
      description: 'Verified chemical-free orchard lots nourished solely by Kech karez irrigation.',
    },
    {
      id: 'cat-seedless',
      name: 'Seedless Dates',
      slug: 'seedless',
      description: 'Hand-pitted dates ready for smoothies, energy bars, and effortless hospitality.',
    },
    {
      id: 'cat-gift-boxes',
      name: 'Gift Boxes',
      slug: 'gift-boxes',
      description: 'Walnut and brass presentation boxes curated for Eid, Ramadan, weddings, and corporate gifting.',
    },
    {
      id: 'cat-wholesale',
      name: 'Wholesale Packages',
      slug: 'wholesale',
      description: 'Bulk orchard cartons (5kg+ master packs) priced directly for retailers and families.',
    },
  ];

  const products: Product[] = [
    {
      id: 'prod-begum-jangi-royal',
      name: 'Begum Jangi Reserve',
      categoryId: 'cat-begum-jangi',
      categoryName: 'Begum Jangi Dates',
      variety: 'Begum Jangi (Grade A)',
      origin: 'Kech Valley, Turbat, Balochistan',
      description:
        'Our flagship Turbat harvest. Begum Jangi dates grow exclusively in the warm oasis microclimate of District Kech, producing translucent golden-amber fruit with delicate caramel depth and zero added syrup.',
      pricePerKg: 1450,
      weights: ['500g', '1kg', '2kg', '5kg'],
      stockKg: 185,
      imageUrl: '/src/assets/images/product_begum_jangi_1797262665256.jpg',
      storageInstructions: 'Store in an airtight container in a cool pantry for up to 3 months, or refrigerate at 4°C to preserve soft amber moisture for 12 months.',
      packagingDetails: 'Food-grade kraft lined inner pouch sealed inside an illustrated Turbat Harvest keepsake carton.',
      featured: true,
      active: true,
      badgeText: 'Turbat Signature',
    },
    {
      id: 'prod-muzawati-velvet',
      name: 'Muzawati Velvet Dark',
      categoryId: 'cat-muzawati',
      categoryName: 'Muzawati Dates',
      variety: 'Muzawati (Jumbo)',
      origin: 'Turbat & Panjgur Belt, Balochistan',
      description:
        'Deep mahogany skin enveloping rich, creamy dark-fudge flesh. Hand-picked in the early morning breeze and chilled immediately to lock in natural nectar without crystallization.',
      pricePerKg: 1650,
      weights: ['500g', '1kg', '2kg', '5kg'],
      stockKg: 142,
      imageUrl: '/src/assets/images/product_muzawati_dates_1797262667129.jpg',
      storageInstructions: 'Keep refrigerated between 2°C and 6°C for best soft texture. Bring to room temperature 15 minutes before serving.',
      packagingDetails: 'Vacuum-fresh cushioned tray preventing bruising during inter-city courier transit.',
      featured: true,
      active: true,
      badgeText: 'Most Popular',
    },
    {
      id: 'prod-aseel-gold',
      name: 'Aseel Sun-Cured Gold',
      categoryId: 'cat-aseel',
      categoryName: 'Aseel Dates',
      variety: 'Aseel (Dry-Semi Soft)',
      origin: 'Turbat, Balochistan',
      description:
        'Clean, naturally sun-ripened Aseel dates with a satisfying firm bite and honeyed finish. Ideal for daily nutrition, pre-workout energy, and traditional halwa or desserts.',
      pricePerKg: 1050,
      weights: ['500g', '1kg', '2kg', '5kg'],
      stockKg: 260,
      imageUrl: '/src/assets/images/product_rabai_aseel_1797262667248.jpg',
      storageInstructions: 'Store in a dry, cool cupboard away from direct sunlight for up to 9 months.',
      packagingDetails: 'Resealable moisture-barrier craft pouch with batch harvest date stamp.',
      featured: true,
      active: true,
    },
    {
      id: 'prod-rabai-heritage',
      name: 'Rabai Oasis Harvest',
      categoryId: 'cat-rabai',
      categoryName: 'Rabai Dates',
      variety: 'Rabai (Traditional)',
      origin: 'Dasht & Kech Orchards, Turbat',
      description:
        'A beloved everyday Balochistan staple prized for its clean, lightly toasted sugar flavor and natural resilience. Sorted by hand at our Turbat facility.',
      pricePerKg: 920,
      weights: ['500g', '1kg', '2kg', '5kg'],
      stockKg: 310,
      imageUrl: '/src/assets/images/product_rabai_aseel_1797262667248.jpg',
      storageInstructions: 'Keep sealed in a dry pantry at room temperature.',
      packagingDetails: 'Heavy-duty laminated woven sack or 1kg/2kg retail craft box.',
      featured: false,
      active: true,
    },
    {
      id: 'prod-royal-stuffed-gift',
      name: 'Kech Walnut & Almond Gift Box',
      categoryId: 'cat-gift-boxes',
      categoryName: 'Gift Boxes',
      variety: 'Begum Jangi & Muzawati Assortment',
      origin: 'Turbat, Balochistan',
      description:
        'Twenty-four hand-selected jumbo Turbat dates filled with roasted Balochistani almonds, Quetta pistachios, and aromatic cardamom-walnut halves inside an heirloom wooden keepsake box.',
      pricePerKg: 3400,
      weights: ['500g', '1kg', '2kg'],
      stockKg: 64,
      imageUrl: '/src/assets/images/product_gift_box_1797262667542.jpg',
      storageInstructions: 'Store chilled or in an air-conditioned room; consume within 45 days for peak nut crunch.',
      packagingDetails: 'Dark walnut-finish presentation chest with brass clasp and protective outer shipping sleeve.',
      featured: true,
      active: true,
      badgeText: 'Gift Edition',
    },
    {
      id: 'prod-organic-karez',
      name: 'Karez Certified Organic Begum Jangi',
      categoryId: 'cat-organic',
      categoryName: 'Organic Dates',
      variety: 'Organic Begum Jangi',
      origin: 'Tump & Turbat Karez Groves, District Kech',
      description:
        'Cultivated in heritage single-family groves irrigated by ancient underground karez channels. Verified zero synthetic pesticides, zero sulfites, and 100% sun-finished.',
      pricePerKg: 1850,
      weights: ['500g', '1kg', '2kg'],
      stockKg: 78,
      imageUrl: '/src/assets/images/product_begum_jangi_1797262665256.jpg',
      storageInstructions: 'Refrigerate after opening to preserve natural organic freshness.',
      packagingDetails: 'Unbleached natural cotton-paper pouch with orchard lot verification code.',
      featured: true,
      active: true,
      badgeText: 'Verified Organic',
    },
    {
      id: 'prod-seedless-culinary',
      name: 'Pitted Seedless Muzawati',
      categoryId: 'cat-seedless',
      categoryName: 'Seedless Dates',
      variety: 'Muzawati (Pitted)',
      origin: 'Turbat, Balochistan',
      description:
        'Carefully hand-pitted dark Muzawati dates ready straight from the box for smoothies, kids’ lunchboxes, energy bites, and effortless entertaining.',
      pricePerKg: 1780,
      weights: ['500g', '1kg', '2kg'],
      stockKg: 95,
      imageUrl: '/src/assets/images/product_muzawati_dates_1797262667129.jpg',
      storageInstructions: 'Refrigerate in an airtight jar for up to 8 months.',
      packagingDetails: 'Nitrogen-flushed freshness tray with resealable lid.',
      featured: false,
      active: true,
    },
    {
      id: 'prod-premium-amber-select',
      name: 'Turbat Export Gold Select',
      categoryId: 'cat-premium',
      categoryName: 'Premium Dates',
      variety: 'Extra-Large Begum Jangi',
      origin: 'Absor Orchard Estate, Turbat',
      description:
        'Our top 5% optical and hand-graded jumbo dates from Absor groves in Turbat. Uniform amber sheen, supple bite, and zero skin separation.',
      pricePerKg: 2100,
      weights: ['500g', '1kg', '2kg', '5kg'],
      stockKg: 54,
      imageUrl: '/src/assets/images/product_begum_jangi_1797262665256.jpg',
      storageInstructions: 'Store at 4°C–8°C for optimal gloss and chew.',
      packagingDetails: 'Rigid matte-finish 1kg giftable carton with inner moisture seal.',
      featured: true,
      active: true,
      badgeText: 'Export Grade',
    },
    {
      id: 'prod-wholesale-family-carton',
      name: 'Family & Retail Master Carton',
      categoryId: 'cat-wholesale',
      categoryName: 'Wholesale Packages',
      variety: 'Mixed Begum Jangi & Rabai',
      origin: 'Turbat, District Kech',
      description:
        'Designed for large households, Ramadan charity packs, and regional retailers across Pakistan. Direct orchard pricing with sealed 5kg corrugated master cartons.',
      pricePerKg: 880,
      weights: ['5kg'],
      stockKg: 420,
      imageUrl: '/src/assets/images/story_kech_oasis_1797262666849.jpg',
      storageInstructions: 'Stack in a cool, dry storeroom below 22°C.',
      packagingDetails: 'Double-walled 5kg export corrugated carton with food-safe poly liner.',
      featured: false,
      active: true,
      badgeText: 'Bulk Value',
    },
  ];

  const users: StoredUser[] = [
    {
      id: 'usr-admin-1',
      fullName: 'Usman Baloch (Owner)',
      email: 'admin@turbatharvest.pk',
      phone: '0321-8104590',
      role: 'admin',
      province: 'Balochistan',
      city: 'Turbat',
      address: 'Main Bazaar, Kech Oasis Road, Turbat',
      postalCode: '92600',
      savedAddresses: [
        {
          id: 'addr-admin-1',
          label: 'Orchard Office',
          province: 'Balochistan',
          city: 'Turbat',
          address: 'Main Bazaar, Kech Oasis Road, Turbat',
          postalCode: '92600',
        },
      ],
      passwordHash: hashPassword('TurbatAdmin2026!'),
      createdAt: '2026-10-01T09:00:00.000Z',
    },
    {
      id: 'usr-cust-1',
      fullName: 'Ayesha Khan',
      email: 'ayesha.khan@example.pk',
      phone: '0300-4129876',
      role: 'customer',
      province: 'Sindh',
      city: 'Karachi',
      address: 'House 14-B, Street 6, DHA Phase 6',
      postalCode: '75500',
      savedAddresses: [
        {
          id: 'addr-1',
          label: 'Home — DHA Phase 6',
          province: 'Sindh',
          city: 'Karachi',
          address: 'House 14-B, Street 6, DHA Phase 6',
          postalCode: '75500',
        },
        {
          id: 'addr-2',
          label: 'Parents Home — Quetta',
          province: 'Balochistan',
          city: 'Quetta',
          address: '42 Zarghoon Road, Model Town',
          postalCode: '87300',
        },
      ],
      passwordHash: hashPassword('Customer123!'),
      createdAt: '2026-11-12T14:20:00.000Z',
    },
    {
      id: 'usr-cust-2',
      fullName: 'Tariq Mahmood',
      email: 'tariq.mahmood@example.pk',
      phone: '0333-5521044',
      role: 'customer',
      province: 'Punjab',
      city: 'Lahore',
      address: '218 Block H, Johar Town',
      postalCode: '54782',
      savedAddresses: [
        {
          id: 'addr-3',
          label: 'Residence',
          province: 'Punjab',
          city: 'Lahore',
          address: '218 Block H, Johar Town',
          postalCode: '54782',
        },
      ],
      passwordHash: hashPassword('Customer123!'),
      createdAt: '2026-11-28T11:05:00.000Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ORD-1001',
      userId: 'usr-cust-1',
      customerName: 'Ayesha Khan',
      customerPhone: '0300-4129876',
      customerEmail: 'ayesha.khan@example.pk',
      province: 'Sindh',
      city: 'Karachi',
      address: 'House 14-B, Street 6, DHA Phase 6',
      postalCode: '75500',
      orderNotes: 'Please pack carefully for family gift.',
      items: [
        {
          productId: 'prod-begum-jangi-royal',
          productName: 'Begum Jangi Reserve',
          variety: 'Begum Jangi (Grade A)',
          weight: '2kg',
          weightKg: 2,
          quantity: 1,
          unitPrice: 2810,
          subtotal: 2810,
          imageUrl: '/src/assets/images/product_begum_jangi_1797262665256.jpg',
        },
        {
          productId: 'prod-royal-stuffed-gift',
          productName: 'Kech Walnut & Almond Gift Box',
          variety: 'Begum Jangi & Muzawati Assortment',
          weight: '1kg',
          weightKg: 1,
          quantity: 1,
          unitPrice: 3400,
          subtotal: 3400,
          imageUrl: '/src/assets/images/product_gift_box_1797262667542.jpg',
        },
      ],
      subtotal: 6210,
      discountAmount: 621,
      promoCode: 'TURBAT10',
      deliveryFee: 430,
      totalAmount: 6019,
      paymentMethod: 'Bank Transfer',
      paymentStatus: 'Paid',
      transactionRef: 'HBL-984210',
      orderStatus: 'Delivered',
      createdAt: '2026-12-02T10:15:00.000Z',
      updatedAt: '2026-12-06T16:40:00.000Z',
    },
    {
      id: 'ORD-1002',
      userId: 'usr-cust-2',
      customerName: 'Tariq Mahmood',
      customerPhone: '0333-5521044',
      customerEmail: 'tariq.mahmood@example.pk',
      province: 'Punjab',
      city: 'Lahore',
      address: '218 Block H, Johar Town',
      postalCode: '54782',
      orderNotes: '',
      items: [
        {
          productId: 'prod-muzawati-velvet',
          productName: 'Muzawati Velvet Dark',
          variety: 'Muzawati (Jumbo)',
          weight: '2kg',
          weightKg: 2,
          quantity: 2,
          unitPrice: 3200,
          subtotal: 6400,
          imageUrl: '/src/assets/images/product_muzawati_dates_1797262667129.jpg',
        },
      ],
      subtotal: 6400,
      discountAmount: 0,
      promoCode: null,
      deliveryFee: 510,
      totalAmount: 6910,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      transactionRef: '',
      orderStatus: 'Shipped',
      createdAt: '2026-12-10T08:30:00.000Z',
      updatedAt: '2026-12-12T12:10:00.000Z',
    },
    {
      id: 'ORD-1003',
      userId: 'usr-cust-1',
      customerName: 'Ayesha Khan',
      customerPhone: '0300-4129876',
      customerEmail: 'ayesha.khan@example.pk',
      province: 'Balochistan',
      city: 'Quetta',
      address: '42 Zarghoon Road, Model Town',
      postalCode: '87300',
      orderNotes: 'Call before delivery.',
      items: [
        {
          productId: 'prod-organic-karez',
          productName: 'Karez Certified Organic Begum Jangi',
          variety: 'Organic Begum Jangi',
          weight: '1kg',
          weightKg: 1,
          quantity: 2,
          unitPrice: 1850,
          subtotal: 3700,
          imageUrl: '/src/assets/images/product_begum_jangi_1797262665256.jpg',
        },
      ],
      subtotal: 3700,
      discountAmount: 0,
      promoCode: null,
      deliveryFee: 280,
      totalAmount: 3980,
      paymentMethod: 'Mobile Wallet',
      paymentStatus: 'Paid',
      transactionRef: 'JC-771204',
      orderStatus: 'Confirmed',
      createdAt: '2026-12-13T11:20:00.000Z',
      updatedAt: '2026-12-13T15:00:00.000Z',
    },
    {
      id: 'ORD-1004',
      userId: null,
      customerName: 'Sanaullah Rind',
      customerPhone: '0322-2984411',
      customerEmail: 'sanaullah@rindtraders.pk',
      province: 'Balochistan',
      city: 'Turbat',
      address: 'Airport Road, Opposite District Council',
      postalCode: '92600',
      orderNotes: 'Local same-day drop.',
      items: [
        {
          productId: 'prod-wholesale-family-carton',
          productName: 'Family & Retail Master Carton',
          variety: 'Mixed Begum Jangi & Rabai',
          weight: '5kg',
          weightKg: 5,
          quantity: 2,
          unitPrice: 4140,
          subtotal: 8280,
          imageUrl: '/src/assets/images/story_kech_oasis_1797262666849.jpg',
        },
      ],
      subtotal: 8280,
      discountAmount: 0,
      promoCode: null,
      deliveryFee: 0,
      totalAmount: 8280,
      paymentMethod: 'Cash on Delivery',
      paymentStatus: 'Pending',
      transactionRef: '',
      orderStatus: 'Pending',
      createdAt: '2026-12-14T06:45:00.000Z',
      updatedAt: '2026-12-14T06:45:00.000Z',
    },
  ];

  const reviews: Review[] = [
    {
      id: 'rev-1',
      productId: 'prod-begum-jangi-royal',
      userId: 'usr-cust-1',
      authorName: 'Ayesha Khan',
      authorCity: 'Karachi',
      rating: 5,
      comment:
        'Previously bought supermarket dates that were dry and overly sugary. These Begum Jangi dates arrived soft, glossy, and tasted genuinely fresh from the grove.',
      verifiedPurchase: true,
      createdAt: '2026-12-07T09:10:00.000Z',
    },
    {
      id: 'rev-2',
      productId: 'prod-muzawati-velvet',
      userId: 'usr-cust-2',
      authorName: 'Tariq Mahmood',
      authorCity: 'Lahore',
      rating: 5,
      comment:
        'The cushioned tray arrived intact in Lahore in three days. Rich mahogany color and zero added glucose syrup.',
      verifiedPurchase: true,
      createdAt: '2026-12-11T17:45:00.000Z',
    },
    {
      id: 'rev-3',
      productId: 'prod-royal-stuffed-gift',
      userId: 'usr-cust-1',
      authorName: 'Dr. Kamran Siddiqui',
      authorCity: 'Islamabad',
      rating: 5,
      comment:
        'Ordered 12 wooden boxes for our hospital department colleagues. Every single box had crisp almonds and clean presentation.',
      verifiedPurchase: true,
      createdAt: '2026-12-09T13:00:00.000Z',
    },
  ];

  const promoCodes: PromoCode[] = [
    {
      code: 'TURBAT10',
      discountPercent: 10,
      minSubtotal: 3000,
      active: true,
      description: '10% off orders above PKR 3,000',
    },
    {
      code: 'KECH15',
      discountPercent: 15,
      minSubtotal: 6000,
      active: true,
      description: '15% off bulk & gift orders above PKR 6,000',
    },
  ];

  const siteContent: SiteContent = {
    heroHeadline: 'Experience the Natural Taste of Turbat.',
    heroSubtext:
      'Discover quality dates sourced from the date-growing region of Turbat, Balochistan. Explore our varieties and order fresh dates delivered to your doorstep.',
    promoBannerText: 'Free Turbat & District Kech local delivery on orders over PKR 5,000 · Use code TURBAT10 for 10% off',
    promoBannerActive: true,
    aboutTitle: 'Rooted in the Palm Groves of District Kech',
    aboutStory:
      'Turbat sits at the heart of the Kech River oasis, where centuries-old karez irrigation channels nourish Pakistan’s finest date palms. For generations, our family growers in Absor, Tump, and Dasht have harvested Begum Jangi, Muzawati, Aseel, and Rabai dates by hand at peak golden maturity.',
    aboutMission:
      'To connect Turbat’s local date farmers directly with households, gift buyers, and retailers across Pakistan—preserving orchard freshness, fair grower pricing, and hygienic grading.',
    aboutVision:
      'Bringing the Natural Taste of Turbat’s Dates to Every Home in Pakistan.',
    phone: '+92 321 8104590',
    whatsapp: '+92 321 8104590',
    email: 'orders@turbatharvest.pk',
    businessAddress: 'Main Bazaar, Kech Oasis Road, Turbat, District Kech, Balochistan 92600',
  };

  const inquiries: ContactInquiry[] = [
    {
      id: 'inq-1',
      name: 'Faisal Enterprises Karachi',
      phone: '0321-2240981',
      email: 'procurement@faisaltraders.pk',
      inquiryType: 'Corporate Gifting',
      message: 'Looking for 40 custom-engraved 1kg gift boxes for upcoming annual conference in Islamabad.',
      createdAt: '2026-12-12T10:15:00.000Z',
      status: 'New',
    },
  ];

  return {
    categories,
    products,
    users,
    orders,
    reviews,
    promoCodes,
    siteContent,
    inquiries,
    nextOrderNum: 1005,
  };
}

let cachedState: DatabaseState | null = null;

export function getStore(): DatabaseState {
  if (cachedState) return cachedState;
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedState = JSON.parse(raw) as DatabaseState;
      return cachedState;
    } catch {
      // Fallback to fresh seed if corrupted
    }
  }
  cachedState = createInitialState();
  saveStore(cachedState);
  return cachedState;
}

export function saveStore(state: DatabaseState): void {
  ensureDataDir();
  cachedState = state;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}
