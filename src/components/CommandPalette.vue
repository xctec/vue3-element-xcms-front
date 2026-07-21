<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Search } from '@element-plus/icons-vue';
import { moduleRegistry } from '@/config/modules';
import { useAuthStore } from '@/store/auth';
import { useThemeStore, BRAND_LIST, type ThemeMode } from '@/store/theme';
import { usePalette } from '@/composables/usePalette';

const { t } = useI18n();
const { visible, close, toggle } = usePalette();
const router = useRouter();
const auth = useAuthStore();
const theme = useThemeStore();

const query = ref('');
const activeIndex = ref(0);
const inputRef = ref<any>(null);

interface Command {
  id: string;
  group: 'nav' | 'action' | 'theme';
  title: string;
  keywords: string[];
  icon: string;
  action: () => void;
}

const GROUP_ORDER: Command['group'][] = ['nav', 'action', 'theme'];
const GROUP_LABEL: Record<Command['group'], string> = {
  nav: t('palette.group.nav'),
  action: t('palette.group.action'),
  theme: t('palette.group.theme'),
};

function navCommands(): Command[] {
  return moduleRegistry
    .filter((m) => m.type === 'page' && (!m.rootOnly || auth.isRoot) && auth.hasPerm(m.perm))
    .map((m) => ({
      id: 'nav:' + m.key,
      group: 'nav',
      title: m.titleKey ? t(m.titleKey) : m.title,
      keywords: [m.key, m.title, m.titleKey || ''],
      icon: m.icon || 'Menu',
      action: () => router.push('/' + (m.path || '')),
    }));
}

function buildCommands(): Command[] {
  const nav = navCommands();
  const action: Command[] = [
    {
      id: 'action:refresh',
      group: 'action',
      title: t('palette.action.refresh'),
      keywords: ['refresh', 'reload', '刷新', '重载'],
      icon: 'Refresh',
      action: () => router.go(0),
    },
    {
      id: 'action:fullscreen',
      group: 'action',
      title: t('palette.action.fullscreen'),
      keywords: ['fullscreen', '全屏'],
      icon: 'FullScreen',
      action: toggleFullscreen,
    },
  ];
  const themeCmds: Command[] = (
    [
      { key: 'light', icon: 'Sunny', label: t('theme.light') },
      { key: 'dark', icon: 'Moon', label: t('theme.dark') },
      { key: 'system', icon: 'Monitor', label: t('theme.system') },
    ] as { key: ThemeMode; icon: string; label: string }[]
  ).map((m) => ({
    id: 'theme:mode:' + m.key,
    group: 'theme',
    title: t('palette.action.themeMode', { mode: m.label }),
    keywords: [m.key, m.label, 'theme', '主题', '外观'],
    icon: m.icon,
    action: () => theme.setMode(m.key),
  }));
  BRAND_LIST.forEach((b) => {
    themeCmds.push({
      id: 'theme:brand:' + b.key,
      group: 'theme',
      title: t('palette.action.themeBrand', { brand: b.label }),
      keywords: [b.key, b.label, 'brand', '主题色', '颜色'],
      icon: 'Brush',
      action: () => theme.setBrand(b.key),
    });
  });
  return [...nav, ...action, ...themeCmds];
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
}

// 全部命令（无 query 时）
const allCommands = computed(() => buildCommands());

const filtered = computed<Command[]>(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return allCommands.value;
  return allCommands.value.filter((c) => {
    const hay = (c.title + ' ' + c.keywords.join(' ')).toLowerCase();
    return hay.includes(q);
  });
});

// 分组展示（保持 GROUP_ORDER）
const grouped = computed(() => {
  const map = new Map<Command['group'], Command[]>();
  for (const c of filtered.value) {
    if (!map.has(c.group)) map.set(c.group, []);
    map.get(c.group)!.push(c);
  }
  return GROUP_ORDER.filter((g) => map.has(g)).map((g) => ({
    group: g,
    label: GROUP_LABEL[g],
    items: map.get(g)!,
  }));
});

// 扁平列表（键盘导航用），与渲染顺序一致
const flatList = computed(() => grouped.value.flatMap((g) => g.items));

watch(filtered, () => {
  activeIndex.value = 0;
});
watch(visible, async (v) => {
  if (v) {
    query.value = '';
    activeIndex.value = 0;
    await nextTick();
    inputRef.value?.focus();
  }
});

function move(delta: number) {
  const len = flatList.value.length;
  if (!len) return;
  activeIndex.value = (activeIndex.value + delta + len) % len;
}

function run(cmd: Command) {
  cmd.action();
  close();
}

function onEnter() {
  const cmd = flatList.value[activeIndex.value];
  if (cmd) run(cmd);
}

function highlight(text: string): string {
  const q = query.value.trim();
  if (!q) return escapeHtml(text);
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return escapeHtml(text);
  return (
    escapeHtml(text.slice(0, idx)) +
    '<mark class="hl">' +
    escapeHtml(text.slice(idx, idx + q.length)) +
    '</mark>' +
    escapeHtml(text.slice(idx + q.length))
  );
}
function escapeHtml(s: string) {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string,
  );
}

function onGlobalKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    toggle();
  }
}

onMounted(() => window.addEventListener('keydown', onGlobalKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onGlobalKey));
</script>

<template>
  <teleport to="body">
    <transition name="palette-fade">
      <div v-if="visible" class="palette-mask" @click.self="close">
        <div class="palette" role="dialog" aria-label="command palette">
          <div class="palette-search">
            <el-icon class="palette-search-icon"><Search /></el-icon>
            <input
              ref="inputRef"
              v-model="query"
              class="palette-input"
              :placeholder="t('palette.placeholder')"
              @keydown.down.prevent="move(1)"
              @keydown.up.prevent="move(-1)"
              @keydown.enter.prevent="onEnter"
              @keydown.esc.prevent="close"
            />
            <kbd class="palette-kbd">ESC</kbd>
          </div>

          <div class="palette-list">
            <template v-if="flatList.length">
              <div v-for="grp in grouped" :key="grp.group" class="palette-group">
                <div class="palette-group-title">{{ grp.label }}</div>
                <button
                  v-for="cmd in grp.items"
                  :key="cmd.id"
                  class="palette-item"
                  :class="{
                    active: flatList[activeIndex]?.id === cmd.id,
                  }"
                  @mouseenter="activeIndex = flatList.findIndex((c) => c.id === cmd.id)"
                  @click="run(cmd)"
                >
                  <el-icon class="palette-item-icon"><component :is="cmd.icon" /></el-icon>
                  <!-- 标题来自模块注册表与 i18n，已 escapeHtml 转义，无 XSS 风险 -->
                  <!-- eslint-disable-next-line vue/no-v-html -->
                  <span class="palette-item-title" v-html="highlight(cmd.title)" />
                  <span class="palette-item-enter">↵</span>
                </button>
              </div>
            </template>
            <div v-else class="palette-empty">{{ t('palette.empty') }}</div>
          </div>

          <div class="palette-footer">
            <span><kbd>↑</kbd><kbd>↓</kbd> {{ t('palette.hint.navigate') }}</span>
            <span><kbd>↵</kbd> {{ t('palette.hint.select') }}</span>
            <span><kbd>esc</kbd> {{ t('palette.hint.close') }}</span>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<style scoped>
.palette-mask {
  position: fixed;
  inset: 0;
  z-index: 3000;
  background: var(--el-mask-color);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 12vh;
}

.palette {
  width: min(600px, 92vw);
  max-height: 70vh;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-xl);
  box-shadow:
    0 12px 32px rgb(2 6 23 / 18%),
    0 2px 8px rgb(2 6 23 / 12%);
  overflow: hidden;
}

html.dark .palette {
  box-shadow:
    0 12px 32px rgb(0 0 0 / 50%),
    0 2px 8px rgb(0 0 0 / 40%);
}

.palette-search {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--border);
}

.palette-search-icon {
  color: var(--text-tertiary);
  font-size: 18px;
}

.palette-input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  color: var(--text-primary);
  font-size: 15px;
  font-family: var(--font-sans);
}

.palette-input::placeholder {
  color: var(--text-tertiary);
}

.palette-kbd,
.palette-footer kbd {
  font-family: var(--font-mono);
  font-size: 11px;
  padding: 1px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-3);
  color: var(--text-secondary);
  border: 1px solid var(--border);
}

.palette-kbd {
  margin-left: auto;
}

.palette-list {
  overflow-y: auto;
  padding: 8px;
}

.palette-group-title {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--text-tertiary);
  padding: 8px 10px 4px;
}

.palette-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: none;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: background var(--motion-fast) var(--ease-standard);
}

.palette-item:hover,
.palette-item.active {
  background: var(--brand-50);
  color: var(--brand-700);
}

html.dark .palette-item:hover,
html.dark .palette-item.active {
  background: color-mix(in srgb, var(--brand-500) 16%, transparent);
  color: var(--brand-200);
}

.palette-item-icon {
  font-size: 16px;
  color: var(--text-tertiary);
}

.palette-item.active .palette-item-icon {
  color: inherit;
}

.palette-item-title {
  flex: 1;
}

.palette-item-title :deep(mark.hl) {
  background: transparent;
  color: var(--brand-600);
  font-weight: 700;
}

html.dark .palette-item-title :deep(mark.hl) {
  color: var(--brand-200);
}

.palette-item-enter {
  opacity: 0;
  font-size: 13px;
}

.palette-item.active .palette-item-enter {
  opacity: 0.7;
}

.palette-empty {
  padding: 32px;
  text-align: center;
  color: var(--text-tertiary);
  font-size: 14px;
}

.palette-footer {
  display: flex;
  gap: 16px;
  padding: 10px 16px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--text-tertiary);
}

.palette-footer kbd {
  margin-right: 2px;
}

.palette-fade-enter-active,
.palette-fade-leave-active {
  transition: opacity var(--motion-fast) var(--ease-standard);
}

.palette-fade-enter-from,
.palette-fade-leave-to {
  opacity: 0;
}
</style>
