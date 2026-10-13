# ============================================================================
# DOCKERFILE - PROCODE SUSCRIPCIONES API (NestJS + TypeScript)
# Multi-stage build optimizado para seguridad y peso mínimo
# ============================================================================

# ----------------------------------------------------------------------------
# Etapa 1: Build y compilación de TypeScript
# ----------------------------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /usr/src/app

# Copiar descriptores de dependencias
COPY package*.json ./
COPY tsconfig*.json ./
COPY nest-cli.json ./

# Instalar todas las dependencias (incluyendo devDependencies para compilar)
RUN npm ci

# Copiar el código fuente
COPY src/ ./src/

# Compilar la aplicación a JavaScript puro en /dist
RUN npm run build

# Remover dependencias de desarrollo para dejar solo las de producción
RUN npm prune --omit=dev

# ----------------------------------------------------------------------------
# Etapa 2: Imagen final de ejecución (Ligera y segura)
# ----------------------------------------------------------------------------
FROM node:20-alpine AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production
ENV PORT=3000

# Instalar curl para healthchecks del contenedor
RUN apk add --no-cache curl

# Copiar dependencias de producción y código compilado desde la etapa anterior
COPY --chown=node:node package*.json ./
COPY --chown=node:node --from=builder /usr/src/app/node_modules ./node_modules
COPY --chown=node:node --from=builder /usr/src/app/dist ./dist

# Ejecutar como usuario no privilegiado 'node' (Principio de mínimo privilegio OWASP)
USER node

EXPOSE 3000

# Healthcheck interno contra el endpoint de salud de NestJS
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/api/v1/health || exit 1

# Comando de arranque
CMD ["node", "dist/main.js"]
