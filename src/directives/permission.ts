import type { App, Directive, DirectiveBinding } from 'vue';
import { hasPerm } from '@/utils/permission';

/**
 * v-permission 指令：无权限时移除宿主元素。
 * 用法：v-permission="'system:user:create'" 或 v-permission="['a','b']"（任一即通过）
 */
export const permissionDirective: Directive = {
  mounted(el: HTMLElement, binding: DirectiveBinding) {
    if (!hasPerm(binding.value)) {
      el.parentNode?.removeChild(el);
    }
  },
};

export function setupPermissionDirective(app: App) {
  app.directive('permission', permissionDirective);
}
