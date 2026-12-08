# LUXE Store — Security & OWASP Audit Report

**Audit Date:** 2026-12-08  
**Scope:** Full-Stack Monorepo (`client/`, `server/`, `prisma/`)

## OWASP Top 10 Security Controls

| OWASP Category | Status | Implemented Controls |
|----------------|--------|----------------------|
| **A01 Broken Access Control** | 🟢 Passed | Every protected route enforces JWT `authenticate`; admin endpoints require `requireRoles('ADMIN')`; order, payment, and address routes verify `resource.userId === req.user.sub` to block IDOR. Verified via automated 401/403 tests. |
| **A02 Cryptographic Failures** | 🟢 Passed | Passwords hashed with `bcryptjs` (12 rounds in dev/prod); refresh tokens & password reset tokens stored exclusively as `SHA-256` hashes in PostgreSQL; HMAC-SHA256 signatures compared using `crypto.timingSafeEqual`. |
| **A03 Injection (SQLi & XSS)** | 🟢 Passed | All database queries use parameterized Prisma ORM (zero string-interpolated SQL). Replaced all legacy `innerHTML` calls with React JSX auto-escaping. Strict Zod schema validation sanitizes every request body and query. |
| **A04 Insecure Design** | 🟢 Passed | Prices, coupon discounts, 18% GST, shipping thresholds, and totals are **never** accepted from clients — recalculated authoritatively from PostgreSQL inside atomic `$transaction` blocks. Concurrent stock deductions use conditional `quantity >= qty` checks + PostgreSQL `CHECK (quantity >= 0)`. |
| **A05 Security Misconfiguration** | 🟢 Passed | `helmet()` HTTP security headers, explicit `CORS` origin allowlist with `credentials: true`, `1mb` request body limit, rate limiting (`express-rate-limit` on `/api` and stricter `authLimiter` on `/api/auth/*`), and sanitized production error responses (no stack traces or schema leaks). |
| **A06 Vulnerable Components** | 🟡 Monitored | Removed legacy unpinned `@tabler/icons-webfont@latest` CDN import; replaced with bundled `lucide-react`. Run `npm audit` periodically and enforce dependency updates via CI. |
| **A07 Identification & Auth Failures** | 🟢 Passed | Short-lived access tokens (`15m`), rotating refresh tokens (`7d`) in `HttpOnly; SameSite=Lax; Secure` cookies, password complexity validation, generic forgot-password responses (no email enumeration), and 30-minute single-use password reset tokens that revoke active sessions on reset. |
| **A08 Software & Data Integrity** | 🟢 Passed | Razorpay payment orders are created server-side; payment confirmation requires valid HMAC-SHA256 signature verification; webhooks verify `x-razorpay-signature` over raw request bytes and handle duplicate deliveries idempotently. |
| **A09 Logging & Monitoring** | 🟢 Passed | Structured HTTP request logging (`morgan`), centralized exception middleware, and `/api/health` endpoint verifying live PostgreSQL connectivity. |
| **A10 SSRF** | 🟢 Passed | No arbitrary server-side URL fetching from unvalidated user inputs. |

## Secrets Hygiene
- `.env` files are excluded via `.gitignore` and never committed.
- `.env.example` documents all required secrets with placeholder values.
- `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` exist strictly on the server and are never exposed to `client/`.
