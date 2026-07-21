import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import pluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  {
    ignores: ['dist', 'node_modules', 'coverage', '*.local'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
      },
    },
  },
  {
    // 前端运行时（浏览器）全局
    files: ['**/*.{ts,tsx,vue}'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    // 仅 Node 端运行（vite 配置、mock 服务等）使用 Node 全局
    files: ['**/*.config.{js,ts}', 'mock/**/*.ts', 'vite.config.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    rules: {
      // 业务代码大量使用 any（对接动态后端契约），放宽显式 any 限制
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // 单文件组件允许 Login / App 等单词命名
      'vue/multi-word-component-names': 'off',
      // 必填 prop 本就无默认值；该规则对组件库式 props 过于严格，关闭以减少噪音
      'vue/require-default-prop': 'off',
      // 模板中使用 UnoCSS 原子类（kebab / 任意值），放宽属性名校验
      'vue/attribute-hyphenation': 'off',
      'vue/v-on-event-hyphenation': 'off',
    },
  },
  // 关闭与 Prettier 冲突的格式化规则，统一交给 Prettier 处理
  prettier,
);
