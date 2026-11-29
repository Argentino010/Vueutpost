import { createRouter, createWebHistory } from 'vue-router'
import GuidesView from '../views/GuidesView.vue'
import ToursView from '../views/ToursView.vue'
import TourDetailView from '../views/TourDetailView.vue'
import LoginView from '../views/LoginView.vue'
import NotFoundView from '../views/NotFoundView.vue'

// Bara vyer som är flyttade från React finns här. Allt annat visar NotFoundView.
const routes = [
  { path: '/', redirect: '/guider' },
  { path: '/guider', name: 'guides', component: GuidesView },
  { path: '/turer', name: 'tours', component: ToursView },
  { path: '/turer/:id', name: 'tour', component: TourDetailView },
  { path: '/logga-in', name: 'login', component: LoginView },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
