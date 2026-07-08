FROM mhart/alpine-node:16.4.2 as builder

WORKDIR /app

ARG NPM_TOKEN

# Copy only the necessary files for installing dependencies
COPY package.json package-lock.json /app/

COPY . /app

RUN addgroup kpn && \
    adduser \
    --disabled-password \
    --gecos "" \
    --no-create-home \
    -G kpn \
    kpn

# Upstream bug with hadolint ordering
# hadolint ignore=DL4006
RUN apk add --no-cache binutils=2.35.2-r1 && \
    npm config set update-notifier false && \
    npm ci --no-audit --production --ignore-scripts && \
    strip /usr/bin/node


FROM alpine:3.15
WORKDIR /app
COPY --from=builder /usr/bin/node /usr/bin/
COPY --from=builder /usr/lib/libgcc* /usr/lib/libstdc* /usr/lib/
COPY --from=builder /app /app

RUN apk add --no-cache tini=0.19.0-r0 && \
    addgroup -S kpn && \
    adduser -S -G kpn -H kpn

ARG CORS_ORIGINS=https://ams.bluekode.com
ENV PORT=4444 \
    NODE_ENV=production \
    CORS_ORIGINS=$CORS_ORIGINS \
    MAX_EVENT_LOOP_DELAY=1000 \
    MAX_RSS_BYTES=0 \
    MAX_HEAP_USED_BYTES=0 \
    MAX_AGE=86400

EXPOSE $PORT

# /health is registered by fastify-healthcheck
# start-period covers migration time before health checks begin counting failures
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
    CMD node -e "require('http').get('http://localhost:4444/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

USER kpn

ENTRYPOINT ["tini", "--"]
CMD ["sh", "-c", "node ./node_modules/knex/bin/cli.js migrate:latest --knexfile ./config/knexConfig.js && exec node --max-http-header-size 24000 src/index.js"]
