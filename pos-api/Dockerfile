# ─── Etapa 1: build ───────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

RUN npm prune --production

# ─── Etapa 2: producción ──────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# pg es necesario para el health check en start.sh
RUN apk add --no-cache bash

RUN addgroup -S appgroup && adduser -S appuser -G appgroup

COPY --from=builder /app/dist         ./dist
COPY --from=builder /app/node_modules  ./node_modules
COPY --from=builder /app/package.json  ./

# Script de arranque
COPY start.sh ./start.sh
RUN chmod +x ./start.sh

USER appuser

EXPOSE 3000

# Usa el script en lugar de node directamente
CMD ["./start.sh"]