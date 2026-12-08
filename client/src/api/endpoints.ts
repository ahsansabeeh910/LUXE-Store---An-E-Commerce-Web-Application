import { api } from './client';
import type {
  Address,
  Cart,
  Category,
  Coupon,
  Order,
  OrderStatus,
  PaginatedResponse,
  Product,
  Review,
  User,
  WishlistData
} from '../types';

export interface ProductQueryParams {
  search?: string;
  category?: string;
  brand?: string;
  badge?: string;
  featured?: boolean;
  trending?: boolean;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  sort?: string;
  page?: number;
  limit?: number;
}

function toQueryString(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      sp.set(k, String(v));
    }
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export const authApi = {
  register: (payload: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone?: string;
  }) => api.post<{ user: User; accessToken: string }>('/auth/register', payload),

  login: (payload: { email: string; password: string }) =>
    api.post<{ user: User; accessToken: string }>('/auth/login', payload),

  refresh: () => api.post<{ user: User; accessToken: string }>('/auth/refresh'),
  logout: () => api.post<{ loggedOut: boolean }>('/auth/logout'),
  me: () => api.get<{ user: User }>('/auth/me'),
  updateProfile: (payload: { firstName?: string; lastName?: string; phone?: string | null }) =>
    api.patch<{ user: User }>('/auth/me', payload),
  forgotPassword: (email: string) =>
    api.post<{ sent: boolean; devResetToken?: string }>('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    api.post<{ reset: boolean }>('/auth/reset-password', { token, password })
};

export const productsApi = {
  list: (params: ProductQueryParams = {}) =>
    api.get<PaginatedResponse<Product>>(`/products${toQueryString(params as Record<string, unknown>)}`),
  facets: () =>
    api.get<{ brands: string[]; minPrice: number; maxPrice: number; totalProducts: number; saleCount: number }>(
      '/products/facets'
    ),
  suggestions: (q: string) =>
    api.get<{ id: string; name: string; slug: string; brand: string; price: number; imageUrl: string }[]>(
      `/products/suggestions?q=${encodeURIComponent(q)}`
    ),
  getBySlug: (slug: string) => api.get<Product>(`/products/slug/${encodeURIComponent(slug)}`),
  getById: (id: string) => api.get<Product>(`/products/${id}`),
  create: (payload: unknown) => api.post<Product>('/products', payload),
  update: (id: string, payload: unknown) => api.put<Product>(`/products/${id}`, payload),
  remove: (id: string) => api.delete<{ deleted: boolean }>(`/products/${id}`),
  updateInventory: (variantId: string, quantity: number, lowStockThreshold?: number) =>
    api.patch(`/products/variants/${variantId}/inventory`, { quantity, lowStockThreshold })
};

export const categoriesApi = {
  list: () => api.get<Category[]>('/categories'),
  create: (payload: { name: string; slug: string; description?: string; imageUrl?: string }) =>
    api.post<Category>('/categories', payload)
};

export const cartApi = {
  get: () => api.get<Cart>('/cart'),
  addItem: (variantId: string, quantity = 1) => api.post<Cart>('/cart/items', { variantId, quantity }),
  updateItem: (itemId: string, quantity: number) => api.patch<Cart>(`/cart/items/${itemId}`, { quantity }),
  removeItem: (itemId: string) => api.delete<Cart>(`/cart/items/${itemId}`),
  clear: () => api.delete<Cart>('/cart'),
  merge: (sessionId?: string) => api.post<Cart>('/cart/merge', { sessionId })
};

export const wishlistApi = {
  get: () => api.get<WishlistData>('/wishlist'),
  add: (productId: string) => api.post<WishlistData>('/wishlist/items', { productId }),
  remove: (productId: string) => api.delete<WishlistData>(`/wishlist/items/${productId}`)
};

export const couponsApi = {
  active: () => api.get<Coupon[]>('/coupons/active'),
  validate: (code: string, subtotal: number) =>
    api.post<{ coupon: Coupon; discountAmount: number }>('/coupons/validate', { code, subtotal })
};

export const addressesApi = {
  list: () => api.get<Address[]>('/addresses'),
  create: (payload: Omit<Address, 'id'>) => api.post<Address>('/addresses', payload),
  update: (id: string, payload: Partial<Omit<Address, 'id'>>) => api.patch<Address>(`/addresses/${id}`, payload),
  remove: (id: string) => api.delete<{ deleted: boolean }>(`/addresses/${id}`)
};

export const ordersApi = {
  create: (payload: {
    addressId?: string;
    shippingAddress?: Omit<Address, 'id' | 'label' | 'isDefault'>;
    couponCode?: string;
    notes?: string;
    paymentMethod?: 'RAZORPAY' | 'COD';
  }) => api.post<Order>('/orders', payload),
  list: (page = 1, limit = 10) => api.get<PaginatedResponse<Order>>(`/orders?page=${page}&limit=${limit}`),
  getById: (id: string) => api.get<Order>(`/orders/${id}`),
  cancel: (id: string) => api.patch<Order>(`/orders/${id}/cancel`)
};

export const paymentsApi = {
  createOrder: (orderId: string, idempotencyKey?: string) =>
    api.post<{
      paymentId: string;
      razorpayOrderId: string;
      amount: number;
      currency: string;
      keyId: string;
      mode: 'live-razorpay' | 'test-sandbox';
      orderNumber: string;
    }>('/payments/create-order', { orderId, idempotencyKey }),
  verify: (payload: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) => api.post('/payments/verify', payload),
  sandboxAuthorize: (orderId: string, razorpayOrderId: string) =>
    api.post<{
      verified: boolean;
      orderId: string;
      orderNumber: string;
      paymentStatus: string;
      orderStatus: string;
      razorpayPaymentId: string;
    }>('/payments/sandbox-authorize', { orderId, razorpayOrderId })
};

export const reviewsApi = {
  list: (productId: string) => api.get<Review[]>(`/products/${productId}/reviews`),
  submit: (productId: string, payload: { rating: number; title: string; comment: string }) =>
    api.post<Review>(`/products/${productId}/reviews`, payload)
};

export const newsletterApi = {
  subscribe: (email: string) => api.post<{ email: string; subscribed: boolean }>('/newsletter/subscribe', { email })
};

export const adminApi = {
  dashboard: () =>
    api.get<{
      metrics: {
        totalRevenue: number;
        totalOrders: number;
        totalCustomers: number;
        totalProducts: number;
        lowStockCount: number;
      };
      ordersByStatus: { status: string; count: number }[];
      lowStockItems: {
        variantId: string;
        sku: string;
        size: string;
        color: string;
        quantity: number;
        lowStockThreshold: number;
        product: { id: string; name: string; brand: string; slug: string };
      }[];
      recentOrders: {
        id: string;
        orderNumber: string;
        customerName: string;
        customerEmail: string;
        status: OrderStatus;
        paymentStatus: string;
        totalAmount: number;
        itemCount: number;
        createdAt: string;
      }[];
    }>('/admin/dashboard'),
  analytics: () =>
    api.get<{
      revenueSeries: { date: string; revenue: number; orders: number }[];
      categorySales: { category: string; revenue: number; units: number }[];
    }>('/admin/analytics'),
  orders: (page = 1, limit = 25) => api.get<PaginatedResponse<Order>>(`/admin/orders?page=${page}&limit=${limit}`),
  updateOrder: (id: string, payload: { status: OrderStatus; trackingNumber?: string | null }) =>
    api.patch(`/admin/orders/${id}`, payload),
  users: () =>
    api.get<
      {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        phone: string | null;
        role: string;
        isActive: boolean;
        orderCount: number;
        reviewCount: number;
        createdAt: string;
      }[]
    >('/admin/users'),
  coupons: () => api.get<Coupon[]>('/admin/coupons'),
  createCoupon: (payload: {
    code: string;
    description: string;
    discountType: 'PERCENTAGE' | 'FIXED';
    discountValue: number;
    minOrderAmount: number;
    maxDiscountAmount?: number | null;
    usageLimit?: number | null;
  }) => api.post<Coupon>('/admin/coupons', payload),
  toggleCoupon: (id: string) => api.patch(`/admin/coupons/${id}/toggle`),
  reviews: () => api.get<Review[]>('/admin/reviews'),
  moderateReview: (id: string, isApproved: boolean) => api.patch(`/admin/reviews/${id}/moderate`, { isApproved })
};
