# Var datan ska ligga

**Datum:** 2026-11-29
**Status:** Beslutat i M3. Mätpunkterna migrerades i M5, se Uppföljning M5 sist.

## Beslut

Turer och deras mätpunkter flyttas till MongoDB som **ett dokument per tur, med mätpunkterna inbäddade**. Användare, guider och bilder stannar i Postgres. Gränsen går mellan det som skrivs en gång och alltid läses ihop (turen med sina punkter) och det som har relationer, unika värden eller ändras på ett ställe men syns på många (användare och guider).

## Bakgrund

Allt ligger i dag i Postgres. En tur är en rad i `tours`, och varje mätpunkt är en egen rad i `tour_logs`. Det jag mätte i min seedade databas den 2026-11-29:

| Mätning | Värde |
|---|---|
| Rader i `tours` | 200 |
| Rader i `tour_logs` | 5 816 (576 kB på disk med index) |
| Mätpunkter per tur | minst 20, snitt 29,1, max 39 |
| Största turen | tur 170 med 39 punkter, **3,4 kB** som dokument (`npm run mongo:smoke -- 170`) |
| Svaret från `GET /api/tours` | **273 kB** för 50 turer, med 1 409 mätpunkter och 64 bilder |
| Databasfrågor för `GET /api/tours` | 1 + upp till 4 per tur, alltså upp till 201 (skuld #12) |
| Svarstid lokalt | 50–110 ms |

Turlistan visar namn, användare, guide, längd och antal bilder. Ingen av kolumnerna behöver mätpunkterna, men alla 1 409 punkter skickas ändå. Mätpunkterna läses bara på ett ställe, turdetaljen, och där alltid alla på en gång. De skrivs en gång när turen sparas och ändras aldrig. Ingen annan tabell refererar till en enskild mätpunkt.

Det här betalar av första halvan av skulden att allt ligger i Postgres (skuld #15 i `docs/debt.md`, schemat utan främmande nycklar och index): beslutet nu, flytten i M5.

## Dokumentmodellen för turer

Collection `tours` i databasen `utpost`. Exemplet är tur 170 ur seeden, med en av de 39 punkterna utskriven:

```json
{
  "_id": "ObjectId(...)",
  "tour_id": 170,
  "user_id": 1,
  "guide_id": null,
  "title": "Tur 170",
  "started_at": "2026-10-11T00:46:20.585Z",
  "distance_m": 22043,
  "notes": null,
  "logs": [
    { "t": "2026-10-11T00:46:20.585Z", "lat": 59.6, "lon": 12.95, "elevation_m": 148, "heart_rate": 145, "note": null }
  ],
  "stats": { "points": 39, "climb_m": 5829, "duration_s": 11400 }
}
```

- **Inbäddat: `logs`.** Punkterna läses alltid ihop med turen, skrivs en gång och refereras inte från något annat håll. Ett dokument ger en läsning i stället för två frågor.
- **Refererat: `user_id` och `guide_id`.** Namnet på en användare eller guide ändras på ett ställe men syns på många turer. Kopierades de in skulle varje namnbyte behöva skriva om alla turer.
- **Förberäknat: `stats`.** Antal punkter, höjdmeter och tid räknas ut när turen sparas. Turlistan kan då visa dem utan att hämta `logs` (projektion `{ logs: 0 }`), så svaret krymper från 273 kB till några kB.
- **`tour_id`** från Postgres finns kvar tills migreringen är klar och inga andra tabeller (till exempel `photos`) pekar på det gamla id:t.
- **Index:**
  - `{ tour_id: 1 }`, unikt. Det används av migreringen och av `GET /api/tours/:id` så länge klienten använder de gamla id:na.
  - `{ started_at: -1 }` för turlistan, som visar de senaste turerna först.
  - `{ user_id: 1, started_at: -1 }` för "Mina turer". Då kan profilen hämta just mina turer i stället för att filtrera i webbläsaren (skuld #10).

**Var gränsen går.** En punkt väger cirka 82 byte (tur 1 med 29 punkter är 2,6 kB, och tur 170 med 39 punkter är 3,4 kB). Ett dokument får vara högst 16 MB, vilket räcker till ungefär 190 000 punkter. Med en punkt i sekunden är det över 50 timmar. Min egen gräns sätter jag till **50 000 punkter** (cirka 4 MB), eftersom hela dokumentet skickas varje gång det läses. Blir en tur större sparas punkterna i delar om 10 000 i en egen collection, `tour_log_chunks` med `tour_id` och `seq`, och turdokumentet behåller bara `stats`. Ingen tur är i närheten av gränsen i dag.

## Vad som stannar i Postgres

| Tabell | Varför den stannar |
|---|---|
| `users` | Inloggningen kräver att e-post är unik (skuld #13), och det ska vara en riktig constraint. Användare refereras från turer, guider och bilder. Lösenord och roller ska ändras i en transaktion. |
| `guides` | Redaktörer ändrar en guide på ett ställe, och den syns på många turer. Guiderna söks på namn och landskap, vilket SQL gör bra med index. Guiderna har en författare (`author_id` → `users`). |
| `photos` | Bilder laddas upp separat från turen och har en egen livscykel med bildbehandling (skuld #11). De ligger kvar med `tour_id` i M5. Om de ska bäddas in i turdokumentet bestäms när uppladdningen görs om. |
| `tours`, `tour_logs` | Flyttas till MongoDB i M5. Tabellerna står kvar, oanvända, tills migreringen är verifierad. Sedan tas de bort. |

## Så här ska migreringen gå till (M5)

1. **Skript** `api/src/db/migrate-tours.js`, byggt på `mongo-smoke.js`. Det läser alla turer ur Postgres i omgångar om 100, hämtar mätpunkterna med en fråga per omgång (`where tour_id = any($1)`), räknar ut `stats` med samma `climb()` som klienten och skriver med `bulkWrite` och `replaceOne` + `upsert` på `tour_id`. Skriptet kan köras flera gånger utan dubbletter.
2. **Index** skapas av skriptet innan något skrivs.
3. **Verifiering**, som skriptet skriver ut och avbryter på om något inte stämmer:
   - Antal turer i Postgres är samma som `countDocuments()` i Mongo.
   - Summan av `stats.points` är samma som antalet rader i `tour_logs` (5 816 i dag).
   - Ett stickprov på tio slumpade turer jämför varje fält och varje punkt.
4. **Byt källa.** `GET /api/tours` och `GET /api/tours/:id` läser från Mongo, och listan hämtas utan `logs`. Svaret ska följa samma typer i `@utpost/shared`, så klientens tester och typkontroll visar om något ändrats. `POST` och `DELETE` skriver till Mongo.
5. **`tour_logs` efteråt.** Tabellen byts till skrivskyddad (`revoke insert, update, delete`) i en release. När allt har fungerat en vecka tas `tours` och `tour_logs` bort i en egen migrering, och `photos.tour_id` pekar då på `tour_id` i dokumentet.

## Alternativ jag jämförde

| Alternativ | För | Emot |
|---|---|---|
| **Behålla allt i Postgres och lägga punkterna i en `jsonb`-kolumn i `tours`** | En databas att drifta. En fråga per tur, och transaktioner med resten. | Löser det tekniska problemet, men kursen kräver att vi lär oss en dokumentdatabas. Varje ändring av punkterna skriver om hela raden, och för stora `jsonb`-värden flyttas ut (TOAST) och blir långsammare att läsa. |
| **Allt till MongoDB** | En databas, och samma modell överallt. | Unik e-post, författare till guider och behörighet passar bättre med constraints och transaktioner i SQL. Det blir en mycket större migrering för lite vinst. |
| **Behålla dagens tabeller och bara fixa N+1 med en `join`** | Minst arbete. | Turlistan skulle fortfarande skicka med alla punkter eller behöva en extra fråga för dem. `tour_logs` växer snabbast av alla tabeller och har inget index på `tour_id`. |

## Konsekvenser

- Två databaser att köra, säkerhetskopiera och övervaka. `compose.yaml` får en `mongo`-tjänst med egen volym och healthcheck, och API:et väntar på båda.
- Två adresser i miljön, `DATABASE_URL` och `MONGO_URL`. Lösenorden i dem flyttas ut ur koden i M6 (skuld #8). I molnet behövs en hanterad Mongo eller en egen container med volym.
- `GET /api/health` visar status för båda, så att ett fel i den ena syns direkt.
- Pipelinen behöver en Mongo-tjänst först när API:et får egna tester mot databasen.
- Tills M5 är klar finns en kopia av några turer i Mongo (från `mongo:smoke`). Postgres är fortfarande sanningen.

**Skrivet och signerat av:** Fausto Spalvieri, 2026-11-29. Jag gör projektet ensam, så beslutet är inte diskuterat i ett team.

## Uppföljning M5 (2026-12-02)

Migreringen blev mindre än planen ovan, eftersom M5 bara krävde att mätpunkterna flyttas och att GraphQL läser dem från MongoDB.

- **Skriptet** heter `api/src/db/migrate-logs.js` (`npm run migrate:logs`). Det läser alla turer och mätpunkter med två frågor i stället för i omgångar om 100, eftersom 200 turer och runt 6 000 punkter ryms i minnet. Det skriver med `bulkWrite`, `replaceOne` och upsert på `tour_id`, och det unika indexet skapas först.
- **Verifieringen** räknar dokument mot turer och mätpunkter mot rader i `tour_logs`, och avslutar med felkod 1 om något skiljer. Stickprovet på tio turer gjorde jag inte i skriptet. I stället jämförde jag hela svaret på `TurerMedLoggar` före och efter, och integrationstestet jämför antalet punkter för en tur mot Postgres.
- **`stats`** har bara `points`. Höjdmetrarna räknas fortfarande i klienten.
- **Bara GraphQL läser MongoDB** (`Tour.logs` via loadern). REST-routerna läser fortfarande `tours` och `tour_logs` i Postgres, eftersom React-appen i `web/` använder dem. Därför är tabellerna kvar och inte skrivskyddade än. När `web/` tas bort i M6 bestämmer jag om `tour_logs` ska bort.
- **Ett fel jag hittade:** tidskolumnerna är `timestamp` utan tidszon. Node läser dem i datorns tidszon, så när skriptet kördes på min Mac blev tiderna en timme fel. Skriptet läser dem nu med `at time zone 'UTC'`, som API:et i Docker gör.
- **Pipelinen** har fått MongoDB som service i jobbet Integration, som raden under Konsekvenser sa.

## Uppföljning M6

`web/` är borttagen. Tabellen `tour_logs` är kvar, och det är ett val. Sidan för en tur (`/turer/:id`) läser fortfarande mätpunkterna via `GET /api/tours/:id`, och `npm run migrate:logs` behöver tabellen som källa när en tom databas fylls vid start. Den kan tas bort när turens sida läser från GraphQL och seeden skriver mätpunkterna direkt till MongoDB.
