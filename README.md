# 资源集 Resource Platform

Nuxt 4 + Vue 3 + Cloudflare Workers + D1 + R2 的资源导航与分享平台。

## 已包含功能

- 前台首页、资源库搜索/分类、资源详情、多分享链接
- 用户注册、登录、退出、个人收藏
- 管理员一次性初始化
- 后台资源 CRUD、封面图片上传、分类管理、用户角色/状态管理、站点设置、操作日志
- D1 数据库迁移脚本、R2 对象存储绑定
- 服务端会话（HttpOnly Cookie）、bcrypt 密码哈希、管理员服务端鉴权、Origin 来源校验

> 当前版本是可继续迭代的 MVP 工程。上线前仍需完成真实 Cloudflare 环境构建验证、邮件验证/找回密码、限流、内容审核、隐私政策与服务条款、备份与监控。请先在测试环境验证。

## 1. 环境要求

- Node.js 20+
- npm
- Cloudflare 账号
- Wrangler CLI（项目依赖已包含）

## 2. 本地安装

```powershell
cd resource-platform
npm install
Copy-Item .dev.vars.example .dev.vars
npm run dev
```

本地开发时需要创建本地 D1 并执行迁移：

```powershell
npx wrangler d1 create resource-platform-db --local
npm run db:local
```

如果本地 Wrangler 无法自动发现数据库，请先确保 `wrangler.jsonc` 中 binding 名为 `DB`，并使用项目配置文件执行命令。

## 3. 创建 Cloudflare 资源

```bash
npx wrangler login
npx wrangler d1 create resource-platform-db
npx wrangler r2 bucket create resource-platform-assets
```

把 D1 创建命令返回的 `database_id` 填入 `wrangler.jsonc`，保留 binding 名称 `DB` 和 `BUCKET`。

部署前应用数据库迁移：

```bash
npm run db:remote
```

配置初始化管理员密钥（务必使用长随机字符串）：

```bash
npx wrangler secret put BOOTSTRAP_SECRET
```

部署：

```bash
npm run build
npm run deploy
```

如果 `npm run build` 报 Cloudflare/Nitro 适配错误，先确认 Node 版本、Wrangler 版本和 Nuxt 版本兼容，再根据当前 Nuxt Cloudflare 部署文档调整 preset。

## 4. 初始化第一个管理员

部署后，只允许在尚无管理员账号时调用一次：

```http
POST /api/auth/bootstrap
Content-Type: application/json
Origin: https://你的域名
```

请求体：

```json
{
  "secret": "你设置的 BOOTSTRAP_SECRET",
  "email": "admin@example.com",
  "username": "站点管理员",
  "password": "至少10位的强密码"
}
```

成功后会自动登录。随后立即移除初始化密钥：

```bash
npx wrangler secret delete BOOTSTRAP_SECRET
```

后台入口：`https://你的域名/admin`。普通用户访问后台 API 会被服务端拒绝。

## 5. 资源管理

- 后台新增资源，选择草稿/发布/归档状态。
- 可添加多个外部分享链接，例如百度网盘、夸克网盘、阿里云盘等。
- 图片上传限制为 JPG/PNG/WEBP/GIF，单张不超过 5MB，保存在 R2。
- 分享链接在新窗口打开；仅收录拥有版权、已获授权或明确允许传播的资源。

## 6. 目录结构

```text
app.vue
pages/
  index.vue
  library.vue
  resource/[slug].vue
  login.vue
  favorites.vue
  admin/
server/
  api/
  utils/
migrations/
wrangler.jsonc
```

## 7. 上线前安全清单

- [ ] 使用强随机 `BOOTSTRAP_SECRET`，初始化后立即删除
- [ ] 为生产域名启用 HTTPS
- [ ] 配置 Cloudflare WAF / Rate Limiting，重点保护登录、注册、初始化接口
- [ ] 生产环境禁用开放注册或增加邮箱验证（当前版本尚未实现邮箱验证）
- [ ] 配置 D1 定期备份/导出，R2 生命周期和备份策略
- [ ] 增加隐私政策、用户协议、版权投诉与内容下架流程
- [ ] 对资源链接做安全审核，禁止恶意跳转和未经授权内容
- [ ] 完成真实域名下注册、登录、权限、上传、CRUD、收藏全流程测试
- [ ] 配置日志监控、异常告警和滥用处理机制

## 8. 当前版本边界

当前实现没有邮件验证码、密码找回、OAuth、评论、支付、自动抓取、批量 Excel 导入、用户投稿审核工作流。可在后续版本按实际运营需要增加。
