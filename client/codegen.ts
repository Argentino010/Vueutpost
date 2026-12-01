import type { CodegenConfig } from '@graphql-codegen/cli'

// Codegen läser två saker: schemat i API:et (samma fil som servern kör, så ingen server behöver
// vara igång) och varje fråga i graphql(`…`) i src/. Ut kommer src/gql/ med en typ per fråga.
// Tas ett fält bort ur schemat säger codegen "Cannot query field", och tas det bort ur frågan
// men inte ur mallen säger vue-tsc att egenskapen saknas. Båda stoppar npm run typecheck.
const config: CodegenConfig = {
  schema: '../api/src/graphql/schema.js',
  documents: ['src/**/*.vue', 'src/**/*.ts', '!src/gql/**'],
  generates: {
    './src/gql/': {
      preset: 'client',
      presetConfig: { fragmentMasking: false },
      // Bara typimporter. Paketet med TypedDocumentNode innehåller bara typer, och utan det här
      // försöker Vite ladda det och säger "Failed to resolve entry".
      config: { useTypeImports: true },
    },
  },
}

export default config
