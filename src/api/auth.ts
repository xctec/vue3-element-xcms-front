import { post } from './request';
import type { LoginResult } from './types';

export interface LoginPayload {
  loginId: string;
  credential: string;
  type?: string;
  tenantId?: number;
}

export function login(payload: LoginPayload): Promise<LoginResult> {
  return post<LoginResult>('/api/auth/login', {
    type: 'password',
    ...payload,
  });
}

export function refreshToken(refreshToken: string): Promise<LoginResult> {
  return post<LoginResult>('/api/auth/refresh', { refreshToken });
}

export function logoutApi(accessToken: string, refreshToken: string): Promise<void> {
  return post<void>('/api/auth/logout', { accessToken, refreshToken });
}
