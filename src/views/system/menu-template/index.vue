<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CrudPage from '@/views/crud/CrudPage.vue';
import SubCrudDialog from '@/components/SubCrudDialog.vue';

const { t } = useI18n();
const itemVisible = ref(false);
const tmplRow = ref<any>(null);

function openItems(row: any) {
  tmplRow.value = row;
  itemVisible.value = true;
}
</script>

<template>
  <CrudPage module="menu-template">
    <template #row-extra="{ row }">
      <el-button link type="primary" @click="openItems(row)">
        {{ t('button.templateItem') }}
      </el-button>
    </template>
  </CrudPage>

  <SubCrudDialog
    v-model="itemVisible"
    module="menu-template-item"
    :hidden-filter="{ templateId: tmplRow?.id }"
    :title="`${t('button.templateItem')} - ${tmplRow?.name || ''}`"
  />
</template>
