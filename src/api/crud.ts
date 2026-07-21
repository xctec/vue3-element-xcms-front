import { post } from './request';
import type { PageVo, TreeNode } from './types';

/**
 * 通用 CRUD 调用：对应后端 BaseController / BaseTreeController 的 POST 端点。
 * module 即后端接口模块名，如 'user' / 'org/unit' / 'dict/type'。
 */
export const crud = {
  page<T = any>(module: string, query: Record<string, any>) {
    return post<PageVo<T>>(`/api/${module}/page`, query);
  },
  list<T = any>(module: string, query: Record<string, any> = {}) {
    return post<T[]>(`/api/${module}/list`, query);
  },
  tree<T = TreeNode>(module: string, query: Record<string, any> = {}) {
    return post<T[]>(`/api/${module}/tree`, query);
  },
  form<T = any>(module: string, id: number | string) {
    return post<T>(`/api/${module}/form`, id);
  },
  add<T = any>(module: string, form: Record<string, any>) {
    return post<T>(`/api/${module}/add`, form);
  },
  edit<T = any>(module: string, form: Record<string, any>) {
    return post<T>(`/api/${module}/edit`, form);
  },
  remove(module: string, id: number | string) {
    return post<void>(`/api/${module}/delete`, id);
  },
  removeAll(module: string, ids: Array<number | string>) {
    return post<void>(`/api/${module}/deleteAll`, ids);
  },
};
