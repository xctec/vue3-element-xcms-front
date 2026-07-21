<script setup lang="ts">
import { reactive, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { post } from '@/api/request';
import type { TokenSummary } from '@/api/types';

const query = reactive<{
  mode: 'tenant' | 'user';
  tenantId: number | null;
  userId: number | null;
  type: string;
}>({ mode: 'tenant', tenantId: null, userId: null, type: '' });

const loading = ref(false);
const list = ref<TokenSummary[]>([]);

async function search() {
  if (query.mode === 'tenant' && !query.tenantId) return ElMessage.warning('请输入租户ID');
  if (query.mode === 'user' && !query.userId) return ElMessage.warning('请输入用户ID');
  loading.value = true;
  try {
    const body: Record<string, any> = { type: query.type || undefined };
    if (query.mode === 'tenant') body.tenantId = query.tenantId;
    else body.userId = query.userId;
    const url =
      query.mode === 'tenant' ? '/api/auth/token/list-by-tenant' : '/api/auth/token/list-by-user';
    list.value = (await post<TokenSummary[]>(url, body)) as any;
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || '查询失败');
  } finally {
    loading.value = false;
  }
}

async function revokeAll() {
  const isTenant = query.mode === 'tenant';
  const id = isTenant ? query.tenantId : query.userId;
  if (!id) return;
  await ElMessageBox.confirm(`确认撤销该${isTenant ? '租户' : '用户'}的所有 Token？`, '提示', {
    type: 'warning',
  });
  try {
    await post(
      isTenant ? '/api/auth/token/revoke-tenant' : '/api/auth/token/revoke-user',
      isTenant ? { tenantId: id } : { userId: id },
    );
    ElMessage.success('已撤销');
    search();
  } catch (e: any) {
    ElMessage.error(e?.errorMsg || '撤销失败');
  }
}
</script>

<template>
  <el-card>
    <template #header>Token 管理</template>
    <el-form :inline="true" class="token-search">
      <el-form-item label="查询维度">
        <el-radio-group v-model="query.mode">
          <el-radio value="tenant">按租户</el-radio>
          <el-radio value="user">按用户</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item :label="query.mode === 'tenant' ? '租户ID' : '用户ID'">
        <el-input-number
          v-if="query.mode === 'tenant'"
          v-model="query.tenantId"
          :min="0"
          controls-position="right"
        />
        <el-input-number v-else v-model="query.userId" :min="0" controls-position="right" />
      </el-form-item>
      <el-form-item label="类型">
        <el-select v-model="query.type" clearable placeholder="全部" style="width: 140px">
          <el-option label="ACCESS" value="ACCESS" />
          <el-option label="REFRESH" value="REFRESH" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" :loading="loading" @click="search">查询</el-button>
        <el-button type="danger" @click="revokeAll">撤销全部</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="sessionId" label="会话ID" min-width="220" show-overflow-tooltip />
      <el-table-column prop="type" label="类型" width="100" />
      <el-table-column prop="loginId" label="登录账号" width="140" />
      <el-table-column prop="userId" label="用户ID" width="100" />
      <el-table-column prop="tenantId" label="租户ID" width="100" />
      <el-table-column prop="clientType" label="客户端" width="120" />
      <el-table-column prop="createTime" label="创建时间" width="180" />
      <el-table-column prop="expireTime" label="过期时间" width="180" />
    </el-table>
  </el-card>
</template>

<style scoped>
.token-search {
  margin-bottom: 12px;
}
</style>
