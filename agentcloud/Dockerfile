# Stage 1: Builder (temporary workspace)
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .

# Stage 2: Production (final image)
FROM node:22-alpine

# System dependencies for the CLI runtime
RUN apk add --no-cache git curl bash ripgrep

# Security: non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

WORKDIR /app
ENV GEMINI_CLI_TRUST_WORKSPACE=true
ENV TERM=xterm-256color
ENV CLICOLOR=1
ENV FORCE_COLOR=1

# Copy only node_modules from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --chown=nodejs:nodejs . .

# Install Gemini CLI
RUN npm install -g @google/gemini-cli
# Prepare writable config/cache directories for the non-root runtime user
RUN mkdir -p /home/nodejs/.gemini /app/.gemini && \
    chown -R nodejs:nodejs /home/nodejs/.gemini /app/.gemini

# Switch to non-root user
USER nodejs

EXPOSE 3000
CMD ["node", "server.js"]
