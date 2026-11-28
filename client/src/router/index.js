import { createRouter, createWebHistory } from 'vue-router'
import NotFoundView from '../views/NotFoundView.vue'

// Bara vyer som är flyttade från React finns här. Allt annat visar NotFoundView.
const routes = [{ path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView }]

export default createRouter({
  history: createWebHistory(),
  routes,
})
