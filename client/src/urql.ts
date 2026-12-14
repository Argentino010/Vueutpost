import { cacheExchange, createClient, fetchExchange } from '@urql/vue'
import { useSessionStore } from './stores/session'

// GraphQL-klienten från M5. Den ersätter gql() från M4, som gjorde en fetch per anrop utan cache.
// Adressen är relativ som förut. nginx i Docker och Vite under utveckling skickar /graphql till API:et.
//
// cacheExchange är urqls dokumentcache. Samma fråga med samma variabler svarar ur minnet utan
// något anrop, så startsidan hämtas inte igen när man klickar tillbaka till den. En mutation som
// returnerar till exempel en Tour gör alla cachade frågor med Tour ogiltiga, och därför lägger urql
// till __typename i varje fråga. Cachen ligger i minnet, så en omladdning av sidan tömmer den.
// fetchExchange är den som faktiskt skickar anropet.
export const client = createClient({
  url: '/graphql',
  exchanges: [cacheExchange, fetchExchange],
  // Körs för varje anrop, så token är alltid den som gäller just då. Är ingen inloggad skickas ingen.
  fetchOptions: () => {
    const { token } = useSessionStore()
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {}
  },
  // Annars skickar urql korta frågor som GET med frågan i adressen. Jag vill ha alla som POST,
  // som i M4, så att nätverksfliken visar samma sak för alla frågor.
  preferGetMethod: false,
})
