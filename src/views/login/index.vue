<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ElMessage, type FormInstance, type FormRules } from 'element-plus';
import { useAuthStore } from '@/store/auth';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const formRef = ref<FormInstance>();
const loading = ref(false);
const form = reactive({
  loginId: '',
  password: '',
});

const rules: FormRules = {
  loginId: [{ required: true, message: t('login.usernameRequired'), trigger: 'blur' }],
  password: [{ required: true, message: t('login.passwordRequired'), trigger: 'blur' }],
};

async function onSubmit() {
  if (!formRef.value) return;
  await formRef.value.validate(async (valid) => {
    if (!valid) return;
    loading.value = true;
    try {
      await auth.login(form.loginId, form.password);
      ElMessage.success(t('login.success'));
      const redirect = (route.query.redirect as string) || '/dashboard';
      router.replace(redirect);
    } catch (e: any) {
      ElMessage.error(e?.errorMsg || t('login.fail'));
    } finally {
      loading.value = false;
    }
  });
}
</script>

<template>
  <div class="login-wrap">
    <el-card class="login-card">
      <div class="login-title">{{ t('login.title') }}</div>
      <el-form ref="formRef" :model="form" :rules="rules" size="large" @keyup.enter="onSubmit">
        <el-form-item prop="loginId">
          <el-input
            v-model="form.loginId"
            :placeholder="t('login.username')"
            :prefix-icon="'User'"
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            :placeholder="t('login.password')"
            :prefix-icon="'Lock'"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="login-btn" :loading="loading" @click="onSubmit">{{
            t('login.submit')
          }}</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.login-wrap {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #1f2d3d 0%, #2b5876 100%);
}

.login-card {
  width: 380px;
  padding: 12px 24px;
}

.login-title {
  text-align: center;
  font-size: 20px;
  font-weight: 700;
  margin: 12px 0 24px;
  color: #303133;
}

.login-btn {
  width: 100%;
}
</style>
