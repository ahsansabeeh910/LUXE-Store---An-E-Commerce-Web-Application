export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'LUXE Store E-Commerce API',
    version: '2.0.0',
    description:
      'Production-grade REST API for LUXE Store — authentication, catalog, inventory, cart, wishlist, server-authoritative checkout, Razorpay HMAC payment verification, reviews, coupons, and RBAC admin operations.'
  },
  servers: [{ url: '/api', description: 'LUXE Store API' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  },
  paths: {
    '/health': { get: { tags: ['System'], summary: 'Service & PostgreSQL health check', responses: { '200': { description: 'Healthy' } } } },
    '/auth/register': { post: { tags: ['Auth'], summary: 'Register customer account', responses: { '201': { description: 'Account created' }, '409': { description: 'Duplicate email' } } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Authenticate user and issue JWT + HttpOnly cookies', responses: { '200': { description: 'Authenticated' }, '401': { description: 'Invalid credentials' } } } },
    '/auth/refresh': { post: { tags: ['Auth'], summary: 'Rotate refresh token and issue new access token', responses: { '200': { description: 'Refreshed' } } } },
    '/auth/logout': { post: { tags: ['Auth'], summary: 'Revoke refresh token and clear auth cookies', responses: { '200': { description: 'Logged out' } } } },
    '/auth/forgot-password': { post: { tags: ['Auth'], summary: 'Generate expiring password reset token', responses: { '200': { description: 'Reset link dispatched' } } } },
    '/auth/reset-password': { post: { tags: ['Auth'], summary: 'Reset password using valid token', responses: { '200': { description: 'Password reset' } } } },
    '/auth/me': { get: { tags: ['Auth'], security: [{ bearerAuth: [] }], summary: 'Get authenticated profile', responses: { '200': { description: 'User profile' } } } },
    '/products': {
      get: { tags: ['Catalog'], summary: 'Filter, search, sort & paginate products', responses: { '200': { description: 'Paginated products' } } },
      post: { tags: ['Catalog'], security: [{ bearerAuth: [] }], summary: 'Create product (Admin/Staff)', responses: { '201': { description: 'Product created' } } }
    },
    '/products/slug/{slug}': { get: { tags: ['Catalog'], summary: 'Get product detail by slug with variants & related items', responses: { '200': { description: 'Product detail' } } } },
    '/products/{id}/reviews': {
      get: { tags: ['Reviews'], summary: 'List approved reviews for a product', responses: { '200': { description: 'Product reviews' } } },
      post: { tags: ['Reviews'], security: [{ bearerAuth: [] }], summary: 'Submit or update product review', responses: { '201': { description: 'Review saved' } } }
    },
    '/categories': { get: { tags: ['Catalog'], summary: 'List categories with live product counts', responses: { '200': { description: 'Categories' } } } },
    '/cart': {
      get: { tags: ['Cart'], summary: 'Get authenticated or guest session cart with server-calculated totals', responses: { '200': { description: 'Cart' } } },
      delete: { tags: ['Cart'], summary: 'Clear cart', responses: { '200': { description: 'Cart cleared' } } }
    },
    '/cart/items': { post: { tags: ['Cart'], summary: 'Add variant to cart with live stock validation', responses: { '201': { description: 'Updated cart' } } } },
    '/wishlist': { get: { tags: ['Wishlist'], security: [{ bearerAuth: [] }], summary: 'Get user wishlist', responses: { '200': { description: 'Wishlist' } } } },
    '/coupons/validate': { post: { tags: ['Coupons'], summary: 'Validate coupon code against subtotal', responses: { '200': { description: 'Discount preview' } } } },
    '/orders': {
      post: { tags: ['Orders'], security: [{ bearerAuth: [] }], summary: 'Create order with atomic stock deduction & server-side pricing', responses: { '201': { description: 'Order created' } } },
      get: { tags: ['Orders'], security: [{ bearerAuth: [] }], summary: 'List current user orders', responses: { '200': { description: 'Orders list' } } }
    },
    '/orders/{id}/cancel': { patch: { tags: ['Orders'], security: [{ bearerAuth: [] }], summary: 'Cancel pending/confirmed order and restore stock', responses: { '200': { description: 'Order cancelled' } } } },
    '/payments/create-order': { post: { tags: ['Payments'], security: [{ bearerAuth: [] }], summary: 'Create Razorpay payment order', responses: { '201': { description: 'Payment order initialized' } } } },
    '/payments/verify': { post: { tags: ['Payments'], security: [{ bearerAuth: [] }], summary: 'Verify Razorpay HMAC-SHA256 payment signature', responses: { '200': { description: 'Payment verified' } } } },
    '/payments/webhook': { post: { tags: ['Payments'], summary: 'Idempotent Razorpay webhook receiver', responses: { '200': { description: 'Webhook acknowledged' } } } },
    '/admin/dashboard': { get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Admin KPI metrics, low stock & recent orders', responses: { '200': { description: 'Dashboard data' } } } },
    '/admin/analytics': { get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'Live revenue series & category breakdown', responses: { '200': { description: 'Analytics data' } } } },
    '/admin/orders': { get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'List all platform orders', responses: { '200': { description: 'All orders' } } } },
    '/admin/users': { get: { tags: ['Admin'], security: [{ bearerAuth: [] }], summary: 'List registered users', responses: { '200': { description: 'All users' } } } }
  }
};
