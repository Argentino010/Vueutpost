// Flyttar turloggarna från Postgres (tour_logs, en rad per mätpunkt) till MongoDB
// (collectionen tours, ett dokument per tur med mätpunkterna inbäddade i logs).
// Det är samma dokument som jag provade med mongo-smoke.js i M3, nu för alla turer.
// Se docs/decisions/databas.md.
//
// Kör: npm run migrate:logs   (Postgres seedad och Mongo igång)
// Går att köra om. replaceOne med upsert på tour_id ersätter dokumentet om det redan finns,
// och det unika indexet gör att samma tur aldrig kan få två dokument.
// Tabellen tour_logs ligger kvar, eftersom REST-routerna och React-appen fortfarande läser den.
import { pathToFileURL } from 'node:url';
import { pool } from './client.js';
import { mongo, toursCollection } from './mongo.js';

export const migrateLogs = async () => {
  const started = Date.now();
  // Tidskolumnerna är timestamp utan tidszon. Node läser dem i datorns tidszon, så på en dator
  // i Sverige blev tiderna en timme fel. "at time zone 'UTC'" läser dem som UTC, som API:et i Docker gör.
  const tours = (
    await pool.query(
      "select *, started_at at time zone 'UTC' as started_at from tours order by id",
    )
  ).rows;
  const logs = (
    await pool.query(
      `select tour_id, recorded_at at time zone 'UTC' as recorded_at, lat, lon, elevation_m, heart_rate, note
       from tour_logs order by tour_id, recorded_at`,
    )
  ).rows;
  if (tours.length === 0) throw new Error('Det finns inga turer i Postgres. Kör npm run seed först.');

  // Två frågor mot Postgres totalt. Mätpunkterna grupperas per tur här i stället för en fråga per tur.
  const logsByTour = new Map();
  for (const l of logs) {
    if (!logsByTour.has(l.tour_id)) logsByTour.set(l.tour_id, []);
    logsByTour.get(l.tour_id).push({
      t: l.recorded_at,
      lat: l.lat,
      lon: l.lon,
      elevation_m: l.elevation_m,
      heart_rate: l.heart_rate,
      note: l.note,
    });
  }

  await mongo.connect();
  const collection = toursCollection();
  await collection.createIndex({ tour_id: 1 }, { unique: true });

  const result = await collection.bulkWrite(
    tours.map((tour) => {
      const points = logsByTour.get(tour.id) ?? [];
      return {
        replaceOne: {
          filter: { tour_id: tour.id },
          replacement: {
            tour_id: tour.id, // id:t från Postgres, som API:et slår upp på
            user_id: tour.user_id,
            guide_id: tour.guide_id,
            title: tour.title,
            started_at: tour.started_at,
            distance_m: tour.distance_m,
            notes: tour.notes,
            logs: points,
            stats: { points: points.length },
          },
          upsert: true,
        },
      };
    }),
    { ordered: false },
  );

  // Verifieringen räknar i MongoDB efteråt: ett dokument per tur och lika många mätpunkter
  // som rader i tour_logs. Stämmer det inte avslutar skriptet med en felkod, så att pipelinen märker det.
  const docs = await collection.countDocuments();
  const [counted] = await collection
    .aggregate([{ $group: { _id: null, points: { $sum: { $size: '$logs' } } } }])
    .toArray();
  const points = counted?.points ?? 0;

  console.log(`Postgres: ${tours.length} turer, ${logs.length} rader i tour_logs`);
  console.log(
    `MongoDB:  ${docs} dokument i tours (${result.upsertedCount} nya, ${result.modifiedCount} ersatta), ${points} mätpunkter`,
  );
  console.log(`Tid: ${Date.now() - started} ms`);
  if (docs !== tours.length || points !== logs.length) {
    throw new Error('Migreringen stämmer inte. Antalet dokument eller mätpunkter skiljer sig från Postgres.');
  }
  console.log('Verifierat: alla turer och mätpunkter finns i MongoDB.');
};

// Stänger anslutningarna bara när filen körs direkt (npm run migrate:logs).
// När boot.js importerar den ska servern fortsätta använda samma anslutningar.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await migrateLogs();
    await mongo.close();
    await pool.end();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
