# LUXE Store — System Architecture

## High-Level Topology

```mermaid
flowchart LR
  User["Browser / Mobile Client"] -->|HTTPS| Frontend["React 19 + Vite SPA (Vercel)"]
  Frontend -->|REST JSON + HttpOnly Cookies| API["Express + TypeScript API (Node.js)"]
  API -->|Prisma ORM + Transactions| DB[("PostgreSQL 16")]
  API -->|TTL Cache / Redis| Cache[("Cache Layer")]
  API -->|HMAC-SHA256 Signed Orders & Webhooks| Razorpay["Razorpay Payment Gateway"]
  API -->|Media Upload & CDN| Cloudinary["Cloudinary"]
  API -->|Transactional Emails| SMTP["Nodemailer SMTP"]
```

## Backend Layered Design (`server/src/`)

Every HTTP request follows a strict one-way dependency flow:

1. **Middleware Layer**: Helmet security headers, strict CORS, gzip compression, cookie parsing, `1mb` JSON payload cap (preserving `rawBody` for webhook HMAC verification), rate limiting (`apiLimiter`, `authLimiter`), JWT authentication (`authenticate`, `optionalAuth`), RBAC (`requireRoles`), and Zod request validation (`validate`).
2. **Route & Controller Layer**: Thin HTTP adapters that parse typed inputs and return consistent `{ success, data }` or `{ success: false, error: { code, message, details } }` JSON envelopes.
3. **Service Layer**: Encapsulates all domain rules — bcrypt hashing, rotating refresh tokens, server-side pricing/GST/coupon calculations, atomic Prisma `$transaction` stock deduction, Razorpay cryptographic verification, and email dispatch.
4. **Repository Layer**: Composes N+1-free Prisma queries (`include` / `select`), dynamic filtering, sorting, pagination, and Decimal-to-number serialization.
5. **Centralized Error Handler**: Translates `AppError`, `ZodError`, and Prisma errors (`P2002`, `P2025`, `P2003`) into clean HTTP status codes without leaking internal stack traces in production.

## Frontend Architecture (`client/src/`)

- **Server State**: Managed by **TanStack Query v5** (`products`, `categories`, `cart`, `wishlist`, `orders`, `admin`) with automatic cache invalidation on mutations.
- **Client State**: Managed by **Zustand** (`useAuthStore` for in-memory access token + session hydration via `HttpOnly` refresh cookie; `useUiStore` for theme, drawers, toasts, and recently viewed items).
- **Code Splitting**: `HomePage` loads eagerly for instant LCP, while secondary and heavy routes (`AdminDashboardPage` with Recharts, `ProductDetailPage`, `CheckoutPage`, `AccountPage`) load on-demand via `React.lazy`.
- **Silent Token Refresh**: `api/client.ts` intercepts `401` responses, invokes `POST /api/auth/refresh` using the `HttpOnly` refresh cookie, updates the in-memory access token, and transparently retries the request.
