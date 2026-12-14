# Pipeline

Ingen kod kommer in i `main` utan att en maskin har kört lint, formatkontroll, typkontroll, tester och bygge, kört integrationstesterna mot riktiga databaser och byggt Docker-imagerna. Workflowen ligger i [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) och har fyra jobb:

- **Kontroll:** lint, formatering, typkontroll, tester och bygge av klienten. Uppgifterna kallar det här "Kvalitet" och "Bygg". Hos mig är de ett jobb, eftersom rulesetet sedan M1 kräver checken `Kontroll` och jobbet bara tar runt 30 sekunder.
- **Integration** (sedan M5): startar Postgres och MongoDB som services, kör `npm run seed` och `npm run migrate:logs` och sedan integrationstesterna i `api/` (`npm run test:api`). Det körs parallellt med Kontroll.
- **Image** (sedan M4): bygger imagerna för `api` och `client`. Det startar bara när Kontroll är grön (`needs: [kontroll]`).

- **Deploy → Azure staging** (sedan M6): kör de nya imagerna i Azure. Det körs bara på `main`, när både Image och Integration är gröna (`needs: [image, integration]`).

Uppgifterna räknar fem jobb: Kvalitet, Bygg, Integration, Image och Deploy. Hos mig är Kvalitet och Bygg samma jobb, Kontroll, så det blir fyra.

Workflowen körs:

- på varje PR mot `main`
- på varje push till `main`, alltså efter varje merge

## Från commit till merge

```mermaid
flowchart TD
    A[Commit på en egen branch] --> B[Push till GitHub]
    B --> C[Öppna PR mot main]
    C --> D[Jobbet Kontroll]
    C --> IN[Jobbet Integration: Postgres och MongoDB som services]
    IN --> IN1[npm ci, npm run seed, npm run migrate:logs]
    IN1 --> IN2[npm run test:api]
    IN2 --> INJ{Integration grön?}
    INJ -- Nej --> K
    D --> E[npm ci]
    E --> F[npm run lint]
    F --> G[npm run format:check]
    G --> T[npm run typecheck]
    T --> H[npm test]
    H --> I[npm run build]
    I --> J{Kontroll grön?}
    J -- Nej --> K[Merge-knappen är grå. Fixa och pusha igen]
    K --> D
    J -- Ja --> IM[Jobbet Image bygger api och client, publicerar inte]
    IM --> IJ{Image grön?}
    IJ -- Nej --> K
    IJ -- Ja --> L{Branchen uppdaterad mot main?}
    INJ -- Ja --> L
    L -- Nej --> M[Uppdatera branchen] --> D
    L -- Ja --> N[Merge till main]
    N --> O[Kontroll och Integration körs igen på main]
    O --> P[Image bygger och publicerar i GHCR, taggad sha-7 tecken]
    P --> DE[Jobbet Deploy: logga in med OIDC, byt image på api och client]
    O --> DE
    DE --> W{Svarar /api/health med den nya shan?}
    W -- Nej, efter 5 minuter --> RED[Deploy röd: main är rätt men staging är inte uppdaterad]
    W -- Ja --> RT[Röktest av /graphql]
    RT --> Q[Grön main: klart att tagga]
```

## Vad varje steg fångar

| Steg | Kommando | Fångar |
|---|---|---|
| Installera paket | `npm ci` | Att `package-lock.json` stämmer med `package.json`. `npm ci` installerar exakt de versioner som står i lockfilen, så CI kör samma sak som jag har lokalt. `npm install` kan välja nyare versioner. |
| Lint | `npm run lint` | Fel i koden som inte syns förrän den körs: oanvända variabler, odefinierade namn och felaktig Vue-mallsyntax (ESLint med `eslint-plugin-vue`). |
| Formatering | `npm run format:check` | Kod som inte följer Prettier-reglerna. Då slipper diffarna i PR:er bestå av mellanslag och citattecken. CI kontrollerar bara och ändrar aldrig (`--check`, inte `--write`). |
| Typkontroll | `npm run typecheck` | Att klienten och API:et följer kontraktet i `shared/` (vue-tsc och `tsc --noEmit`). Sedan M2. Sedan M5 körs codegen först, så en fråga i en vy som ber om ett fält som inte finns i GraphQL-schemat stoppar här. |
| Tester | `npm test` | Att vyerna och logiken fungerar (Vitest med jsdom och Testing Library). Se [testing.md](testing.md). |
| Bygge | `npm run build` | Att Vite kan bygga klienten: trasiga importer, filer som saknas och syntaxfel som lint missar. |

| Integration: databaser | `services:` med `postgres:16` och `mongo:8.2` | Jobbet väntar på healthcheckarna. Databaserna nås på `localhost:5432` och `localhost:27017`, inte på tjänstnamnen som i compose och inte på 5433 som lokalt. |
| Integration: seed och migrering | `npm run seed` och `npm run migrate:logs` | Databaserna är tomma när jobbet startar. Migreringen avslutas med en felkod om antalet dokument eller mätpunkter inte stämmer. |
| Integration: tester | `npm run test:api` | Att GraphQL-API:et svarar rätt mot riktiga databaser, att `createTour` kräver inloggning och att N+1 inte kommer tillbaka (`extensions.databasfragor`). Se [testing.md](testing.md). |
| Image: api | `docker/build-push-action` med `api/Dockerfile` | Att API-imagen går att bygga från ett rent klon: att lockfilen stämmer, att `shared/` kommer med och att `.dockerignore` inte tar bort något som behövs. |
| Image: client | `docker/build-push-action` med `client/Dockerfile` | Att multi-stage-bygget fungerar och att `nginx.conf.template` kommer med. |
| Deploy: byt image | `az containerapp update` två gånger, för `api` och `client` | Att Azure kan hämta och starta imagerna. Det bygger inget, det kör det som Image publicerade. |
| Deploy: vänta | Frågar `/api/health` tills `sha` är den nya commiten och den sista revisionen är klar | En image som inte startar, eller en nginx-mall som inte går att läsa. Att kommandot ovan gick igenom betyder bara att Azure tog emot det. |
| Deploy: röktest | En fråga mot `/graphql` genom nginx | En app som är igång men saknar data. |

Stegen körs i ordning, och det billigaste kommer först. Är lint röd avbryts jobbet direkt, så man får svar så snabbt som möjligt.

## Imagerna i GHCR

På en PR byggs imagerna bara. På `main` loggar jobbet in i GitHub Container Registry med `GITHUB_TOKEN` och publicerar:

- `ghcr.io/argentino010/vueutpost-api:sha-<7 tecken>`
- `ghcr.io/argentino010/vueutpost-client:sha-<7 tecken>`

Taggen är de sju första tecknen i commitens sha, så det syns exakt vilken commit en image byggdes av. Namnen räknas ut av `docker/metadata-action`, som också gör dem till gemener (GHCR tillåter inte versaler, och repot heter `Vueutpost`).

- **Bara pipelinen publicerar.** Ingen image byggs eller pushas från min dator. En Mac med M-chip bygger `arm64`, men servern i M6 kör `amd64`.
- **`packages: write` finns bara på jobbet Image.** Resten av workflowen kan bara läsa repot.
- **Ingen egen token eller inget lösenord** i workflowen. `GITHUB_TOKEN` skapas av Actions för varje körning.
- **Cache:** Buildx sparar lagren i GitHub Actions cache (`type=gha`), så ett bygge där bara koden ändrats slipper köra `npm ci` igen.

## Uppmätta tider

Tiderna i GitHub Actions kommer från de tre första körningarna på `main` (efter PR #24, #25 och #26). GitHub visar tider per steg i hela sekunder.

| Steg | Lokalt (Mac, utan cache) | GitHub Actions |
|---|---|---|
| Starta jobbet och hämta koden | – | 1–2 s |
| Installera Node (med npm-cache) | – | 1–3 s |
| `npm ci` | 2,0 s | 4–5 s |
| `npm run lint` | 0,7 s | 1 s |
| `npm run format:check` | 0,6 s | 0–1 s |
| `npm test` | 1,6 s | 1–2 s |
| `npm run build` | 0,9 s | 1–2 s |
| **Hela jobbet** | ca 6 s | **13–19 s** |

### Jobbet Integration (M5)

| Körning | Integration | Kontroll | Image |
|---|---|---|---|
| [PR #55](https://github.com/Argentino010/Vueutpost/pull/55) ([körningen](https://github.com/Argentino010/Vueutpost/actions/runs/46767542150)) | 43 s | 29 s | 1 min 31 s |
| `main` efter merge ([körningen](https://github.com/Argentino010/Vueutpost/actions/runs/46767952815)) | 44 s | 30 s | 27 s |

Av Integrations 43 sekunder går 21 till att starta containrarna och vänta på healthcheckarna och 12 till `npm ci`. Seed, migrering och de sex testerna tar tillsammans runt 3 sekunder. Integration körs parallellt med Kontroll, så hela körningen blir inte längre än det långsammaste jobbet.

### `npm ci` före och efter att `web/` togs bort (M6)

Två vyer fanns bara i `web/` och flyttades först till `client/`: guidens detaljsida och Min sida. Tiden gäller steget *Installera paket* i Kontroll.

| | Körningar på `main` | `npm ci` |
|---|---|---|
| Före (970 paket i lockfilen) | [M5](https://github.com/Argentino010/Vueutpost/actions/runs/46768562371), [PR #61](https://github.com/Argentino010/Vueutpost/actions/runs/49313979259) och [PR #62](https://github.com/Argentino010/Vueutpost/actions/runs/49317601283) | 8–10 s |
| Efter (940 paket) | [PR #63](https://github.com/Argentino010/Vueutpost/actions/runs/49318206736) | 9 s |

Det blev alltså inte snabbare. 30 paket av 970 är för lite för att synas, och tiden skiljer sig mer än så mellan två körningar av samma kod. Vinsten är i stället att det bara finns en klient att testa, uppdatera och driftsätta.

### Jobbet Deploy (M6)

[Första körningen på `main`](https://github.com/Argentino010/Vueutpost/actions/runs/49324275770) tog **89 s**: 7 s för inloggningen, 45 s för att byta image och 34 s för att vänta på rätt sha. På [PR #65](https://github.com/Argentino010/Vueutpost/actions/runs/49322930931) är jobbet överhoppat.

`npm ci` tar längst. Om pipelinen blev för långsam skulle jag först dela upp jobbet i två jobb som körs parallellt (lint och format i det ena, test och bygge i det andra), eftersom inget av stegen behöver vänta på de andra. Jag skulle inte ta bort något av stegen, för vart och ett fångar något som de andra missar.

## Bevis: en PR som blockerades

[PR #26](https://github.com/Argentino010/Vueutpost/pull/26) (turvyn) fick röd check eftersom `ToursView.vue` inte var formaterad. Steget Formatering misslyckades, Tester och Bygge hoppades över, och PR:en stod som BLOCKED. Efter committen "Formatera ToursView med Prettier" blev den grön och kunde mergas.

## Ruleset på `main`

Rulesetet heter "Skydda main" och ställs in under Settings → Rules → Rulesets.

| Inställning | Värde | Varför |
|---|---|---|
| Enforcement status | Active | Annars gäller ingenting. |
| Gäller | Default branch (`main`) | |
| Require a pull request before merging | På | Ingen kan pusha direkt till `main`. |
| Required approvals | 0 | Se nedan. |
| Require status checks to pass | På, checks: `Kontroll`, `Image` (sedan M4) och `Integration` (sedan M5) | Namnet är jobbets `name:` i workflowen. Stämmer det inte väntar PR:en för evigt på "Expected". |
| Require branches to be up to date | På | En PR testas mot den senaste `main`, inte mot en gammal. |
| Block force pushes | På | Historiken på `main` kan inte skrivas om. |
| Restrict deletions | På | `main` kan inte raderas. |
| Bypass list | Tom | Reglerna gäller även mig som admin. |

Sedan 2026-12-02 kräver rulesetet tre checks: `Kontroll`, `Image` och `Integration`. Integration lades till först efter att jobbet hade kört på `main`, annars hittar rulesetet inte checken och PR:erna väntar på "Expected".

**Varför 0 godkännanden?** M1 kräver både minst en godkännare och att reglerna gäller admins. Jag jobbar ensam, och GitHub låter mig inte godkänna mina egna PR:er. Båda kraven går alltså inte att uppfylla samtidigt. I M0 löste jag det med ett undantag för mig som admin, men ett undantag släpper också igenom röda checks. Därför har jag valt bort godkännandet och behållit det viktigaste: ingen, inte heller jag, kan få in kod i `main` utan en PR och en grön pipeline. Granskningen gör jag själv med checklistan i PR-mallen.

**Deploy är inte required.** Jobbet körs efter mergen och aldrig på en PR, så som krav hade det bara blivit överhoppat. Blir det rött är `main` ändå rätt, men staging kör den gamla versionen.

## Deploy till Azure

Pipelinen loggar in i Azure utan lösenord, med OIDC. GitHub signerar en kortlivad token för varje körning som säger vilket repo och vilken miljö jobbet kör i. Azure godtar den bara om den kommer från det här repot och miljön `azure-staging`. Identiteten får bara ändra i min resursgrupp, och miljön kan bara användas från `main`.

Miljön har sex variabler och inga secrets. Ett id är ingen hemlighet, för ingen annan kan få GitHub att signera en token åt mitt repo.

Varje deploy ger två revisioner, en för `api` och en för `client`. Den första har ny `api` men gammal `client`. Därför väntar jobbet inte bara på rätt sha i `/api/health`, utan också på att den sista revisionen är klar.

### Rollback

Varje image ligger kvar i GHCR med sin sha, så en rollback är samma kommando med en äldre tagg:

```bash
az containerapp update --name utpost-staging --resource-group utpost-fausto-spalvieri-rg \
  --container-name api --image ghcr.io/argentino010/vueutpost-api:sha-<7 tecken> \
  --revision-suffix rollback-2
```

Jag provade den 2026-12-14:

| Steg | Revision | Tid tills `/api/health` visade rätt sha |
|---|---|---|
| Deploy av `650f65c` | `utpost-staging--sha-650f65c-api` och `utpost-staging--sha-650f65c` | 79 s (byte och väntan i jobbet) |
| Tillbaka till `d51a672` | `utpost-staging--rollback-1` | 41 s |
| Framåt igen till `650f65c` | `utpost-staging--framat-1` | 43 s |

Jag backade bara `api`. Ska hela appen backas måste `client` bytas på samma sätt. Ett suffix går bara att använda en gång, så nästa rollback heter `rollback-2`.

### Byta JWT-hemligheten

```bash
az containerapp secret set --name utpost-staging --resource-group utpost-fausto-spalvieri-rg \
  --secrets "jwt-secret=$(openssl rand -hex 32)" --output none
az containerapp revision restart --name utpost-staging --resource-group utpost-fausto-spalvieri-rg \
  --revision <namnet på den aktiva revisionen>
```

Jag provade den 2026-12-14 med en token som var signerad med den dåvarande hemligheten:

| Läge | Svar på `myTours` med den gamla token |
|---|---|
| Före bytet | Godkänd |
| Efter `secret set`, utan omstart | Fortfarande godkänd |
| Efter `revision restart` | Nekad med `UNAUTHENTICATED`. REST svarar `401` |

Omstarten är alltså det som gör att bytet gäller. Alla som är inloggade loggas ut, och databaserna fylls på nytt.

### När Deploy blir rött

- **`AADSTS700213` vid inloggningen:** Azure känner inte igen jobbet. Kontrollera att jobbet har `environment: azure-staging`.
- **Väntan tar slut efter fem minuter:** den nya revisionen startade inte. Läs loggen med `az containerapp logs show --name utpost-staging --resource-group utpost-fausto-spalvieri-rg --container api --tail 50`.
- **Röktestet är rött men väntan grön:** appen är igång men databasen är tom. Kontrollera `SEED_ON_START`.
- **`revision already exists`:** jobbet kördes om med samma commit. Gör en ny commit i stället för Re-run.
