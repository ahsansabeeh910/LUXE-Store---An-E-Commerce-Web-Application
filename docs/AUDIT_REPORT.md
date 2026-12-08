# LUXE Store — Technical Audit & Modernization Plan

**Audit Date:** 2026-12-08  
**Repository:** `https://github.com/ahsansabeeh910/LUXE-Store---An-E-Commerce-Web-Application.git`  
**Audited Commit:** `9fc89a8` (`Separated CSS and JS into external files`)

---

## 1. Current Architecture

The repository is currently a static single-page HTML application hosted on Vercel via `vercel.json` (`/` rewritten to `/ecommerce_store.html`).

- `ecommerce_store.html` (622 lines): Monolithic self-contained file containing all HTML, inline `<style>` (170 lines), and inline `<script>` (293 lines). It does **not** import `style.css` or `script.js`.
- `style.css` (273 lines) and `script.js` (190 lines): Diverged partial extracts from an earlier refactor attempt containing only 4 simplified products and `alert()` notifications. Neither file is referenced anywhere.
- `vercel.json` (5 lines): Single static rewrite from `/` to `/ecommerce_store.html`.
- `README.md` (247 lines): Contains an AI citation artifact (`:contentReference[oaicite:0]{index=0}`), references nonexistent `index.html`, `assets/`, and `images/` paths, and has no screenshots.
- `LICENSE`: MIT License (`Copyright (c) 2026 ahsansabeeh910`).

## 2. Existing Technology Stack

| Layer | Current Implementation |
|-------|------------------------|
| Markup | Static HTML5 (`ecommerce_store.html`) |
| Styling | Inline CSS3 with CSS custom properties (`--bg: #0a0a08`, `--accent: #c9a96e`) |
| Logic | Vanilla JavaScript (in-memory arrays & `Set`) |
| Typography | Google Fonts (`Playfair Display` + `DM Sans`) |
| Icons | Tabler Icons via jsDelivr CDN (`@latest` unpinned) |
| Data Layer | Hardcoded 12-item JS array with emoji thumbnails |
| Backend / DB | None |
| Hosting | Vercel static rewrite |

## 3. Current Functionality Matrix

| Feature | Status | Notes |
|---------|--------|-------|
| Hero section & brand palette | Working | Strong obsidian + champagne gold LUXE aesthetic |
| 12-product catalog rendering | Working (Static) | Hardcoded JS array; uses emojis instead of real photography |
| Category & pill filtering | Working (Client-only) | Accessories, Apparel, Fragrance, Footwear, Wellness, Sale |
| Search & sort | Working (Client-only) | Substring match on name/brand; sort by price, rating, name |
| Price & rating filters | Working (Client-only) | Slider max ₹1000, rating ≥3 / ≥4 |
| Grid / List toggle | Working | Clean toggle between grid and horizontal list cards |
| Product detail modal | Partially working | Color selection collides with size `.selected` class; only reads first selected option |
| Wishlist | Partially working | In-memory `Set`; resets on page reload; no wishlist drawer/page |
| Shopping cart drawer | Partially working | In-memory array; resets on reload; does not differentiate variants (size/color) |
| Availability filters | Broken / Dead UI | "In Stock Only" and "All Items" have no `onclick` handlers |
| Navigation links | Broken | `showSection('shop')` is undefined and throws `ReferenceError` |
| Account icon | Broken / Dead UI | No click handler, no authentication or profile |
| Checkout | Simulated only | Clears JS array and shows static modal; zero backend/payment integration |
| Admin / Inventory / Reviews | Missing | No backend, no persistence, no RBAC |

## 4. Identified Code, UX & Accessibility Problems

1. **Runtime Errors**: Clicking any top navigation link invokes undefined `showSection('shop')`.
2. **Dead Controls**: Availability sidebar filters and top-bar user account icon do nothing.
3. **Variant State Bug**: `openModal()` uses `.size-btn.selected` for both size and color groups; `addToCart()` reads `document.querySelector('.size-btn.selected')`, discarding color selection and collapsing distinct variants of the same product into one cart line.
4. **Orphaned Files**: `style.css` and `script.js` are dead, out-of-sync duplicates.
5. **No Persistence**: Refreshing loses the entire cart and wishlist.
6. **Emoji Placeholders**: Luxury products represented by raw OS emojis (`⌚`, `🧥`, `🧴`) break brand credibility.
7. **Accessibility Gaps**: Clickable `<div>` elements without `role="button"` or keyboard focus; icon buttons without `aria-label`; modals lack `Escape` key closing, focus trapping, and `aria-modal`; muted text contrast (`#888880` on `#141410`) is borderline on small labels.
8. **SEO Gaps**: Missing `<meta name="description">`, Open Graph/Twitter cards, canonical links, JSON-LD `Product` schema, `robots.txt`, and `sitemap.xml`.

## 5. Security Vulnerabilities (OWASP Audit)

- **A03 Injection (XSS)**: Extensive raw `innerHTML` string interpolation across `renderProducts`, `renderCartPanel`, and `openModal`. Any untrusted data from a database or user review would execute arbitrary JavaScript.
- **A04 Insecure Design (Price & Payment Tampering)**: Prices, shipping thresholds, and 18% GST are computed purely in browser JS, and checkout confirms orders without server validation or payment signature verification.
- **A01 Broken Access Control**: No authentication, session management, or RBAC for customer orders or admin actions.
- **A08 Software & Data Integrity Failures**: Unpinned CDN import (`@tabler/icons-webfont@latest`) without Subresource Integrity (SRI).
- **Missing Security Headers**: No CSP, `X-Frame-Options`, `X-Content-Type-Options`, HSTS, rate limiting, or CORS policy.

## 6. Performance Bottlenecks

- No bundling, minification, tree-shaking, or route-level code splitting.
- Full grid DOM destruction & `innerHTML` rebuild on every keystroke (`oninput`) without debouncing.
- External unpinned icon font stylesheet blocks initial paint.
- No HTTP caching headers, compression, or responsive image optimization (`srcset` / lazy loading).

## 7. Antigravity Plugin & Tooling Audit

| Capability | Status in Environment | Strategy Used |
|------------|-----------------------|---------------|
| Context7 MCP (`context7_context7`) | Installed | Used for current library/SDK reference verification |
| Supabase MCP (`supabase_mcp`) | Installed | Available for cloud Postgres if user authorizes later |
| Mobbin MCP (`mobbin_mobbin`) | Installed | Available for luxury UX pattern reference |
| Built-in `browser` & `image-generator` subagents | Installed | Used for bespoke studio product photography & live browser QA/screenshots |
| `git` CLI (`2.55.0`), `node` (`v26.3.0`), `npm` (`11.16.0`) | Installed | Used for full-stack build, test, and repository push |
| GitHub MCP Plugin | Not installed (Optional) | Recommended for PR/issue automation; using `git` CLI |
| Chrome DevTools MCP Plugin | Not installed (Optional) | Recommended for Lighthouse/DevTools profiling; using Playwright + `browser` subagent |
| Local Docker / `psql` | Not installed locally | Using `embedded-postgres` (real native PostgreSQL 16 engine) for local dev/tests + `Dockerfile`/`docker-compose.yml` for containerized deployment |

## 8. Target Full-Stack Architecture

- **Frontend (`client/`)**: React 19, Vite, TypeScript, Tailwind CSS v4, Radix/shadcn-style accessible primitives, Framer Motion, React Router, TanStack Query, Zustand, Lucide React, Recharts (Admin analytics), Vitest + React Testing Library.
- **Backend (`server/`)**: Node.js, Express, TypeScript, Prisma ORM, PostgreSQL 16, Zod validation, `bcryptjs` password hashing, JWT Access + Refresh tokens in `HttpOnly; SameSite=Lax` cookies (+ Bearer support), Helmet, CORS, `express-rate-limit`, `compression`, Swagger/OpenAPI (`/api/docs`), Razorpay SDK (with HMAC-SHA256 verification + idempotent webhooks), Cloudinary SDK, Nodemailer, Vitest + Supertest.
- **Database**: Normalized PostgreSQL schema with 18 models (`User`, `Role`, `RefreshToken`, `PasswordResetToken`, `Address`, `Category`, `Product`, `ProductImage`, `ProductVariant`, `Inventory`, `Cart`, `CartItem`, `Wishlist`, `WishlistItem`, `Order`, `OrderItem`, `Payment`, `Coupon`, `CouponRedemption`, `Review`, `NewsletterSubscriber`), strict FK constraints, `DECIMAL(12,2)` monetary columns, `CHECK` constraints (non-negative stock, positive quantities), composite indexes, and atomic `$transaction` stock reservation.

## 9. Proposed Folder Structure

```text
LUXE-Store---An-E-Commerce-Web-Application/
├── client/                     # React + Vite + TS luxury storefront & admin UI
│   ├── public/images/          # Bespoke luxury editorial & product photography
│   └── src/
│       ├── api/                # Typed HTTP client & endpoint modules
│       ├── components/         # UI primitives, layout, product, cart, checkout, admin
│       ├── hooks/              # TanStack Query hooks & utilities
│       ├── pages/              # Home, Shop, ProductDetail, Cart, Checkout, Account, Orders, Wishlist, Auth, Admin
│       ├── store/              # Zustand stores (auth, ui, guest cart, recently viewed, theme)
│       └── types/              # Shared TypeScript interfaces
├── server/                     # Modular Express + Prisma + PostgreSQL API
│   ├── prisma/                 # schema.prisma, migrations/, seed.ts
│   ├── scripts/                # Local embedded PostgreSQL runner (zero Docker needed)
│   └── src/
│       ├── config/             # env, prisma, swagger, razorpay, cloudinary, mailer
│       ├── controllers/        # Thin HTTP controllers
│       ├── services/           # Business logic & transactional workflows
│       ├── repositories/       # Prisma database access layer
│       ├── routes/             # Versioned Express routers
│       ├── middleware/         # Auth, RBAC, Zod validation, error handler, rate limiter
│       ├── validators/         # Zod request schemas
│       └── utils/              # Errors, JWT, pricing calculator, pagination, logger
├── api/                        # Vercel Serverless Function entrypoint
├── docs/                       # Audit, Architecture, DB Schema, API, Security, Deployment, Screenshots
├── .github/workflows/ci.yml    # GitHub Actions CI pipeline
├── Dockerfile & docker-compose.yml
├── vercel.json                 # Updated for React/Vite + SPA & API routing
└── README.md & LICENSE
```

## 10. Migration Strategy

1. Preserve all 12 original LUXE products, brands (`AUREL`, `MAISON`, `BOISÉ`, `BROGUES CO.`, `ATELIER`, `APEX`), categories, INR (`₹`) pricing model, 18% GST, free shipping threshold, and obsidian/champagne-gold visual identity — migrating them into PostgreSQL seed data with rich multi-variant SKUs and studio photography.
2. Replace monolithic `ecommerce_store.html` + orphaned `style.css`/`script.js` with the modular `client/` + `server/` architecture while updating `vercel.json` so the live Vercel deployment builds and serves the modernized platform seamlessly.
3. Build backend modules + PostgreSQL migrations first, verify via automated unit & integration tests against real PostgreSQL, then connect the redesigned frontend and admin dashboard with zero mocked production endpoints.
