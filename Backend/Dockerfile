# ==========================================
# FOA Backend Production Dockerfile
# ==========================================
FROM node:20-alpine AS base

# Install OpenSSL for Prisma engine compatibility on Alpine
RUN apk add --no-cache openssl libc6-compat

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies and generate Prisma Client
RUN npm ci --omit=dev
RUN npx prisma generate

# Copy source code and entrypoint
COPY src ./src
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh

# Ensure uploads directory exists
RUN mkdir -p uploads

# Expose backend API port
EXPOSE 5000

ENV NODE_ENV=production
ENV PORT=5000

ENTRYPOINT ["./docker-entrypoint.sh"]
CMD ["node", "src/server.js"]

