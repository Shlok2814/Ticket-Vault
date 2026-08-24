FROM node:20-alpine AS base

WORKDIR /app

COPY package.json tsconfig.base.json package-lock.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/shared/tsconfig.json ./packages/shared/
COPY apps/api/package.json ./apps/api/
COPY apps/api/tsconfig.json ./apps/api/
COPY apps/api/prisma ./apps/api/prisma/

RUN npm install

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm run build --workspace=@ticket-booking/shared
RUN npx prisma generate --schema=./apps/api/prisma/schema.prisma
RUN npm run build --workspace=@ticket-booking/api

EXPOSE 4000
EXPOSE 10000

CMD ["npm", "--workspace=@ticket-booking/api", "run", "start"]
