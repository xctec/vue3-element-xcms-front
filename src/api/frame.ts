import { get } from './request';
import type { FrameBootstrapVO } from './types';

/** 应用外壳引导数据：当前用户 + 导航菜单树（一次返回） */
export function bootstrap(): Promise<FrameBootstrapVO> {
  return get<FrameBootstrapVO>('/api/frame/bootstrap');
}
