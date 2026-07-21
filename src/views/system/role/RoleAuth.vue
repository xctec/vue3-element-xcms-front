<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { ElMessage } from 'element-plus';
import { crud } from '@/api/crud';
import { get, post } from '@/api/request';
import { useAuthStore } from '@/store/auth';

const props = withDefaults(defineProps<{ roleId?: number | null }>(), {
  roleId: null,
});

const auth = useAuthStore();
const tenantId = auth.user?.tenantId;

const roles = ref<any[]>([]);
const currentRoleId = ref<number | null>(props.roleId);
const menuTree = ref<any[]>([]);
const checkedKeys = ref<number[]>([]);
const treeRef = ref();
const saving = ref(false);

// 弹窗单角色模式：传入 roleId 时隐藏角色选择列表，直接展示该角色菜单树
const singleMode = computed(() => props.roleId != null);

async function loadRoles() {
  if (singleMode.value) {
    currentRoleId.value = props.roleId;
    return;
  }
  roles.value = (await crud.list('role', {})) as any[];
  if (roles.value.length && currentRoleId.value == null) {
    currentRoleId.value = roles.value[0].id;
  }
}

async function loadMenuTree() {
  menuTree.value = (await crud.tree('menu', {})) as any[];
}

async function loadAssigned() {
  if (!currentRoleId.value) return;
  const params: Record<string, any> = { roleId: currentRoleId.value };
  if (tenantId != null) params.tenantId = tenantId;
  const ids = (await get<number[]>('/api/role-menu', params)) as any;
  checkedKeys.value = Array.isArray(ids) ? ids : [];
  treeRef.value?.setCheckedKeys(checkedKeys.value);
}

function onRoleChange(id: number) {
  currentRoleId.value = id;
  loadAssigned();
}

async function save() {
  if (!currentRoleId.value) return ElMessage.warning('请选择角色');
  saving.value = true;
  try {
    const keys = treeRef.value?.getCheckedKeys() || [];
    const body: Record<string, any> = {
      roleId: currentRoleId.value,
      menuIds: keys,
    };
    if (tenantId != null) body.tenantId = tenantId;
    await post('/api/role-menu/assign', body);
    ElMessage.success('授权已保存');
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || '保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  await Promise.all([loadRoles(), loadMenuTree()]);
  if (singleMode.value) await loadAssigned();
});
</script>

<template>
  <el-card>
    <template #header>角色授权</template>
    <el-row :gutter="16">
      <el-col v-if="!singleMode" :span="8">
        <div class="block-title">角色列表</div>
        <el-radio-group v-model="currentRoleId" class="role-list" @change="onRoleChange">
          <el-radio-button v-for="r in roles" :key="r.id" :value="r.id">
            {{ r.roleName }}
          </el-radio-button>
        </el-radio-group>
      </el-col>
      <el-col :span="singleMode ? 24 : 16">
        <div class="block-title">
          菜单权限
          <el-button
            type="primary"
            size="small"
            :loading="saving"
            style="float: right"
            @click="save"
          >
            保存授权
          </el-button>
        </div>
        <el-tree
          ref="treeRef"
          :data="menuTree"
          :props="{ label: 'name', children: 'children' }"
          node-key="id"
          show-checkbox
          default-expand-all
          :default-checked-keys="checkedKeys"
          class="menu-tree"
        />
      </el-col>
    </el-row>
  </el-card>
</template>

<style scoped lang="scss">
.block-title {
  font-weight: 600;
  margin-bottom: 12px;
}

.role-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-start;
}

.menu-tree {
  max-height: 60vh;
  overflow: auto;
  border: 1px solid var(--el-border-color);
  padding: 8px;
  border-radius: 4px;
}
</style>
