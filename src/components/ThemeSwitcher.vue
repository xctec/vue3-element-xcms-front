<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Sunny, Moon, Monitor } from '@element-plus/icons-vue';
import { useThemeStore, BRAND_LIST, type ThemeMode, type BrandKey } from '@/store/theme';

const { t } = useI18n();
const theme = useThemeStore();

// 与 tokens.css 中 5 套品牌色 500 档保持一致，用于色板展示
const BRAND_HEX: Record<BrandKey, string> = {
  indigo: '#6366f1',
  blue: '#3b82f6',
  emerald: '#10b981',
  violet: '#8b5cf6',
  orange: '#f97316',
};

const modes: { key: ThemeMode; icon: any; label: string }[] = [
  { key: 'light', icon: Sunny, label: t('theme.light') },
  { key: 'dark', icon: Moon, label: t('theme.dark') },
  { key: 'system', icon: Monitor, label: t('theme.system') },
];

const triggerIcon = computed(() =>
  theme.mode === 'dark' ? Moon : theme.mode === 'light' ? Sunny : Monitor,
);

function pickMode(m: ThemeMode) {
  theme.setMode(m);
}
function pickBrand(b: BrandKey) {
  theme.setBrand(b);
}
</script>

<template>
  <el-popover placement="bottom-end" :width="248" trigger="click">
    <template #reference>
      <button class="icon-btn" :aria-label="t('theme.toggle')">
        <el-icon :size="18"><component :is="triggerIcon" /></el-icon>
      </button>
    </template>

    <div class="theme-panel">
      <div class="theme-section-title">{{ t('theme.appearance') }}</div>
      <div class="theme-modes">
        <button
          v-for="m in modes"
          :key="m.key"
          class="theme-mode"
          :class="{ active: theme.mode === m.key }"
          @click="pickMode(m.key)"
        >
          <el-icon :size="15"><component :is="m.icon" /></el-icon>
          <span>{{ m.label }}</span>
        </button>
      </div>

      <div class="theme-section-title">{{ t('theme.brand') }}</div>
      <div class="theme-brands">
        <button
          v-for="b in BRAND_LIST"
          :key="b.key"
          class="brand-swatch"
          :class="{ active: theme.brand === b.key }"
          :style="{ background: BRAND_HEX[b.key] }"
          :aria-label="b.label"
          :title="b.label"
          @click="pickBrand(b.key)"
        >
          <el-icon v-if="theme.brand === b.key" :size="14"><Check /></el-icon>
        </button>
      </div>
    </div>
  </el-popover>
</template>

<style scoped>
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

.theme-panel {
  padding: 4px;
}

.theme-section-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-tertiary);
  letter-spacing: 0.04em;
  margin: 8px 4px 6px;
}

.theme-section-title:first-child {
  margin-top: 2px;
}

.theme-modes {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.theme-mode {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px 4px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all var(--motion-fast) var(--ease-standard);
}

.theme-mode:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.theme-mode.active {
  border-color: var(--brand-500);
  color: var(--brand-600);
  background: var(--brand-50);
}

.theme-brands {
  display: flex;
  gap: 10px;
  padding: 2px 4px 6px;
}

.brand-swatch {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  border: 2px solid transparent;
  box-shadow: 0 0 0 1px rgb(15 23 42 / 8%);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: transform var(--motion-fast) var(--ease-standard);
}

.brand-swatch:hover {
  transform: scale(1.08);
}

.brand-swatch.active {
  border-color: var(--text-primary);
  box-shadow: 0 0 0 2px var(--surface);
}

html.dark .brand-swatch {
  box-shadow: 0 0 0 1px rgb(248 250 252 / 15%);
}
</style>
