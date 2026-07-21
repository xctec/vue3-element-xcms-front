import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

/**
 * xcms 前端开发用 Mock 服务（Vite dev-server 中间件）。
 * - 读取项目根 openapi.json 的 schema，按模块自动合成字段值，保证表格/表单字段有名有值。
 * - 统一返回 ResultVo 信封：{ errorNo: '0', errorMsg: '', data }，与 request.ts 契约一致。
 * - 默认开启；需要连真实后端时设置环境变量 VITE_PROXY=1（此时本 mock 关闭、走 proxy）。
 *
 * 无新增运行时依赖：纯 Node http 中间件 + 基于 openapi.json 的内存生成器。
 */

const OPENAPI_PATH = fileURLToPath(new URL('../openapi.json', import.meta.url));

let openapi: any = { components: { schemas: {} } };
try {
  openapi = JSON.parse(fs.readFileSync(OPENAPI_PATH, 'utf8'));
} catch {
  // openapi.json 缺失时退化为空 schema，生成器走通用兜底
}
const schemas: Record<string, any> = openapi.components?.schemas || {};

function toPascal(s: string): string {
  return s
    .split('/')
    .map((seg) =>
      seg
        .split(/[-_]/)
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join(''),
    )
    .join('');
}

function resolveSchema(module: string): { name: string; schema: any } | null {
  for (const suffix of ['Dto', 'VO', 'Form', '']) {
    const name = toPascal(module) + suffix;
    if (schemas[name]) return { name, schema: schemas[name] };
  }
  return null;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function genValue(propName: string, propSchema: any, idx: number, moduleNoun: string): any {
  if (propSchema.$ref) {
    const t = propSchema.$ref.split('/').pop();
    const target = schemas[t];
    if (target?.enum) return pick(target.enum);
    return null;
  }
  const type = propSchema.type;
  const name = propName.toLowerCase();
  if (type === 'integer' || type === 'number') {
    if (name === 'id' || name.endsWith('id')) return 1000 + idx;
    if (
      name.includes('status') ||
      name.includes('enable') ||
      name === 'keepalive' ||
      name.includes('alwaysshow') ||
      name === 'issystem'
    )
      return pick([0, 1]);
    if (name === 'ordernum' || name === 'sort') return idx;
    if (name === 'tenantid') return 1;
    return Math.floor(Math.random() * 1000);
  }
  if (type === 'boolean') return Math.random() > 0.5;
  if (type === 'array') return [];
  if (type === 'string') {
    if (name.includes('time') || name.includes('date') || name.endsWith('at'))
      return new Date(Date.now() - idx * 86400000).toISOString().slice(0, 19).replace('T', ' ');
    if (name === 'menutype') return pick(['D', 'M', 'B']);
    if (name === 'jumptype') return pick([1, 2, 3]);
    if (name === 'gender') return pick([0, 1, 2, 9]);
    if (name.includes('name')) return `${moduleNoun}${idx}`;
    if (name === 'code') return `CODE${idx}`;
    if (name === 'loginid') return `user${idx}`;
    if (name === 'routepath' || name.endsWith('path'))
      return `/system/${moduleNoun.toLowerCase()}/${idx}`;
    if (name === 'component') return `views/system/${moduleNoun}/index`;
    if (name === 'icon') return 'Menu';
    if (name.includes('remark') || name.includes('desc') || name === 'nodedesc')
      return `备注${idx}`;
    if (name === 'tenantname') return '平台租户';
    if (name === 'nickname') return `用户${idx}`;
    if (name === 'phonenumber' || name === 'phone')
      return `138${String(10000000 + idx).slice(0, 8)}`;
    if (name === 'email') return `user${idx}@example.com`;
    return `${propName}_${idx}`;
  }
  return null;
}

function genRow(module: string, idx: number): any {
  const resolved = resolveSchema(module);
  const row: any = { id: 1000 + idx };
  const moduleNoun = toPascal(module);
  if (resolved?.schema?.properties) {
    for (const [k, v] of Object.entries<any>(resolved.schema.properties)) {
      if (k === 'id') continue;
      row[k] = genValue(k, v, idx, moduleNoun);
    }
  } else {
    row.name = `${moduleNoun}${idx}`;
    row.code = `CODE${idx}`;
    row.status = pick([0, 1]);
  }
  return row;
}

const cache = new Map<string, any[]>();
function dataset(module: string, count = 47): any[] {
  if (!cache.has(module)) {
    const arr: any[] = [];
    for (let i = 1; i <= count; i++) arr.push(genRow(module, i));
    cache.set(module, arr);
  }
  return cache.get(module)!;
}

function buildPage(module: string, body: any) {
  const all = dataset(module);
  const pageNum = Number(body.pageNum) || 1;
  const pageSize = Number(body.pageSize) || 10;
  const start = (pageNum - 1) * pageSize;
  return { total: all.length, data: all.slice(start, start + pageSize) };
}

function buildTree(module: string): any[] {
  const resolved = resolveSchema(module);
  const moduleNoun = toPascal(module);
  const roots: any[] = [];
  for (let i = 1; i <= 4; i++) {
    const rootId = 2000 + i;
    const root: any = {
      id: rootId,
      parentId: null,
      name: `${moduleNoun}目录${i}`,
      code: `DIR${i}`,
      treeLevel: 1,
    };
    if (resolved?.schema?.properties?.menuType) root.menuType = 'D';
    const children: any[] = [];
    for (let j = 1; j <= 3; j++) {
      const cid = rootId * 10 + j;
      const child: any = {
        id: cid,
        parentId: rootId,
        name: `${moduleNoun}节点${i}-${j}`,
        code: `N${i}${j}`,
        treeLevel: 2,
      };
      if (resolved?.schema?.properties?.menuType) child.menuType = 'M';
      if (resolved?.schema?.properties?.routePath) child.routePath = `/system/${module}/${cid}`;
      if (resolved?.schema?.properties?.component) child.component = `views/system/${module}/index`;
      children.push(child);
    }
    root.children = children;
    roots.push(root);
  }
  return roots;
}

function tokenList() {
  const now = Date.now();
  return Array.from({ length: 6 }, (_, i) => ({
    tokenHint: `tk_${1000 + i}`,
    type: i % 2 === 0 ? 'ACCESS' : 'REFRESH',
    sessionId: `sess_${500 + i}`,
    tenantId: 1,
    userPoolId: 1,
    userId: 1000 + i,
    loginId: `user${i}`,
    createdAt: new Date(now - i * 3600000).toISOString().slice(0, 19).replace('T', ' '),
    expiresAt: new Date(now + (7200 - i * 600) * 1000).toISOString().slice(0, 19).replace('T', ' '),
  }));
}

function ok(data: any) {
  return { errorNo: '0', errorMsg: '', data };
}

function route(method: string, url: string, body: any): any {
  // 认证
  if (url.startsWith('/api/auth/login') || url.startsWith('/api/auth/refresh'))
    return ok({
      accessToken: 'mock-access-token',
      refreshToken: 'mock-refresh-token',
      expiresIn: 7200,
      refreshExpiresIn: 7200,
      tokenType: 'Bearer',
    });
  if (url.startsWith('/api/auth/logout')) return ok(null);
  if (
    url.startsWith('/api/auth/token/list-by-tenant') ||
    url.startsWith('/api/auth/token/list-by-user')
  )
    return ok(tokenList());

  // 应用外壳
  if (url.startsWith('/api/frame/bootstrap'))
    return ok({
      user: {
        id: 1,
        loginId: 'admin',
        nickName: '平台管理员',
        tenantId: 1,
        tenantName: '平台租户',
        userPoolId: 1,
        userPoolName: '默认用户池',
        isRoot: true,
        tenantType: 'ROOT',
        roleNames: ['ROLE_ROOT'],
        perms: [],
      },
      menus: buildTree('menu'),
    });
  if (url.startsWith('/api/frame/me'))
    return ok({
      id: 1,
      loginId: 'admin',
      nickName: '平台管理员',
      tenantId: 1,
      tenantName: '平台租户',
      isRoot: true,
      roleNames: ['ROLE_ROOT'],
      perms: [],
    });
  if (url.startsWith('/api/frame/menu')) return ok(buildTree('menu'));

  // 角色菜单授权
  if (url === '/api/role-menu' && method === 'GET')
    return ok([20011, 20012, 20013, 20021, 20022, 20023]);
  if (url === '/api/role-menu/assign' && method === 'POST') return ok(null);

  // 租户菜单初始化
  if (url === '/api/tenant/init-menu-from-template' && method === 'POST') return ok(null);

  // 通用 CRUD：/api/{module}/action
  const parts = url.replace(/^\/api\//, '').split('/');
  const action = parts.pop() as string;
  const module = parts.join('/');
  switch (action) {
    case 'page':
      return ok(buildPage(module, body));
    case 'list':
      return ok(dataset(module).slice(0, 20));
    case 'tree':
      return ok(buildTree(module));
    case 'form':
      return ok(genRow(module, Number(body) || 1));
    case 'add':
      return ok({ id: 9000 + Math.floor(Math.random() * 1000), ...body });
    case 'edit':
      return ok(body);
    case 'delete':
    case 'deleteAll':
      return ok(null);
  }
  return ok(null);
}

function readBody(req: any): Promise<any> {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk: any) => (data += chunk));
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
  });
}

export default function xcmsMock(): Plugin {
  return {
    name: 'xcms-mock',
    configureServer(server) {
      server.middlewares.use(async (req: any, res: any, next: any) => {
        if (!req.url || !req.url.startsWith('/api')) return next();
        try {
          const url = req.url.split('?')[0];
          const method = (req.method || 'GET').toUpperCase();
          const body =
            method === 'POST'
              ? await readBody(req)
              : Object.fromEntries(new URL(req.url, 'http://localhost').searchParams);
          const result = route(method, url, body);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
        } catch (e) {
          next(e);
        }
      });
    },
  };
}
