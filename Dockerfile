FROM node:18-alpine

WORKDIR /app

# Install production dependencies only
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

# Copy backend source
COPY backend/ ./backend/

# Copy frontend (served by nginx in docker-compose, but included for standalone)
COPY frontend/ ./frontend/

# Environment defaults
ENV NODE_ENV=production
ENV BACKEND_PORT=3001

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3001/health || exit 1

CMD ["node", "backend/server.js"]
