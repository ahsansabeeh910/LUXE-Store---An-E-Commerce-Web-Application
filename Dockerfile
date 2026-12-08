# Multi-stage production Dockerfile for LUXE Store API
FROM node:22-alpine AS builder
WORKDIR /app

COPY server/package*.json ./server/
RUN npm --prefix server ci

COPY server/ ./server/
RUN npm --prefix server run prisma:generate && npm --prefix server run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY server/package*.json ./server/
RUN npm --prefix server ci --omit=dev

COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/prisma ./server/prisma
COPY --from=builder /app/server/node_modules/.prisma ./server/node_modules/.prisma

USER node
EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5000/api/health || exit 1

CMD ["sh", "-c", "npx --prefix server prisma migrate deploy && node server/dist/server.js"]
