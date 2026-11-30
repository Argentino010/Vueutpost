# Hur Utpost testas

**Datum:** 2026-11-29
**Status:** Gäller från M2

## Beslut

Klienten testas på två nivåer med Vitest: **enhetstester** för ren logik (funktioner och Pinia-storen) och **komponenttester** med Vue Testing Library, där en vy renderas i jsdom och testet klickar och skriver som en användare. API:et mockas alltid på modulnivå, så inget test går mot en riktig server eller databas. Varje buggfix ska ha ett regressionstest som committas före fixen.

## Bakgrund

Fram till M1 fanns ett enda röktest, och det enda det visade var att pipelinen kör tester (skuld #16). När jag skrev typerna i `shared/` såg jag att `elevation_m` får vara `null`, och att höjdmeterberäkningen i turdetaljen då räknar fel (skuld #21). Felet hade aldrig synts i seeden, för där har alla mätpunkter en höjd. Det visade att jag behöver tester som kör logiken med de värden kontraktet tillåter, inte bara de värden som råkar finnas i databasen.

Jag jobbar ensam och har ingen som granskar mina PR:er. Testerna och typkontrollen i CI är därför den enda kontrollen innan något hamnar i `main`.

## Nivåer

| Nivå | Vad den testar | Verktyg | Var filerna ligger |
|---|---|---|---|
| Enhet | Rena funktioner och storen, utan DOM och utan router | Vitest | Bredvid koden, `*.test.ts` |
| Komponent | En vy eller komponent som användaren ser den: text, knappar, länkar och felmeddelanden | Vitest, `@testing-library/vue`, `user-event`, `jest-dom` | Bredvid komponenten, `*.test.ts` |
| Typer | Att klienten och API:et följer kontraktet i `shared/` | `vue-tsc` och `tsc --noEmit` (`npm run typecheck`) | Hela `client/` och `api/` |
| End-to-end | Hela kedjan webbläsare, API och databas | Finns inte än | – |

Typkontrollen räknas som en egen nivå eftersom den fångar en annan sorts fel, till exempel ett fält som byter namn i API:et.

## Karta

Vad i kodbasen som testas, och var.

| Kod | Vad som kontrolleras | Nivå | Testfil |
|---|---|---|---|
| `client/src/lib/format.ts` `climb` | Bara uppförsbackar räknas. Mätpunkter utan höjd hoppas över (regressionstest för skuld #21) | Enhet | `lib/format.test.ts` |
| `client/src/lib/format.ts` `km` | Meter blir kilometer med en decimal | Enhet | `lib/format.test.ts` |
| `client/src/lib/guides.ts` `filterGuides` | Sökning på namn och landskap, utan hänsyn till stora och små bokstäver | Enhet | `lib/guides.test.ts` |
| `client/src/lib/guides.ts` `excerpt` | HTML blir ren text och kapas efter 180 tecken (skuld #6) | Enhet | `lib/guides.test.ts` |
| `client/src/stores/session.ts` | Lyckad inloggning, fel lösenord, nätverksfel och utloggning | Enhet | `stores/session.test.ts` |
| `client/src/views/GuidesView.vue` | Guiderna visas och kan filtreras. Felmeddelande när API:et svarar fel | Komponent | `views/GuidesView.test.ts` |
| `client/src/views/ToursView.vue` | En rad per tur med km, guide eller `-` och länk till turen. Fel visas i stället för tabellen | Komponent | `views/ToursView.test.ts` |
| `client/src/views/TourDetailView.vue` | Turen hämtas med id:t från adressen och höjdmetrarna visas | Komponent | `views/TourDetailView.test.ts` |
| `client/src/views/LoginView.vue` | Felet från API:et visas. Lyckad inloggning skickar till `/turer` | Komponent | `views/LoginView.test.ts` |
| `client/src/components/AppHeader.vue` | "Logga in" när man är utloggad, namnet och "Logga ut" när man är inloggad | Komponent | `components/AppHeader.test.ts` |
| `client/src/graphql.ts` `gql` | Frågan och variablerna skickas som POST. `errors` blir ett fel fast statuskoden är 200 | Enhet | `graphql.test.ts` |
| `client/src/views/HomeView.vue` | Hela startsidan från ett enda GraphQL-anrop. Felet från `errors` visas | Komponent | `views/HomeView.test.ts` |
| `client/src/api.ts` | Testas inte direkt, mockas i alla andra tester | – | – |
| `api/src/routes/*` | Bara typkontroll av `guides.ts`. Inga körande tester | Typer | – |

## Regler

**När en PR får mergas.** Jobbet `Kontroll` i CI måste vara grönt: lint, formatering, typkontroll, alla tester och bygget. Rulesetet på `main` stoppar annars mergen, och det gäller mig som admin också. Ett test som är rött får aldrig skippas eller tas bort för att få en PR grön.

**Vad en buggfix kräver.** Först ett test som visar buggen och är rött, i en egen commit. Sedan fixen i nästa commit, som gör testet grönt. Testnamnet eller en kommentar säger vilket skuldnummer i `docs/debt.md` det gäller, till exempel `skuld #21: ...`. Då syns det i historiken att testet faktiskt fångade felet, och testet blir rött igen om buggen kommer tillbaka.

**Hur API:et mockas.** Med `vi.mock('../api')` eller `vi.mock('../graphql')` i varje testfil, så att `get` och `post` blir mockfunktioner som testet själv bestämmer svaret på. Testdata byggs med funktionerna i `client/src/test/data.ts`, som följer typerna i `@utpost/shared`. Ändras kontraktet slutar testdatan att kompilera, så testerna kan inte tyst testa mot gamla fält. Jag mockar inte `fetch`, eftersom det är `api.ts` som är gränsen mot servern.

**Täckningskrav: nej.** Jag har inget krav på procent täckning. En siffra går att nå med tester som kör koden utan att kontrollera något, och då säger den inget. I stället ska varje rad i kartan ovan ha ett test som skulle bli rött om beteendet gick sönder. Jag kan ändra mig när API:et har egna tester och det finns mer logik att täcka.

**Vad som inte räknas som ett test.** Tester som bara visar att Vue renderar, att Pinia sparar ett värde eller att ett element har ett visst klassnamn. Testerna letar efter det användaren ser: text, roller som `button` och `alert`, och etiketter på fält.

## Vad jag medvetet inte testar

- **API:et med en riktig databas.** Det kräver en testdatabas i CI och seedad data, och det är större än M2. Säkerhetsskulderna i API:et (#1–#5) behöver de testerna, så det blir först när de fixas.
- **End-to-end i en riktig webbläsare.** Playwright eller Cypress skulle ge mest trygghet men är långsamma och sköra. Jag väntar tills det finns ett flöde som är värt det, till exempel att logga in och skapa en tur.
- **`api.ts` och `main.ts`.** De är tunna lager mot `fetch` och Vue. Ett test där skulle mest testa att `fetch` fungerar.
- **Utseende och CSS.** Det kontrolleras för hand i webbläsaren.
- **Den gamla React-appen i `web/`.** Den ska ersättas av `client/`, och varje vy får tester när den flyttas.

## Alternativ jag jämförde

| Alternativ | Varför jag inte valde det |
|---|---|
| Bara `@vue/test-utils` | Det fungerar, men man letar gärna efter element med CSS-väljare och läser komponentens inre tillstånd. Testerna går då sönder när markupen ändras, fast användaren inte märker något. Testing Library tvingar fram tester på det man ser. |
| Jest i stället för Vitest | Vitest använder samma konfiguration som Vite-bygget och kör TypeScript utan extra steg. Med Jest hade jag behövt en egen transform för `.vue` och `.ts`. |
| Mocka `fetch` globalt (eller MSW) | Ger tester närmare verkligheten men mer kod per test. Eftersom alla anrop redan går genom `api.ts` räcker det att mocka den modulen. MSW kan bli aktuellt när API:et får fler routes. |
| Krav på 80 % täckning | Se Regler. Siffran mäter vilka rader som körs, inte vad som kontrolleras. |

## Konsekvenser

- Logik som ska testas bryts ut till rena funktioner i `client/src/lib/`, som `climb`, `km`, `filterGuides` och `excerpt`. Vyerna blir tunnare.
- Varje ny vy som flyttas från React får minst ett komponenttest för det lyckade fallet och ett för felet.
- Testerna tar några sekunder och körs i varje PR. Blir de långsamma märks det i tiderna i [pipeline.md](pipeline.md).
- API:et saknar fortfarande körande tester. Det är den största luckan, och den syns här så att den inte glöms bort.

## Kommandon

```bash
npm test                               # alla tester en gång, samma som i CI
npm run test:watch --workspace=client  # kör om testerna när en fil sparas
npm run typecheck                      # vue-tsc och tsc --noEmit
```
