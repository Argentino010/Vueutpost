# Byggs från repots rot (docker build -f client/Dockerfile .), eftersom klienten
# importerar typerna från shared/.

# Steg 1: bygget. Node och alla node_modules behövs bara för att köra vite build.
FROM node:22-alpine AS build

WORKDIR /app

# Paketfilerna först, så att npm ci bara körs om när beroendena ändras.
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY client/package.json client/
COPY api/package.json api/
COPY web/package.json web/
RUN npm ci --workspace=client

COPY shared/ shared/
COPY client/ client/
RUN npm run build --workspace=client

# Steg 2: det som blir imagen. Bara nginx och de byggda filerna, utan Node,
# node_modules och källkod. Allt från steg 1 som inte kopieras hit slängs.
FROM nginx:1.27-alpine

COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html

EXPOSE 80
# nginx-imagen har redan ett CMD som startar servern.
