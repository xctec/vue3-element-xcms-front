<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CrudPage from '@/views/crud/CrudPage.vue';
import TenantUserDialog from './TenantUserDialog.vue';
import TenantMenuInitDialog from './TenantMenuInitDialog.vue';

const { t } = useI18n();
const userVisible = ref(false);
const initVisible = ref(false);
const curRow = ref<any>(null);

function openUsers(row: any) {
  curRow.value = row;
  userVisible.value = true;
}
function openInit(row: any) {
  curRow.value = row;
  initVisible.value = true;
}
</script>

<template>
  <CrudPage module="tenant">
    <template #row-extra="{ row }">
      <el-button link type="primary" @click="openUsers(row)">
        {{ t('button.tenantMember') }}
      </el-button>
      <el-button link type="warning" @click="openInit(row)">
        {{ t('button.menuInit') }}
      </el-button>
    </template>
  </CrudPage>

  <TenantUserDialog v-model="userVisible" :tenant-id="curRow?.id" :tenant-name="curRow?.name" />
  <TenantMenuInitDialog v-model="initVisible" :tenant-id="curRow?.id" :tenant-name="curRow?.name" />
</template>
