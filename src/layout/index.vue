<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ElMessage } from 'element-plus';
import { Fold, Expand, Search, Histogram, ArrowDown } from '@element-plus/icons-vue';
import { moduleRegistry, type ModuleNode } from '@/config/modules';
import { useAuthStore } from '@/store/auth';
import { setLocale } from '@/i18n';
import { usePalette } from '@/composables/usePalette';
import ThemeSwitcher from '@/components/ThemeSwitcher.vue';
import CommandPalette from '@/components/CommandPalette.vue';

const { t, locale } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const { open: openPalette } = usePalette();

const collapsed = ref(false);
const dirs = computed(() => moduleRegistry.filter((m) => m.type === 'dir'));
const pages = computed(() => moduleRegistry.filter((m) => m.type === 'page'));
const topPages = computed(() => pages.value.filter((m) => !m.parent));

function childrenOf(key: string): ModuleNode[] {
  return pages.value.filter((m) => m.parent === key && auth.hasPerm(m.perm));
}
function visibleDirs() {
  return dirs.value
    .filter((d) => !d.rootOnly || auth.isRoot)
    .map((d) => ({ ...d, children: childrenOf(d.key) }))
    .filter((d) => d.children.length > 0);
}

function menuTitle(m: ModuleNode): string {
  return m.titleKey ? t(m.titleKey) : m.title;
}

const activePath = computed(() => route.path);
const currentPage = computed(() => pages.value.find((m) => '/' + (m.path || '') === route.path));
const currentTitle = computed(() => {
  const mk = route.meta.titleKey as string | undefined;
  return (mk ? t(mk) : (route.meta.title as string)) || 'XCMS';
});
const breadcrumb = computed(() => {
  const crumbs: { title: string; to?: string }[] = [{ title: t('palette.home'), to: '/dashboard' }];
  const p = currentPage.value;
  if (p?.parent) {
    const d = dirs.value.find((x) => x.key === p.parent);
    if (d) crumbs.push({ title: menuTitle(d) });
  }
  crumbs.push({ title: currentTitle.value });
  return crumbs;
});

async function logout() {
  try {
    await auth.logout();
    ElMessage.success(t('auth.logoutSuccess'));
    router.replace('/login');
  } catch {
    router.replace('/login');
  }
}
function onCommand(cmd: string) {
  if (cmd === 'logout') logout();
}
function changeLocale(l: string) {
  setLocale(l);
}
</script>

<template>
  <el-container class="layout">
    <el-aside :width="collapsed ? '64px' : '240px'" class="layout-aside">
      <div class="logo" :class="{ collapsed }">
        <span class="logo-mark">X</span>
        <span v-show="!collapsed" class="logo-text">XCMS</span>
      </div>
      <el-menu
        :default-active="activePath"
        :collapse="collapsed"
        :collapse-transition="false"
        router
        class="layout-menu"
      >
        <el-menu-item v-for="m in topPages" :key="m.key" :index="'/' + m.path">
          <el-icon v-if="m.icon"><component :is="m.icon" /></el-icon>
          <template #title>{{ menuTitle(m) }}</template>
        </el-menu-item>
        <el-sub-menu v-for="d in visibleDirs()" :key="d.key" :index="d.key">
          <template #title>
            <el-icon v-if="d.icon"><component :is="d.icon" /></el-icon>
            <span>{{ menuTitle(d) }}</span>
          </template>
          <el-menu-item v-for="c in d.children" :key="c.key" :index="'/' + c.path">
            <el-icon v-if="c.icon"><component :is="c.icon" /></el-icon>
            <template #title>{{ menuTitle(c) }}</template>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="layout-header">
        <div class="header-left">
          <button
            class="icon-btn"
            :aria-label="t('layout.collapse')"
            @click="collapsed = !collapsed"
          >
            <el-icon :size="18"><component :is="collapsed ? Expand : Fold" /></el-icon>
          </button>
          <el-breadcrumb separator="/" class="header-breadcrumb">
            <el-breadcrumb-item
              v-for="(c, i) in breadcrumb"
              :key="i"
              :to="c.to ? { path: c.to } : undefined"
              :class="{ 'is-current': i === breadcrumb.length - 1 }"
            >
              {{ c.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <button class="cmd-search" @click="openPalette">
          <el-icon><Search /></el-icon>
          <span class="cmd-search-text">{{ t('palette.placeholder') }}</span>
          <kbd class="cmd-kbd">⌘K</kbd>
        </button>

        <div class="header-right">
          <ThemeSwitcher />
          <el-dropdown trigger="click" @command="changeLocale">
            <button class="icon-btn" aria-label="language">
              <el-icon :size="18"><Histogram /></el-icon>
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="zh-CN" :disabled="locale === 'zh-CN'"
                  >简体中文</el-dropdown-item
                >
                <el-dropdown-item command="en-US" :disabled="locale === 'en-US'"
                  >English</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-dropdown @command="onCommand">
            <span class="header-user">
              <el-avatar :size="28">{{ auth.user?.nickName?.charAt(0) || 'U' }}</el-avatar>
              <span class="header-name">{{ auth.user?.nickName || '未登录' }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item v-if="auth.user?.tenantName" disabled>
                  租户：{{ auth.user.tenantName }}
                </el-dropdown-item>
                <el-dropdown-item command="logout">{{ t('auth.logout') }}</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="layout-main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>

  <CommandPalette />
</template>

<style scoped>
.layout {
  height: 100vh;
}

.layout-aside {
  background: var(--surface-2);
  border-right: 1px solid var(--border);
  transition: width var(--motion-normal) var(--ease-standard);
  overflow: hidden;
}

.logo {
  height: 56px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 18px;
  font-weight: 700;
  font-size: 17px;
  color: var(--text-primary);
  border-bottom: 1px solid var(--border);
}

.logo.collapsed {
  justify-content: center;
  padding: 0;
}

.logo-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-md);
  background: var(--brand-500);
  color: #fff;
  font-size: 16px;
  font-weight: 800;
}

.layout-menu {
  border-right: none;
  background: transparent;

  --el-menu-text-color: var(--text-secondary);
  --el-menu-hover-bg-color: var(--surface-3);
  --el-menu-active-color: var(--brand-600);

  padding: 8px;
}

.layout-menu :deep(.el-menu-item),
.layout-menu :deep(.el-sub-menu__title) {
  height: 40px;
  line-height: 40px;
  border-radius: var(--radius-md);
  margin: 2px 0;
  color: var(--text-secondary);
}

.layout-menu :deep(.el-menu-item:hover),
.layout-menu :deep(.el-sub-menu__title:hover) {
  background: var(--surface-3);
  color: var(--text-primary);
}

.layout-menu :deep(.el-menu-item.is-active) {
  color: var(--brand-600);
  background: var(--brand-50);
  box-shadow: inset 3px 0 0 var(--brand-500);
  font-weight: 600;
}

html.dark .layout-menu :deep(.el-menu-item.is-active) {
  color: var(--brand-300);
  background: color-mix(in srgb, var(--brand-500) 18%, transparent);
}

.layout-menu :deep(.el-sub-menu .el-menu-item) {
  min-width: auto;
}

.layout-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 56px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  padding: 0 16px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.header-breadcrumb {
  font-size: 13px;
}

.header-breadcrumb :deep(.el-breadcrumb__inner) {
  color: var(--text-tertiary);
  font-weight: 500;
}

.header-breadcrumb :deep(.el-breadcrumb__item:last-child .el-breadcrumb__inner) {
  color: var(--text-primary);
}

.cmd-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 280px;
  max-width: 32vw;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-2);
  color: var(--text-tertiary);
  cursor: pointer;
  font-size: 13px;
  transition: border-color var(--motion-fast) var(--ease-standard);
}

.cmd-search:hover {
  border-color: var(--brand-400);
}

.cmd-search-text {
  flex: 1;
  text-align: left;
}

.cmd-kbd {
  font-family: var(--font-mono);
  font-size: 11px;
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text-secondary);
}

.header-right {
  display: flex;
  align-items: center;
  gap: 10px;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  transition:
    background var(--motion-fast) var(--ease-standard),
    color var(--motion-fast) var(--ease-standard);
}

.icon-btn:hover {
  background: var(--surface-3);
  color: var(--text-primary);
}

.header-user {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  outline: none;
  color: var(--text-secondary);
}

.header-user:hover {
  color: var(--text-primary);
}

.header-name {
  font-size: 14px;
}

.layout-main {
  background: var(--surface-2);
  padding: 16px;
}
</style>
