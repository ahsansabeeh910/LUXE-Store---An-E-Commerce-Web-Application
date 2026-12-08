<div align="center">

# LUXE Store

### Premium Full-Stack Luxury E-Commerce Platform

[![React 19](https://img.shields.io/badge/React-19-141410?style=for-the-badge&logo=react&logoColor=c9a96e)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-141410?style=for-the-badge&logo=typescript&logoColor=c9a96e)](https://www.typescriptlang.org)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-141410?style=for-the-badge&logo=tailwindcss&logoColor=c9a96e)](https://tailwindcss.com)
[![Node.js & Express](https://img.shields.io/badge/Express-API-141410?style=for-the-badge&logo=express&logoColor=c9a96e)](https://expressjs.com)
[![PostgreSQL 16](https://img.shields.io/badge/PostgreSQL-16-141410?style=for-the-badge&logo=postgresql&logoColor=c9a96e)](https://www.postgresql.org)
[![Prisma ORM](https://img.shields.io/badge/Prisma-ORM-141410?style=for-the-badge&logo=prisma&logoColor=c9a96e)](https://www.prisma.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-c9a96e?style=for-the-badge)](LICENSE)

*Curated horology, Italian tailoring, haute parfumerie, Goodyear-welted footwear, and botanical wellness — engineered as a production-grade full-stack commerce platform.*

</div>

---

## Visual Preview

### Editorial Homepage (Obsidian & Champagne Theme)
![LUXE Store Homepage](docs/screenshots/home-hero.png)

### Live Backend-Filtered Archive & Catalog
![LUXE Store Shop Archive](docs/screenshots/shop-archive.png)

### Product Detail, Variant Selector & Verified Reviews
![LUXE Store Product Detail](docs/screenshots/product-detail.png)

### RBAC Admin Console & Live PostgreSQL Analytics
![LUXE Store Admin Console](docs/screenshots/admin-dashboard.png)

---

## Key Features

### Customer Experience
- **Editorial Luxury UI**: Signature obsidian & champagne-gold design system with complementary warm ivory light theme, `Playfair Display` + `DM Sans` typography, and responsive mobile-first layouts.
- **Full-Stack Catalog & Filtering**: Real PostgreSQL filtering by category, brand/house, price range, minimum rating, edition badge (`NEW`, `SALE`, `LIMITED`), and live stock availability; Grid & List view toggle; pagination; debounced search with live backend suggestions.
- **Product Detail & Variants**: Multi-image zoomable gallery, independent Size and Colorway swatch selection with per-SKU stock validation, verified buyer reviews, related pieces, recently viewed tracking, and JSON-LD `Product` structured data.
- **Persistent Cart & Wishlist**: Guest session cart automatically persisted in PostgreSQL and merged upon sign-in; authenticated Wishlist synced across devices.
- **Server-Authoritative Checkout & Payments**: Address book selection or creation, coupon validation (`LUXE10`, `WELCOME150`, `ATELIER20`), server-recalculated subtotal/18% GST/shipping, atomic inventory deduction preventing concurrent overselling, and **Razorpay HMAC-SHA256** payment & idempotent webhook verification.
- **Client Account Suite**: Profile management, address book CRUD, order history, order tracking numbers, and self-service order cancellation with automatic inventory restoration.

### Admin & Operations
- **Role-Based Admin Console (`/admin`)**: Protected by JWT + `ADMIN` RBAC middleware.
- **Live Database Analytics**: Real-time KPIs (revenue, orders, customers, products, low-stock alerts), Revenue Trajectory area chart, and Sales by Category bar chart powered directly by PostgreSQL aggregations.
- **Full Management**: Order fulfillment status transitions, product creation, inline variant inventory adjustments, coupon creation/toggling, customer directory, and review moderation.

---

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 19, Vite 6, TypeScript, Tailwind CSS v4, Framer Motion, React Router v7, TanStack Query v5, Zustand, Lucide React, Recharts |
| **Backend** | Node.js, Express, TypeScript, Zod Validation, Helmet, CORS, Rate Limiting, Compression, Swagger/OpenAPI (`/api/docs`) |
| **Database** | PostgreSQL 16, Prisma ORM, Versioned Migrations, SQL `CHECK` Constraints, Transactional Inventory Locking |
| **Auth & Security** | `bcryptjs` Password Hashing, JWT Access + Rotating Refresh Tokens (`HttpOnly`, `SameSite=Lax`), RBAC (`CUSTOMER`, `STAFF`, `ADMIN`), Expiring Password Reset Tokens |
| **Integrations** | Razorpay SDK (HMAC-SHA256 verification & idempotent webhooks), Cloudinary SDK, Nodemailer SMTP |
| **Testing & DevOps** | Vitest, Supertest, React Testing Library, Docker & Docker Compose, GitHub Actions CI, Vercel Hosting |

---

## Architecture & Folder Structure

```text
LUXE-Store---An-E-Commerce-Web-Application/
├── client/                     # React + Vite + TypeScript Storefront & Admin UI
│   ├── public/images/          # Curated studio photography, favicon, robots.txt, sitemap.xml
│   └── src/
│       ├── api/                # Typed fetch client (auto-refresh & guest cart session)
│       ├── components/         # UI primitives, Navbar (mega menu), Footer, CartDrawer, ProductCard
│       ├── hooks/              # TanStack Query cart & wishlist mutations
│       ├── pages/              # Home, Shop, ProductDetail, Cart, Checkout, Auth, Account, Wishlist, Admin
│       ├── store/              # Zustand auth & UI state stores
│       └── types/              # Shared domain TypeScript interfaces
├── server/                     # Modular Express + Prisma + PostgreSQL API
│   ├── prisma/                 # Normalized schema.prisma, SQL migrations, realistic seed.ts
│   ├── scripts/                # Zero-Docker local PostgreSQL 16 runner (local-pg.mjs)
│   └── src/
│       ├── config/             # env, prisma, swagger, razorpay, cloudinary, mailer
│       ├── controllers/        # Thin HTTP controllers
│       ├── services/           # Business logic & transactional workflows
│       ├── repositories/       # N+1-free Prisma data access layer
│       ├── routes/             # Modular REST routers
│       ├── middleware/         # JWT auth, RBAC, Zod validation, rate limits, error handler
│       ├── validators/         # Zod request schemas
│       └── utils/              # Pricing calculator, JWT, TTL cache, error hierarchy
├── docs/                       # Audit, Architecture, DB Schema, API, Security, Deployment, Screenshots
├── .github/workflows/ci.yml    # GitHub Actions CI (Postgres 16 + tests + builds)
├── Dockerfile                  # Multi-stage production API container
├── docker-compose.yml          # PostgreSQL 16 + Redis 7 + LUXE API stack
├── vercel.json                 # Vercel SPA build & caching configuration
└── LICENSE                     # MIT License
```

---

## Quick Start (Local Development)

### Prerequisites
- **Node.js 20+** and **npm 10+**
- PostgreSQL 16 *(optional — an embedded local PostgreSQL 16 runner is built in so you can run the full stack with zero Docker/Postgres setup!)*

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/ahsansabeeh910/LUXE-Store---An-E-Commerce-Web-Application.git
cd LUXE-Store---An-E-Commerce-Web-Application
npm run install:all
```

### 2. Configure Environment Variables

```bash
cp .env.example server/.env
```

Default `DATABASE_URL` in `.env.example` connects to `postgresql://postgres:postgres@127.0.0.1:5432/luxe_store?schema=public`.

### 3. Start PostgreSQL, Migrate & Seed

**Option A — Built-in Local PostgreSQL 16 (No Docker required):**
```bash
# Terminal 1: Start local PostgreSQL 16 server
npm run db:local
```

**Option B — Docker Compose:**
```bash
docker compose up -d postgres redis
```

**Apply migrations & seed catalog, users, coupons, reviews, and sample orders:**
```bash
npm run db:migrate
npm run db:seed
```

### 4. Run Backend & Frontend

```bash
# Terminal 2: Express API (http://localhost:5000 | Swagger at /api/docs)
npm run dev:server

# Terminal 3: React Vite Storefront (http://localhost:5173)
npm run dev:client
```

### Demo Accounts (Seeded)

| Role | Email | Password |
|------|-------|----------|
| **Admin** | `admin@luxestore.com` | `Admin@Luxe2026!` |
| **Customer** | `arjun@luxestore.com` | `Luxe@2026!` |

**Active Seeded Privilege Codes:** `LUXE10` (10% off ₹300+), `WELCOME150` (₹150 off ₹500+), `ATELIER20` (20% off ₹1000+).

---

## Testing & Verification

```bash
# Typecheck frontend & backend
npm run typecheck

# Run full test suite (Unit + Real PostgreSQL Supertest Integration + React Component Tests)
npm test

# Production builds
npm run build
```

---

## Documentation Suite

- [Technical Audit Report](docs/AUDIT_REPORT.md) — Complete pre-modernization codebase & security audit
- [System Architecture](docs/ARCHITECTURE.md) — Layered backend/frontend design & data flow
- [Database Schema](docs/DATABASE_SCHEMA.md) — ER diagram, 20 relational models, indexes & `CHECK` constraints
- [API Documentation](docs/API_DOCUMENTATION.md) — Complete REST endpoint reference (also live at `/api/docs`)
- [Security & OWASP Audit](docs/SECURITY.md) — OWASP Top 10 controls, auth hardening & payment security
- [Deployment Guide](docs/DEPLOYMENT.md) — Vercel, Render/Railway, Supabase/Neon, Cloudinary & HTTPS guide

---

## Author & License

Crafted by **Sabeeh Ahsan** — Jaypee Institute of Information Technology.  
Licensed under the [MIT License](LICENSE).
