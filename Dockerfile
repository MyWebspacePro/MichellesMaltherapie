FROM node:24-bookworm-slim
ENV ASTRO_TELEMETRY_DISABLED=1 HOST=0.0.0.0 PORT=4321
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY astro.config.mjs ./
COPY public public
COPY src src
COPY tests tests
COPY scripts scripts
RUN npm test && npm run build && mkdir /data && chown node:node /data
USER node
CMD ["node","dist/server/entry.mjs"]
