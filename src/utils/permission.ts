import { useAuthStore } from '@/store/auth';

/** 当前用户是否拥有给定权限码（支持逗号分隔的“任一即通过”） */
export function hasPerm(perm?: string | string[]): boolean {
  const auth = useAuthStore();
  if (!perm) return true;
  const list = Array.isArray(perm) ? perm : perm.split(',');
  return list.some((p) => auth.hasPerm(p.trim()));
}
