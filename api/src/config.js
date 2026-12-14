// Allt som skiljer en miljö från en annan läses från miljön. Alla namn står i .env.example.
// Standardvärdena gäller bara den egna datorn, när man kör npm run dev med databaserna i Docker.
export const config = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://utpost:utpost@localhost:5433/utpost',
  mongoUrl: process.env.MONGO_URL ?? 'mongodb://utpost:utpost@localhost:27017/utpost?authSource=admin',
  // Bara för den egna datorn. I Azure är värdet slumpat och ligger som en secret i plattformen.
  jwtSecret: process.env.JWT_SECRET ?? 'bara-for-lokal-utveckling',
  // Commiten som imagen byggdes av (api/Dockerfile). Utanför Docker finns den inte.
  gitSha: process.env.GIT_SHA ?? 'dev',
  port: Number(process.env.PORT ?? 4000),
  uploadDir: './uploads',
};
