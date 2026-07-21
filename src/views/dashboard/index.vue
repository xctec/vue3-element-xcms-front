<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { moduleRegistry } from '@/config/modules';
import { useAuthStore } from '@/store/auth';

const { t } = useI18n();
const router = useRouter();
const auth = useAuthStore();

const user = computed(() => auth.user);
const modules = computed(() =>
  moduleRegistry.filter((m) => m.type === 'page' && auth.hasPerm(m.perm)),
);

function go(path?: string) {
  if (path) router.push('/' + path);
}
function modName(m: any): string {
  return m.titleKey ? t(m.titleKey) : m.title;
}
</script>

<template>
  <div class="dashboard">
    <el-row :gutter="16">
      <el-col :span="24">
        <el-card>
          <div class="welcome">
            <el-avatar :size="56">{{ user?.nickName?.charAt(0) || 'U' }}</el-avatar>
            <div class="welcome-text">
              <div class="welcome-name">
                {{ t('dashboard.hello', { name: user?.nickName || t('dashboard.user') }) }}
              </div>
              <div class="welcome-sub">
                {{ user?.tenantName ? `${t('dashboard.tenant')}：${user.tenantName}` : '' }}
                <span v-if="user?.roleNames?.length">
                  · {{ t('dashboard.role') }}：{{ user.roleNames.join('、') }}</span
                >
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt-16">
      <el-col v-for="m in modules" :key="m.key" :span="6">
        <el-card shadow="hover" class="mod-card" @click="go(m.path)">
          <el-icon class="mod-icon"><component :is="m.icon" /></el-icon>
          <div class="mod-name">{{ modName(m) }}</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.welcome {
  display: flex;
  align-items: center;
  gap: 16px;
}

.welcome-name {
  font-size: 18px;
  font-weight: 600;
}

.welcome-sub {
  color: #909399;
  margin-top: 4px;
  font-size: 13px;
}

.mt-16 {
  margin-top: 16px;
}

.mod-card {
  cursor: pointer;
  text-align: center;
}

.mod-icon {
  font-size: 28px;
  color: #409eff;
}

.mod-name {
  margin-top: 8px;
  color: #303133;
}
</style>
