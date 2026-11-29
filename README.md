# Utpost

Plattform för friluftsdestinationer. Redaktionella guider, användarnas egna turer och bilder.

## Kom igång

Det finns två sätt att köra Utpost. Båda använder samma `compose.yaml`.

### 1. Allt i Docker

Kräver bara Docker. Node finns inuti imagen (`node:22-alpine`), så vilken Node-version du har lokalt spelar ingen roll.

```bash
docker compose up --build                # postgres, mongo, api och client
docker compose exec api npm run seed     # i ett annat terminalfönster, första gången
```

Öppna http://localhost:3001/guider. API:et svarar på http://localhost:4000/api/health med status för båda databaserna.

Kör alltid med `--build` efter en ändring i koden eller i en Dockerfile, annars startar den gamla imagen.

### 2. Databaserna i Docker, koden lokalt

Snabbast när man utvecklar, eftersom ändringar laddas om direkt. Kräver **Node 22.18 eller senare** (`node -v`), eftersom Node kör API:ets `.ts`-filer direkt.

```bash
npm install
docker compose up -d postgres mongo
npm run seed
npm run dev          # API:et på :4000 och React-appen på :3000
npm run dev:client   # Vue-klienten på :3001 (i ett eget terminalfönster)
```

Utan miljövariabler pratar API:et med databaserna på `localhost:5433` (Postgres) och `localhost:27017` (MongoDB). Inne i compose sätts `DATABASE_URL` och `MONGO_URL` till tjänstnamnen i stället, se kommentarerna i `compose.yaml`.

`npm run mongo:smoke -- <tur-id>` skriver en tur som ett dokument i MongoDB och visar hur stort det blir.

## Struktur

- `shared/` – paketet `@utpost/shared` med typerna för API-kontraktet (Guide, Tour, TourLog, User, ApiError). Både `api/` och `client/` importerar dem
- `api/` – Express + Postgres (Drizzle) och MongoDB (`src/db/mongo.js`). `routes/guides.ts` är i TypeScript, resten är JavaScript än så länge
- `web/` – den gamla React-appen. Vyerna flyttas över till `client/` en i taget
- `client/` – den nya klienten i Vue 3 + Vue Router (port 3001). Allt är i TypeScript. Guider (`/guider`), Turer (`/turer`), en tur (`/turer/:id`) och inloggningen (`/logga-in`) är flyttade
- `compose.yaml`, `api/Dockerfile` och `client/Dockerfile` – hela systemet i Docker
- `docs/decisions/` – beslutsdokument, till exempel [databasvalet](docs/decisions/databas.md)

## Kommandon

Kör från roten. Alla fem körs också i CI på varje PR, se [docs/pipeline.md](docs/pipeline.md).

```bash
npm run lint           # ESLint på client/
npm run format:check   # Prettier, kontrollerar bara och ändrar inget
npm run typecheck      # vue-tsc i client/ och tsc --noEmit i api/
npm test               # Vitest, kör en gång och avslutar. Se docs/testing.md
npm run build          # bygger client/ med Vite
```

Säger `format:check` nej, kör `npm run format --workspace=client` och committa ändringen.

## Deploy

Fråga Marcus.

## Branchstrategi

Jag använder GitHub Flow. `main` ska alltid gå att köra, och allt arbete görs i en kort branch per uppgift (till exempel `m1-pipeline`) som går in i `main` via en PR. Jag jobbar ensam och släpper inga versioner parallellt, så Git Flow med `develop`- och release-brancher vore bara extra arbete. Varje milstolpe får en tagg på `main` (`M0`, `M1` och så vidare).

## Working agreement

Jag gör projektet ensam, efter överenskommelse med läraren. Det här är reglerna jag håller mig till.

- **Pushfrekvens:** Jag committar när en liten del fungerar och pushar minst en gång varje dag jag jobbar. Ingen branch får leva längre än en vecka.
- **Commits:** Små commits på svenska som säger vad som ändrats, till exempel "Lägg till PR-mall".
- **Innan jag mergar en PR:** CI är grön (från M1), jag har gått igenom checklistan i PR-mallen och läst hela diffen på GitHub. Jag väntar till nästa dag innan jag mergar större PR:er, så att jag granskar med nya ögon.
- **Branchskydd:** Ingen kan pusha direkt till `main`. En PR kan bara mergas när CI är grön och branchen är uppdaterad mot `main`, och det gäller även mig som admin. Se [docs/pipeline.md](docs/pipeline.md#ruleset-på-main).
- **Hur man når mig:** Via kursens Slack eller som en kommentar i ett issue här i repot.
- **När jag fastnar:** Efter 30 minuter skriver jag ner vad jag har testat i issuet. Sedan läser jag lärarens material och demorepon. Hjälper inte det frågar jag läraren på nästa pass eller i Slack.
- **Planering:** Allt arbete finns som issues på projekttavlan. Ett kort flyttas till "In Progress" när jag börjar och stängs med `Closes #nr` i PR:en.
