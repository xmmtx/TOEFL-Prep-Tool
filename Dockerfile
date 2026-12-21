FROM node:24-bookworm-slim AS build

WORKDIR /app
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
COPY shared/package.json ./shared/package.json
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build -w client

FROM node:24-bookworm-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production \
    PORT=8787 \
    PREVIEW_HOST=0.0.0.0 \
    TOEFL_DATA_DIR=/app/data

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates ffmpeg \
  && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/server/package.json ./server/package.json
COPY --from=build /app/server/src ./server/src
COPY --from=build /app/shared/package.json ./shared/package.json
COPY --from=build /app/shared/src ./shared/src
COPY --from=build /app/client/package.json ./client/package.json
COPY --from=build /app/client/vite.config.ts ./client/vite.config.ts
COPY --from=build /app/client/dist ./client/dist
COPY --from=build /app/data/question-sets ./data/question-sets
COPY --from=build /app/data/audio/stimuli ./data/audio/stimuli
COPY --from=build /app/data/images/scenarios ./data/images/scenarios

RUN mkdir -p /app/data/audio/responses /app/data/backups \
  && touch /app/.env \
  && chown -R node:node /app

USER node
EXPOSE 5173

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:5173/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["npm", "run", "serve"]
