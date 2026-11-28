# Utpost

Plattform för friluftsdestinationer. Redaktionella guider, användarnas egna turer och bilder.

## Kom igång

```bash
npm install
docker compose -f docker-compose.dev.yml up -d
npm run seed
npm start
```

Appen ligger sen på http://localhost:3000 och API:et pa http://localhost:4000.

## Struktur

- `api/` – Express + Postgres (Drizzle)
- `web/` – React + Vite

## Deploy

Fråga Marcus.

## Branchstrategi

Jag använder GitHub Flow. `main` ska alltid gå att köra, och allt arbete görs i en kort branch per uppgift (till exempel `m1-pipeline`) som går in i `main` via en PR. Jag jobbar ensam och släpper inga versioner parallellt, så Git Flow med `develop`- och release-brancher vore bara extra arbete. Varje milstolpe får en tagg på `main` (`M0`, `M1` och så vidare).
