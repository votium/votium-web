# syntax=docker/dockerfile:1

# --------------------------------------------------
# Stage 1: dependencias
# --------------------------------------------------
# $BUILDPLATFORM hace que el build de Node corra siempre en la arquitectura
# nativa del runner (amd64), evitando la emulación lenta de QEMU para arm64.
# El resultado (HTML/JS/CSS estáticos) es independiente de la arquitectura.
FROM --platform=$BUILDPLATFORM node:24-alpine AS deps

WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
  npm ci

# --------------------------------------------------
# Stage 2: build
# --------------------------------------------------
FROM --platform=$BUILDPLATFORM node:24-alpine AS build

WORKDIR /app

# Vite incrusta las variables VITE_* en el bundle en tiempo de build.
ARG VITE_API_URL
ARG VITE_ELECTOR_REGULATION_URL
ARG VITE_ELECTOR_DIRECT_LOGIN
ENV VITE_API_URL=$VITE_API_URL \
  VITE_ELECTOR_REGULATION_URL=$VITE_ELECTOR_REGULATION_URL \
  VITE_ELECTOR_DIRECT_LOGIN=$VITE_ELECTOR_DIRECT_LOGIN

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# --------------------------------------------------
# Stage 3: runtime (solo nginx + archivos estáticos)
# --------------------------------------------------
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

# nginx-unprivileged corre como usuario no root y escucha en 8080.
EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]