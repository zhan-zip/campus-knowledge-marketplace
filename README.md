# 知遇 · 校园知识集市

让校园里的课程笔记、考试资料与技能内容，在同学之间更容易被发现、交流和交接。

## 本地运行

需要 Node.js 24、MySQL 8 和 npm。复制 `.env.example` 为 `.env`，按本机设置填写数据库连接，并为 `JWT_SECRET` 配置独立随机密钥。项目不会把 `.env` 纳入 Git。

```powershell
npm install
npm run dev
```

前端默认运行在 `http://127.0.0.1:5173`，API 默认运行在 `http://127.0.0.1:3001`。首次启动会创建数据表并载入演示商品。将 `SEED_DEMO=false` 可关闭演示数据写入。

## GitHub Pages 演示

**线上展示：<https://zhan-zip.github.io/campus-knowledge-marketplace/>**

在同一浏览器中用 `seller-2@demo.zhiyu.local` 体验买家流程，选择《数据结构 · 期末高分导图》，再切换到卖家 `seller-1@demo.zhiyu.local` 确认交易。两个演示账号的密码都是 `demo123456`。升级时请保留站点数据，浏览器会自动迁移已有记录。

仓库已配置 GitHub Actions。推送到 `main` 后会构建和发布无需数据库、API 服务或 Secrets 的纯前端演示版。该版本用浏览器本地存储模拟注册登录、商品发布、收藏、私信、订单、模拟付款和评价，并使用 Hash 路由适配 GitHub Pages。

演示账号可在当前浏览器现场注册。账号和数据只保存在此浏览器，不会同步到其他设备或访问者，也不具备真实的身份验证能力。清除站点数据会删除本地演示数据，模拟付款不会产生资金往来。仓库管理员首次启用 Pages 时，在 **Settings → Pages → Build and deployment** 将来源设为 **GitHub Actions**。成功部署后的站点地址会显示在 Actions 部署结果和 Pages 设置中。

可在本地运行 `npm run build:pages` 检查 Pages 版本。工作流会根据仓库名称设置部署路径。若仓库改名，需同步更新 `.env.pages` 中本地预览用的 `VITE_BASE_PATH`。

## 校验

```powershell
npm test
npm run build
```

完整 API 联调需要 MySQL 与 API 服务同时运行，然后执行 `npm run test:smoke`。联调脚本会临时创建测试账号和商品，并在结束时清理测试记录。

支付流程目前为明确标识的模拟状态变更，不会收取真实款项。部署说明、数据模型和开发记录见 [`docs/交接文档-知遇.md`](docs/交接文档-知遇.md)。
