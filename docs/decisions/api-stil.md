# API-stil: GraphQL och REST

**Datum:** 2026-11-30
**Status:** Beslutat i M4. Klientbibliotek, cache, codegen och N+1 löstes i M5, se Uppföljning M5 sist.

## Beslut

GraphQL **kompletterar** REST och ersätter det inte. Vyer som läser data hämtar den via `/graphql`, med en fråga per vy som bara ber om de fält vyn visar. Inloggning, bilduppladdning och health stannar i REST, liksom skrivningarna tills de har fått rätt behörighetskontroll.

## Bakgrund

React-appens startsida (`Home.jsx` i `web/`, borttagen i M6) gör fem REST-anrop och använder bara en liten del av svaren. Turlistan hämtar alla mätpunkter för 50 turer fast den inte visar en enda. Jag mätte samma vyer via REST och via GraphQL mot min seedade databas den 2026-11-30. Storleken kommer från `curl -s … | wc -c`, frågorna för GraphQL från API-loggen och frågorna för REST från routernas kod.

| Vy | Stil | Anrop | Byte i svaren | Databasfrågor |
|---|---|---|---|---|
| Startsidan | REST: `/guides`, `/guides/popular`, `/guides/regions`, `/tours/latest`, `/health` | 5 | 30 969 | 5 (en per route) + en ping mot Mongo |
| Startsidan | GraphQL: `query Home` | 1 | 5 585 | 4 (`graphql Home: 4 databasfrågor`) |
| Turlistan | REST: `GET /api/tours` | 1 | 273 478 | 182 (1 + användare 50 + guider 31 + bilder 50 + mätpunkter 50) |
| Turlistan | GraphQL: `query Turer` (titel, längd, användare, guide, bilder) | 1 | 7 091 | 132 (`graphql Turer: 132 databasfrågor`) |

Av startsidans REST-svar används alltså bara 18 %. Resten, 82 %, kastas, och sidan gör fem rundturer till servern i stället för en. För turlistan är skillnaden 273 kB mot 7 kB. Antalet databasfrågor är däremot fortfarande högt via GraphQL, eftersom `Tour.user`, `Tour.guide` och `Tour.photos` körs en gång per tur. Det är N+1, och den tyngsta frågan jag har är `Turer` med 132 frågor.

## Schemat i korthet

Schemat ligger i `api/src/graphql/schema.js` och är skrivet utifrån vyerna, inte tabellerna. Fälten heter som klienten vill ha dem (`lengthKm`, `startedAt`), och fältresolvers översätter från kolumnerna.

- **Typer:** `Guide`, `Tour`, `User`, `Photo` och `LogPoint`.
- **Query:** `guides`, `popularGuides(limit)`, `guide(slug)`, `regions`, `tours(limit)` (tak 200) och `tour(id)`.
- **Mutation:** `createTour(input: CreateTourInput!)`. Den kräver en token, och `user_id` tas från tokenen. Utan token blir svaret `UNAUTHENTICATED`.
- **Null:** `Tour.guide` och `guide(slug)` får vara `null`. Det får även `Tour.user`, eftersom `tours` saknar främmande nyckel till `users` (skuld #15). Ett `!` på ett fält som kan saknas skulle göra hela `data` till `null`.

**Medvetet utanför:**
- `password_hash` och `email` på `User`. Inga vyer behöver dem, och det som inte står i schemat går inte att fråga efter (skuld #3).
- Sökning, eftersom klienten filtrerar själv sedan M1 och REST-sökningen har en SQL-injektion (skuld #1).
- Att ändra guider, radera turer, inloggning, registrering och bilder.

## Vad som går via GraphQL och vad som stannar i REST

| REST-endpoint | Framöver | Varför |
|---|---|---|
| `GET /api/guides`, `/guides/popular`, `/guides/regions` | GraphQL (`guides`, `popularGuides`, `regions`) | Läses av startsidan och guidelistan. En fråga i stället för tre. REST-routen ligger kvar tills ingen klient använder den. |
| `GET /api/guides/:slug` | GraphQL (`guide(slug)`) | Detaljvyn kan be om exakt sina fält. |
| `GET /api/guides/search` | Tas bort | SQL-injektion (skuld #1). Ingen klient använder den sedan M1. |
| `PUT /api/guides/:id` | REST tills vidare, sedan en mutation | Saknar behörighetskontroll (skuld #4). Den ska först få `requireUser` och en rollkontroll, oavsett stil. |
| `GET /api/tours`, `/tours/latest`, `/tours/:id` | GraphQL (`tours`, `tour`) | Störst vinst: 273 kB blir 7 kB för listan. Turdetaljen kan be om `logs` bara där de behövs. |
| `POST /api/tours` | GraphQL (`createTour`) | Finns redan som mutation med samma JWT. |
| `DELETE /api/tours/:id` | REST tills vidare | Saknar inloggning och ägarkontroll (skuld #5). Lagas först och flyttas sedan. |
| `POST /api/auth/login`, `/auth/register` | REST | En enkel POST som ger en token. Den behöver inget urval av fält, och statuskoden (401) är tydligare än `errors`. |
| `POST /api/photos`, `GET /api/photos/tour/:tourId` | REST | Uppladdning av stora bodies passar dåligt i GraphQL. Bildlistan för en tur går via `Tour.photos`. |
| `GET /api/health` | REST | Används av healthchecks och övervakning som läser statuskoden (200 eller 503). |

## Alternativ jag jämförde

| Alternativ | För | Emot |
|---|---|---|
| **Laga REST.** En egen `GET /api/home` för startsidan, `?fields=` eller färre kolumner i svaren, och `join` i stället för N+1 i `/api/tours` | Ingen ny teknik, och HTTP-cache och statuskoder fungerar som förut. N+1 försvinner direkt med en `join`. | Varje ny vy behöver en ny endpoint eller nya parametrar, och servern måste ändras varje gång en vy vill ha ett fält till. Det är så de överhämtande endpoints som finns i dag har uppstått. |
| **Ersätta REST helt med GraphQL** | En stil och ett kontrakt. Klienten skriver bara frågor. | Inloggning, uppladdning och health blir krångligare. Healthchecks och övervakning kan inte längre lita på statuskoden. Det blir mycket att flytta på en gång, inklusive de osäkra skrivningarna. |
| **tRPC** | Typerna följer med från servern till klienten utan codegen, eftersom båda är TypeScript. | API:et är fortfarande mest JavaScript, och det binder klienten till vår server. Kursen bygger vidare på GraphQL i M5. |

## Konsekvenser

- **Fel kommer med 200.** GraphQL svarar 200 även när frågan går fel, med felen i `errors`. `gql()` i klienten läser alltid `errors` och visar felet. Loggar och övervakning kan inte bara räkna 4xx och 5xx.
- **Ingen HTTP-cache.** Alla frågor är POST till samma adress, så webbläsaren och nginx kan inte cacha svaren. Det får lösas med ett klientbibliotek med cache i M5.
- **N+1 är synligt i loggen.** `Turer` kostar 132 databasfrågor. Det löses med DataLoader eller `join` i M5, och siffran i loggen visar om det blev bättre.
- **Vem som helst kan skicka en dyr fråga.** `tours(limit)` har ett tak på 200, men ett djup- eller kostnadstak saknas än så länge.
- **Två stilar att underhålla.** REST-routerna ligger kvar tills ingen klient använder dem. README och detta dokument säger vilken stil som gäller för vad.
- **Svarstyperna skrivs för hand.** `HomeData` i klienten kontrolleras inte mot schemat, så ett stavfel i frågan märks först när den körs. Codegen kommer i M5.

## Uppföljning M5 (2026-12-02)

- **N+1:** DataLoader i `api/src/graphql/loaders.js`. `Turer` kostar 4 databasfrågor i stället för 132, och siffran står i svaret under `extensions.databasfragor`. Ett integrationstest blir rött om den går upp igen.
- **Cache:** klienten använder urql med `cacheExchange`. Samma fråga skickas en gång per besök, inte varje gång man går tillbaka till vyn. Det är fortfarande ingen HTTP-cache, så en omladdning hämtar om.
- **Typerna** genereras av codegen ur schemat (`client/src/gql/`), och `npm run typecheck` stoppar en fråga som ber om ett fält som inte finns. `HomeData` som jag skrev för hand är borta.
- **Turlistan** hämtar via GraphQL i stället för `GET /api/tours`.
- Kvar från listan ovan: djup- eller kostnadstak på frågor, och att flytta skrivningarna när de har fått behörighetskontroll (M8).

**Skrivet och signerat av:** Fausto Spalvieri, 2026-11-30. Jag gör projektet ensam, så beslutet är inte diskuterat i ett team.
