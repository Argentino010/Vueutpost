#!/usr/bin/env bash
# Skapar Utposts staging i Azure Container Apps: miljön och appen ur staging.yaml.
# Körs en gång för hand. Sedan byter pipelinen bara image i appen (jobbet deploy i ci.yml).
# Skriptet kommer från onsdagens demo. Jag har ändrat standardvärdena till mina och lagt till
# att resursgruppen och leverantören bara skapas om de saknas, eftersom jag bara har rättigheter
# i min egen resursgrupp och inte i hela prenumerationen.
#
#   az login --tenant sprinto.onmicrosoft.com
#   SHA=$(git rev-parse main) ./infra/azure/skapa-staging.sh
#
# Imagerna måste finnas i GHCR (jobbet Image på main): ghcr.io/<ägare>/<repo>-api:sha-<7 tecken>.
# Variablerna går att skriva över: RG, LOC, ENV_NAME, APP.
set -euo pipefail

REPO="${REPO:-Argentino010/Vueutpost}"
: "${SHA:?Sätt SHA=<hela git-sha:n på main som Image har publicerat>}"
RG="${RG:-utpost-fausto-spalvieri-rg}"
LOC="${LOC:-swedencentral}"
ENV_NAME="${ENV_NAME:-utpost-env}"
APP="${APP:-utpost-staging}"
OWNER_LC="$(echo "${REPO}" | tr '[:upper:]' '[:lower:]')"
IMAGE_API="ghcr.io/${OWNER_LC}-api:sha-${SHA:0:7}"
IMAGE_CLIENT="ghcr.io/${OWNER_LC}-client:sha-${SHA:0:7}"

# Hemligheterna skapas här och hamnar BARA i Azure (secrets). Skriv aldrig in dem i en fil.
JWT_SECRET="$(openssl rand -hex 32)"
DB_PASSWORD="$(openssl rand -hex 16)"

echo "→ containerapp-tillägget och leverantören Microsoft.App"
az extension add --name containerapp --upgrade --only-show-errors
if [ "$(az provider show --namespace Microsoft.App --query registrationState --output tsv)" != "Registered" ]; then
  az provider register --namespace Microsoft.App --wait
fi

echo "→ resursgrupp ${RG} i ${LOC}"
az group show --name "${RG}" --output none 2>/dev/null || az group create --name "${RG}" --location "${LOC}" --output none

echo "→ miljö ${ENV_NAME} (tar ~2 min; --logs-destination none = ingen Log Analytics, loggar strömmas med az containerapp logs show)"
az containerapp env create --name "${ENV_NAME}" --resource-group "${RG}" --location "${LOC}" --logs-destination none --output none
ENV_ID="$(az containerapp env show --name "${ENV_NAME}" --resource-group "${RG}" --query id --output tsv)"

echo "→ appen ${APP} ur infra/azure/staging.yaml (api ${IMAGE_API}, client ${IMAGE_CLIENT})"
# Filen innehåller hemligheterna, så den tas bort även om kommandot misslyckas.
TMP="$(mktemp)"
trap 'rm -f "${TMP}"' EXIT
sed -e "s|__LOCATION__|${LOC}|g" -e "s|__APP__|${APP}|g" -e "s|__RG__|${RG}|g" -e "s|__ENV_ID__|${ENV_ID}|g" \
    -e "s|__IMAGE_API__|${IMAGE_API}|g" -e "s|__IMAGE_CLIENT__|${IMAGE_CLIENT}|g" \
    -e "s|__JWT_SECRET__|${JWT_SECRET}|g" -e "s|__DB_PASSWORD__|${DB_PASSWORD}|g" \
    "$(dirname "$0")/staging.yaml" > "${TMP}"
az containerapp create --resource-group "${RG}" --name "${APP}" --yaml "${TMP}" --output none
unset JWT_SECRET DB_PASSWORD

FQDN="$(az containerapp show --name "${APP}" --resource-group "${RG}" --query properties.configuration.ingress.fqdn --output tsv)"
echo
echo "Klart. Appen: https://${FQDN}"
echo "Första anropet väcker appen från noll (fyra containrar + seed) – räkna med en minut."
echo "Kontroll: curl -s https://${FQDN}/api/health"
