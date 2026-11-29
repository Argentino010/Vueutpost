# Byggs från repots rot (docker build -f client/Dockerfile .), eftersom klienten
# importerar typerna från shared/. Imagen blir stor med Node och alla node_modules
# inuti. Det görs om till en multi-stage build i M4.
FROM node:22-alpine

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

# --host 0.0.0.0 behövs för att servern ska nås utifrån containern, inte bara inifrån.
EXPOSE 3001
CMD ["npm", "run", "preview", "--workspace=client", "--", "--host", "0.0.0.0", "--port", "3001", "--strictPort"]
