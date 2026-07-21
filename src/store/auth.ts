import { defineStore } from 'pinia';
import { login as loginApi, refreshToken as refreshApi, logoutApi } from '@/api/auth';
import { bootstrap as bootstrapApi } from '@/api/frame';
import type { FrameUserVO, MenuTreeVO } from '@/api/types';

const TOKEN_KEY = 'xcms_access_token';
const REFRESH_KEY = 'xcms_refresh_token';

function load(key: string): string {
  return localStorage.getItem(key) || '';
}
function save(key: string, val: string) {
  if (val) localStorage.setItem(key, val);
  else localStorage.removeItem(key);
}

interface AuthState {
  accessToken: string;
  refreshToken: string;
  user: FrameUserVO | null;
  perms: string[];
  menus: MenuTreeVO[];
}

export const useAuthStore = defineStore('auth', {
  state: (): AuthState => ({
    accessToken: load(TOKEN_KEY),
    refreshToken: load(REFRESH_KEY),
    user: null,
    perms: [],
    menus: [],
  }),
  getters: {
    isLoggedIn: (s) => !!s.accessToken,
    /** 扁平权限码集合（菜单中按钮类型 B 的 perm 汇总） */
    permissionSet: (s) => new Set(s.perms),
    /** 超级管理员（含 ROLE_ROOT）直接放行所有权限 */
    isSuperAdmin: (s) => (s.user?.roleNames || []).includes('ROLE_ROOT'),
    /** 超级租户（平台管理可见性依据）：以 frame.user.isRoot 为准，兼容 ROLE_ROOT */
    isRoot: (s) => s.user?.isRoot === true || (s.user?.roleNames || []).includes('ROLE_ROOT'),
  },
  actions: {
    setTokens(access: string, refresh: string) {
      this.accessToken = access;
      this.refreshToken = refresh;
      save(TOKEN_KEY, access);
      save(REFRESH_KEY, refresh);
    },
    async login(loginId: string, credential: string, tenantId?: number) {
      const res = await loginApi({ loginId, credential, tenantId });
      this.setTokens(res.accessToken, res.refreshToken);
      await this.bootstrap();
      return res;
    },
    /** 静默续期；成功返回 true，失败返回 false（由调用方跳转登录） */
    async refresh(): Promise<boolean> {
      if (!this.refreshToken) return false;
      try {
        const res = await refreshApi(this.refreshToken);
        this.setTokens(res.accessToken, res.refreshToken);
        return true;
      } catch {
        return false;
      }
    },
    /** 拉取用户与菜单外壳 */
    async bootstrap() {
      const data = await bootstrapApi();
      this.user = data.user;
      this.perms = data.user?.perms || [];
      this.menus = data.menus || [];
      return data;
    },
    async logout() {
      try {
        if (this.accessToken && this.refreshToken) {
          await logoutApi(this.accessToken, this.refreshToken);
        }
      } finally {
        this.clear();
      }
    },
    clear() {
      this.accessToken = '';
      this.refreshToken = '';
      this.user = null;
      this.perms = [];
      this.menus = [];
      save(TOKEN_KEY, '');
      save(REFRESH_KEY, '');
    },
    /** 是否拥有某权限码（perm 为空串表示无需权限的公开操作） */
    hasPerm(perm?: string): boolean {
      if (!perm) return true;
      if (this.isSuperAdmin) return true;
      return this.permissionSet.has(perm);
    },
  },
});
