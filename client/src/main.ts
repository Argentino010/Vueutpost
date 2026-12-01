import { createApp } from 'vue'
import { createPinia } from 'pinia'
import urql from '@urql/vue'
import App from './App.vue'
import router from './router'
import { client } from './urql'
import './style.css'

// app.use(urql, client) gör GraphQL-klienten tillgänglig för useQuery i alla vyer.
createApp(App).use(createPinia()).use(router).use(urql, client).mount('#app')
