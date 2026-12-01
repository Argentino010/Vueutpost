import { getOperationAST } from 'graphql';
import { createSchema, createYoga } from 'graphql-yoga';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db/client.js';
import { mongo, mongoDb } from '../db/mongo.js';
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

// Räknar hur många databasfrågor ett anrop kostade. Siffran skrivs i loggen, till exempel
// "graphql Turer: 4 databasfrågor", och läggs i svaret under extensions.databasfragor.
// Då syns den i GraphiQL och i nätverksfliken, och integrationstesterna kan läsa den.
const countQueries = {
  onExecute: ({ args }) => ({
    onExecuteDone: ({ result, setResult }) => {
      if (Symbol.asyncIterator in result) return;
      const name = getOperationAST(args.document, args.operationName)?.name?.value ?? 'anonym';
      const n = args.contextValue.stats.queries;
      console.log(`graphql ${name}: ${n} databasfrågor`);
      setResult({ ...result, extensions: { ...result.extensions, databasfragor: n } });
    },
  }),
};

// POST /graphql tar emot frågor. GET /graphql i webbläsaren visar GraphiQL.
export const yoga = createYoga({
  schema: createSchema({ typeDefs, resolvers }),
  graphqlEndpoint: '/graphql',
  plugins: [countQueries],
  // context skapas en gång per anrop och skickas som tredje argument till varje resolver.
  context: ({ request }) => {
    const stats = { queries: 0 };
    const query = (sql, params) => {
      stats.queries += 1;
      return pool.query(sql, params);
    };
    // Frågor mot MongoDB räknas på samma sätt, så att siffran gäller båda databaserna.
    const mongoFind = async (collection, filter, projection) => {
      stats.queries += 1;
      await mongo.connect(); // gör inget om klienten redan är ansluten
      return mongoDb().collection(collection).find(filter, { projection }).toArray();
    };
    return {
      user: userFrom(request),
      stats,
      query,
      // Nya loaders för varje anrop. Två fält i samma anrop delar cache, två anrop gör det inte.
      loaders: createLoaders({ query, mongoFind }),
    };
  },
});
