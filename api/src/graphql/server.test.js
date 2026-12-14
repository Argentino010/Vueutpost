import { afterAll, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { pool } from '../db/client.js';
import { mongo } from '../db/mongo.js';
import { yoga } from './server.js';

// Integrationstester: det riktiga GraphQL-API:et mot riktiga databaser, utan någon server igång.
// yoga.fetch tar emot ett anrop som en webbläsare skulle skicka och svarar på samma sätt.
// Databaserna måste vara seedade och migrerade (npm run seed och npm run migrate:logs).

// Svarar med JSON-kroppen och statuskoden, så att testerna kan kontrollera båda.
const send = async (query, { variables, token } = {}) => {
  const response = await yoga.fetch('http://test/graphql', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  return { status: response.status, body: await response.json() };
};

const ask = async (query, options) => (await send(query, options)).body;

const createdTourIds = [];

afterAll(async () => {
  // Tar bort turerna som testet för createTour skapade, så att databasen ser ut som innan.
  if (createdTourIds.length > 0) {
    await pool.query('delete from tours where id = any($1)', [createdTourIds]);
  }
  await pool.end();
  await mongo.close();
});

describe('GraphQL-API:et', () => {
  it('regression N+1: Turer kostar 4 databasfrågor, en per relation och inte en per tur', async () => {
    const body = await ask(`
      query Turer {
        tours(limit: 50) { id title distanceM user { displayName } guide { title } photos { id } }
      }
    `);

    expect(body.errors).toBeUndefined();
    expect(body.data.tours).toHaveLength(50);
    expect(body.data.tours.every((t) => t.user?.displayName)).toBe(true);
    // En fråga för turerna och en per relation (användare, guide, bilder). Turer kostade 132
    // innan DataLoader. Kopplas loadern för Tour.user bort blir det 53, och testet blir rött.
    expect(body.extensions.databasfragor).toBeLessThanOrEqual(4);
  });

  it('läser mätpunkterna ur MongoDB, lika många som i tour_logs i Postgres', async () => {
    const { rows } = await pool.query(
      'select tour_id, count(*)::int as points from tour_logs group by tour_id order by points desc limit 1',
    );
    const { tour_id: tourId, points } = rows[0];

    const body = await ask('query Tur($id: ID!) { tour(id: $id) { id logs { recordedAt elevationM } } }', {
      variables: { id: String(tourId) },
    });

    expect(body.errors).toBeUndefined();
    expect(body.data.tour.logs).toHaveLength(points);
    // En fråga mot tours i Postgres och en mot dokumentet i MongoDB.
    expect(body.extensions.databasfragor).toBe(2);
  });

  it('kräver inloggning för createTour och sparar ingenting utan token', async () => {
    const before = (await pool.query('select count(*)::int as n from tours')).rows[0].n;

    const body = await ask(
      'mutation { createTour(input: { title: "Utan token", startedAt: "2026-12-01T10:00:00Z", distanceM: 1000 }) { id } }',
    );

    expect(body.data).toBeNull();
    expect(body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
    const after = (await pool.query('select count(*)::int as n from tours')).rows[0].n;
    expect(after).toBe(before);
  });

  it('sparar turen på användaren i token, inte på någon annan', async () => {
    const { rows } = await pool.query('select id, display_name from users order by id limit 1');
    const user = rows[0];
    const token = jwt.sign({ id: user.id }, config.jwtSecret);

    const body = await ask(
      `mutation Spara($input: CreateTourInput!) {
        createTour(input: $input) { id title user { displayName } }
      }`,
      {
        token,
        variables: { input: { title: 'Integrationstest', startedAt: '2026-12-01T10:00:00Z', distanceM: 4200 } },
      },
    );

    expect(body.errors).toBeUndefined();
    createdTourIds.push(Number(body.data.createTour.id));
    expect(body.data.createTour.title).toBe('Integrationstest');
    expect(body.data.createTour.user.displayName).toBe(user.display_name);
  });

  it('skuld #10: myTours ger alla turer för den i token och inga andra', async () => {
    const { rows } = await pool.query(
      'select user_id, count(*)::int as n from tours group by user_id order by n desc limit 1',
    );
    const token = jwt.sign({ id: rows[0].user_id }, config.jwtSecret);
    const own = await pool.query('select id from tours where user_id = $1', [rows[0].user_id]);

    const body = await ask('{ myTours { id } }', { token });

    expect(body.errors).toBeUndefined();
    const ids = body.data.myTours.map((t) => Number(t.id)).sort((a, b) => a - b);
    expect(ids).toEqual(own.rows.map((t) => t.id).sort((a, b) => a - b));
  });

  it('myTours kräver inloggning', async () => {
    const body = await ask('{ myTours { id } }');

    expect(body.data).toBeNull();
    expect(body.errors[0].extensions.code).toBe('UNAUTHENTICATED');
  });

  it('ger errors och ändå statuskod 200 för ett fält som inte finns, till exempel password_hash', async () => {
    const { status, body } = await send('{ tours(limit: 1) { user { id password_hash } } }');

    // GraphQL svarar 200 även när frågan är fel. Felet står i errors, inte i statuskoden.
    expect(status).toBe(200);
    expect(body.data).toBeUndefined();
    expect(body.errors[0].message).toContain('Cannot query field "password_hash"');
  });

  it('svarar null för en guide som inte finns, utan att hela svaret blir ett fel', async () => {
    const body = await ask('{ guide(slug: "finns-inte") { title } }');

    expect(body.errors).toBeUndefined();
    expect(body.data.guide).toBeNull();
  });
});
