import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import UnoCSS from 'unocss/vite';
import xcmsMock from './mock/server.js';
import { fileURLToPath, URL } from 'node:url';

// 默认走内置 Mock 服务（无需后端即可开发联调）。
// 需要连接真实 xcms 后端时：VITE_PROXY=1 pnpm dev（此时关闭 mock，/api 代理到 :12000）
// const useProxy = process.env.VITE_PROXY === '1';
const useProxy = true;

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // UnoCSS 必须放在 vue() 之后；presetWind 无 preflight，与 Element Plus 零冲突
    UnoCSS(),
    // 开发用 Mock 服务：拦截 /api 并返回 openapi.json 驱动的模拟数据
    ...(useProxy ? [] : [xcmsMock()]),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  css: {
    preprocessorOptions: {
      scss: {
        // 全局注入设计令牌与 mixins，组件 <style lang="scss"> 可直接使用
        additionalData: `@use "@/styles/variables" as *;\n@use "@/styles/mixins" as *;\n`,
      },
    },
  },
  server: {
    port: 5173,
    // 仅当 VITE_PROXY=1 时把 /api 代理到真实后端；默认由 mock 中间件处理
    proxy: useProxy
      ? {
          '/api': {
            target: 'http://localhost:12000',
            changeOrigin: true,
          },
        }
      : undefined,
  },
});
