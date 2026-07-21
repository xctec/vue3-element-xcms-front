<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CrudPage from '@/views/crud/CrudPage.vue';
import RoleAuthDialog from './RoleAuthDialog.vue';

const { t } = useI18n();
const authVisible = ref(false);
const curRow = ref<any>(null);

function openAuth(row: any) {
  curRow.value = row;
  authVisible.value = true;
}
</script>

<template>
  <CrudPage module="role">
    <template #row-extra="{ row }">
      <el-button link type="primary" @click="openAuth(row)">
        {{ t('button.auth') }}
      </el-button>
    </template>
  </CrudPage>

  <RoleAuthDialog v-model="authVisible" :role-id="curRow?.id" :role-name="curRow?.roleName" />
</template>
