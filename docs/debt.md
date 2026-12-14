# Skuldinventering

Det här är det jag har ärvt i Utpost, version 1.4.2. Listan är sorterad efter **risk**, alltså hur mycket skada skulden gör om den ligger kvar ett halvår till. Hur störande den är att läsa spelar ingen roll för ordningen. Listan är min backlog för resten av kursen, och varje rad blir ett issue på projekttavlan.

**Allvar:**

- **Hög:** kan ge dataläckor, avbrott eller fel data
- **Medel:** bromsar varje ändring
- **Låg:** stör men kostar lite

| # | Vad | Var | Varför det är ett problem | Allvar |
|---|---|---|---|---|
| 1 | SQL-injektion i sökningen | `api/src/routes/guides.js` rad 24 | Söktexten klistras in direkt i SQL-frågan. Med `'` hänger anropet, och med `' or 1=1 --` får man tillbaka alla guider. Vem som helst kan alltså skriva egen SQL mot databasen och till exempel läsa ut användartabellen. | Hög |
| 2 | Lösenord sparas i klartext | `api/src/routes/auth.js` rad 12 och 22, `api/src/db/seed.js` rad 31 | Lösenordet sparas som `plaintext:<lösenord>`. Läcker databasen (till exempel via #1) läcker alla lösenord, och många återanvänder sina lösenord på andra sidor. | Hög |
| 3 | Inloggningen skickar tillbaka `password_hash` | `api/src/routes/auth.js` rad 15 och 24 | Svaret innehåller hela raden från `users`, även lösenordet. Det syns i webbläsarens nätverksflik och sparas i `localStorage` (se #7). | Hög |
| 4 | Vem som helst kan ändra en guide | `api/src/routes/guides.js` rad 35 | `PUT /api/guides/:id` har ingen `requireUser` och ingen kontroll av roll. Utan att logga in kan man skriva över en guide, även med egen HTML (se #6). | Hög |
| 5 | Vem som helst kan radera en tur | `api/src/routes/tours.js` rad 47 | `DELETE /api/tours/:id` kräver ingen inloggning och kontrollerar inte att turen är ens egen. All användardata kan raderas med en loop. | Hög |
| 6 | ~~Guidens HTML visas utan att tvättas (XSS)~~ (löst i M6 med DOMPurify) | `web/src/pages/GuideDetail.jsx` rad 20, `web/src/components/GuideCard.jsx` rad 9 | `body_html` renderas med `dangerouslySetInnerHTML`. Ett `<script>` eller `onerror` i en guide körs hos alla besökare. Tillsammans med #4 och #7 kan vem som helst stjäla inloggningar. `GuideCard` klipper dessutom HTML:en efter 180 tecken, så taggar kan bli halva. | Hög |
| 7 | ~~Token och hela användaren sparas i `localStorage`~~ (löst i M2, `web/` borta i M6) | `web/src/pages/Login.jsx` rad 18–19, `web/src/App.jsx` rad 11 | Allt i `localStorage` kan läsas av JavaScript på sidan, så en XSS (#6) kommer åt token, som gäller i 30 dagar (`api/src/lib/auth.js` rad 5), och lösenordet (#3). | Hög |
| 8 | ~~Hemligheter och adresser är hårdkodade~~ (löst i M6) | `api/src/config.js` rad 3–6 | JWT-hemligheten och databasens lösenord ligger i koden och i git-historiken. Den som har läst repot kan skapa giltiga token för vilken användare som helst. Samma kod kan inte heller köras i en annan miljö utan att ändras. | Hög |
| 9 | Fel tystas och anropet får aldrig något svar | `api/src/index.js` rad 25–29, alla routes i `api/src/routes/` | Ingen route har `try/catch`. Ett databasfel hamnar i `unhandledRejection` som bara loggar. Klienten väntar tills den ger upp, och vi får inget larm. Det märks med `'` i sökningen (#1). | Hög |
| 10 | ~~"Mina turer" visar fel data~~ (löst i M6 med `myTours`) | `web/src/pages/Profile.jsx` rad 9–11, `api/src/routes/tours.js` rad 8 | Profilen hämtar de 50 senaste turerna för alla användare och filtrerar i webbläsaren. I min seedade databas har användare 1 14 turer men ser bara 6. Ju fler turer som finns, desto färre av sina egna ser man. | Hög |
| 11 | Bildbehandling i request-tråden utan gränser | `api/src/routes/photos.js` rad 38–49, `api/src/index.js` rad 12 | Skalningen körs synkront i samma tråd som alla andra anrop. `width` och `height` kontrolleras inte, och JSON får vara 50 MB. Ett stort värde låser eller kraschar hela API:et för alla. | Hög |
| 12 | N+1-frågor i turlistan (löst i GraphQL i M5 med DataLoader, 132 → 4 frågor. `GET /api/tours` har det kvar men används inte längre av Vue-klienten) | `api/src/routes/tours.js` rad 11–19 | För varje tur görs fyra frågor till: användare, guide, bilder och loggar. Det blir 201 frågor för 50 turer, och alla loggpunkter (cirka 300 per tur) skickas med fast listan bara visar antalet bilder. Sidan blir långsammare för varje ny tur. | Medel |
| 13 | Ingen validering av indata | `api/src/routes/auth.js` rad 19, `api/src/routes/tours.js` rad 38, `api/src/db/schema.js` rad 7 | Fälten kontrolleras aldrig, och `email` är inte unik. Samma e-post kan registreras flera gånger, och inloggningen tar den första som hittas. Fel indata ger databasfel och leder till #9. | Medel |
| 14 | Klienten hämtar data på två olika sätt | `web/src/pages/Guides.jsx` rad 9 och 15, `GuideDetail.jsx` rad 9, `TourDetail.jsx` rad 9 och `Profile.jsx` rad 9 (rå `fetch`). `Home.jsx` och `Tours.jsx` går via `web/src/api.js` | Adressen `http://localhost:4000` finns på sex ställen. Byter vi adress eller felhantering är det lätt att missa ett ställe. Söktexten skickas dessutom utan `encodeURIComponent` (`Guides.jsx` rad 15). | Medel |
| 15 | Schemat finns på två ställen och det finns inga migreringar | `api/src/db/schema.js` och `api/src/db/migrate.js` | Tabellerna beskrivs både i Drizzle-schemat och i rå SQL, och `create table if not exists` kan inte ändra en befintlig tabell. Det finns inga främmande nycklar eller index, till exempel på `tour_logs.tour_id` som växer snabbast. | Medel |
| 16 | Inga tester, ingen lint, ingen CI | `package.json`, `api/package.json` och `web/package.json` saknar `test` och `lint` | Ingenting kontrollerar en ändring innan den går in i `main`. Varje ändring måste testas för hand, och fel upptäcks först av användarna. | Medel |
| 17 | ~~README stämmer inte och deploy är okänd~~ (löst i M6) | `README.md` rad 11 (`npm start`) och rad 23 ("Fråga Marcus") | Det finns inget `start`-skript i roten, så instruktionen fungerar inte. Hur man driftsätter finns bara i huvudet på en person. | Medel |
| 18 | CORS är öppet för alla | `api/src/index.js` rad 11 | `cors()` utan inställningar låter vilken sajt som helst anropa API:et från en besökares webbläsare. | Medel |
| 19 | Tre olika knappar | `web/src/components/Button.jsx` (inline-stil), `PrimaryButton.jsx` (klasskomponent som inte används), `Login.jsx` rad 29 (`button-blue`) | Samma sak är gjord på tre sätt. Ska knapparna se annorlunda ut måste det ändras på flera ställen, och död kod blir kvar. | Låg |
| 20 | Versionen är hårdkodad på tre ställen | `api/src/index.js` rad 14, `web/src/App.jsx` rad 36, `package.json` rad 4 | Versionen måste ändras för hand på tre ställen och gör det lätt att visa fel version. Den säger inte heller vilken commit som körs. | Låg |
| 21 | ~~Höjdmetrarna blir fel när en mätpunkt saknar höjd~~ (fixad i M2) | `web/src/pages/TourDetail.jsx` rad 16–20, flyttad till `client/src/lib/format.ts` | `elevation_m` får vara `null` i schemat, men beräkningen räknar `null` som 0 meter. En mätpunkt utan höjd mitt i en tur på 800 m ger då 800 falska höjdmeter. Hittades när typerna i `shared/` skrevs. | Medel |

## Vilken skuld gör mest skada?

**#1, SQL-injektionen i sökningen.** Den kan utnyttjas av vem som helst utan inloggning, direkt från sökrutan. Den öppnar hela databasen, och därför blir #2 (lösenord i klartext) en verklig läcka och inte bara en risk. Jag vet det för att jag testade det lokalt: `'` får anropet att hänga och `' or 1=1 --` ger tillbaka alla guider.

Därefter kommer #4 och #5 (ändra och radera utan inloggning) och #6 (XSS), eftersom de också kan utnyttjas utan konto.
