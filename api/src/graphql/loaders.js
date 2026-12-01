import DataLoader from 'dataloader';

// Lösningen på N+1 (skuld #12). En DataLoader samlar ihop alla .load(id) som görs under samma
// varv i Node och anropar batchfunktionen en gång med hela listan: `where id = any($1)`.
// 50 turer blir då en fråga mot users i stället för 50.
//
// Batchfunktionens kontrakt: in kommer en lista med nycklar, ut ska komma en lista med svar
// i SAMMA ordning och med SAMMA längd. Postgres lovar ingen ordning på raderna, så de läggs i
// en Map och plockas ut i nycklarnas ordning. Saknas en rad blir svaret null (eller [] för en lista).
// Blir längden fel kastar DataLoader ett fel. Blir ordningen fel märks ingenting, och en tur
// får tyst fel användare.

const inKeyOrder = (rows, ids) => {
  const byId = new Map(rows.map((row) => [row.id, row]));
  return ids.map((id) => byId.get(id) ?? null);
};

const groupedInKeyOrder = (rows, key, ids) => {
  const groups = new Map();
  for (const row of rows) {
    if (!groups.has(row[key])) groups.set(row[key], []);
    groups.get(row[key]).push(row);
  }
  return ids.map((id) => groups.get(id) ?? []);
};

// Skapas per anrop i context (server.js), aldrig globalt. En loader cachar det den har hämtat,
// och en global loader skulle dela den cachen mellan alla anrop och användare.
export const createLoaders = ({ query, mongoFind }) => ({
  user: new DataLoader(async (ids) =>
    inKeyOrder((await query('select * from users where id = any($1)', [ids])).rows, ids),
  ),
  guide: new DataLoader(async (ids) =>
    inKeyOrder((await query('select * from guides where id = any($1)', [ids])).rows, ids),
  ),
  // En tur har många bilder, så raderna grupperas på tour_id.
  photos: new DataLoader(async (tourIds) =>
    groupedInKeyOrder(
      (await query('select * from photos where tour_id = any($1) order by id', [tourIds])).rows,
      'tour_id',
      tourIds,
    ),
  ),
  // Mätpunkterna ligger i MongoDB sedan M5, ett dokument per tur med logs inbäddat.
  // Samma mönster: en fråga för alla turer i svaret, och svaren i nycklarnas ordning.
  logs: new DataLoader(async (tourIds) => {
    const docs = await mongoFind('tours', { tour_id: { $in: tourIds } }, { tour_id: 1, logs: 1 });
    const byTour = new Map(docs.map((doc) => [doc.tour_id, doc.logs]));
    return tourIds.map((id) => byTour.get(id) ?? []);
  }),
});
