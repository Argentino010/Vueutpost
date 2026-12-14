# Byggs från repots rot (docker build -f api/Dockerfile .), eftersom API:et
# beror på shared/ och på package-lock.json i roten.
FROM node:22-alpine

WORKDIR /app

# Paketfilerna först. Ändras bara koden återanvänds lagret med npm ci från förra bygget.
# Alla workspaces package.json behövs för att npm ci ska kunna läsa lockfilen.
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY api/package.json api/
COPY client/package.json client/
COPY web/package.json web/
RUN npm ci --workspace=api --omit=dev

COPY shared/ shared/
COPY api/ api/

WORKDIR /app/api
EXPOSE 4000

# Commiten som imagen byggdes av. Pipelinen skickar in den, lokalt blir det "dev".
# Den syns i /api/health. Den ligger sist så att lagren ovanför går att återanvända.
ARG GIT_SHA=dev
ENV GIT_SHA=$GIT_SHA

# boot.js fyller en tom databas om SEED_ON_START=1 och startar sedan index.js.
CMD ["node", "src/boot.js"]
