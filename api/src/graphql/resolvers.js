import { GraphQLError } from 'graphql';

// En resolver är en funktion per fält: (parent, args, context) => värde.
// Har ett fält ingen resolver läser GraphQL egenskapen med samma namn på parent.
// Därför behöver Guide.title ingen funktion, men Guide.lengthKm gör det (kolumnen heter length_km).
const iso = (date) => new Date(date).toISOString();

const MAX_TOURS = 200;

const requireLogin = (user, message) => {
  if (!user) throw new GraphQLError(message, { extensions: { code: 'UNAUTHENTICATED' } });
};

export const resolvers = {
  Query: {
    guides: async (_, args, { query }) =>
      (await query('select * from guides order by updated_at desc')).rows,
    popularGuides: async (_, { limit }, { query }) =>
      (await query('select * from guides where published = true order by id desc limit $1', [limit]))
        .rows,
    guide: async (_, { slug }, { query }) =>
      (await query('select * from guides where slug = $1', [slug])).rows[0] ?? null,
    regions: async (_, args, { query }) =>
      (await query('select distinct region from guides order by region')).rows.map((r) => r.region),
    // Taket gör att ingen kan be om hela tabellen i en fråga.
    tours: async (_, { limit }, { query }) =>
      (
        await query('select * from tours order by started_at desc limit $1', [
          Math.min(limit, MAX_TOURS),
        ])
      ).rows,
    tour: async (_, { id }, { query }) =>
      (await query('select * from tours where id = $1', [id])).rows[0] ?? null,
    // Användaren kommer från token, aldrig från ett argument. Då går det inte att be om någon annans.
    myTours: async (_, args, { query, user }) => {
      requireLogin(user, 'Du måste vara inloggad för att se dina turer');
      return (await query('select * from tours where user_id = $1 order by started_at desc', [user.id])).rows;
    },
  },

  Mutation: {
    createTour: async (_, { input }, { query, user }) => {
      requireLogin(user, 'Du måste vara inloggad för att spara en tur');
      // user_id kommer från token, aldrig från input. Annars kunde vem som helst spara i någon annans namn.
      const result = await query(
        `insert into tours (user_id, guide_id, title, started_at, distance_m, notes)
         values ($1,$2,$3,$4,$5,$6) returning *`,
        [user.id, input.guideId ?? null, input.title, input.startedAt, input.distanceM, input.notes ?? null],
      );
      return result.rows[0];
    },
  },

  // Fältresolvers som översätter kolumnnamnen till schemats namn.
  Guide: {
    lengthKm: (guide) => guide.length_km,
    bodyHtml: (guide) => guide.body_html,
    heroImage: (guide) => guide.hero_image,
    updatedAt: (guide) => iso(guide.updated_at),
  },

  User: {
    displayName: (user) => user.display_name,
  },

  // Mätpunkterna kommer från dokumentet i MongoDB, där tiden heter t.
  LogPoint: {
    recordedAt: (log) => iso(log.t),
    elevationM: (log) => log.elevation_m,
    heartRate: (log) => log.heart_rate,
  },

  // Relationerna körs fortfarande en gång per tur i svaret, men loadern samlar ihop anropen
  // och gör en databasfråga för hela listan (loaders.js). Turer kostade 132 frågor i M4.
  Tour: {
    startedAt: (tour) => iso(tour.started_at),
    distanceM: (tour) => tour.distance_m,
    user: (tour, args, { loaders }) => (tour.user_id ? loaders.user.load(tour.user_id) : null),
    guide: (tour, args, { loaders }) => (tour.guide_id ? loaders.guide.load(tour.guide_id) : null),
    photos: (tour, args, { loaders }) => loaders.photos.load(tour.id),
    logs: (tour, args, { loaders }) => loaders.logs.load(tour.id),
  },
};
