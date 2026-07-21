import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { ElMessage } from 'element-plus';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { useAuthStore } from '@/store/auth';
import { useRouter } from 'vue-router';
import type { ResultVo } from './types';

NProgress.configure({ showSpinner: false });

const service: AxiosInstance = axios.create({
  baseURL: '/',
  timeout: 30000,
});

// 刷新并发控制：同一时间只发一次 refresh，其余请求排队等待新 token
let isRefreshing = false;
let pendingQueue: Array<(token: string) => void> = [];

function redirectLogin() {
  const auth = useAuthStore();
  auth.clear();
  const router = useRouter();
  if (router.currentRoute.value.path !== '/login') {
    router.replace({ path: '/login' });
  }
}

async function handleUnauthorized(config: InternalAxiosRequestConfig): Promise<AxiosResponse> {
  const auth = useAuthStore();
  if (!auth.refreshToken) {
    redirectLogin();
    return Promise.reject(new Error('未登录'));
  }
  if (!isRefreshing) {
    isRefreshing = true;
    try {
      const ok = await auth.refresh();
      isRefreshing = false;
      if (ok) {
        const token = auth.accessToken;
        pendingQueue.forEach((cb) => cb(token));
        pendingQueue = [];
        return service(config);
      }
      redirectLogin();
      return Promise.reject(new Error('登录已过期'));
    } catch (e) {
      isRefreshing = false;
      pendingQueue = [];
      redirectLogin();
      return Promise.reject(e);
    }
  }
  // 已在刷新中：排队，拿到新 token 后重放
  return new Promise((resolve) => {
    pendingQueue.push(() => {
      resolve(service(config));
    });
  });
}

service.interceptors.request.use(
  (config) => {
    NProgress.start();
    const auth = useAuthStore();
    if (auth.accessToken) {
      config.headers.Authorization = `Bearer ${auth.accessToken}`;
    }
    return config;
  },
  (error) => {
    NProgress.done();
    return Promise.reject(error);
  },
);

service.interceptors.response.use(
  (response: AxiosResponse<ResultVo<any>>) => {
    NProgress.done();
    const res = response.data;
    // 后端统一返回 200 + ResultVo；业务错误通过 errorNo 表达
    if (res.errorNo === '0') {
      // 返回完整 AxiosResponse；post/get 助手再通过 res.data.data 取出业务数据
      return response;
    }
    if (res.errorNo === '401') {
      return handleUnauthorized(response.config);
    }
    if (res.errorNo === '403') {
      ElMessage.error(res.errorMsg || '无访问权限');
      return Promise.reject(res);
    }
    ElMessage.error(res.errorMsg || '请求失败');
    return Promise.reject(res);
  },
  (error) => {
    NProgress.done();
    const status = error.response?.status;
    if (status === 401) {
      return handleUnauthorized(error.config);
    }
    if (status === 403) {
      ElMessage.error('无访问权限');
      return Promise.reject(error);
    }
    const msg = error.response?.data?.errorMsg || error.message || '网络异常，请稍后重试';
    ElMessage.error(msg);
    return Promise.reject(error);
  },
);

/** POST 并取回 data 字段 */
export function post<T>(url: string, data?: any, config?: any): Promise<T> {
  return service.post(url, data, config).then((res) => (res.data as ResultVo<T>).data);
}

/** GET 并取回 data 字段 */
export function get<T>(url: string, params?: any, config?: any): Promise<T> {
  return service.get(url, { params, ...config }).then((res) => (res.data as ResultVo<T>).data);
}

export default service;
