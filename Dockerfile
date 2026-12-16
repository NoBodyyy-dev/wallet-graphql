FROM node:24-alpine AS base
WORKDIR /app

ENV PATH="/app/node_modules/.bin:$PATH"

FROM base AS build
COPY package.json package-lock.json ./
COPY prisma.config.ts tsconfig.json tsconfig.build.json nest-cli.json ./
COPY prisma ./prisma
RUN npm ci
COPY src ./src
RUN npm run build

FROM build AS migrate
USER node
CMD ["prisma", "migrate", "deploy"]

FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts

FROM base AS runtime
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=15s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/health || exit 1
CMD ["node", "dist/main.js"]
