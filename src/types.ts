export type UserRole = 'customer' | 'admin';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod =
  | 'Cash on Delivery'
  | 'Bank Transfer'
  | 'Mobile Wallet'
  | 'Online Payment';

export type PaymentStatus = 'Pending' | 'Paid' | 'Failed';

export type WeightOption = '500g' | '1kg' | '2kg' | '5kg';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  categoryName: string;
  variety: string;
  origin: string;
  description: string;
  pricePerKg: number;
  weights: WeightOption[];
  stockKg: number;
  imageUrl: string;
  storageInstructions: string;
  packagingDetails: string;
  featured: boolean;
  active: boolean;
  badgeText?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
}

export interface PublicUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  savedAddresses: SavedAddress[];
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  variety: string;
  weight: WeightOption;
  weightKg: number;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  imageUrl: string;
}

export interface Order {
  id: string;
  userId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  province: string;
  city: string;
  address: string;
  postalCode: string;
  orderNotes: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  promoCode: string | null;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionRef: string;
  orderStatus: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string | null;
  authorName: string;
  authorCity: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface PromoCode {
  code: string;
  discountPercent: number;
  minSubtotal: number;
  active: boolean;
  description: string;
}

export interface SiteContent {
  heroHeadline: string;
  heroSubtext: string;
  promoBannerText: string;
  promoBannerActive: boolean;
  aboutTitle: string;
  aboutStory: string;
  aboutMission: string;
  aboutVision: string;
  phone: string;
  whatsapp: string;
  email: string;
  businessAddress: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  inquiryType: 'General' | 'Wholesale' | 'Corporate Gifting';
  message: string;
  createdAt: string;
  status: 'New' | 'Responded';
}

export interface CartItem {
  productId: string;
  weight: WeightOption;
  quantity: number;
}
