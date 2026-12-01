import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import TabsPage from '@/views/TabsPage.vue';
import { useAuth } from '@/composables/useAuth';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/tabs/famille' },
  { path: '/login', component: () => import('@/views/LoginPage.vue') },
  {
    path: '/tabs/',
    component: TabsPage,
    meta: { protegee: true },
    children: [
      { path: '', redirect: '/tabs/famille' },
      { path: 'profil', component: () => import('@/views/ProfilPage.vue') },
      { path: 'famille', component: () => import('@/views/FamillePage.vue') },
      { path: 'personnes', component: () => import('@/views/PersonnesPage.vue') },
      { path: 'invitations', component: () => import('@/views/InvitationsPage.vue') },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

// Garde de navigation : on attend que Firebase ait restauré la session
router.beforeEach(async (to) => {
  const { utilisateur, pret } = useAuth();
  await pret;
  if (to.matched.some((r) => r.meta.protegee) && !utilisateur.value) return '/login';
  if (to.path === '/login' && utilisateur.value) return '/tabs/famille';
});

export default router;
