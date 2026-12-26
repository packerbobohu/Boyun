# Boyun / 资源集

Nuxt 4 + Vue 3 + Cloudflare Workers + D1 + R2 的资源导航与分享平台。

## 项目功能

- 首页、资源库、关键词搜索、分类筛选、资源详情和多分享链接
- 用户注册、登录、退出及个人收藏
- 首位管理员一次性初始化
- 管理后台：资源增删改查、封面上传、分类管理、用户角色/状态管理、站点设置、操作日志
- D1 数据库迁移，R2 图片存储
- HttpOnly 会话 Cookie、bcrypt 密码哈希、服务端管理员鉴权和请求来源校验

## 部署前提

- Node.js **22.22.3 或更高版本**（建议使用当前受支持的 Node 22/24 版本）
- npm
- Cloudflare 账号
- 已启用 Workers、D1 和 R2 的 Cloudflare 账户

## 一、安装依赖

```bash
npm install
```

## 二、检查并配置 Cloudflare 资源

先登录 Cloudflare：

```bash
npx wrangler login
```

创建 D1 数据库（如果账户中还没有该数据库）：

```bash
npx wrangler d1 create resource-platform-db
```

将命令返回的 `database_id` 填入 `wrangler.jsonc` 的 `d1_databases[0].database_id`。如果配置文件里现有 ID 已经属于你的 `resource-platform-db`，不要替换。

创建 R2 bucket（如果还没有）：

```bash
npx wrangler r2 bucket create resource-platform-assets
```

`wrangler.jsonc` 中的绑定名称必须保持为：

- D1 binding：`DB`
- R2 binding：`BUCKET`

Bucket 名称必须与 `r2_buckets[0].bucket_name` 一致。Workers 名称 `boyun` 决定默认 workers.dev 子域名中的项目部分；首次发布时 Cloudflare 可能要求你在控制台启用 workers.dev 域名。

## 三、初始化远程数据库

```bash
npm run db:remote
```

该命令会按 Wrangler migration 顺序执行所有尚未应用的迁移：`0001_init.sql`（基础用户/资源/分类/收藏等表）、`0002_hidden_pages.sql`（密码保护页面与访问会话）、`0003_hidden_page_resources.sql`（隐藏页面资源关联）。已执行过的迁移不会重复执行。执行后请在 Cloudflare D1 控制台确认三张隐藏页面相关表及基础表均存在。

## 四、设置管理员初始化密钥

生成一条足够长的随机字符串，然后执行：

```bash
npx wrangler secret put BOOTSTRAP_SECRET
```

按提示粘贴随机密钥。该密钥不要写入 `wrangler.jsonc`、Git 仓库或公开文件。

## 五、构建并部署

```bash
npm run deploy
```

`npm run deploy` 现在会先执行 `npm run build`，构建成功后才调用 `wrangler deploy`，避免直接部署旧的 `.output` 构建产物。若希望分步检查，也可以分别执行 `npm run build` 和 `npx wrangler deploy`。

部署成功后，Wrangler 会输出网站访问地址，通常为：

`https://boyun.<你的 workers.dev 子域名>.workers.dev`

如果你绑定了自己的域名，则使用 Cloudflare 控制台配置的自定义域名。

## 六、初始化第一个管理员

打开网站管理员登录入口 `/admin/login`。首次使用前，需要向同域名接口发送一次初始化请求：

`POST /api/auth/bootstrap`

请求头：

```http
Content-Type: application/json
Origin: https://你的实际网站域名
```

请求体示例：

```json
{
  "secret": "你设置的 BOOTSTRAP_SECRET",
  "email": "admin@example.com",
  "username": "站点管理员",
  "password": "请设置至少10位的强密码"
}
```

成功后会自动建立管理员会话。初始化成功后，立即删除初始化密钥：

```bash
npx wrangler secret delete BOOTSTRAP_SECRET
```

之后从 `/admin/login` 登录后台。

## 本地开发

复制 `.dev.vars.example` 为 `.dev.vars`，将其中的初始化密钥改成仅用于本地的随机值。然后执行：

```bash
npm run db:local
npm run dev
```

如本地 D1 尚未初始化，先执行：

```bash
npx wrangler d1 migrations apply resource-platform-db --local
```

## 常见部署问题

1. **D1 未绑定**：确认 `wrangler.jsonc` 中 `binding` 是 `DB`，并确认 `database_id` 是当前账户的真实数据库 ID。
2. **R2 未绑定**：确认 bucket 已创建，且配置中的 bucket 名称完全一致。
3. **数据库表不存在**：先执行 `npm run db:remote`，再重新部署。
4. **管理员初始化提示密钥未配置**：重新执行 `npx wrangler secret put BOOTSTRAP_SECRET`，确认 secret 写入了当前 Workers 项目。
5. **构建提示 Node 版本不支持**：升级到 Node.js 22.22.3 或更高版本后重新执行 `npm install` 和 `npm run build`。

## 上线安全提示

当前版本是可部署的 MVP，不等于已完成完整生产安全加固。正式公开运营前，建议配置 Cloudflare WAF/Rate Limiting、定期备份 D1 和 R2、增加邮箱验证与密码找回、完善内容审核和版权投诉流程，并在真实域名下完整测试注册、登录、收藏、上传和后台操作。

## 最新版本说明（2026-12-26）

本次版本补齐了资源详情 ID 路由、收藏页详情链接、前台头像菜单和退出登录入口，并明确普通用户注册角色。未修改 D1 表结构，不需要重新执行数据库迁移。详细变更与验证边界见 `修复说明-2026-12-25.md`。


## 代码审查与修复说明（2026-12-26）

本次在不改动页面视觉样式的前提下，修复了公开资源与密码保护资源之间的收藏隔离、收藏列表私有资源过滤、动态路由参数解码、列表分页参数容错、管理员最后一个有效账户保护，以及审计日志失败导致业务请求误报失败的问题。资源列表现在返回 `is_favorited` 字段，供资源卡片正确显示收藏状态。

本次没有新增或修改 D1 表结构，不需要新增数据库迁移。详细审查结果、已修复项、未完成业务项和上线前验证限制见 `AUDIT_REPORT.md`。

**上线前必须完成：** 使用 Node.js 22.22.3 或更高版本重新安装依赖；对目标 Cloudflare D1 执行 `npm run db:remote`；核对 `wrangler.jsonc` 中的数据库 ID 与 R2 bucket 名称确实属于当前账号；设置 `BOOTSTRAP_SECRET` 后完成首位管理员初始化，并立即删除该 secret。当前运行环境无法完成 Cloudflare 真实账号部署验证。
