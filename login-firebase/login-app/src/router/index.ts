import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import { useAuth } from '@/composables/useAuth';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/accueil' },
  { path: '/login', component: () => import('@/views/LoginPage.vue') },
  { path: '/accueil', component: () => import('@/views/AccueilPage.vue'), meta: { protegee: true } },
  { path: '/profil', component: () => import('@/views/ProfilPage.vue'), meta: { protegee: true } },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Garde de navigation : on attend que Firebase ait restauré la session
router.beforeEach(async (to) => {
  const { utilisateur, pret } = useAuth();
  await pret;
  if (to.meta.protegee && !utilisateur.value) return '/login';
  if (to.path === '/login' && utilisateur.value) return '/accueil';
});

export default router;
