export type RoleName = 'CUSTOMER' | 'ADMIN' | 'STAFF';
export type ProductBadge = 'NEW' | 'SALE' | 'LIMITED';
export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUNDED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  avatarUrl: string | null;
  role: RoleName;
  createdAt: string;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
  productCount: number;
}

export interface ProductImage {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string | null;
  price: number;
  priceOverride: number | null;
  stock: number;
  reserved: number;
  availableStock: number;
  lowStockThreshold: number;
  inStock: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  brand: string;
  skuPrefix: string;
  shortDescription: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  badge: ProductBadge | null;
  isFeatured: boolean;
  isTrending: boolean;
  isActive: boolean;
  ratingAvg: number;
  reviewCount: number;
  category: { id: string; name: string; slug: string };
  images: ProductImage[];
  variants: ProductVariant[];
  totalStock: number;
  inStock: boolean;
  relatedProducts?: Product[];
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CartItem {
  id: string;
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  category: string;
  sku: string;
  size: string;
  color: string;
  colorHex: string | null;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
}

export interface CartSummary {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  shippingAmount: number;
  totalAmount: number;
  freeShippingRemaining: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  itemCount: number;
  summary: CartSummary;
}

export interface WishlistData {
  id: string;
  items: {
    id: string;
    addedAt: string;
    product: Product;
  }[];
}

export interface Coupon {
  id: string;
  code: string;
  description: string;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  usageLimit?: number | null;
  usedCount?: number;
  isActive?: boolean;
  expiresAt?: string | null;
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId: string;
  productName: string;
  brand: string;
  sku: string;
  size: string;
  color: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  currency: string;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  shippingAmount: number;
  totalAmount: number;
  couponCode: string | null;
  shippingAddress: {
    fullName: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  notes: string | null;
  trackingNumber: string | null;
  cancelledAt: string | null;
  createdAt: string;
  items: OrderItem[];
  user?: { id: string; firstName: string; lastName: string; email: string };
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  user: { id?: string; firstName: string; lastName: string; email?: string };
  product?: { id: string; name: string; slug: string };
}
