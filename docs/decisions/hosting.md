# Hosting: var Utpost kör

**Datum:** 2026-12-14
**Status:** Beslutat i M6.

## Beslut

Staging kör i **Azure Container Apps** i Sweden Central, som en app med fyra containrar, där databaserna ligger med i appen och töms varje gång den startar om. Produktion skulle köra samma images i samma tjänst, men med hanterade databaser utanför appen och minst en replika som alltid är igång.

## Bakgrund

Efter M5 byggde pipelinen två images och lade dem i GHCR, men de hade bara körts på min egen dator. Ingen annan kunde öppna appen, och ingen visste hur man driftsätter den ("Fråga Marcus", skuld #17). M6 kräver en publik adress, deploy vid varje merge och att hemligheterna är borta ur koden.

Det som styrde valet:

- Jag har redan färdiga images. Plattformen ska kunna köra dem som de är, utan att bygga om något.
- Staging används några timmar i veckan. Den ska inte kosta något resten av tiden.
- Jag är ensam och vill inte sköta en server med uppdateringar och certifikat.
- Kursen har en gemensam Azure-prenumeration där jag har en egen resursgrupp.

## Vad jag faktiskt hyr

Värdena kommer från `az containerapp show` den 2026-12-14.

| Del | Tjänst | Nivå | Vem sköter uppdateringar och skalning | Kostnad i staging |
|---|---|---|---|---|
| Klient och API | Azure Container Apps, Consumption. `client` 0,25 vCPU och 0,5 GiB, `api` 0,5 vCPU och 1 GiB | PaaS, serverless | Microsoft sköter servrarna, certifikatet och skalningen (0–1 replika). Jag sköter imagerna | 0 kr när appen sover. Vaken dras den från gratiskvoten |
| Postgres | `postgres:16` i samma app, 0,5 vCPU och 1 GiB, ingen volym | Ingen egen tjänst, bara min container | Jag, och det finns ingen backup | Ingår ovan |
| MongoDB | `mongo:8.2` i samma app, 0,5 vCPU och 1 GiB, ingen volym | Ingen egen tjänst, bara min container | Jag, och det finns ingen backup | Ingår ovan |
| Images | GHCR, publika paket | SaaS | GitHub | 0 kr |
| Deploy | GitHub Actions med OIDC till Azure | SaaS | GitHub kör jobbet, jag skriver det | 0 kr, repot är publikt |

**Min kostnad hittills:** Cost Management visade ingen kostnad för resursgruppen den 14/12. Appen skapades samma dag och kostnaderna kommer med fördröjning, så det betyder inte säkert 0 kr.

**Hur långt räcker gratiskvoten?** Den är 180 000 vCPU-sekunder och 360 000 GiB-sekunder per prenumeration och månad. Appen använder 1,75 vCPU och 3,5 GiB när den är vaken:

- 180 000 / 1,75 = 102 857 sekunder, alltså **28,6 timmar** per månad
- 360 000 / 3,5 ger samma svar, 28,6 timmar

Kvoten gäller hela prenumerationen, som klassen delar på, så min del är mindre än så. Efter kvoten kostar en vaken timme ungefär 0,19 USD (0,000024 USD per vCPU-sekund och 0,000003 USD per GiB-sekund).

## Alternativ jag jämförde

Priserna är listpriser från december 2026, för 730 timmar i månaden.

| Alternativ | Vad ändras i repot | Kostnad för staging | För | Emot |
|---|---|---|---|---|
| **Azure Container Apps** (valt) | `infra/azure/` och jobbet deploy | 0 kr inom kvoten | Kör mina images som de är, skalar till noll, flera containrar i samma app | Kallstart, och kvoten delas med klassen |
| **Azure App Service**, Linux B1 | Andra kommandon i deploy och en egen beskrivning av containrarna | Ca 134 kr per månad | Enklare att förstå, alltid vaken, klarar också flera containrar | Kostar lika mycket när ingen använder den. 1,75 GB minne är lite för fyra containrar, varav två är databaser |
| **Google Cloud Run** | `infra/` och inloggningen i deploy. Imagerna är desamma | 0 kr inom kvoten, som är lika stor som Azures | Närmast det jag har: skalar till noll, stöder flera containrar, finns i Stockholm | Jag behöver ett eget konto med betalkort, och kursen har ingen gemensam miljö där |
| **AWS ECS på Fargate** | `infra/`, inloggningen i deploy, och ett nätverk med lastbalanserare att beskriva | Ca 90 USD per månad (2 vCPU och 4 GB dygnet runt plus lastbalanserare, priser för N. Virginia) | Mest kontroll, och vanligt på större företag | Skalar inte till noll när ingen besöker sidan. För mycket att sätta upp för en person |
| **En virtuell maskin**, Azure B2s med `docker compose` | Nästan inget, `compose.yaml` fungerar som den är | Ca 320 kr per månad plus disk | Jag kan det redan, och datan ligger kvar | Jag måste själv sköta uppdateringar, brandvägg och certifikat. Alltid igång |

AWS App Runner hade varit det närmaste alternativet hos AWS, men det tar inte längre emot nya kunder.

**Varför Container Apps och inte Cloud Run?** Tekniskt är de nästan lika. Det som avgjorde är att kursens prenumeration och min resursgrupp finns i Azure. Hade jag fått börja från noll med eget konto hade Cloud Run varit ett lika bra val. Skillnaden i repot är liten, se Inlåsning.

## Staging och produktion är inte samma sak

I staging är datan påhittad, så det gör inget att den försvinner. I produktion hade det varit en katastrof. Det här skulle jag byta:

| Del | Staging | Produktion |
|---|---|---|
| Postgres | Container utan volym | Azure Database for PostgreSQL med backup. Den minsta (B1ms) kostar ca 150 kr per månad plus lagring |
| MongoDB | Container utan volym | En hanterad tjänst, till exempel MongoDB Atlas eller Azure Cosmos DB för MongoDB |
| `SEED_ON_START` | `1` | Sätts aldrig. Är databasen tom ska det synas som ett fel och inte fyllas med testdata |
| Skalning | 0–1 replika | Minst 1, så att ingen möts av en kallstart. Fler än en går först när databaserna ligger utanför appen |
| Adress | Azures egen | Egen domän med certifikat |
| Loggar | Bara att läsa direkt, sparas inte | Sparas och går att söka i, med larm |
| Deploy | Vid varje merge | Efter staging, med ett godkännande |

Det som **inte** behöver bytas är imagerna, Dockerfilerna, nginx-mallen och koden i `api/` och `client/`. Skillnaden ligger bara i miljövariablerna och i filen som beskriver appen.

Säkerhetsskulderna #1–#5 måste också lösas innan riktiga användare släpps in. Det görs i M8.

## Inlåsning

Om Azure försvann i morgon:

**Måste bytas:**

- `infra/azure/staging.yaml`
- `infra/azure/skapa-staging.sh`
- `infra/azure/identitet.sh`
- jobbet `deploy` i `.github/workflows/ci.yml`

**Är likadant i alla moln:**

- `api/Dockerfile` och `client/Dockerfile`
- `client/nginx.conf.template`
- `.env.example`
- all kod i `api/src/`, `client/src/` och `shared/`
- jobben Kontroll, Integration och Image

**Värden som skiljer compose från Azure:**

| Variabel | Compose | Azure |
|---|---|---|
| `API_UPSTREAM` | `api:4000` | `localhost:4000`, eftersom containrarna i samma app delar localhost |
| `DATABASE_URL` | `postgres:5432` | `localhost:5432`, som secret |
| `MONGO_URL` | `mongo:27017` | `localhost:27017`, som secret |
| `JWT_SECRET` | Ett utvecklingsvärde i `compose.yaml` | Slumpat, som secret |
| `SEED_ON_START` | `1` | `1` |

Inget i imagerna vet att de kör i Azure. Därför är det fyra filer som låser mig, och inte hela appen.

## Konsekvenser

- **Kallstart.** Från noll tog det **29 sekunder** från första anropet tills `/api/health` svarade. De två första anropen fick felet 502. Då startar fyra containrar, och databaserna fylls med testdata. Sedan svarar appen direkt.
- **All data försvinner vid kallstart och vid varje deploy.** Den som registrerar sig i staging finns inte kvar nästa dag.
- **Hemligheterna finns på två ställen:** utvecklingsvärden lokalt och slumpade värden som secrets i Azure. De byts med `az containerapp secret set` och en omstart av revisionen. Containern läser värdet bara när den startar, så utan omstart gäller det gamla. Jag provade, se [pipeline.md](../pipeline.md#byta-jwt-hemligheten).
- **En rollback tar under en minut.** Varje image finns kvar i GHCR med sin sha, så det räcker att peka på en äldre. Jag provade, se [pipeline.md](../pipeline.md#rollback).
- **Azure kan krångla.** Första försöket att skapa miljön gav `ManagedEnvironmentAllocationError`, och det andra tog en kvart i stället för ett par minuter. Skriptet går att köra om.
- **Prenumerationen är delad.** Min pipeline får bara ändra i min resursgrupp, men andra identiteter har rollen Contributor på hela prenumerationen och kan därför också ändra i min app. I produktion skulle appen ligga i en egen prenumeration.

## Källor

- [Azure Container Apps: fakturering och gratiskvot](https://learn.microsoft.com/en-us/azure/container-apps/billing)
- [Azures priser via Retail Prices API](https://learn.microsoft.com/en-us/rest/api/cost-management/retail-prices/azure-retail-prices), regionen swedencentral
- [Azure App Service: flera containrar](https://learn.microsoft.com/en-us/azure/app-service/overview-sidecar)
- [Google Cloud Run: priser](https://cloud.google.com/run/pricing) och [regioner](https://docs.cloud.google.com/run/docs/locations)
- [AWS Fargate: priser](https://aws.amazon.com/fargate/pricing/) och [lastbalanserare](https://aws.amazon.com/elasticloadbalancing/pricing/)
- [AWS App Runner är stängt för nya kunder](https://docs.aws.amazon.com/apprunner/latest/dg/what-is-apprunner.html)

**Skrivet av:** Fausto Spalvieri. Jag jobbar ensam, så beslutet är inte diskuterat i ett team.
