import { getOperationAST } from 'graphql';
import { createSchema, createYoga } from 'graphql-yoga';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db/client.js';
import { typeDefs } from './schema.js';
import { resolvers } from './resolvers.js';
import { createLoaders } from './loaders.js';

// Läser samma JWT som REST-routerna (lib/auth.js), från Authorization: Bearer <token>.
// Utan giltig token blir user null, och varje resolver bestämmer själv om det räcker.
const userFrom = (request) => {
  const header = request.headers.get('authorization');
  if (!header) return null;
  try {
    return jwt.verify(header.replace('Bearer ', ''), config.jwtSecret);
  } catch {
    return null;
  }
};

// En rad i loggen per anrop med hur många databasfrågor GraphQL-frågan kostade,
// till exempel "graphql Home: 4 databasfrågor". Siffrorna används i docs/decisions/api-stil.md.
const logQueryCount = {
  onExecute: ({ args }) => ({
    onExecuteDone: () => {
      const name = getOperationAST(args.document, args.operationName)?.name?.value ?? 'anonym';
      console.log(`graphql ${name}: ${args.contextValue.stats.queries} databasfrågor`);
    },
  }),
};

// POST /graphql tar emot frågor. GET /graphql i webbläsaren visar GraphiQL.
export const yoga = createYoga({
  schema: createSchema({ typeDefs, resolvers }),
  graphqlEndpoint: '/graphql',
  plugins: [logQueryCount],
  // context skapas en gång per anrop och skickas som tredje argument till varje resolver.
  context: ({ request }) => {
    const stats = { queries: 0 };
    const query = (sql, params) => {
      stats.queries += 1;
      return pool.query(sql, params);
    };
    return {
      user: userFrom(request),
      stats,
      query,
      // Nya loaders för varje anrop. Två fält i samma anrop delar cache, två anrop gör det inte.
      loaders: createLoaders({ query }),
    };
  },
});
