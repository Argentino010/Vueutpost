# Utpost

Plattform för friluftsdestinationer. Redaktionella guider, användarnas egna turer och bilder.

## Kom igång

Det finns två sätt att köra Utpost. Båda använder samma `compose.yaml`.

### 1. Allt i Docker

Kräver bara Docker. Node finns inuti imagen (`node:22-alpine`), så vilken Node-version du har lokalt spelar ingen roll.

```bash
docker compose up --build   # postgres, mongo, api och client
```

Är databasen tom fyller API:et den själv med testdata vid start (`SEED_ON_START` i `compose.yaml`). Allt nås på http://localhost:3001:

- sidorna, till exempel http://localhost:3001/guider
- http://localhost:3001/api/health med status för båda databaserna
- http://localhost:3001/graphql, där GraphiQL öppnas i webbläsaren

Klienten serveras av nginx, som skickar `/api/` och `/graphql` vidare till tjänsten `api` inne i compose-nätverket. API:ets port är därför inte publicerad. Behöver du nå API:et direkt när du felsöker kan du lägga till `ports: ["4000:4000"]` under `api` lokalt, men committa det inte.

Kör alltid med `--build` efter en ändring i koden eller i en Dockerfile, annars startar den gamla imagen.

### Client-imagens storlek

| | DISK USAGE i `docker image ls` |
|---|---|
| Före M4: Node, alla `node_modules` och Vites preview-server | 582 MB |
| Efter M4: multi-stage build, bara nginx och `dist/` | 76,1 MB |

Imagerna byggs och publiceras av pipelinen i GHCR, aldrig från en egen dator. Se [docs/pipeline.md](docs/pipeline.md#imagerna-i-ghcr).

### 2. Databaserna i Docker, koden lokalt

Snabbast när man utvecklar, eftersom ändringar laddas om direkt. Kräver **Node 22.18 eller senare** (`node -v`), eftersom Node kör API:ets `.ts`-filer direkt.

```bash
npm install
docker compose up -d postgres mongo
npm run seed
npm run migrate:logs
npm run dev          # API:et på :4000 och klienten på :3001
```

Klienten anropar relativa adresser (`/api` och `/graphql`). Med `npm run dev` skickar Vite dem vidare till API:et på 4000 (`server.proxy` i `client/vite.config.js`). GraphiQL finns då på http://localhost:4000/graphql.

Utan miljövariabler pratar API:et med databaserna på `localhost:5433` (Postgres) och `localhost:27017` (MongoDB). Inne i compose sätts `DATABASE_URL` och `MONGO_URL` till tjänstnamnen i stället, se kommentarerna i `compose.yaml`.

`npm run mongo:smoke -- <tur-id>` skriver en tur som ett dokument i MongoDB och visar hur stort det blir. `npm run migrate:logs` gör samma sak för alla turer och måste köras efter `npm run seed`, annars har turerna inga mätpunkter i GraphQL.

## Mätning före/efter (M5)

### N+1 i GraphQL

Mätt den 2026-12-01 mot min seedade databas (50 turer). Före-siffran togs innan något ändrades och kommer från API-loggen (`graphql Turer: 132 databasfrågor`). Efter-siffran står i svaret under `extensions.databasfragor`.

| Fråga | Vad den ber om | Databasfrågor före | Efter |
|---|---|---|---|
| `Turer` (min tyngsta, samma fält som turlistan visar) | `tours { id title distanceM user { displayName } guide { title } photos { id } }` | 132 (1 + användare 50 + guider 31 + bilder 50) | 4 |
| `TurerMedLoggar` | samma som `Turer` plus `logs { elevationM }` | 182 (plus en fråga per tur mot `tour_logs`) | 5 |

Före körde varje relation en egen fråga per tur. Det var N+1 (skuld #12). Efter gör DataLoader i `api/src/graphql/loaders.js` en fråga per relation för hela listan: turerna, användarna, guiderna och bilderna. Svaret är detsamma, jag jämförde `data` före och efter.

Ett integrationstest håller fast vid siffran (`api/src/graphql/server.test.js`, testet "regression N+1: Turer kostar 4 databasfrågor, en per relation och inte en per tur"). När jag kopplade bort loadern för `Tour.user` och skrev tillbaka M4:s resolver blev det rött:

```
AssertionError: expected 53 to be less than or equal to 4
Tests  1 failed | 5 passed (6)
```

53 är 1 fråga för turerna, 50 för användarna och en var för guiderna och bilderna, som fortfarande hade sina loaders. Klientens tester var gröna hela tiden, eftersom de mockar `useQuery`.

### Migreringen av turloggarna

`npm run migrate:logs` flyttar mätpunkterna från `tour_logs` i Postgres till ett dokument per tur i MongoDB (`api/src/db/migrate-logs.js`). Efteråt räknar skriptet i MongoDB: lika många dokument som turer och lika många mätpunkter som rader i `tour_logs`. Stämmer det inte avslutas det med en felkod. `Tour.logs` i GraphQL läser nu MongoDB. Tabellen `tour_logs` ligger kvar, eftersom REST-routerna fortfarande läser den.

Första körningen, mot en tom collection:

```
Postgres: 200 turer, 5816 rader i tour_logs
MongoDB:  200 dokument i tours (200 nya, 0 ersatta), 5816 mätpunkter
Tid: 87 ms
Verifierat: alla turer och mätpunkter finns i MongoDB.
```

Andra körningen. Inget nytt skapas, de 200 dokumenten ersätts:

```
Postgres: 200 turer, 5816 rader i tour_logs
MongoDB:  200 dokument i tours (0 nya, 200 ersatta), 5816 mätpunkter
Tid: 63 ms
Verifierat: alla turer och mätpunkter finns i MongoDB.
```

Svaret på `TurerMedLoggar` är detsamma som när mätpunkterna lästes från Postgres. Det kostar fortfarande 5 databasfrågor, varav en mot MongoDB.

### urql och dokumentcachen

Klienten använder urql (`client/src/urql.ts`) med `cacheExchange` i stället för `gql()` från M4. I nätverksfliken gick jag startsidan → Turer → startsidan → Turer. Det blev **ett** `POST /graphql` per fråga (`Home` och `Turer`), alltså två totalt. När jag gick tillbaka till en vy svarade cachen, och inget nytt anrop skickades. API-loggen visade också bara en rad per fråga. En omladdning av sidan tömmer cachen.

### Codegen stoppar ett borttaget fält

`npm run typecheck` kör `npm run codegen` först, och typerna i `client/src/gql/` genereras ur `api/src/graphql/schema.js`. Jag provade på en branch som jag sedan slängde: tog bort `distanceM` ur typen `Tour` i schemat och körde `npm run typecheck`.

```
✖ Generate [FAILED: GraphQL Document Validation failed with 2 errors;
  Error 0: Cannot query field "distanceM" on type "Tour".
```

Tar jag i stället bort `distanceM` ur frågan i `ToursView.vue` men låter mallen vara kvar, stoppar vue-tsc:

```
src/views/ToursView.vue(53,23): error TS2339: Property 'distanceM' does not exist on type '{ id: string; title: string; user: { displayName: string; } | null; ... }'.
```

### Vyerna via useQuery

| Vy | Fråga | Test |
|---|---|---|
| Startsidan (`HomeView.vue`) | `Home` | `HomeView.test.ts`, två tester som mockar `@urql/vue` |
| Turlistan (`ToursView.vue`) | `Turer` | `ToursView.test.ts`, två tester som mockar `@urql/vue` |

Testdatan har typerna `HomeQuery` och `TurerQuery` som codegen genererade, så testerna stoppas också om frågan ändras. Sista raderna ur `npm test`:

```
 Test Files  9 passed (9)
      Tests  23 passed (23)
```

Det var 25 tester efter M4. De två testerna för `gql()` togs bort med filen.

## Struktur

- `shared/` – paketet `@utpost/shared` med typerna för API-kontraktet (Guide, Tour, TourLog, User, ApiError). Både `api/` och `client/` importerar dem
- `api/` – Express + Postgres (Drizzle) och MongoDB (`src/db/mongo.js`). REST under `/api` och GraphQL på `/graphql` (`src/graphql/`). `routes/guides.ts` är i TypeScript, resten är JavaScript än så länge
- `client/` – klienten i Vue 3 + Vue Router (port 3001). Allt är i TypeScript. Startsidan (`/`), en guide (`/guider/:slug`), Turer (`/turer`) och Min sida (`/profil`) hämtar via GraphQL med urql och genererade typer (`src/gql/`, se `codegen.ts`). Guidelistan (`/guider`), en tur (`/turer/:id`) och inloggningen (`/logga-in`) använder REST
- `compose.yaml`, `api/Dockerfile`, `client/Dockerfile` och `client/nginx.conf.template` – hela systemet i Docker
- `docs/decisions/` – beslutsdokument, till exempel [databasvalet](docs/decisions/databas.md) och [API-stilen](docs/decisions/api-stil.md)

## Kommandon

Kör från roten. De fem första körs i jobbet Kontroll och `test:api` i jobbet Integration, på varje PR. Se [docs/pipeline.md](docs/pipeline.md).

```bash
npm run lint           # ESLint på client/
npm run format:check   # Prettier, kontrollerar bara och ändrar inget
npm run typecheck      # codegen, sedan vue-tsc i client/ och tsc --noEmit i api/
npm test               # Vitest i client/, kör en gång och avslutar. Se docs/testing.md
npm run test:api       # integrationstesterna i api/, kräver seedade och migrerade databaser
npm run build          # bygger client/ med Vite
```

Säger `format:check` nej, kör `npm run format --workspace=client` och committa ändringen.

## Konfiguration och hemligheter (M6)

Samma image körs lokalt och i Azure. Det som skiljer är miljövariablerna, och alla finns listade i [`.env.example`](.env.example).

**Adressen till API:et** står inte längre fast i nginx-konfigurationen. `client/nginx.conf.template` har `proxy_pass http://${API_UPSTREAM};`, och nginx-imagen fyller i värdet när containern startar:

| Var | `API_UPSTREAM` | Varför |
|---|---|---|
| Compose | `api:4000` | Varje tjänst har ett eget namn i nätverket. I containern blir raden `proxy_pass http://api:4000;` |
| Azure | `localhost:4000` | Containrarna i samma app delar localhost |

**JWT-hemligheten** låg tidigare i koden (skuld #8). Nu läses den från `JWT_SECRET`. Den gamla finns kvar i historiken, där den lades till i första commiten och togs bort i M6:

```
$ git log --oneline -S 'utpost-super-secret'
73c6f01 Läs JWT-hemligheten från miljön och byt värdet
b07f62d Initial commit
```

Att ta bort den ur koden räcker alltså inte, värdet måste också bytas. En token signerad med den gamla hemligheten får `401` i staging.

I Azure slumpas hemligheten av `infra/azure/skapa-staging.sh` och sparas som en secret i appen. Den skrivs aldrig ut och finns inte i repot eller i GitHub. Värdet `bara-for-lokal-utveckling` i `compose.yaml` gäller bara på den egna datorn.

## I molnet (M6)

Staging: https://utpost-staging.orangerock-264b6ab4.swedencentral.azurecontainerapps.io

Appen kör i Azure Container Apps med samma images som i compose. Det är en app med fyra containrar: `client`, `api`, `postgres` och `mongo`. Bara `client` går att nå utifrån.

- **Vid varje merge till `main`** byter jobbet *Deploy → Azure staging* image på `api` och `client`, väntar tills `/api/health` svarar med commitens sha och testar `/graphql`. Se [docs/pipeline.md](docs/pipeline.md).
- **Första anropet är långsamt.** Appen skalar till noll när ingen använder den. Att starta från noll tog 29 sekunder när jag mätte, och under tiden kan sidan ge felet 502.
- **Datan försvinner vid varje omstart.** Databaserna har ingen volym, så `api` fyller dem med ny testdata. Skriv aldrig in riktiga uppgifter eller riktiga lösenord.

`/api/health` efter den första automatiska deployen. `sha` är commiten som mergades:

```json
{"ok":true,"version":"1.4.2","sha":"650f65ccddd270320a47f5adefb7b38ce12ee949","postgres":"ok","mongodb":"ok"}
```

Loggen från `api` när appen startade första gången. Den väntar på databasen och fyller den sedan:

```
boot: väntar på Postgres (3/30): connect ECONNREFUSED 127.0.0.1:5432
boot: tom databas – seedar
Seed klar: 12 användare, 40 guider, 200 turer, 5763 loggpunkter.
Verifierat: alla turer och mätpunkter finns i MongoDB.
API lyssnar på http://localhost:4000
```

Varför det blev Azure Container Apps, vad det kostar och vad som skulle skilja i produktion står i [docs/decisions/hosting.md](docs/decisions/hosting.md).

Appen skapades en gång för hand med `infra/azure/skapa-staging.sh`, och pipelinen fick sin identitet med `infra/azure/identitet.sh`.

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
