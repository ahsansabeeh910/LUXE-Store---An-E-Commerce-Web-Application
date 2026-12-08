# LUXE Store — REST API Documentation

Interactive Swagger UI is served at **`GET /api/docs`** and raw OpenAPI 3.0 JSON at **`GET /api/docs.json`**.

All responses follow a consistent envelope:

```json
{ "success": true, "data": { ... } }
```
```json
{ "success": false, "error": { "code": "ERROR_CODE", "message": "Human readable message", "details": {} } }
```

## Endpoints Reference

### System
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Server and live PostgreSQL connectivity check |
| `GET` | `/api/docs` | Public | Swagger OpenAPI documentation UI |

### Authentication & Profile
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register` | Public | Create customer account, issue JWT & HttpOnly cookies |
| `POST` | `/api/auth/login` | Public | Authenticate user, rotate session |
| `POST` | `/api/auth/refresh` | Cookie/Body | Rotate refresh token & mint fresh access token |
| `POST` | `/api/auth/logout` | Cookie | Revoke refresh token & clear auth cookies |
| `POST` | `/api/auth/forgot-password` | Public | Issue expiring 30-min reset token via Nodemailer |
| `POST` | `/api/auth/reset-password` | Public | Reset password & revoke active sessions |
| `GET` | `/api/auth/me` | Bearer/Cookie | Return authenticated user profile |
| `PATCH` | `/api/auth/me` | Bearer/Cookie | Update first name, last name, phone |

### Products, Categories & Inventory
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/products` | Public | Filter (`category`, `brand`, `badge`, `minPrice`, `maxPrice`, `minRating`, `inStock`, `search`), sort, paginate |
| `GET` | `/api/products/facets` | Public | Available brands, price bounds, totals |
| `GET` | `/api/products/suggestions?q=` | Public | Instant search autocomplete |
| `GET` | `/api/products/slug/:slug` | Public | Full product detail with variants, stock, related items |
| `GET` | `/api/products/:id` | Public | Full product detail by UUID |
| `POST` | `/api/products` | `ADMIN`/`STAFF` | Create product with images, variants & initial inventory |
| `PUT` | `/api/products/:id` | `ADMIN`/`STAFF` | Update product metadata |
| `PATCH` | `/api/products/variants/:variantId/inventory` | `ADMIN`/`STAFF` | Update variant stock & low-stock threshold |
| `DELETE` | `/api/products/:id` | `ADMIN` | Soft-archive (if ordered) or delete product |
| `GET` | `/api/categories` | Public | List categories with live active product counts |

### Cart, Wishlist, Addresses & Coupons
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/cart` | Optional | Get user or guest session cart with server pricing |
| `POST` | `/api/cart/items` | Optional | Add variant with live stock validation |
| `PATCH` | `/api/cart/items/:id` | Optional | Update quantity (0 removes item) |
| `DELETE` | `/api/cart/items/:id` | Optional | Remove line item |
| `DELETE` | `/api/cart` | Optional | Clear bag |
| `POST` | `/api/cart/merge` | Authenticated | Merge guest session cart into user cart |
| `GET/POST/DELETE` | `/api/wishlist` | Authenticated | Manage saved wishlist products |
| `GET/POST/PATCH/DELETE` | `/api/addresses` | Authenticated | Manage saved shipping addresses |
| `GET` | `/api/coupons/active` | Public | List active storefront privilege codes |
| `POST` | `/api/coupons/validate` | Public | Validate coupon code & calculate discount |

### Orders, Payments & Reviews
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/orders` | Authenticated | Create order (atomic stock deduction + server pricing) |
| `GET` | `/api/orders` | Authenticated | Paginated customer order history |
| `GET` | `/api/orders/:id` | Owner/Admin | Fetch order details |
| `PATCH` | `/api/orders/:id/cancel` | Owner/Admin | Cancel unshipped order & restore stock |
| `POST` | `/api/payments/create-order` | Authenticated | Initialize Razorpay payment order (idempotent) |
| `POST` | `/api/payments/verify` | Authenticated | Verify Razorpay HMAC-SHA256 signature & capture order |
| `POST` | `/api/payments/webhook` | Razorpay Sig | Idempotent webhook handler (`payment.captured`, `payment.failed`) |
| `GET` | `/api/products/:id/reviews` | Public | Approved product reviews |
| `POST` | `/api/products/:id/reviews` | Authenticated | Submit/update review with verified buyer check |
| `POST` | `/api/newsletter/subscribe` | Public | Subscribe email to Private Dispatch |

### Admin Management (`ADMIN` Role Only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/admin/dashboard` | Live revenue, order counts, customer count, low-stock SKUs, recent orders |
| `GET` | `/api/admin/analytics` | Daily revenue time-series & category sales breakdown |
| `GET/PATCH` | `/api/admin/orders` | List all orders & update fulfillment status / tracking number |
| `GET` | `/api/admin/users` | Customer & staff directory with order/review counts |
| `GET/POST/PATCH` | `/api/admin/coupons` | List, create, and toggle privilege coupons |
| `GET/PATCH` | `/api/admin/reviews` | Moderate review visibility & recompute product ratings |
