# Pipeline

Ingen kod kommer in i `main` utan att en maskin har kört lint, formatkontroll, tester och bygge. Workflowen ligger i [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) och körs:

- på varje PR mot `main`
- på varje push till `main`, alltså efter varje merge

## Från commit till merge

```mermaid
flowchart TD
    A[Commit på en egen branch] --> B[Push till GitHub]
    B --> C[Öppna PR mot main]
    C --> D[GitHub Actions startar jobbet Kontroll]
    D --> E[npm ci]
    E --> F[npm run lint]
    F --> G[npm run format:check]
    G --> H[npm test]
    H --> I[npm run build]
    I --> J{Alla steg gröna?}
    J -- Nej --> K[Merge-knappen är grå. Fixa och pusha igen]
    K --> D
    J -- Ja --> L{Branchen uppdaterad mot main?}
    L -- Nej --> M[Uppdatera branchen] --> D
    L -- Ja --> N[Merge till main]
    N --> O[Jobbet körs igen på main]
    O --> P[Grön main: klart att tagga]
```

## Vad varje steg fångar

| Steg | Kommando | Fångar |
|---|---|---|
| Installera paket | `npm ci` | Att `package-lock.json` stämmer med `package.json`. `npm ci` installerar exakt de versioner som står i lockfilen, så CI kör samma sak som jag har lokalt. `npm install` kan välja nyare versioner. |
| Lint | `npm run lint` | Fel i koden som inte syns förrän den körs: oanvända variabler, odefinierade namn och felaktig Vue-mallsyntax (ESLint med `eslint-plugin-vue`). |
| Formatering | `npm run format:check` | Kod som inte följer Prettier-reglerna. Då slipper diffarna i PR:er bestå av mellanslag och citattecken. CI kontrollerar bara och ändrar aldrig (`--check`, inte `--write`). |
| Tester | `npm test` | Att vyerna fortfarande renderar och att guidesökningen filtrerar rätt (Vitest med jsdom). Än så länge finns bara två tester. |
| Bygge | `npm run build` | Att Vite kan bygga klienten: trasiga importer, filer som saknas och syntaxfel som lint missar. |

Stegen körs i ordning, och det billigaste kommer först. Är lint röd avbryts jobbet direkt, så man får svar så snabbt som möjligt.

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
| Require status checks to pass | På, check: `Kontroll` | Namnet är jobbets `name:` i workflowen. Stämmer det inte väntar PR:en för evigt på "Expected". |
| Require branches to be up to date | På | En PR testas mot den senaste `main`, inte mot en gammal. |
| Block force pushes | På | Historiken på `main` kan inte skrivas om. |
| Restrict deletions | På | `main` kan inte raderas. |
| Bypass list | Tom | Reglerna gäller även mig som admin. |

**Varför 0 godkännanden?** M1 kräver både minst en godkännare och att reglerna gäller admins. Jag jobbar ensam, och GitHub låter mig inte godkänna mina egna PR:er. Båda kraven går alltså inte att uppfylla samtidigt. I M0 löste jag det med ett undantag för mig som admin, men ett undantag släpper också igenom röda checks. Därför har jag valt bort godkännandet och behållit det viktigaste: ingen, inte heller jag, kan få in kod i `main` utan en PR och en grön pipeline. Granskningen gör jag själv med checklistan i PR-mallen.
