// TODO: flytta ut det här nån gång. /marcus 2021-03-11
// Adresserna till databaserna läses från miljön (compose sätter dem). Utan miljövariabler
// gäller localhost, som när man kör npm run dev med databaserna i Docker.
// Lösenorden ligger fortfarande i koden. Det är skuld #8 och ska bort i M6.
export const config = {
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://utpost:utpost@localhost:5433/utpost',
  mongoUrl: process.env.MONGO_URL ?? 'mongodb://utpost:utpost@localhost:27017/utpost?authSource=admin',
  jwtSecret: 'utpost-super-secret-2021',
  // Commiten som imagen byggdes av (api/Dockerfile). Utanför Docker finns den inte.
  gitSha: process.env.GIT_SHA ?? 'dev',
  port: Number(process.env.PORT ?? 4000),
  uploadDir: './uploads',
};
