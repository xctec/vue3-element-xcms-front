import { ref } from 'vue';

// 单例：命令面板开关状态，供顶栏搜索框与全局 ⌘K 快捷键共享
const visible = ref(false);

export function usePalette() {
  return {
    visible,
    open: () => (visible.value = true),
    close: () => (visible.value = false),
    toggle: () => (visible.value = !visible.value),
  };
}
