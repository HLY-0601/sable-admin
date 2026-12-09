# Sable Admin 二改记录

本项目二改自 [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin)（MIT，基线提交 `de00d9a`，2026-12-04），与上游的差异如下。功能与页面结构未动，改动集中在品牌、主题与演示数据。

## 改动清单

| 位置 | 改动 |
|---|---|
| `src/assets/logo.tsx`、`src/assets/sable-icon.png` | 品牌标记换成蓝龙图标（图片组件，保留原 `className` 接口） |
| `src/styles/theme.css` | 主色换 Sable 蓝：浅色 `--primary` 为 `#2F61CB` 对应的 oklch 值，深色为 `#7C93E8`（群青）；`--ring`、`--chart-1` 同步同色系 |
| `index.html`、`public/images/favicon*.png` | 标题与 meta 改为 Sable Admin；favicon 换蓝龙；去掉上游演示站的 og 链接 |
| `src/components/layout/data/sidebar-data.ts` | 演示用户改为 Sable / admin@sable.app（头像为蓝龙）；团队只保留「Sable Admin · 管理控制台」，logo 用新标记 |
| `src/components/layout/team-switcher.tsx` | 团队标记容器改为图片直填（去掉蓝底小方块），与头像呈现一致 |
| `src/components/layout/app-sidebar.tsx` | 删除侧边栏的第三方赞助位（shadcnblocks 广告），`sidebar-sponsors.tsx` 一并移除 |
| `src/components/layout/app-title.tsx`、`src/features/auth/*` | 登录/注册页与折叠标题的品牌名改为 Sable Admin |
| `src/components/profile-dropdown.tsx`、`src/features/settings/profile/profile-form.tsx` | 演示账号信息改为 Sable / admin@sable.app，示例链接换成 sable.app |
| `package.json` | 包名改为 `sable-admin` |

## 本地账号系统（v2 新增）

上游的登录原本只是演示：任意输入都能进、令牌是写死的字符串、路由也没有守卫。本次把整条链做实，账号数据存浏览器 localStorage，零后端、开箱能用：

- 新增 `src/lib/local-accounts.ts`：账号库（加盐 SHA-256 哈希，不存明文）、会话（7 天有效）、注册/登录/改密/恢复码重置四条链
- 路由守卫：`src/routes/_authenticated/route.tsx` 加 `beforeLoad`，无会话一律跳 `/sign-in?redirect=…`；已登录访问登录/注册页自动回控制台
- 启动恢复：`src/main.tsx` 启动时把本地会话同步进 auth store，刷新不掉登录
- 登录/注册表单改为真实校验（账号不存在、密码错误、邮箱重复都有字段级报错）；注册成功先弹**恢复码**（只显示一次），确认保存后才进控制台
- 忘记密码改为「邮箱 + 恢复码 + 新密码」，重置后恢复码自动轮换并发新码；原来的 OTP 演示页不再被使用
- 设置 → 账号页新增改密表单（验当前密码）；退出登录同时清除本地会话
- 侧边栏与顶栏头像菜单显示当前登录账号的姓名/邮箱
- 演示账号（首次运行自动种入，登录页有明示）：`demo@sable.app` / `sable1234`
- GitHub/Facebook 按钮在本地模式下点击会提示不可用
- 定位说明：这是**演示级真实账号**——数据只在访客自己的浏览器里，换设备/清缓存即丢失；要多设备/真用户体系请换服务端鉴权（如 Supabase）

测试：三个表单测试文件已按新行为重写；全量测试 21 个文件 / 133 条全过；另有真实浏览器端到端 17 项检查全过（守卫、错密拒绝、注册、恢复码、改密、重置全链）。

## 验证

- `pnpm build`（tsc + vite）与 `pnpm lint` 均通过（仅有上游原有的 chunk 体积提示）。
- 仪表盘与登录页已在真实浏览器中渲染检查：品牌、主色（按钮/图表/徽章）、深浅色 token 均生效。

## 部署提示

- 这是 SPA（TanStack Router 路径路由）：静态托管需要把未知路径回退到 `index.html`（Netlify/Vercel 自动处理；GitHub Pages 需加 404 回退或改 hash 路由）。
- 页面数据均为演示数据（mock），登录为演示流程；接真实后端时从 `src/features` 各模块的数据层替换。
