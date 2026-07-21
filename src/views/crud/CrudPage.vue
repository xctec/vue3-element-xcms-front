<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ElMessage, ElMessageBox } from 'element-plus';
import { crud } from '@/api/crud';
import { getCrudConfig, type CrudField, type FieldOption } from '@/config/crud-config';

const props = withDefaults(defineProps<{ module?: string; hiddenFilter?: Record<string, any> }>(), {
  hiddenFilter: () => ({}),
});
const { t } = useI18n();
const route = useRoute();
const module = props.module || (route.meta.module as string) || '';
const config = getCrudConfig(module);
const title =
  (config?.titleKey ? t(config.titleKey) : (route.meta.title as string)) || config?.title || '';

function tField(f: CrudField): string {
  return f.i18nKey ? t(f.i18nKey) : f.label;
}
function tOption(o: FieldOption): string {
  return o.i18nKey ? t(o.i18nKey) : o.label;
}
function tPlaceholder(f: CrudField): string {
  if (f.placeholderKey) return t(f.placeholderKey);
  if (f.placeholder) return f.placeholder;
  return `${t('common.pleaseInput')}${tField(f)}`;
}
// 弹窗内嵌时，hiddenFilter 中的字段对使用者不可见、不可改，始终强制带入
const searchFields = computed(() =>
  (config?.search || []).filter((f) => !(f.prop in props.hiddenFilter)),
);
const formFieldsShown = computed(() =>
  (config?.form || []).filter((f) => !(f.prop in props.hiddenFilter)),
);

if (!config) {
  throw new Error(`未找到模块 ${module} 的 CRUD 配置`);
}

const loading = ref(false);
const tableData = ref<any[]>([]);
const total = ref(0);
const selectedIds = ref<Array<number | string>>([]);

const page = reactive({ current: 1, pageSize: 10 });

const searchModel = reactive<Record<string, any>>({});
(config.search || []).forEach((f) => (searchModel[f.prop] = ''));
for (const k in props.hiddenFilter) searchModel[k] = props.hiddenFilter[k];

const sortParam = ref<{ key: string; order: string } | null>(null);

// 选项缓存：静态与远程(remote)统一走 optionState
const optionState = reactive<Record<string, FieldOption[]>>({});
function optionKey(f: CrudField): string {
  return f.remote ? `r:${f.remote.module}:${f.remote.valueField}` : `s:${f.prop}`;
}
async function loadOptions(f: CrudField): Promise<FieldOption[]> {
  const key = optionKey(f);
  if (optionState[key]) return optionState[key];
  let opts: FieldOption[];
  if (f.remote) {
    const list = (await crud.list(f.remote.module, {})) as any[];
    opts = (list || []).map((it) => ({
      label: it[f.remote!.labelField],
      value: it[f.remote!.valueField],
    }));
  } else {
    opts = f.options || [];
  }
  optionState[key] = opts;
  return opts;
}
function lookupLabel(f: CrudField, value: any): string {
  const opts = optionState[optionKey(f)] || f.options || [];
  const hit = opts.find((o) => o.value === value || String(o.value) === String(value));
  return hit ? tOption(hit) : value;
}

// 树形模块：左侧树
const treeData = ref<any[]>([]);
const treeLoading = ref(false);
const treeNodeId = ref<number | null>(null);
async function loadTree() {
  if (!config?.tree) return;
  treeLoading.value = true;
  try {
    treeData.value = (await crud.tree(module, { ...props.hiddenFilter })) as any[];
  } finally {
    treeLoading.value = false;
  }
}
function onTreeNodeClick(node: any) {
  treeNodeId.value = node.id;
  page.current = 1;
  loadData();
}
function resetTree() {
  treeNodeId.value = null;
  page.current = 1;
  loadData();
}

async function loadData() {
  loading.value = true;
  try {
    const payload: Record<string, any> = {
      ...searchModel,
      ...props.hiddenFilter,
      pageNo: page.current,
      pageSize: page.pageSize,
    };
    if (treeNodeId.value != null) payload.parentId = treeNodeId.value;
    if (sortParam.value) payload.sorts = [sortParam.value];
    const res = (await crud.page(module, payload)) as any;
    tableData.value = res.data || [];
    total.value = res.total || 0;
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || t('common.loadFail'));
  } finally {
    loading.value = false;
  }
}

function onSearch() {
  page.current = 1;
  loadData();
}
function onReset() {
  (config!.search || []).forEach((f) => {
    if (!(f.prop in props.hiddenFilter)) searchModel[f.prop] = '';
  });
  page.current = 1;
  loadData();
}
function onSortChange({ prop, order }: { prop: string; order: string | null }) {
  if (!order) sortParam.value = null;
  else sortParam.value = { key: prop, order: order === 'descending' ? 'DESC' : 'ASC' };
  loadData();
}
function onSelectionChange(rows: any[]) {
  selectedIds.value = rows.map((r) => r.id);
}

// 增删改对话框
const dialogVisible = ref(false);
const dialogMode = ref<'add' | 'edit'>('add');
const formModel = reactive<Record<string, any>>({});
const treeOptionData = ref<any[]>([]);

const formFields = computed(() => config?.form || []);
function isRequired(f: CrudField): boolean {
  if (!f.required) return false;
  if (f.prop === 'passwd') return dialogMode.value === 'add';
  return true;
}

async function prepareFormOptions() {
  for (const f of formFields.value) {
    if (f.type === 'select') await loadOptions(f);
  }
  if (config?.tree) {
    treeOptionData.value = (await crud.tree(module, { ...props.hiddenFilter })) as any[];
  }
}

function resetFormModel() {
  for (const f of formFields.value) formModel[f.prop] = f.type === 'number' ? null : '';
  formModel.id = undefined;
}

async function openAdd() {
  dialogMode.value = 'add';
  resetFormModel();
  if (treeNodeId.value != null && formFields.value.some((f) => f.type === 'tree')) {
    const treeField = formFields.value.find((f) => f.type === 'tree')!;
    formModel[treeField.prop] = treeNodeId.value;
  }
  for (const k in props.hiddenFilter) {
    if (formModel[k] === undefined || formModel[k] === '') formModel[k] = props.hiddenFilter[k];
  }
  await prepareFormOptions();
  dialogVisible.value = true;
}

async function openEdit(row: any) {
  dialogMode.value = 'edit';
  await prepareFormOptions();
  const dto = (await crud.form(module, row.id)) as any;
  for (const f of formFields.value) {
    formModel[f.prop] = dto[f.prop] ?? (f.type === 'number' ? null : '');
  }
  formModel.id = dto.id;
  dialogVisible.value = true;
}

async function submitForm() {
  const payload = { ...formModel };
  if (dialogMode.value === 'add') delete payload.id;
  try {
    if (dialogMode.value === 'add') await crud.add(module, payload);
    else await crud.edit(module, payload);
    ElMessage.success(t('common.saveSuccess'));
    dialogVisible.value = false;
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || t('common.saveFail'));
  }
}

async function removeRow(row: any) {
  await ElMessageBox.confirm(t('common.confirmDelete'), t('common.tip'), { type: 'warning' });
  try {
    await crud.remove(module, row.id);
    ElMessage.success(t('common.deleted'));
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || t('common.deleteFail'));
  }
}

async function removeBatch() {
  if (!selectedIds.value.length) return ElMessage.warning(t('common.pleaseSelect'));
  await ElMessageBox.confirm(
    t('common.confirmBatchDelete', { count: selectedIds.value.length }),
    t('common.tip'),
    {
      type: 'warning',
    },
  );
  try {
    await crud.removeAll(module, selectedIds.value);
    ElMessage.success(t('common.deleted'));
    loadData();
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || t('common.deleteFail'));
  }
}

const readonly = computed(() => !!config?.readonly);

onMounted(async () => {
  for (const col of config!.columns) {
    if (col.type === 'select') await loadOptions(col);
  }
  for (const s of config!.search || []) {
    if (s.type === 'select') await loadOptions(s);
  }
  if (config!.tree) await loadTree();
  loadData();
});
</script>

<template>
  <div class="crud-page">
    <el-container class="crud-body">
      <!-- 树形模块左侧树 -->
      <el-aside v-if="config?.tree" width="240px" class="crud-tree">
        <div class="crud-tree-head">
          <span>层级结构</span>
          <el-button link type="primary" @click="resetTree">全部</el-button>
        </div>
        <el-tree
          v-loading="treeLoading"
          :data="treeData"
          :props="{ label: 'name', children: 'children' }"
          node-key="id"
          highlight-current
          :expand-on-click-node="false"
          @node-click="onTreeNodeClick"
        />
      </el-aside>

      <el-main class="crud-main">
        <!-- 搜索 -->
        <el-form v-if="searchFields.length" :inline="true" class="crud-search">
          <el-form-item v-for="f in searchFields" :key="f.prop" :label="tField(f)">
            <el-select
              v-if="f.type === 'select'"
              v-model="searchModel[f.prop]"
              clearable
              :placeholder="t('common.pleaseSelect')"
              style="width: 160px"
            >
              <el-option
                v-for="o in optionState[optionKey(f)] || f.options"
                :key="o.value"
                :label="tOption(o)"
                :value="o.value"
              />
            </el-select>
            <el-input
              v-else
              v-model="searchModel[f.prop]"
              clearable
              :placeholder="tPlaceholder(f)"
              style="width: 180px"
            />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="onSearch">{{ t('common.search') }}</el-button>
            <el-button @click="onReset">{{ t('common.reset') }}</el-button>
          </el-form-item>
        </el-form>

        <!-- 工具条 -->
        <div class="crud-toolbar">
          <el-button v-if="!readonly" type="primary" @click="openAdd">{{
            t('common.add')
          }}</el-button>
          <el-button
            v-if="!readonly"
            type="danger"
            :disabled="!selectedIds.length"
            @click="removeBatch"
            >{{ t('common.batchDelete') }}</el-button
          >
          <el-button @click="loadData">{{ t('common.refresh') }}</el-button>
          <slot name="toolbar-extra" />
        </div>

        <!-- 表格 -->
        <el-table
          v-loading="loading"
          :data="tableData"
          border
          stripe
          @selection-change="onSelectionChange"
          @sort-change="onSortChange"
        >
          <el-table-column v-if="!readonly" type="selection" width="45" />
          <el-table-column
            v-for="col in config.columns"
            :key="col.prop"
            :prop="col.prop"
            :label="tField(col)"
            :width="col.width"
            :min-width="col.minWidth"
            :sortable="col.type === 'datetime' ? false : 'custom'"
            show-overflow-tooltip
          >
            <template #default="{ row }">
              <span v-if="col.type === 'select'">{{
                lookupLabel(col, row[col.prop]) ?? row[col.prop]
              }}</span>
              <el-tag v-else-if="col.type === 'switch'" :type="row[col.prop] ? 'success' : 'info'">
                {{ row[col.prop] ? t('enum.YES') : t('enum.NO') }}
              </el-tag>
              <span v-else>{{ row[col.prop] }}</span>
            </template>
          </el-table-column>
          <el-table-column
            v-if="!readonly"
            :label="t('common.operation')"
            :width="config?.opWidth ?? 180"
            fixed="right"
          >
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">{{
                t('common.edit')
              }}</el-button>
              <el-button link type="danger" @click="removeRow(row)">{{
                t('common.delete')
              }}</el-button>
              <slot name="row-extra" :row="row" />
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          class="crud-pager"
          background
          layout="total, sizes, prev, pager, next"
          :total="total"
          :current-page="page.current"
          :page-size="page.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          @current-change="
            (p: number) => {
              page.current = p;
              loadData();
            }
          "
          @size-change="
            (s: number) => {
              page.pageSize = s;
              page.current = 1;
              loadData();
            }
          "
        />
      </el-main>
    </el-container>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogMode === 'add' ? `${t('common.add')}${title}` : `${t('common.edit')}${title}`"
      width="640px"
      append-to-body
    >
      <el-form :model="formModel" label-width="110px">
        <el-form-item
          v-for="f in formFieldsShown"
          :key="f.prop"
          :label="tField(f)"
          :required="isRequired(f)"
        >
          <el-tree-select
            v-if="f.type === 'tree'"
            v-model="formModel[f.prop]"
            :data="treeOptionData"
            :props="{ label: 'name', children: 'children' }"
            node-key="id"
            check-strictly
            clearable
            :placeholder="t('common.pleaseSelectParent')"
            style="width: 100%"
          />
          <el-select
            v-else-if="f.type === 'select'"
            v-model="formModel[f.prop]"
            clearable
            :placeholder="tPlaceholder(f)"
            style="width: 100%"
          >
            <el-option
              v-for="o in optionState[optionKey(f)] || f.options"
              :key="o.value"
              :label="tOption(o)"
              :value="o.value"
            />
          </el-select>
          <el-input-number
            v-else-if="f.type === 'number'"
            v-model="formModel[f.prop]"
            :min="0"
            controls-position="right"
            style="width: 100%"
          />
          <el-switch
            v-else-if="f.type === 'switch'"
            v-model="formModel[f.prop]"
            :active-value="1"
            :inactive-value="0"
          />
          <el-date-picker
            v-else-if="f.type === 'datetime'"
            v-model="formModel[f.prop]"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 100%"
          />
          <el-input
            v-else-if="f.type === 'textarea'"
            v-model="formModel[f.prop]"
            type="textarea"
            :rows="3"
            :placeholder="f.placeholder"
          />
          <el-input v-else v-model="formModel[f.prop]" :placeholder="tPlaceholder(f)" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">{{ t('common.cancel') }}</el-button>
        <el-button type="primary" @click="submitForm">{{ t('common.save') }}</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.crud-page {
  height: 100%;
}

.crud-body {
  height: 100%;
}

.crud-tree {
  border-right: 1px solid var(--el-border-color);
  padding: 12px;
  overflow: auto;
}

.crud-tree-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
  font-weight: 600;
}

.crud-main {
  padding: 16px;
}

.crud-search {
  margin-bottom: 8px;
}

.crud-toolbar {
  margin-bottom: 12px;
  display: flex;
  gap: 8px;
}

.crud-pager {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
