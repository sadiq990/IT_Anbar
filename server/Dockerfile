FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npx prisma generate
RUN npm run build

FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/
COPY docker-entrypoint.sh ./

RUN npm ci

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/utils ./src/utils

RUN sed -i 's/\r$//' docker-entrypoint.sh \
  && npx prisma generate \
  && chmod +x docker-entrypoint.sh

ENV NODE_ENV=production
EXPOSE 3001

ENTRYPOINT ["./docker-entrypoint.sh"]
