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
    && npm run build --workspace=@dashboard/agent

FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY shared/package.json shared/package.json
COPY backend/package.json backend/package.json
COPY agent/package.json agent/package.json
RUN npm ci --omit=dev --ignore-scripts

COPY --from=builder /workspace/shared/dist shared/dist
COPY --from=builder /workspace/agent/dist agent/dist

RUN addgroup -S app && adduser -S app -G app \
    && chown -R app:app /app
USER app

CMD ["node", "agent/dist/index.js"]
