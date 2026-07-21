<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { crud } from '@/api/crud';
import { post } from '@/api/request';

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

const templates = ref<{ id: number; name: string }[]>([]);
const templateId = ref<number | null>(null);
const initing = ref(false);

async function loadTemplates() {
  templates.value = (await crud.list('menu-template', {})) as any[];
  if (templates.value.length && templateId.value == null) {
    templateId.value = templates.value[0].id;
  }
}

async function initMenu() {
  if (!props.tenantId) return ElMessage.warning('缺少租户ID');
  if (!templateId.value) return ElMessage.warning('请选择菜单模板');
  initing.value = true;
  try {
    await post('/api/tenant/init-menu-from-template', {
      tenantId: props.tenantId,
      templateId: templateId.value,
    });
    ElMessage.success('菜单初始化成功');
    visible.value = false;
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || '初始化失败');
  } finally {
    initing.value = false;
  }
}

onMounted(loadTemplates);
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="`租户菜单初始化 - ${tenantName || ''}`"
    width="480px"
    append-to-body
    destroy-on-close
  >
    <el-form label-width="80px">
      <el-form-item label="菜单模板">
        <el-select v-model="templateId" placeholder="请选择菜单模板" style="width: 100%">
          <el-option v-for="t in templates" :key="t.id" :label="t.name" :value="t.id" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="initing" @click="initMenu"> 开始初始化 </el-button>
    </template>
  </el-dialog>
</template>
