// En resolver är en funktion per fält: (parent, args, context) => värde.
// Har ett fält ingen resolver läser GraphQL egenskapen med samma namn på parent.
// Därför behöver Guide.title ingen funktion, men Guide.lengthKm gör det (kolumnen heter length_km).
const iso = (date) => new Date(date).toISOString();

const MAX_TOURS = 200;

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

  LogPoint: {
    recordedAt: (log) => iso(log.recorded_at),
    elevationM: (log) => log.elevation_m,
    heartRate: (log) => log.heart_rate,
  },

  // Relationerna körs en gång per tur i svaret, och bara om klienten bad om fältet.
  // tours { title } kostar 1 databasfråga, tours { title user { displayName } } kostar 1 + 50.
  // Det är N+1. Det mäts nu och löses i M5.
  Tour: {
    startedAt: (tour) => iso(tour.started_at),
    distanceM: (tour) => tour.distance_m,
    user: async (tour, args, { query }) =>
      (await query('select * from users where id = $1', [tour.user_id])).rows[0] ?? null,
    guide: async (tour, args, { query }) =>
      tour.guide_id
        ? ((await query('select * from guides where id = $1', [tour.guide_id])).rows[0] ?? null)
        : null,
    photos: async (tour, args, { query }) =>
      (await query('select * from photos where tour_id = $1', [tour.id])).rows,
    logs: async (tour, args, { query }) =>
      (await query('select * from tour_logs where tour_id = $1 order by recorded_at', [tour.id])).rows,
  },
};
