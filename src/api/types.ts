// 后端统一响应与领域类型（与 xcms 后端契约保持一致）

/** 统一响应结构 ResultVo<T> */
export interface ResultVo<T> {
  errorNo: string;
  errorMsg: string;
  data: T;
}

/** 分页结构 PageVo<T> */
export interface PageVo<T> {
  total: number;
  data: T[];
}

/** 树形节点（含 children） */
export interface TreeNode {
  id: number;
  parentId: number | null;
  code?: string;
  name?: string;
  nodeDesc?: string;
  parentTreePath?: string;
  treeLevel?: number;
  children?: TreeNode[];
  [key: string]: any;
}

/** 框架引导用户资料 FrameUserVO */
export interface FrameUserVO {
  id: number;
  loginId: string;
  nickName: string;
  avatar?: string;
  tenantId: number;
  tenantName?: string;
  userPoolId?: number;
  userPoolName?: string;
  roleNames?: string[];
  perms?: string[];
  /** 超级租户标识（后端 frame 引导下发，平台管理可见性的权威依据） */
  isRoot?: boolean;
  /** 租户类型：ROOT / NORMAL 等 */
  tenantType?: string;
}

/** 导航菜单树节点 MenuTreeVO */
export interface MenuTreeVO {
  id: number;
  parentId: number | null;
  name: string;
  code?: string;
  nodeDesc?: string;
  menuType?: 'D' | 'M' | 'B';
  routePath?: string;
  component?: string;
  icon?: string;
  redirect?: string;
  keepAlive?: string;
  showStatus?: string;
  alwaysShow?: string;
  jumpType?: string;
  jumpTarget?: string;
  orderNum?: number;
  children?: MenuTreeVO[];
}

export interface FrameBootstrapVO {
  user: FrameUserVO;
  menus: MenuTreeVO[];
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresIn: number;
  tokenType: string;
}

export interface TokenSummary {
  tokenHint?: string;
  type?: 'ACCESS' | 'REFRESH';
  sessionId?: string;
  tenantId?: number;
  userPoolId?: number;
  userId?: number;
  loginId?: string;
  createdAt?: string;
  expiresAt?: string;
}
