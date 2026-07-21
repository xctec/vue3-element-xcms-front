<script setup lang="ts">
import { computed, ref } from 'vue';
import CrudPage from '@/views/crud/CrudPage.vue';
import SubCrudDialog from '@/components/SubCrudDialog.vue';

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    tenantId?: number | null;
    tenantName?: string;
  }>(),
  { tenantId: null },
);

const emit = defineEmits<{ 'update:modelValue': [boolean] }>();

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
});

const assignVisible = ref(false);
const assignRow = ref<any>(null);

function openAssign(row: any) {
  assignRow.value = row;
  assignVisible.value = true;
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="`租户成员 - ${tenantName || ''}`"
    width="80%"
    append-to-body
    destroy-on-close
  >
    <CrudPage module="tenant-user" :hidden-filter="{ tenantId }">
      <template #row-extra="{ row }">
        <el-button link type="primary" @click="openAssign(row)"> 分配角色 </el-button>
      </template>
    </CrudPage>

    <SubCrudDialog
      v-model="assignVisible"
      module="tenant-user-role"
      :hidden-filter="{
        tenantUserId: assignRow?.id,
        tenantId: assignRow?.tenantId ?? tenantId,
      }"
      :title="`分配角色 - ${assignRow?.displayName || ''}`"
    />
  </el-dialog>
</template>
