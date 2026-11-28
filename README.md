# Utpost

Plattform för friluftsdestinationer. Redaktionella guider, användarnas egna turer och bilder.

## Kom igång

```bash
npm install
docker compose -f docker-compose.dev.yml up -d
npm run seed
npm run dev          # API:et på :4000 och React-appen på :3000
npm run dev:client   # Vue-klienten på :3001 (i ett eget terminalfönster)
```

Det finns inget `npm start` i roten. README sa förut att man skulle köra det, men skriptet har aldrig funnits. Använd `npm run dev` och `npm run dev:client`.

## Struktur

- `api/` – Express + Postgres (Drizzle)
- `web/` – den gamla React-appen. Vyerna flyttas över till `client/` en i taget
- `client/` – den nya klienten i Vue 3 + Vue Router (port 3001). Guider (`/guider`) och Turer (`/turer`) är flyttade

## Kommandon

Kör från roten. Alla fyra körs också i CI på varje PR, se [docs/pipeline.md](docs/pipeline.md).

```bash
npm run lint           # ESLint på client/
npm run format:check   # Prettier, kontrollerar bara och ändrar inget
npm test               # Vitest, kör en gång och avslutar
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
