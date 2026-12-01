import { defineConfig } from 'vitest/config';

// Integrationstesterna kör det riktiga API:et (yoga.fetch) mot riktiga databaser.
// Lokalt är det compose-databaserna på localhost:5433 och 27017. I pipelinen sätter jobbet
// Integration DATABASE_URL och MONGO_URL till databaserna på localhost:5432 och 27017.
export default defineConfig({
  // graphql finns i flera varianter (en för utveckling och en vanlig). Utan den här raden kan
  // Vitest ladda en variant för vår kod och Node en annan för graphql-yoga. Då är GraphQLError två
  // olika klasser, yoga känner inte igen vårt fel, och UNAUTHENTICATED blir INTERNAL_SERVER_ERROR.
  // Raden ska stå bredvid test, inte inuti.
  ssr: { resolve: { conditions: ['module', 'node'] } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
    // Testerna delar en databas, så filerna körs en i taget.
    fileParallelism: false,
    testTimeout: 10000,
  },
});
