FROM node:24-bookworm-slim AS build

WORKDIR /app/api

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

COPY api/package.json api/package-lock.json ./
RUN PRISMA_SKIP_POSTINSTALL_GENERATE=true npm ci

COPY api/prisma ./prisma
RUN npm run db:generate

COPY api/nest-cli.json api/tsconfig.json api/tsconfig.build.json ./
COPY api/src ./src
RUN npm run build \
    && npm prune --omit=dev

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app/api

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates openssl \
    && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/api/package.json /app/api/package-lock.json ./
COPY --from=build /app/api/node_modules ./node_modules
COPY --from=build /app/api/dist/src ./dist/src
COPY --from=build /app/api/prisma ./prisma
COPY --from=build /app/api/src/infra/security/argon2-password-hasher.ts \
                  /app/api/src/infra/security/password-hasher.ts ./src/infra/security/
COPY dados/tribunais.json dados/comunicacoes.json /app/dados/

USER node
EXPOSE 3000

CMD ["sh", "-c", "npm run db:migrate && npm run db:seed && exec node dist/src/main.js"]
