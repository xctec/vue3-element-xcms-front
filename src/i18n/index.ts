import { createI18n } from 'vue-i18n';
import { ref } from 'vue';
import zhCN from './locales/zh-CN';
import enUS from './locales/en-US';
import zhCnEp from 'element-plus/es/locale/lang/zh-cn';
import enEp from 'element-plus/es/locale/lang/en';

const STORAGE_KEY = 'xcms-locale';

function getInitialLocale(): string {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'zh-CN' || saved === 'en-US') return saved;
  const lang = navigator.language;
  return lang.startsWith('en') ? 'en-US' : 'zh-CN';
}

const i18n = createI18n({
  legacy: false,
  locale: getInitialLocale(),
  fallbackLocale: 'zh-CN',
  messages: {
    'zh-CN': zhCN,
    'en-US': enUS,
  },
});

// Element Plus 内置组件（分页/空状态等）的 locale，随语言同步切换
const epLocales: Record<string, any> = {
  'zh-CN': zhCnEp,
  'en-US': enEp,
};
export const elLocale = ref(epLocales[getInitialLocale()]);

export function setLocale(locale: string) {
  (i18n.global.locale as any).value = locale;
  elLocale.value = epLocales[locale] || enEp;
  localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.setAttribute('lang', locale);
}

export default i18n;
