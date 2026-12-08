# LUXE Store — Database Schema & Design

Database Engine: **PostgreSQL 16** managed with **Prisma ORM** (`server/prisma/schema.prisma`).

## Entity Relationship Overview

```mermaid
erDiagram
  Role ||--o{ User : assigns
  User ||--o{ Address : owns
  User ||--o| Cart : has
  User ||--o| Wishlist : has
  User ||--o{ Order : places
  User ||--o{ Review : writes
  User ||--o{ RefreshToken : holds
  Category ||--o{ Product : contains
  Product ||--o{ ProductImage : has
  Product ||--o{ ProductVariant : defines
  ProductVariant ||--|| Inventory : tracks
  Cart ||--o{ CartItem : holds
  ProductVariant ||--o{ CartItem : referenced_by
  Wishlist ||--o{ WishlistItem : holds
  Product ||--o{ WishlistItem : saved_in
  Order ||--o{ OrderItem : includes
  Order ||--o{ Payment : settles_via
  Coupon ||--o{ CouponRedemption : tracks
  Order ||--o| CouponRedemption : applies
```

## Core Tables & Invariants

| Table | Purpose | Key Constraints & Indexes |
|-------|---------|---------------------------|
| `Role` | RBAC definitions (`CUSTOMER`, `ADMIN`, `STAFF`) | Unique `name` |
| `User` | Customer & admin accounts | Unique `email`, FK `roleId`, index on `roleId`, `createdAt` |
| `RefreshToken` | Rotating refresh token hashes | Unique `tokenHash`, cascade delete on `userId` |
| `PasswordResetToken` | Expiring 30-min reset token hashes | Unique `tokenHash`, `expiresAt`, `usedAt` |
| `Address` | Saved customer shipping addresses | FK `userId` cascade, `isDefault` |
| `Category` | Storefront departments | Unique `name`, unique `slug` |
| `Product` | Master catalog products | Unique `slug`, `skuPrefix`, `DECIMAL(12,2)` prices, composite indexes `(categoryId, isActive)`, `(isFeatured, isActive)` |
| `ProductImage` | Ordered product gallery assets | FK `productId` cascade, index `(productId, sortOrder)` |
| `ProductVariant` | Size/color SKUs with optional price override | Unique `sku`, unique `(productId, size, color)` |
| `Inventory` | Live stock & low-stock alerts per variant | Unique `variantId`, SQL `CHECK` constraints (`quantity >= 0`, `reserved >= 0`, `reserved <= quantity`) |
| `Cart` / `CartItem` | Authenticated (`userId`) or guest (`sessionId`) bags | Unique `(cartId, variantId)`, SQL `CHECK (quantity > 0)` |
| `Wishlist` / `WishlistItem` | Saved customer shortlist | Unique `(wishlistId, productId)` |
| `Coupon` / `CouponRedemption` | Discount rules & redemption ledger | Unique `code`, `DECIMAL(12,2)` values, unique `orderId` |
| `Order` / `OrderItem` | Immutable order snapshots & pricing breakdown | Unique `orderNumber`, `DECIMAL(12,2)` totals, SQL `CHECK` non-negative totals & positive quantities |
| `Payment` | Razorpay/COD attempts, signatures & idempotency keys | Unique `providerOrderId`, `providerPaymentId`, `idempotencyKey` |
| `Review` | Product ratings with verified-buyer flag & moderation | Unique `(productId, userId)`, SQL `CHECK (rating BETWEEN 1 AND 5)` |
| `NewsletterSubscriber` | Private dispatch email list | Unique `email` |

## Concurrency & Data Integrity

1. **Atomic Stock Deduction**: Order placement executes `UPDATE "Inventory" SET quantity = quantity - $qty WHERE "variantId" = $id AND quantity >= $qty` inside a `prisma.$transaction`. Simultaneous orders competing for the last item cannot oversell or produce negative stock.
2. **Database-Level `CHECK` Constraints**: Applied via migration `20261208065300_add_check_constraints` so domain invariants hold even outside the ORM.
3. **Exact Monetary Precision**: All monetary columns use `DECIMAL(12,2)` (never IEEE-754 floats).
