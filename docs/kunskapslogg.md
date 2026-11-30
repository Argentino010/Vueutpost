# Kunskapslogg – Fausto Spalvieri

Cloud, CI/CD och arbetsmetodik + Avancerad fullstackutveckling, v. 38–51 2026

Jag gör Utpost ensam i mitt eget repo, [Argentino010/Vueutpost](https://github.com/Argentino010/Vueutpost), efter beslut av läraren den 15/11. Därför är allt arbete gjort i november, fast posterna har samma veckor och teman som kursen. Varje milstolpe har en egen tagg (`M0`, `M1` och så vidare) och PR:er som går att följa på GitHub.

## Sammanfattning

| Kursmål | Post i vecka | Var det syns i mitt arbete | Siktar på VG |
|---|---|---|---|
| Cloud 1 – hostinglösningar | 44 | Inte gjort än (M6) | – |
| Cloud 2 – Serverless Framework | 45 | Inte gjort än | – |
| Cloud 3 – CI | 39 | [PR #24](https://github.com/Argentino010/Vueutpost/pull/24), [PR #26](https://github.com/Argentino010/Vueutpost/pull/26), [`ci.yml`](../.github/workflows/ci.yml), [`pipeline.md`](pipeline.md) | – |
| Cloud 4 – Docker | 41 | [PR #41](https://github.com/Argentino010/Vueutpost/pull/41), [PR #46](https://github.com/Argentino010/Vueutpost/pull/46), [`compose.yaml`](../compose.yaml) | – |
| Cloud 5 | 40 | [PR #34](https://github.com/Argentino010/Vueutpost/pull/34), [PR #36](https://github.com/Argentino010/Vueutpost/pull/36), [`testing.md`](testing.md) | – |
| Cloud 6 | 40 | [PR #22](https://github.com/Argentino010/Vueutpost/pull/22), rulesetet i [`pipeline.md`](pipeline.md#ruleset-på-main), [PR-mallen](../.github/pull_request_template.md) | – |
| Fullstack 1 – NoSQL | 41 | [PR #39](https://github.com/Argentino010/Vueutpost/pull/39), [PR #40](https://github.com/Argentino010/Vueutpost/pull/40), [`databas.md`](decisions/databas.md) | – |
| Fullstack 2 – GraphQL | 42 | [PR #43](https://github.com/Argentino010/Vueutpost/pull/43), [PR #44](https://github.com/Argentino010/Vueutpost/pull/44), [`api-stil.md`](decisions/api-stil.md) | – |
| Fullstack 3 – TypeScript | 40 | [PR #30](https://github.com/Argentino010/Vueutpost/pull/30), [PR #31](https://github.com/Argentino010/Vueutpost/pull/31), [PR #35](https://github.com/Argentino010/Vueutpost/pull/35), [`shared/src/index.ts`](../shared/src/index.ts) | – |
| Fullstack 4 – ramverket | 38 | [PR #24](https://github.com/Argentino010/Vueutpost/pull/24), [PR #25](https://github.com/Argentino010/Vueutpost/pull/25), [PR #26](https://github.com/Argentino010/Vueutpost/pull/26) | – |
| Fullstack 5 – routing och state | 39 | [`router/index.ts`](../client/src/router/index.ts), [PR #32](https://github.com/Argentino010/Vueutpost/pull/32), [`stores/session.ts`](../client/src/stores/session.ts) | – |
| Fullstack 6 och 7 | 48 | Inte gjort än | – |
| Fullstack 8 – OWASP | 46 | Inte gjort än (M8) | – |
| Fullstack 9 – headless CMS | 47 | Inte gjort än | – |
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

**Kursmål:** Fullstack 3 (TypeScript) · Cloud 5 · Cloud 6

### Vad jag förstått

Fullstack 3: TypeScript kollar typerna innan koden körs, så fel som annars hade synts först hos användaren stoppas i CI. Det som gjorde mest skillnad var att lägga typerna för API:et i ett eget paket, `shared/`, som både klienten och API:et använder. Byter API:et namn på ett fält slutar klienten att kompilera. Jag lärde mig också att `null` måste skrivas ut i typen. När jag gjorde det såg jag att höjdmetrarna räknades fel när en mätpunkt saknade höjd. Jag använder inga `enum`, eftersom att Node bara kan ta bort typerna och inte översätta dem. Därför `'lätt' | 'medel' | 'svår'`.

Cloud 5: Tester är till för att ett fel inte ska komma tillbaka utan att någon märker det. Ett test ska kolla det användaren ser, inte att Vue fungerar. Vid en buggfix skriver jag testet först och committar det innan fixen. Då syns det i CI att testet var rött, och att det faktiskt fångar buggen. Jag har inget krav på procent täckning, eftersom att man kan nå en hög siffra med tester som inte kollar något.

Cloud 6: Allt arbete går via en kort branch och en PR till `main` (GitHub Flow). Git Flow hade varit onödigt, eftersom att jag är ensam och inte släpper flera versioner samtidigt. Jag kan inte godkänna mina egna PR:er, så jag använder checklistan i PR-mallen och läser hela diffen innan merge. I M0 kryssade jag i "Merge without waiting" för att komma förbi reglerna. Sen M1 går det inte längre, och det är bättre så.

### Var det syns i mitt arbete

Fullstack 3: [`shared/src/index.ts`](../shared/src/index.ts) och [PR #30](https://github.com/Argentino010/Vueutpost/pull/30) och [PR #31](https://github.com/Argentino010/Vueutpost/pull/31). [PR #35](https://github.com/Argentino010/Vueutpost/pull/35) visar en PR som blev röd av ett typfel: `t.guide` kan vara `null`.

Cloud 5: [PR #34](https://github.com/Argentino010/Vueutpost/pull/34) med exakt två commits, först testet för skuld #21 (rött i CI) och sen fixen. [PR #36](https://github.com/Argentino010/Vueutpost/pull/36) med enhetstester och komponenttester, och beslutet i [`testing.md`](testing.md).

Cloud 6: [PR #22](https://github.com/Argentino010/Vueutpost/pull/22) med [PR-mallen](../.github/pull_request_template.md), CODEOWNERS och branchstrategin i README. Rulesetet står i [`pipeline.md`](pipeline.md#ruleset-på-main).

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

## Vecka 43 – GraphQL i klienten

**Kursmål:** Fri post

### Vad jag förstått

GraphQL svarar 200 även när frågan går fel, och felet ligger i `errors` i svaret. Därför kollar min `gql()` alltid `errors` och inte bara `res.ok`. Typen för svaret skriver jag för hand, och ingenting kollar att den stämmer med frågan. Ett stavfel märks först när frågan körs. Klienten anropar nu `/graphql` och `/api` utan adress, och nginx eller Vite skickar vidare till API:et. Då behöver API:ets port inte vara öppen.

### Var det syns i mitt arbete

[`graphql.ts`](../client/src/graphql.ts) och [`HomeView.vue`](../client/src/views/HomeView.vue) med tester i [PR #44](https://github.com/Argentino010/Vueutpost/pull/44), och [`nginx.conf`](../client/nginx.conf) i [PR #46](https://github.com/Argentino010/Vueutpost/pull/46).

### Kvar att förstå

Hur codegen gör typerna från schemat (M5).

### Siktar på VG

Nej.
