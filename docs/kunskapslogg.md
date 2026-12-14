# Kunskapslogg – Fausto Spalvieri

Cloud, CI/CD och arbetsmetodik + Avancerad fullstackutveckling, v. 38–51 2026

Jag gör Utpost ensam i mitt eget repo, [Argentino010/Vueutpost](https://github.com/Argentino010/Vueutpost), efter beslut av läraren den 15/11. Därför är arbetet gjort i november och december, fast posterna har samma veckor och teman som kursen. Varje milstolpe har en egen tagg (`M0`, `M1` och så vidare) och PR:er som går att följa på GitHub.

## Sammanfattning

| Kursmål | Post i vecka | Var det syns i mitt arbete | Siktar på VG |
|---|---|---|---|
| Cloud 1 – hostinglösningar | 44 | [PR #64](https://github.com/Argentino010/Vueutpost/pull/64), [PR #65](https://github.com/Argentino010/Vueutpost/pull/65), [`hosting.md`](decisions/hosting.md), [`infra/azure/`](../infra/azure) | – |
| Cloud 2 – Serverless Framework | 45 | Inte gjort än (M7) | – |
| Cloud 3 – CI | 39 | [PR #24](https://github.com/Argentino010/Vueutpost/pull/24), [PR #26](https://github.com/Argentino010/Vueutpost/pull/26), [`ci.yml`](../.github/workflows/ci.yml), [`pipeline.md`](pipeline.md) | – |
| Cloud 4 – Docker | 41 | [PR #41](https://github.com/Argentino010/Vueutpost/pull/41), [PR #46](https://github.com/Argentino010/Vueutpost/pull/46), [`compose.yaml`](../compose.yaml) | – |
| Cloud 5 – kvalitetssäkring | 40 | [PR #22](https://github.com/Argentino010/Vueutpost/pull/22), [PR-mallen](../.github/pull_request_template.md), rulesetet i [`pipeline.md`](pipeline.md#ruleset-på-main), [PR #34](https://github.com/Argentino010/Vueutpost/pull/34) | – |
| Cloud 6 – teststrategier | 40, 43 | [PR #36](https://github.com/Argentino010/Vueutpost/pull/36), [PR #54](https://github.com/Argentino010/Vueutpost/pull/54), [PR #55](https://github.com/Argentino010/Vueutpost/pull/55), [`testing.md`](testing.md) | – |
| Fullstack 1 – NoSQL | 41 | [PR #39](https://github.com/Argentino010/Vueutpost/pull/39), [PR #40](https://github.com/Argentino010/Vueutpost/pull/40), [`databas.md`](decisions/databas.md) | – |
| Fullstack 2 – GraphQL | 42, 43 | [PR #43](https://github.com/Argentino010/Vueutpost/pull/43), [PR #44](https://github.com/Argentino010/Vueutpost/pull/44), [PR #51](https://github.com/Argentino010/Vueutpost/pull/51), [PR #53](https://github.com/Argentino010/Vueutpost/pull/53), [`api-stil.md`](decisions/api-stil.md) | – |
| Fullstack 3 – TypeScript | 40 | [PR #30](https://github.com/Argentino010/Vueutpost/pull/30), [PR #31](https://github.com/Argentino010/Vueutpost/pull/31), [PR #35](https://github.com/Argentino010/Vueutpost/pull/35), [`shared/src/index.ts`](../shared/src/index.ts) | – |
| Fullstack 4 – ramverket | 38 | [PR #24](https://github.com/Argentino010/Vueutpost/pull/24), [PR #25](https://github.com/Argentino010/Vueutpost/pull/25), [PR #26](https://github.com/Argentino010/Vueutpost/pull/26) | – |
| Fullstack 5 – routing och state | 39 | [`router/index.ts`](../client/src/router/index.ts), [PR #32](https://github.com/Argentino010/Vueutpost/pull/32), [`stores/session.ts`](../client/src/stores/session.ts) | – |
| Fullstack 6 – rendering och prestanda | 48 | Inte gjort än (M10) | – |
| Fullstack 7 – struktur och skalbarhet | 48 | Inte gjort än (M10) | – |
| Fullstack 8 – OWASP | 46 | Inte gjort än (M8) | – |
| Fullstack 9 – headless CMS | 47 | Inte gjort än (M9) | – |
| Fullstack 19 – argumentera för val | 49 | Påbörjad: [`databas.md`](decisions/databas.md) och [`api-stil.md`](decisions/api-stil.md). Säkerheten saknas | Inte bestämt |

---

## Vecka 38 – Ramverket och arbetssättet

**Kursmål:** Fullstack 4 (ramverket)

### Vad jag förstått

Fullstack 4: Ett ramverk som Vue gör att jag beskriver hur sidan ska se ut utifrån datan, och sen uppdaterar Vue sidan själv när datan ändras. I React-appen fanns det mycket kod som bara hämtade data och la in den i state. I Vue räcker det med en `ref` och en mall. Det viktigaste jag lärde mig var att man inte behöver skriva om allt på en gång. Jag byggde `client/` bredvid den gamla `web/` och flyttade en vy i taget, så appen fungerade hela tiden.

### Var det syns i mitt arbete

Fullstack 4: [PR #24](https://github.com/Argentino010/Vueutpost/pull/24) där Vue-klienten kom in, och [PR #25](https://github.com/Argentino010/Vueutpost/pull/25) och [PR #26](https://github.com/Argentino010/Vueutpost/pull/26), en PR per flyttad vy (Guider och Turer). I [`GuideCard.vue`](../client/src/components/GuideCard.vue) visas guidens text som ren text i stället för HTML, eftersom att React-appen hade en XSS där (skuld #6 i [`debt.md`](debt.md)).

### Kvar att förstå

När det är bättre att räkna ut något med `computed` och när det räcker med en vanlig funktion i mallen.

### Siktar på VG

Nej. (Gäller bara Cloud 12–13 och Fullstack 19–20.)

---

## Vecka 39 – Routing, state och CI

**Kursmål:** Fullstack 5 (routing och state) · Cloud 3 (CI)

### Vad jag förstått

Fullstack 5: Routern bestämmer vilken vy som visas utifrån adressen, utan att sidan laddas om. En adress som `/turer/7` har en parameter, och vyn läser id:t från routen och hämtar rätt tur. State som flera komponenter behöver, som vem som är inloggad, lägger jag i en Pinia-store i stället för att skicka det mellan komponenterna. Headern och inloggningssidan läser samma store, så när man loggar in syns namnet direkt i headern. Token ligger bara i minnet och inte i `localStorage`, eftersom att en XSS kan läsa `localStorage`.

Cloud 3: CI betyder att en maskin kör samma kontroller på varje PR, så att inget kommer in i `main` utan att lint, formatering, tester och bygge är gröna. Den använder `npm ci` och inte `npm install`, så att den installerar exakt det som står i lockfilen. CI ska bara säga ja eller nej, därför finns ingen `--fix` i den. Jag frågade först vad bypass var och ville strunta i reglerna så att allting skulle flyta på snabbare, eftersom att jag kör projektet själv. Men med en bypass hade även röd kod kunnat komma in. Det jag tog bort var kravet på godkännande, eftersom att jag inte kan godkänna mina egna PR:er. Kravet på grön check är kvar, och det gäller mig också.

### Var det syns i mitt arbete

Fullstack 5: [`router/index.ts`](../client/src/router/index.ts) med `/turer/:id` och en sida för adresser som inte finns, och [`TourDetailView.vue`](../client/src/views/TourDetailView.vue) som läser id:t. Pinia-storen i [`stores/session.ts`](../client/src/stores/session.ts), som används av [`AppHeader.vue`](../client/src/components/AppHeader.vue) och [`LoginView.vue`](../client/src/views/LoginView.vue) ([PR #32](https://github.com/Argentino010/Vueutpost/pull/32)).

Cloud 3: [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) från [PR #24](https://github.com/Argentino010/Vueutpost/pull/24). [PR #26](https://github.com/Argentino010/Vueutpost/pull/26) blev röd för att en fil inte var formaterad och kunde inte mergas förrän jag fixat det. Tiderna och rulesetet står i [`pipeline.md`](pipeline.md).

### Kvar att förstå

Hur man gör inloggningen kvar efter en omladdning utan att lägga token i `localStorage`.

### Siktar på VG

Nej.

---

## Vecka 40 – TypeScript och kvalitetssäkring

**Kursmål:** Fullstack 3 (TypeScript) · Cloud 5 (kvalitetssäkring) · Cloud 6 (teststrategier)

### Vad jag förstått

Fullstack 3: TypeScript kollar typerna innan koden körs, så fel som annars hade synts först hos användaren stoppas i CI. Det som gjorde mest skillnad var att lägga typerna för API:et i ett eget paket, `shared/`, som både klienten och API:et använder. Byter API:et namn på ett fält slutar klienten att kompilera. Jag lärde mig också att `null` måste skrivas ut i typen. När jag gjorde det såg jag att höjdmetrarna räknades fel när en mätpunkt saknade höjd. Jag använder inga `enum`, eftersom att Node bara kan ta bort typerna och inte översätta dem. Därför `'lätt' | 'medel' | 'svår'`.

Cloud 5: Kvalitetssäkring är mer än tester. Allt arbete går via en kort branch och en PR till `main` (GitHub Flow). Git Flow hade varit onödigt, eftersom att jag är ensam och inte släpper flera versioner samtidigt. Jag kan inte godkänna mina egna PR:er, så kodgranskningen gör jag själv med checklistan i PR-mallen, och jag läser hela diffen innan merge. CI kör lint, formatering, typer, tester och bygge på varje PR, och rulesetet gör att en röd check stoppar mergen, även för mig. I M0 kryssade jag i "Merge without waiting" för att komma förbi reglerna. Sen M1 går det inte längre, och det är bättre så. Vid en buggfix skriver jag testet först och committar det innan fixen. Då syns det i CI att testet var rött.

Cloud 6: Tester är till för att ett fel inte ska komma tillbaka utan att någon märker det. Jag testar på olika nivåer: enhetstester för ren logik, komponenttester för vyerna och typkontroll för kontraktet mellan klienten och API:et. Ett test ska kolla det användaren ser, inte att Vue fungerar. Jag har inget krav på procent täckning, eftersom att man kan nå en hög siffra med tester som inte kollar något.

### Var det syns i mitt arbete

Fullstack 3: [`shared/src/index.ts`](../shared/src/index.ts) och [PR #30](https://github.com/Argentino010/Vueutpost/pull/30) och [PR #31](https://github.com/Argentino010/Vueutpost/pull/31). [PR #35](https://github.com/Argentino010/Vueutpost/pull/35) visar en PR som blev röd av ett typfel: `t.guide` kan vara `null`.

Cloud 5: [PR #22](https://github.com/Argentino010/Vueutpost/pull/22) med [PR-mallen](../.github/pull_request_template.md), CODEOWNERS och branchstrategin i README. Rulesetet står i [`pipeline.md`](pipeline.md#ruleset-på-main). [PR #34](https://github.com/Argentino010/Vueutpost/pull/34) med exakt två commits, först testet för skuld #21 (rött i CI) och sen fixen.

Cloud 6: [PR #36](https://github.com/Argentino010/Vueutpost/pull/36) med enhetstester och komponenttester, och beslutet om nivåerna i [`testing.md`](testing.md).

### Kvar att förstå

Hur man testar API:et mot en riktig databas i CI.

### Siktar på VG

Nej.

---

## Vecka 41 – NoSQL och containrar

**Kursmål:** Fullstack 1 (NoSQL) · Cloud 4 (Docker)

### Vad jag förstått

Fullstack 1: I en dokumentdatabas som MongoDB sparar man det som alltid läses ihop i samma dokument. En tur och dess mätpunkter läses alltid tillsammans och ändras aldrig, så de ska ligga i ett dokument. Användare och guider ändras på ett ställe men syns på många turer, så de refereras med id och stannar i Postgres. Jag mätte innan jag bestämde: den största turen har 39 punkter och blir 3,4 kB som dokument, långt under gränsen på 16 MB.

Cloud 4: Docker gör att appen startar likadant på alla datorer, oavsett vilken Node-version man har. Inne i compose heter databasen `postgres` och lyssnar på 5432. Utanför Docker når jag den på `localhost:5433`. `localhost` inne i en container är containern själv. Paketfilerna kopieras före koden i Dockerfilen, så att `npm ci` inte körs om varje gång koden ändras. Klientens image gick från 582 MB till 76,1 MB när jag byggde den i två steg och bara behöll nginx och de färdiga filerna.

### Var det syns i mitt arbete

Fullstack 1: [`databas.md`](decisions/databas.md) med dokumentmodellen och mina mätningar ([PR #40](https://github.com/Argentino010/Vueutpost/pull/40)), och `npm run mongo:smoke` i [`mongo-smoke.js`](../api/src/db/mongo-smoke.js) ([PR #39](https://github.com/Argentino010/Vueutpost/pull/39)).

Cloud 4: [`api/Dockerfile`](../api/Dockerfile), [`client/Dockerfile`](../client/Dockerfile) och [`compose.yaml`](../compose.yaml) från [PR #41](https://github.com/Argentino010/Vueutpost/pull/41), och multi-stage med nginx i [PR #46](https://github.com/Argentino010/Vueutpost/pull/46). Jag testade `docker compose up --build` från ett rent klon i `/tmp`.

### Kvar att förstå

Hur själva flytten av turerna till Mongo ska gå till utan att något tappas (M5).

### Siktar på VG

Nej.

---

## Vecka 42 – GraphQL

**Kursmål:** Fullstack 2 (GraphQL)

### Vad jag förstått

Fullstack 2: Med GraphQL finns en enda adress, och klienten skriver vilka fält den vill ha. Schemat är kontraktet, och det som inte står där går inte att fråga efter. Därför finns varken lösenord eller e-post i `User`. Varje fält har en resolver, och de nästlade fälten körs en gång per rad. Det är därför frågan `Turer` kostar 132 databasfrågor (N+1). Startsidan blev 1 anrop på 5,6 kB i stället för 5 REST-anrop på 31 kB. Jag bestämde att GraphQL ska komplettera REST och inte ersätta det. Inloggning och health passar bättre i REST, där statuskoden betyder något.

### Var det syns i mitt arbete

Fullstack 2: [`schema.js`](../api/src/graphql/schema.js) och [`resolvers.js`](../api/src/graphql/resolvers.js) från [PR #43](https://github.com/Argentino010/Vueutpost/pull/43). Mutationen `createTour` tar `user_id` från tokenen och svarar `UNAUTHENTICATED` utan inloggning. Mätningen och beslutet finns i [`api-stil.md`](decisions/api-stil.md).

### Kvar att förstå

Hur DataLoader löser N+1 (M5).

### Siktar på VG

Nej.

---

## Vecka 43 – Typad end-to-end och tester i pipelinen

**Kursmål:** Cloud 6 (teststrategier) · Fullstack 2 (GraphQL)

### Vad jag förstått

Cloud 6: Mina tester ligger på två nivåer, och de kollar olika saker. Klientens tester mockar `useQuery`, så de visar att vyn visar det den får, men de ser aldrig API:et. När jag kopplade bort DataLoader för användarna gick turlistan från 4 till 53 databasfrågor, och klientens tester var fortfarande gröna. Det var bara integrationstestet mot riktig Postgres och MongoDB som blev rött. Integrationstesterna körs i ett eget jobb i pipelinen, Integration, som får egna databaser. De är tomma varje gång, därför är seed och migrering steg i jobbet. Där heter databasen `localhost:5432` och inte `postgres:5432`, eftersom att kommandona körs direkt på maskinen och inte i ett compose-nätverk. Integrationstestet hittade också ett fel som en mock aldrig hade sett: `UNAUTHENTICATED` blev `INTERNAL_SERVER_ERROR`, eftersom att API:et och klienten hade olika versioner av paketet `graphql`.

Fullstack 2: N+1 betyder en databasfråga per rad i listan. DataLoader samlar ihop alla `.load(id)` och gör en fråga för hela listan, så `Turer` gick från 132 till 4 frågor. Batchfunktionen måste svara i samma ordning och med lika många svar som id:n, annars kan en tur tyst få fel användare. Därför lägger jag raderna i en Map först. Loaders skapas för varje anrop, annars delar alla användare samma cache. GraphQL svarar 200 även när frågan är fel, och felet ligger i `errors`. I klienten bytte jag `gql()` mot urql, som har en cache, så samma fråga skickas inte igen när man går tillbaka till en vy. Codegen gör typerna från schemat, så om ett fält tas bort stoppar `npm run typecheck`.

### Var det syns i mitt arbete

Cloud 6: Sex integrationstester i [`server.test.js`](../api/src/graphql/server.test.js) ([PR #54](https://github.com/Argentino010/Vueutpost/pull/54)), varav ett regressionstest för N+1 och ett för inloggningskravet. Jobbet Integration i [`ci.yml`](../.github/workflows/ci.yml) ([PR #55](https://github.com/Argentino010/Vueutpost/pull/55)), grönt på [main](https://github.com/Argentino010/Vueutpost/actions/runs/46767952815) och required i rulesetet. Nivåerna och tiderna står i [`testing.md`](testing.md) och [`pipeline.md`](pipeline.md).

Fullstack 2: [`loaders.js`](../api/src/graphql/loaders.js) och `extensions.databasfragor` i [PR #51](https://github.com/Argentino010/Vueutpost/pull/51), mätpunkterna i MongoDB med [`migrate-logs.js`](../api/src/db/migrate-logs.js) i [PR #52](https://github.com/Argentino010/Vueutpost/pull/52), och urql och codegen i [PR #53](https://github.com/Argentino010/Vueutpost/pull/53). Före och efter står i [README](../README.md#mätning-föreefter-m5). När migreringen kördes på min dator blev tiderna en timme fel, eftersom att kolumnen saknar tidszon. Nu läses de som UTC.

### Kvar att förstå

Hur man sätter ett tak på hur dyr en GraphQL-fråga får vara, och hur REST-routerna ska testas när säkerhetshålen lagas (M8).

### Siktar på VG

Nej.

---

## Vecka 44 – I molnet

**Kursmål:** Cloud 1 (hostinglösningar)

### Vad jag förstått

Cloud 1: Azure, AWS och Google Cloud säljer ungefär samma saker, men med olika namn. Det som skiljer mest är hur mycket jag måste sköta själv. Med en virtuell maskin hyr jag en dator och får fixa uppdateringar, brandvägg och certifikat själv. Med Azure Container Apps lämnar jag bara in mina images, och Microsoft sköter resten. Google har nästan samma sak i Cloud Run. Hos AWS hade det blivit Fargate, eftersom att App Runner inte tar emot nya kunder längre, men där måste jag sätta upp mer själv och den går inte ner till noll när ingen använder sidan.

Jag valde Azure Container Apps, eftersom att den kör mina images som de är, kostar ingenting när appen sover och för att kursens prenumeration finns i Azure. Nackdelen är kallstarten. När jag mätte tog det 29 sekunder från noll tills appen svarade, och under tiden kom det två 502-fel. I staging är det okej, men i produktion hade jag haft minst en replika igång hela tiden.

Staging är inte produktion. Mina databaser ligger i samma app utan volym, så all data försvinner när appen startar om. Det går bra med testdata, men riktiga användare måste ha en hanterad databas med backup. Det viktiga är att imagerna är samma. Det är bara miljövariablerna som skiljer, till exempel `API_UPSTREAM` som är `api:4000` i compose och `localhost:4000` i Azure. Om jag måste byta moln är det fyra filer som ska skrivas om, inte hela appen.

### Var det syns i mitt arbete

Cloud 1: [`hosting.md`](decisions/hosting.md) med vad jag hyr, kostnaden och alternativen hos Azure, Google och AWS. Skripten i [`infra/azure/`](../infra/azure) ([PR #64](https://github.com/Argentino010/Vueutpost/pull/64)) och jobbet Deploy i [`ci.yml`](../.github/workflows/ci.yml) ([PR #65](https://github.com/Argentino010/Vueutpost/pull/65)), som lägger ut varje merge och väntar tills appen svarar med rätt commit. [Första körningen](https://github.com/Argentino010/Vueutpost/actions/runs/49324275770) tog 89 sekunder. Jag provade också att gå tillbaka till en äldre version, det tog 41 sekunder ([`pipeline.md`](pipeline.md#rollback)).

### Kvar att förstå

Hur man flyttar databaserna till en hanterad tjänst utan att tappa data, och hur man ser vad appen har kostat när flera delar på samma prenumeration.

### Siktar på VG

Nej.
