# ─── Etapa 1: build Angular ───────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ─── Etapa 2: nginx ───────────────────────────────────────────
FROM nginx:alpine AS production

# Elimina config default
RUN rm /etc/nginx/conf.d/default.conf

# Copia config personalizado
COPY nginx.conf /etc/nginx/conf.d/

# Copia build de Angular
COPY --from=builder /app/dist/pos-web/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]