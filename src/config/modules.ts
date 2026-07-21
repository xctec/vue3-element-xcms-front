import type { Component } from 'vue';
import UserPage from '@/views/system/user/index.vue';
import RolePage from '@/views/system/role/index.vue';
import OrgUnitPage from '@/views/system/org-unit/index.vue';
import MenuPage from '@/views/system/menu/index.vue';
import DictTypePage from '@/views/system/dict-type/index.vue';
import TenantPage from '@/views/system/tenant/index.vue';
import TenantUserPage from '@/views/system/tenant-user/index.vue';
import UserPoolPage from '@/views/system/user-pool/index.vue';
import RoleGroupPage from '@/views/system/role-group/index.vue';
import MenuTemplateTypePage from '@/views/system/menu-template-type/index.vue';
import MenuTemplatePage from '@/views/system/menu-template/index.vue';
import LoginLogPage from '@/views/system/login-log/index.vue';
import SysLogPage from '@/views/system/sys-log/index.vue';
import Dashboard from '@/views/dashboard/index.vue';
import RoleTemplatePage from '@/views/system/role-template/index.vue';
import TokenAdmin from '@/views/system/token/TokenAdmin.vue';
import DictTemplatePage from '@/views/system/dict-template/index.vue';

export type ModuleType = 'dir' | 'page';

export interface ModuleNode {
  key: string;
  title: string;
  /** 国际化键，缺省时回退到 title */
  titleKey?: string;
  icon?: string;
  type: ModuleType;
  path?: string;
  perm?: string;
  parent?: string;
  component?: Component | (() => Promise<Component>);
  meta?: Record<string, any>;
  sort?: number;
  /** 仅超级租户(ROOT)可见：用于「平台管理」目录与模块 */
  rootOnly?: boolean;
}

/**
 * 平台模块注册表：同时驱动「路由表」与「侧边栏导航」。
 * 后端菜单即路由（MenuTreeVO 含 routePath/component），但为保证前端在
 * 无种子菜单数据时可独立运行，这里以注册表为导航与路由的事实来源，
 * 并以 bootstrap 返回的 perms 做按钮/菜单级权限过滤。
 *
 * 目录规划（见设计文档 §5.3）：
 *  - 系统管理：常规业务数据，所有登录用户按 perms 可见
 *  - 平台管理：仅超级租户(ROOT)可见，由 layout 以 auth.isRoot 做布局分支，
 *            子模块 perm 均以 platform:* 为前缀（菜单级可见性 + 按钮级显隐）
 */
export const moduleRegistry: ModuleNode[] = [
  {
    key: 'dashboard',
    title: '工作台',
    titleKey: 'menu.dashboard',
    icon: 'Odometer',
    type: 'page',
    path: 'dashboard',
    component: Dashboard,
    meta: { titleKey: 'menu.dashboard' },
    sort: 0,
  },

  // ─────────────── 系统管理（常规租户可见） ───────────────
  {
    key: 'system',
    title: '系统管理',
    titleKey: 'menu.system',
    icon: 'Setting',
    type: 'dir',
    sort: 10,
  },
  {
    key: 'tenant-user',
    title: '租户账户/成员管理',
    titleKey: 'menu.tenantUser',
    icon: 'UserFilled',
    type: 'page',
    parent: 'system',
    path: 'system/tenant-user',
    perm: 'system:tenant-user:list',
    component: TenantUserPage,
    meta: { module: 'tenant-user', titleKey: 'menu.tenantUser' },
    sort: 20,
  },
  {
    key: 'role',
    title: '角色管理',
    titleKey: 'menu.role',
    icon: 'Stamp',
    type: 'page',
    parent: 'system',
    path: 'system/role',
    perm: 'system:role:list',
    component: RolePage,
    meta: { module: 'role', titleKey: 'menu.role' },
    sort: 12,
  },
  {
    key: 'org-unit',
    title: '组织机构',
    titleKey: 'menu.orgUnit',
    icon: 'OfficeBuilding',
    type: 'page',
    parent: 'system',
    path: 'system/org-unit',
    perm: 'system:org-unit:list',
    component: OrgUnitPage,
    meta: { module: 'org/unit', titleKey: 'menu.orgUnit' },
    sort: 15,
  },
  {
    key: 'menu',
    title: '菜单管理',
    titleKey: 'menu.menu',
    icon: 'Menu',
    type: 'page',
    parent: 'system',
    path: 'system/menu',
    perm: 'system:menu:list',
    component: MenuPage,
    meta: { module: 'menu', titleKey: 'menu.menu' },
    sort: 16,
  },
  {
    key: 'dict-type',
    title: '字典类型',
    titleKey: 'menu.dictType',
    icon: 'Collection',
    type: 'page',
    parent: 'system',
    path: 'system/dict-type',
    perm: 'system:dict-type:list',
    component: DictTypePage,
    meta: { module: 'dict/type', titleKey: 'menu.dictType' },
    sort: 17,
  },
  {
    key: 'role-group',
    title: '角色分组',
    titleKey: 'menu.roleGroup',
    icon: 'Files',
    type: 'page',
    parent: 'system',
    path: 'system/role-group',
    perm: 'system:role-group:list',
    component: RoleGroupPage,
    meta: { module: 'role-group', titleKey: 'menu.roleGroup' },
    sort: 23,
  },
  {
    key: 'login-log',
    title: '登录日志',
    titleKey: 'menu.loginLog',
    icon: 'Watch',
    type: 'page',
    parent: 'system',
    path: 'system/login-log',
    perm: 'system:login-log:list',
    component: LoginLogPage,
    meta: { module: 'login/log', titleKey: 'menu.loginLog' },
    sort: 27,
  },
  {
    key: 'sys-log',
    title: '操作日志',
    titleKey: 'menu.sysLog',
    icon: 'Notebook',
    type: 'page',
    parent: 'system',
    path: 'system/sys-log',
    perm: 'system:sys-log:list',
    component: SysLogPage,
    meta: { module: 'sys/log', titleKey: 'menu.sysLog' },
    sort: 28,
  },

  // ─────────────── 平台管理（仅超级租户 ROOT 可见） ───────────────
  {
    key: 'platform',
    title: '平台管理',
    titleKey: 'menu.platform',
    icon: 'Management',
    type: 'dir',
    rootOnly: true,
    sort: 40,
  },
  {
    key: 'tenant',
    title: '租户管理',
    titleKey: 'menu.tenant',
    icon: 'School',
    type: 'page',
    parent: 'platform',
    path: 'system/tenant',
    perm: 'platform:tenant:list',
    component: TenantPage,
    meta: { module: 'tenant', titleKey: 'menu.tenant' },
    sort: 41,
  },
  {
    key: 'role-template',
    title: '角色模板',
    titleKey: 'menu.roleTemplate',
    icon: 'Stamp',
    type: 'page',
    parent: 'platform',
    path: 'system/role-template',
    perm: 'platform:role-template:list',
    component: RoleTemplatePage,
    meta: { module: 'role-template', titleKey: 'menu.roleTemplate' },
    sort: 42,
  },
  {
    key: 'menu-template',
    title: '菜单模板',
    titleKey: 'menu.menuTemplate',
    icon: 'DocumentCopy',
    type: 'page',
    parent: 'platform',
    path: 'system/menu-template',
    perm: 'platform:menu-template:list',
    component: MenuTemplatePage,
    meta: { module: 'menu-template', titleKey: 'menu.menuTemplate' },
    sort: 44,
  },
  {
    key: 'menu-template-type',
    title: '菜单模板类型',
    titleKey: 'menu.menuTemplateType',
    icon: 'Tickets',
    type: 'page',
    parent: 'platform',
    path: 'system/menu-template-type',
    perm: 'platform:menu-template-type:list',
    component: MenuTemplateTypePage,
    meta: { module: 'menu-template-type', titleKey: 'menu.menuTemplateType' },
    sort: 45,
  },
  {
    key: 'dict-template',
    title: '字典模板',
    titleKey: 'menu.dictTemplate',
    icon: 'CollectionTag',
    type: 'page',
    parent: 'platform',
    path: 'system/dict-template',
    perm: 'platform:dict-template:list',
    component: DictTemplatePage,
    meta: { module: 'dict-template', titleKey: 'menu.dictTemplate' },
    sort: 46,
  },
  {
    key: 'user-pool',
    title: '用户池',
    titleKey: 'menu.userPool',
    icon: 'Coffee',
    type: 'page',
    parent: 'platform',
    path: 'system/user-pool',
    perm: 'platform:user-pool:list',
    component: UserPoolPage,
    meta: { module: 'user-pool', titleKey: 'menu.userPool' },
    sort: 47,
  },
  {
    key: 'platform-user',
    title: '平台用户',
    titleKey: 'menu.platformUser',
    icon: 'User',
    type: 'page',
    parent: 'platform',
    path: 'system/platform-user',
    perm: 'platform:user:list',
    component: UserPage,
    meta: { module: 'user', titleKey: 'menu.platformUser' },
    sort: 48,
  },
  {
    key: 'token-admin',
    title: 'Token 管理',
    titleKey: 'menu.tokenAdmin',
    icon: 'Postcard',
    type: 'page',
    parent: 'platform',
    path: 'system/token-admin',
    perm: 'platform:token-admin:list-by-tenant',
    component: TokenAdmin,
    meta: { titleKey: 'menu.tokenAdmin' },
    sort: 49,
  },
];
