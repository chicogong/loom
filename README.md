# loom

多模态 AI 对话产品 —— 在对话中生成 **HTML 网页**、**故事/长文本**、**语音(TTS)**,并能把生成的网页**转成图片**。

基于 [`vercel/ai-chatbot`](https://github.com/vercel/ai-chatbot) 模板(Next.js 16 / AI SDK 6 / Drizzle / Auth.js v5)扩展而成。

---

## 功能

| 能力 | 说明 |
|---|---|
| 多轮对话 | 流式输出,默认模型 Claude Sonnet 4.5 |
| HTML 生成 | 生成完整 HTML,在沙箱 iframe 中实时渲染(Preview / Code 切换) |
| 故事 / 长文本 | text artifact |
| 语音合成 | `generateAudio` 工具 → Azure Speech → 内置播放器 |
| HTML 转图片 | `htmlToImage` 工具 → 本地 Playwright 截图 → PNG 可下载 |

---

## 本地运行

**前置**:Node ≥ 20、pnpm、Docker(跑本地 Postgres)。

```bash
# 1. 安装依赖
pnpm install

# 2. 安装 Playwright 浏览器(HTML 转图片需要)
npx playwright install chromium

# 3. 启动本地 Postgres
docker run -d --name loom-pg \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=loom \
  -p 5433:5432 postgres:17-alpine

# 4. 配置环境变量
cp .env.example .env.local      # 然后填入下表的值

# 5. 跑数据库迁移
pnpm db:migrate

# 6. 启动开发服务器
pnpm dev                        # 默认 http://localhost:3000
```

> 端口被占用时:`PORT=3001 pnpm dev`。

## 环境变量(`.env.local`)

| 变量 | 必需 | 说明 |
|---|---|---|
| `AUTH_SECRET` | ✅ | 会话加密密钥,生成:`openssl rand -base64 32` |
| `POSTGRES_URL` | ✅ | Postgres 连接串(本地 docker 或 Neon) |
| `AIBERM_API_KEY` | ✅ | LLM 网关 key(OpenAI 兼容,见 `lib/ai/providers.ts`) |
| `AZURE_SPEECH_KEY` | TTS 需要 | Azure 语音服务 key |
| `AZURE_SPEECH_REGION` | TTS 需要 | 如 `japaneast` |
| `REDIS_URL` | 可选 | resumable streams,留空则关闭 |
| `BLOB_READ_WRITE_TOKEN` | 可选 | 文件上传 |
| `ACCESS_CODE` | 可选 | **私有门禁**:设了值则关闭访客登录、注册需邀请码;留空 = 开放 |

## 常用命令

```bash
pnpm dev            # 开发服务器
pnpm build          # 生产构建
pnpm db:generate    # 改了 schema 后生成迁移
pnpm db:migrate     # 应用迁移
```

---

## 部署(Vercel)

线上地址:**https://loom.aimake.cc**

1. 推到 GitHub,在 Vercel 导入仓库。
2. 数据库用 [Neon](https://neon.tech) 等 serverless Postgres,把连接串填 `POSTGRES_URL`。
3. 在 Vercel **Settings → Environment Variables** 配齐上表变量。
4. **设 `ACCESS_CODE`** —— 把它当邀请码发给受邀用户(私有工具模式)。

> **git 提交者邮箱必须能匹配到一个 GitHub 账号**(`git config user.email` 用 GitHub 上 verified 的邮箱),否则 Vercel 会拒绝部署。

## 已知限制

- 音频/图片暂以 base64 存在数据库、经鉴权路由提供;量大时应迁到对象存储 + 签名 URL。
- LLM 网关偶发超时;路由已加首-token 超时兜底,但根治需更稳定的 key。
- `claude-sonnet-4.6` 经 AIBERM 网关只产 reasoning token、不产正文 → 已默认改用 `claude-sonnet-4.5`(见 `lib/ai/models.ts`)。
- 自动化测试套件(`tests/`)未随改动更新。

---

## 项目结构(loom 扩展部分)

```
artifacts/html/           HTML artifact(服务端生成 + 客户端 iframe 预览)
lib/ai/tts/azure.ts       Azure 文字转语音
lib/ai/screenshot/        Playwright HTML→PNG 渲染
lib/ai/tools/             generate-audio / html-to-image 工具
app/(chat)/api/audio/     音频生成与播放路由
app/(chat)/api/image/     截图文件路由
```
