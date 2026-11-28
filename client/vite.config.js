import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Vue-klienten körs på 3001 så att den kan köras bredvid React-appen (3000)
// medan vyerna flyttas över en i taget.
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 3001,
    strictPort: true,
  },
})
