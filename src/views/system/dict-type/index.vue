<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import CrudPage from '@/views/crud/CrudPage.vue';
import SubCrudDialog from '@/components/SubCrudDialog.vue';

const { t } = useI18n();
const dictVisible = ref(false);
const dictRow = ref<any>(null);

function openDict(row: any) {
  dictRow.value = row;
  dictVisible.value = true;
}
</script>

<template>
  <CrudPage module="dict/type">
    <template #row-extra="{ row }">
      <el-button link type="primary" @click="openDict(row)">
        {{ t('button.dictData') }}
      </el-button>
    </template>
  </CrudPage>

  <SubCrudDialog
    v-model="dictVisible"
    module="dict/entry"
    :hidden-filter="{ dictCode: dictRow?.code }"
    :title="`${t('button.dictData')} - ${dictRow?.name || ''}`"
  />
</template>
