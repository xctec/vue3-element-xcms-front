import { defineStore } from 'pinia';

export type ThemeMode = 'light' | 'dark' | 'system';
export type BrandKey = 'indigo' | 'blue' | 'emerald' | 'violet' | 'orange';

export const BRAND_LIST: { key: BrandKey; label: string }[] = [
  { key: 'indigo', label: '靛蓝' },
  { key: 'blue', label: '蓝' },
  { key: 'emerald', label: '绿' },
  { key: 'violet', label: '紫' },
  { key: 'orange', label: '橙' },
];

const MODE_KEY = 'xcms-theme';
const BRAND_KEY = 'xcms-brand';

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches === true
  );
}

function resolveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  return systemPrefersDark();
}

function applyDom(mode: ThemeMode, brand: BrandKey) {
  const root = document.documentElement;
  root.classList.toggle('dark', resolveDark(mode));
  root.setAttribute('data-brand', brand);
}

interface ThemeState {
  mode: ThemeMode;
  brand: BrandKey;
  /** 系统主题变化时，仅当 mode==='system' 才需要重绘 */
  _mediaHandler: ((e: MediaQueryListEvent) => void) | null;
}

export const useThemeStore = defineStore('theme', {
  state: (): ThemeState => ({
    mode: 'light',
    brand: 'indigo',
    _mediaHandler: null,
  }),
  getters: {
    isDark: (s) => resolveDark(s.mode),
    brandLabel: (s) => BRAND_LIST.find((b) => b.key === s.brand)?.label ?? s.brand,
  },
  actions: {
    init() {
      const savedMode = (localStorage.getItem(MODE_KEY) as ThemeMode | null) || 'system';
      const savedBrand = (localStorage.getItem(BRAND_KEY) as BrandKey | null) || 'indigo';
      this.mode = ['light', 'dark', 'system'].includes(savedMode) ? savedMode : 'system';
      this.brand = BRAND_LIST.some((b) => b.key === savedBrand) ? savedBrand : 'indigo';
      applyDom(this.mode, this.brand);
      this.bindSystem();
    },
    setMode(mode: ThemeMode) {
      this.mode = mode;
      localStorage.setItem(MODE_KEY, mode);
      applyDom(this.mode, this.brand);
      this.bindSystem();
    },
    setBrand(brand: BrandKey) {
      this.brand = brand;
      localStorage.setItem(BRAND_KEY, brand);
      applyDom(this.mode, this.brand);
    },
    /** 顶栏单键切换（亮/暗直切；系统模式下按当前实际结果反切） */
    toggle() {
      this.setMode(this.isDark ? 'light' : 'dark');
    },
    /** 仅当处于跟随系统时，监听系统偏好变化 */
    bindSystem() {
      if (typeof window === 'undefined' || !window.matchMedia) return;
      // 清理旧监听，避免重复绑定
      if (this._mediaHandler) {
        window
          .matchMedia('(prefers-color-scheme: dark)')
          .removeEventListener('change', this._mediaHandler);
        this._mediaHandler = null;
      }
      if (this.mode === 'system') {
        this._mediaHandler = (e: MediaQueryListEvent) => {
          document.documentElement.classList.toggle('dark', e.matches);
        };
        window
          .matchMedia('(prefers-color-scheme: dark)')
          .addEventListener('change', this._mediaHandler);
      }
    },
  },
});
