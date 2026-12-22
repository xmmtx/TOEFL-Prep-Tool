# TOEFL Prep Tool

[English](README.md) | **简体中文** | [繁體中文](README.zh-TW.md)

这是一个用于练习 ETS 于 2026 年 1 月推出的新制 TOEFL iBT® 的应用。默认在本机运行，也可以通过 Docker Compose 自行部署到服务器。应用覆盖四个科目：计时 Drill（专项练习）、考试条件下的 Simulation（模拟考试）和四科连做的 Full-Test Run（全套考试）。口语和写作由 AI 评分，阅读和听力按答案键评分。

适合希望独立备考、进行贴近真实考试练习并获得具体反馈的考生：每一分扣在哪里、如何基于自己的回答改写，以及各科目前的大致水平。

**本应用显示的所有级别和分数均为非官方估算，不是 TOEFL 成绩。** TOEFL 和 TOEFL iBT 是 ETS 的注册商标。本项目与 ETS 无关，也未获 ETS 认可。

本文中的 Drill、Simulation、Band Estimate 等产品术语保留英文，以便与应用中的名称对应。

## 截图

Dashboard（主页面）：查看各科 Band Estimate 与 Target 的对比，以及建议的下一步。

![Dashboard：Overall band 和四个科目的 Band Estimate 与各自 Target 对比](docs/images/dashboard.png)

阅读 Simulation 进行到 Router Module（路由模块）中途时的画面。

![阅读 Simulation：学术文章与题目并排显示，顶部有计时器和题目导航](docs/images/simulation.png)

Attempt（一次作答）的复盘页面：Email 的 Score Report（评分报告），Deduction（扣分点）标记在 Response（作答）中，旁边显示 Model Rewrite（改写示范）。

![Write an Email 的 Score Report：总评、标记了两处扣分点的作答、改写示范，以及扣分点和修改建议](docs/images/attempt-review.png)

以上截图使用演示数据（`npm run demo`），展示的是虚构 User 的练习记录，不包含任何人的真实历史。

## 快速开始

### 使用 coding agent 安装

如果你已经在使用 Claude Code 或 Codex，可以让它协助安装。克隆仓库，在仓库根目录启动 agent，然后粘贴：

```text
帮我安装这个 TOEFL 备考应用。先阅读 README.zh-CN.md。
检查 Node 是否符合 .nvmrc，并确认 ffmpeg 在 PATH 中；告诉我 `claude auth status` 或 `codex login status` 哪个可用。
运行 `npm ci`，将 .env.example 复制为 .env，然后告诉我需要自行填写哪些行。
绝不要让我把 API 密钥粘贴到对话中。
接着运行 `npm start`，并在 http://localhost:5173 可以访问时告诉我。
如果任何步骤失败，请先给我看完整错误，再尝试解决。
```

### 手动安装

需要安装 `.nvmrc` 指定版本的 [Node.js](https://nodejs.org/)（24）和 Chrome。录音使用浏览器的 MediaRecorder，本应用在 Chrome 上测试。

```sh
git clone https://github.com/jayin92/toefl-prep-tool.git
cd toefl-prep-tool
nvm use            # 或用其他方式安装 .nvmrc 指定的 Node 版本
npm ci
cp .env.example .env
npm start
```

打开 <http://localhost:5173>。`npm start` 会先构建客户端，因此首次启动需要等待一会儿。即使不填写配置，`.env` 文件也必须存在。

### 使用 Docker Compose 自行部署

如需部署到自己的服务器，请参考 [Docker 部署说明](docs/deployment-docker.md)，其中包括 Compose、持久化存储、阿里云 ACR 发布和反向代理配置。本应用没有账号或用户数据隔离；通过共享代理密码的所有人会共用 Attempts、设置和录音。

核心 Compose 配置如下（完整模板见 [`compose.yaml`](compose.yaml)）：

```yaml
services:
  app:
    image: ${ACR_IMAGE:-toefl-prep-tool:local}
    build:
      context: .
    restart: unless-stopped
    init: true
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PORT: "8787"
      PREVIEW_HOST: 0.0.0.0
      TOEFL_DATA_DIR: /app/data
      APP_PUBLIC_ORIGIN: ${APP_PUBLIC_ORIGIN:?Set APP_PUBLIC_ORIGIN in .env}
    ports:
      - "127.0.0.1:${APP_PORT:-5180}:5173"
    volumes:
      - toefl-data:/app/data
    stop_grace_period: 45s

volumes:
  toefl-data:
```

Compose 通过 `env_file: .env` 只向应用容器注入 API 密钥；不要把密钥写进 YAML。将 `.env.example` 复制为 `.env`，把 `APP_PUBLIC_ORIGIN` 设置为你的 HTTPS 域名，并填写需要的模型密钥。`QWEN_BASE_URL` 必须与 Qwen Key 的地域一致；如使用 Workspace 专属兼容接口，可将 `QWEN_COMPATIBLE_BASE_URL` 设为对应的 HTTPS origin。然后运行 `docker compose up -d --build`。反向代理目标设为 `http://127.0.0.1:5180`，并用 HTTPS 和访问认证保护整个站点，包括 `/api/*`。

**只想先看看？** 运行 `npm run demo`，即可浏览应用的各个页面，包括 Dashboard、带扣分标记的 Score Report 和 Full-Test Run 报告。演示数据包含三周虚构练习记录，不需要 API 密钥或 CLI。演示使用独立临时目录和端口，不会改动你的练习数据，详见 [docs/demo-data.md](docs/demo-data.md)。

**无需任何密钥即可使用：** 阅读和听力的 Drill 与 Simulation，包括复盘和 Band Estimate；评分完全在本机完成。Build a Sentence Drill 也可以使用。题库内置了四个科目的 Set（题组）。

**配置不同组件后可启用的功能：**

- **DeepSeek API 密钥或已登录的 Claude Code/Codex CLI。** 这些路由负责文本推理、生成 Set 和 Arbiter；DeepSeek 还负责一位口语/写作 Judge，并定位新口语场景插图中的对象。
- **Qwen API 密钥：**用于另一位 Judge、口语转录与音频评分，以及生成口语/听力 Set 的语音和口语场景插图。Key 和 API host 必须使用相同地域。
- **PATH 中的 ffmpeg 和 ffprobe：**用于口语录音，以及生成口语和听力 Set。

应用中的 Setup checklist 会显示当前可用功能，以及缺少哪些配置会关闭哪些功能。也可以访问 <http://localhost:8787/api/setup-status> 查看。将密钥填入 `.env` 后重启应用。其他设置见 [`.env.example`](.env.example)。

## 页面

| 页面 | 路径 | 用途 |
|---|---|---|
| Dashboard | `/` | Setup checklist、建议的下一步、各科 Band Estimate 与 Target、尚未尝试的 Set、Full-Test Run、最近的 Attempt，以及生成 Set |
| Progress | `/progress` | 各 Task Type 的趋势、常见 Deduction、两位 Judge 的评分一致性和完整 Attempt 记录 |
| Sets | `/sets` | 浏览题库，并按科目启动 Simulation |
| Drill Lab | `/drill-lab` | 使用 Listen and Repeat 句子进行 backward buildup（倒序堆叠）；仅供练习，不计入级别 |
| Drill | `/speaking/:setId` 等 | 灵活练习：选择 Task Type，边做边看反馈 |
| Simulation | `/simulate/:section` | 按考试条件完成一个科目，结束后查看反馈 |
| Full-Test Run | `/full-test/:runId` | 按考试顺序完成四科，并生成合并报告 |
| Attempt 复盘 | `/attempts/:id` | 查看每个 Response、分数、Deduction、Model Rewrite 或 Explanation，以及本次 Attempt 的级别 |

日常练习请运行 `npm start`。`npm run dev` 会在源码变更时重启服务器，不适合在 Simulation 进行中使用。

## 评分方式

- **阅读和听力**在本机按 Set 的答案键评分，每个 Item 都有预先编写的 Explanation（错题解析）。Simulation 采用两阶段自适应流程：Router Module 的成绩决定第二个 Module 使用较低还是较高难度版本。
- **口语和写作**由 DeepSeek 和 Qwen 两位独立 AI Judge 评分。Qwen 会听口语录音；DeepSeek 根据转录文本和 Delivery Report 评分。之后由 Arbiter（DeepSeek、Claude 或 Codex）先独立给分，再参考两位 Judge 的结果，生成 Score Report。报告包含 0–5 分、引用 Response 的 Deduction、繁体中文总结，以及基于你本人想法撰写的 Model Rewrite。
- **Band Estimate** 只会在 Attempt 的每个 Item 都已评分（跳过的 Item 按 0 分计），且该科目需要的每种 Task Type 都有记录时生成。只有四科都有 Band Estimate 时才会显示 Overall band。

完整流程见 [`docs/architecture.md`](docs/architecture.md)，设计决策见 [`docs/adr/`](docs/adr/)。

## 费用

- **阅读和听力练习免费。** 评分不会发出网络请求。
- **文本推理和 Set 生成**会优先使用已配置的 DeepSeek API，并在失败时尝试 Claude/Codex CLI；CLI 使用订阅额度，DeepSeek 与 Qwen 调用则由对应服务商计费。
- **口语评分**会将录音发送给 Qwen 转录并进行音频评分；配置 DeepSeek 时也会把转录与 Delivery Report 发给 DeepSeek。费用按当前服务商价格和录音时长计算，请查看各自控制台。
- **写作评分**会调用已配置的 DeepSeek 和 Qwen 文本 Judge；一位 Judge 失败时仍可用另一位继续评分，按各自 API 用量计费。
- **生成 Set：**阅读或写作 Set 使用文本推理调用。口语 Set 还会通过 Qwen TTS 生成 13 段音频，并调用一次 Qwen Image 和一次 DeepSeek 视觉接口。听力 Set 按 Stimulus 数量生成音频；语速不符合范围的音频会重试。Generate Sets 对话框会显示预计费用；一次生成多个 Set 时会先列出调用次数并请求确认。

服务商价格可能变化，请以各服务商控制台显示为准。

## 练习数据保存在你部署的主机上

本机安装时，数据库（Attempts、分数和 Targets）、录音和 `.env` 位于 `data/` 和仓库根目录。Docker Compose 部署则将应用数据保存在持久化的 `toefl-data` volume 中。Git 会忽略本机密钥和运行数据。新安装时服务器会创建空数据库；数据库迁移前会在 `data/backups/` 保存快照，最多保留最近三份。Docker volume 仍需单独备份；删除 volume 会删除服务器上的练习数据。

评分会将每个 Response（录音或作文）发送给你配置的模型服务商，生成 Set 时也会向其发送 prompt。本应用没有账号或使用分析。默认情况下 API 只接受本机请求；自行部署时必须设置 `APP_PUBLIC_ORIGIN`，并使用 HTTPS 和反向代理认证保护整个站点，包括 `/api/*`（见 [ADR 0012](docs/adr/0012-server-answers-only-local-requests.md)）。

## Set 题库

练习内容存放在 `data/question-sets/`，音频位于 `data/audio/stimuli/`，口语场景插图位于 `data/images/scenarios/`。Set 由 Dashboard 使用的同一套流程生成，并在发布前经过检查。可用但不完美的 Set 会带有 advisory notes；会影响练习内容的提醒会在开始前显示。

如果生成了质量不错的 Set，欢迎贡献回来：每个新 Set 都能为大家增加一组未练习过的题目。只接受 `"source": "generated"` 的 Set。[贡献指南](.github/CONTRIBUTING.md#contributing-sets)说明要提交哪些文件以及如何检查。

## 官方评分标准（可选）

Judge 和 Arbiter 使用的 rubric 以本项目自己的文字撰写，并非 ETS 原文。如果你持有 ETS 官方评分指南，可以将它们放在本机，让应用优先使用。详见 [docs/official-rubrics.md](docs/official-rubrics.md)。

## 参与贡献

欢迎提交修复、新 Set、界面和文档方面的 pull request。请先阅读 [贡献指南](.github/CONTRIBUTING.md)，了解验证方式、代码放置位置、review 标准以及如何与 coding agent 协作。Bug 和想法请提交到 [issues](https://github.com/jayin92/toefl-prep-tool/issues)。

## 许可证

[MIT](LICENSE)，© 2026 Jie-Ying Lee。
