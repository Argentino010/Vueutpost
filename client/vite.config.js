import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Samma port som klienten har i compose, så adressen är densamma med och utan Docker.
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3001,
    strictPort: true,
    // Klienten anropar relativa adresser. Med npm run dev skickar Vite dem vidare
    // till API:et på 4000, som nginx gör i Docker.
    proxy: {
      '/api': 'http://localhost:4000',
      '/graphql': 'http://localhost:4000',
    },
  },
})
