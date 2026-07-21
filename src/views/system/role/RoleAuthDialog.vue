<script setup lang="ts">
import { computed } from 'vue';
import RoleAuth from './RoleAuth.vue';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    roleId?: number | null;
    roleName?: string;
  }>(),
  { roleId: null },
);

const emit = defineEmits<{ 'update:modelValue': [boolean] }>();

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="`角色授权 - ${roleName || ''}`"
    width="70%"
    append-to-body
    destroy-on-close
  >
    <RoleAuth :role-id="roleId" />
  </el-dialog>
</template>
