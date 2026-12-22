FROM node:26-alpine AS builder
WORKDIR /workspace

COPY package.json package-lock.json ./
COPY tsconfig.base.json ./
COPY shared/package.json shared/package.json
COPY backend/package.json backend/package.json
COPY agent/package.json agent/package.json
RUN npm ci

COPY . .
RUN npm run build --workspace=@dashboard/shared \
    && npm run build --workspace=@dashboard/backend

FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
EXPOSE 3000

COPY package.json package-lock.json ./
COPY shared/package.json shared/package.json
COPY backend/package.json backend/package.json
COPY agent/package.json agent/package.json
RUN npm ci --omit=dev --ignore-scripts

COPY --from=builder /workspace/shared/dist shared/dist
COPY --from=builder /workspace/backend/dist backend/dist

RUN addgroup -S app && adduser -S app -G app \
    && chown -R app:app /app
USER app

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/healthz').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "backend/dist/index.js"]
