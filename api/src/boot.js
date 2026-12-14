// Startpunkten i API-imagen. Med npm run dev startar index.js direkt i stället.
//
// I Azure ligger databaserna i samma app utan någon volym, så de är tomma varje gång appen
// vaknar. Med SEED_ON_START=1 väntar vi in databaserna, fyller dem med testdata om de är tomma
// och startar sedan servern. Utan variabeln startar bara servern. I produktion ska den aldrig sättas.
//
// Bygger på boot.js från onsdagens demo. Skillnaden är att den också väntar in MongoDB och
// kontrollerar databaserna var för sig. Annars hade en migrering som avbröts aldrig gjorts om,
// eftersom det redan fanns användare i Postgres vid nästa start.
import { pool } from './db/client.js';
import { mongo, toursCollection } from './db/mongo.js';
import { seed } from './db/seed.js';
import { migrateLogs } from './db/migrate-logs.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitFor = async (name, ping, attempts = 30) => {
  for (let i = 1; i <= attempts; i++) {
    try {
      await ping();
      return;
    } catch (err) {
      console.log(`boot: väntar på ${name} (${i}/${attempts}): ${err.message}`);
      await sleep(2000);
    }
  }
  throw new Error(`boot: ${name} svarade inte`);
};

const countUsers = async () => {
  // I en helt ny databas finns inte tabellen än. Den skapas av seed.
  const { rows } = await pool.query("select to_regclass('public.users') as users");
  if (!rows[0].users) return 0;
  return Number((await pool.query('select count(*) from users')).rows[0].count);
};

if (process.env.SEED_ON_START === '1') {
  await waitFor('Postgres', () => pool.query('select 1'));
  await waitFor('MongoDB', () => mongo.connect());

  const users = await countUsers();
  if (users === 0) {
    console.log('boot: tom databas – seedar');
    await seed();
    await migrateLogs();
  } else if ((await toursCollection().countDocuments()) === 0) {
    console.log('boot: MongoDB är tom – migrerar mätpunkterna');
    await migrateLogs();
  } else {
    console.log(`boot: ${users} användare finns redan – ingen seed`);
  }
}

await import('./index.js');
