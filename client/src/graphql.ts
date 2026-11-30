// Anrop mot GraphQL-API:et med ett vanligt fetch. Inget klientbibliotek, ingen cache och
// ingen codegen än. Det kommer i M5.
// Det är alltid POST till samma adress, med frågan och variablerna i bodyn.
// Anroparen säger vilken form svaret har, till exempel gql<HomeData>(HOME_QUERY). Typen skrivs
// för hand och ingenting kontrollerar att den stämmer med frågan.
// Relativ adress, som i api.ts. nginx eller Vites proxy skickar vidare till API:et.
const GRAPHQL_URL: string = import.meta.env.VITE_GRAPHQL_URL ?? '/graphql'

interface GraphQLResponse<T> {
  data?: T | null
  errors?: { message: string }[]
}

export const gql = async <T>(query: string, variables?: Record<string, unknown>): Promise<T> => {
  const res = await fetch(GRAPHQL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const body = (await res.json()) as GraphQLResponse<T>
  // GraphQL svarar 200 även när frågan går fel. Felen ligger i errors, inte i statuskoden.
  const first = body.errors?.[0]
  if (first) throw new Error(first.message)
  if (!body.data) throw new Error(`GraphQL svarade ${res.status} utan data`)
  return body.data
}
