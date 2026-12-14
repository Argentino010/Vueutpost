#!/usr/bin/env bash
# Ger pipelinen en identitet i Azure utan lösenord (OIDC). Körs en gång för hand, efter skapa-staging.sh.
# Skriptet kommer från Övning 1. Jag har ändrat standardvärdena till mina.
#
# GitHub signerar en kortlivad token för varje körning. Azure litar på den bara om den kommer från
# det här repot och miljön azure-staging, och identiteten får bara ändra i min resursgrupp.
#
#   ./infra/azure/identitet.sh      (kräver att az och gh är inloggade)
set -euo pipefail

REPO="${REPO:-Argentino010/Vueutpost}"
RG="${RG:-utpost-fausto-spalvieri-rg}"
APP="${APP:-utpost-staging}"
GH_ENV="${GH_ENV:-azure-staging}"
NAME="${NAME:-${REPO##*/}-github}"

SUB="$(az account show --query id --output tsv)"
TENANT="$(az account show --query tenantId --output tsv)"

echo "→ app registration och service principal: ${NAME}"
# Finns den redan används den igen, så att skriptet går att köra om.
APPID="$(az ad app list --display-name "${NAME}" --query '[0].appId' --output tsv)"
if [ -z "${APPID}" ]; then
  APPID="$(az ad app create --display-name "${NAME}" --query appId --output tsv)"
fi
az ad sp show --id "${APPID}" --output none 2>/dev/null || az ad sp create --id "${APPID}" --output none

echo "→ rollen Contributor på bara resursgruppen ${RG}"
TILLDELAD=""
for i in 1 2 3 4 5 6; do
  if az role assignment create --role Contributor --assignee "${APPID}" --scope "/subscriptions/${SUB}/resourceGroups/${RG}" --output none; then
    TILLDELAD=ja
    break
  fi
  echo "  identiteten syns inte direkt efter att den skapats, väntar 10 s (försök ${i}/6)"
  sleep 10
done
if [ -z "${TILLDELAD}" ]; then
  echo "FEL: rolltilldelningen gick inte igenom. Utan den får pipelinen inte ändra appen." >&2
  exit 1
fi

# GitHub skickar med id:n för ägaren och repot, inte bara namnen. Ett nytt repo med samma namn
# kan därför inte logga in.
REPO_ID="$(gh api "repos/${REPO}" --jq .id)"
OWNER_ID="$(gh api "repos/${REPO}" --jq .owner.id)"
SUBJECT="repo:${REPO%%/*}@${OWNER_ID}/${REPO##*/}@${REPO_ID}:environment:${GH_ENV}"
echo "→ federerad identitet, subject: ${SUBJECT}"
az ad app federated-credential show --id "${APPID}" --federated-credential-id "github-${GH_ENV}" --output none 2>/dev/null ||
  az ad app federated-credential create --id "${APPID}" --parameters "{\"name\":\"github-${GH_ENV}\",\"issuer\":\"https://token.actions.githubusercontent.com\",\"subject\":\"${SUBJECT}\",\"audiences\":[\"api://AzureADTokenExchange\"]}" --output none

FQDN="$(az containerapp show --name "${APP}" --resource-group "${RG}" --query properties.configuration.ingress.fqdn --output tsv)"
echo
echo "Klart. Kör de här raderna. Det är variabler och inte secrets, eftersom ett id inte ger någon rätt att göra något:"
echo "  gh api -X PUT repos/${REPO}/environments/${GH_ENV} > /dev/null"
echo "  gh variable set AZURE_CLIENT_ID --env ${GH_ENV} --repo ${REPO} --body ${APPID}"
echo "  gh variable set AZURE_TENANT_ID --env ${GH_ENV} --repo ${REPO} --body ${TENANT}"
echo "  gh variable set AZURE_SUBSCRIPTION_ID --env ${GH_ENV} --repo ${REPO} --body ${SUB}"
echo "  gh variable set AZURE_RG --env ${GH_ENV} --repo ${REPO} --body ${RG}"
echo "  gh variable set AZURE_APP --env ${GH_ENV} --repo ${REPO} --body ${APP}"
echo "  gh variable set AZURE_URL --env ${GH_ENV} --repo ${REPO} --body https://${FQDN}"
