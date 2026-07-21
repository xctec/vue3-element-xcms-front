import { createRouter, createWebHistory } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import Layout from '@/layout/index.vue';
import { moduleRegistry } from '@/config/modules';
import { useAuthStore } from '@/store/auth';

NProgress.configure({ showSpinner: false });

const staticRoutes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { public: true },
  },
  {
    path: '/403',
    name: 'Forbidden',
    component: () => import('@/views/error/403.vue'),
    meta: { public: true },
  },
  {
    path: '/',
    component: Layout,
    redirect: '/dashboard',
    children: moduleRegistry
      .filter((m) => m.type === 'page')
      .map((m) => ({
        path: m.path as string,
        name: m.key,
        component: m.component as any,
        meta: {
          title: m.title,
          titleKey: m.titleKey,
          perm: m.perm,
          module: m.meta?.module,
          icon: m.icon,
        },
      })),
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
];

const router = createRouter({
  history: createWebHistory(),
  routes: staticRoutes,
});

router.beforeEach(async (to) => {
  NProgress.start();
  const auth = useAuthStore();
  const token = auth.accessToken;

  // 公开页
  if (to.meta.public) {
    if (to.path === '/login' && token) return '/dashboard';
    return true;
  }

  // 未登录 → 登录页
  if (!token) {
    return { path: '/login', query: { redirect: to.fullPath } };
  }

  // 首次进入：拉取用户与权限外壳
  if (!auth.user) {
    try {
      await auth.bootstrap();
    } catch {
      auth.clear();
      return { path: '/login' };
    }
  }

  // 路由级权限校验
  if (to.meta.perm && !auth.hasPerm(to.meta.perm as string)) {
    return '/403';
  }
  return true;
});

router.afterEach(() => {
  NProgress.done();
});

export default router;
