import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';
import 'element-plus/theme-chalk/dark/css-vars.css';
import 'virtual:uno.css';
import './styles/tokens.css';
import * as ElementPlusIconsVue from '@element-plus/icons-vue';
import App from './App.vue';
import router from './router';
import { setupPermissionDirective } from './directives/permission';
import i18n from './i18n';
import { useThemeStore } from './store/theme';
import './style.css';

const app = createApp(App);

for (const [key, comp] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, comp as any);
}

app.use(createPinia());
app.use(router);
app.use(ElementPlus);
app.use(i18n);
setupPermissionDirective(app);

useThemeStore().init();

app.mount('#app');
