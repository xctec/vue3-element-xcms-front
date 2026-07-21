<script setup lang="ts">
import { computed } from 'vue';
import CrudPage from '@/views/crud/CrudPage.vue';
import { getCrudConfig } from '@/config/crud-config';

const props = withDefaults(
  defineProps<{
    module: string;
    modelValue: boolean;
    title?: string;
    hiddenFilter?: Record<string, any>;
    width?: string;
  }>(),
  {
    hiddenFilter: () => ({}),
    width: '80%',
  },
);

const emit = defineEmits<{ 'update:modelValue': [boolean] }>();

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

// 未显式传 title 时使用模块配置的标题（可带层级标识）
const dialogTitle = computed(() => props.title || getCrudConfig(props.module)?.title || '');
</script>

<template>
  <el-dialog v-model="visible" :title="dialogTitle" :width="width" append-to-body destroy-on-close>
    <CrudPage :module="module" :hidden-filter="hiddenFilter">
      <template #toolbar-extra>
        <slot name="toolbar-extra" />
      </template>
      <template #row-extra="scope">
        <slot name="row-extra" v-bind="scope" />
      </template>
    </CrudPage>
  </el-dialog>
</template>
