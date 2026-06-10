# Boss-claude3 · 求职辅助系统

> 一套**端到端**的求职数据工具链：从 Boss 直聘抓取岗位 → 入库分析 → 可视化看板 → AI 辅助 HR 对话。

**技术栈**：Chrome Extension (MV3) · Python (FastAPI) · Vue 3 · MySQL · LLM (OpenAI 兼容)

---

## 🎯 这个项目解决什么问题

求职时，海量岗位信息散落在 Boss 直聘各个页面，难以系统化分析；和 HR 聊天时手忙脚乱、容易说错话。本项目把整个求职流程做成数据闭环：

| 痛点 | 解决方案 |
|---|---|
| Boss 反爬严重，复制黏贴太慢 | 两个职责分离的 Chrome 扩展（列表 + 详情）|
| 薪资字段被 WebFont 字形加密成乱码 | 找出 PUA 字符 `(i+1) % 10` 规律，DOM 提取阶段解码 |
| 几百个岗位看不过来 | FastAPI + Vue 3 仪表盘，按城市/薪资/技能维度可视化 |
| 和 HR 聊天紧张、回复慢 | LLM 实时生成 3 套不同风格的回复供选 |

---

## 🏗 系统架构

```
┌──────────────────────────┐         ┌──────────────────────────┐
│   list-scout (扩展 1)    │         │   detail-scout (扩展 2)   │
│   抓搜索结果列表          │         │   抓岗位详情/JD/公司      │
│   IndexedDB · 自动翻页    │         │   IndexedDB · 断点续抓    │
└────────────┬─────────────┘         └────────────┬─────────────┘
             │  导出 JSON                          │  导出 JSON
             └────────────────┬───────────────────┘
                              ▼
                ┌─────────────────────────────┐
                │   FastAPI 后端 (port 8000)   │
                │  ┌────────────────────────┐  │
                │  │ /api/jobs   列表 / 详情  │ │
                │  │ /api/stats  统计聚合      │ │
                │  │ /api/admin  数据导入      │ │
                │  │ /api/chat   HR 对话助手   │ │
                │  └────────────────────────┘  │
                │            MySQL              │
                │       OpenAI 兼容 LLM         │
                └──────────────┬───────────────┘
                               ▼
                ┌──────────────────────────────┐
                │   Vue 3 前端 (port 3000)      │
                │   数据概览 · 岗位分析 ·      │
                │   技能洞察 · HR 对话助手     │
                └──────────────────────────────┘
```

---

## 🧩 核心模块

### 1. Chrome 扩展（`extension/`）

两个独立的 Manifest V3 扩展，职责分离：

**list-scout** —— 在搜索结果页扒岗位卡片
- 自动翻页（支持 N 页连抓），DOM 卡片字段提取
- IndexedDB 本地持久化，按 `detailUrl` 去重
- **WebFont 反爬破解**：Boss 把数字 0-9 映射到私有用区字符 `U+E031~U+E03A`，规律是 `(i+1) % 10`。详见 [extension/list-scout/content.js](extension/list-scout/content.js)

**detail-scout** —— 在详情页扒 JD/福利/公司信息
- 后台 Tab 队列抓取，**断点续抓**（meta store 记录进度）
- 公司信息字段顺序不固定 → **关键字驱动解析**而非位置硬编码
- 限流：每条 3s、每 5 条休 4s（规避滑块验证码）

### 2. FastAPI 后端（`backend/`）

```
backend/
├── main.py              # FastAPI app + 路由注册
├── config.py            # 环境配置（DB + LLM API key）
├── db.py                # pymysql 连接池封装
├── api/
│   ├── jobs.py          # 岗位列表/筛选/详情查询
│   ├── stats.py         # 8 个统计接口（薪资分布、城市、技能词云…）
│   ├── admin.py         # JSON 拖拽导入（接两个扩展的产出）
│   └── chat.py          # HR 对话 CRUD + 调用 LLM
└── services/
    ├── ai_client.py     # OpenAI 兼容 LLM 客户端（带指数退避重试）
    └── prompts.py       # System Prompt 模板
```

### 3. Vue 3 前端（`web/`）

- Vue 3 + Vite + Element Plus + Pinia + ECharts
- 7 个路由页：数据概览 / 岗位分析 / 岗位列表 / 技能洞察 / **HR 对话助手** / 收藏 / 数据导入
- Vite dev server 代理 `/api/*` 到 FastAPI

### 4. 数据库（MySQL）

5 张表：`jobs`、`details`、`imports`、`chat_sessions`、`chat_messages`。完整建表脚本见 [scripts/schema.sql](scripts/schema.sql)。

---

## 🚀 本地运行

### 准备

- Python 3.10+
- Node.js 18+
- MySQL 8.0+
- 任意 OpenAI 兼容的 LLM API（OpenAI / NVIDIA / DeepSeek / Ollama 本地都行）
- Chrome 浏览器

### 1. 初始化数据库

```bash
mysql -uroot -p < scripts/schema.sql
```

### 2. 配置后端

```bash
cd backend
cp config.example.py config.py
cp services/prompts.example.py services/prompts.py
# 编辑 config.py：填入你的 DB 密码和 LLM API key
# 编辑 prompts.py：把 USER_PROFILE 改成你自己的信息

pip install -r requirements.txt
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

后端起来后访问 http://localhost:8000/api/docs 看 Swagger 文档。

### 3. 启动前端

```bash
cd web
npm install
npm run dev
```

访问 http://localhost:3000

### 4. 安装 Chrome 扩展

打开 `chrome://extensions/` → 开发者模式 → 加载已解压的扩展程序：
- 选 `extension/list-scout/`
- 选 `extension/detail-scout/`

### 5. 工作流

1. 登录 Boss 直聘 → 搜索关键词
2. 点 list-scout 抓列表 → 导出 JSON → 前端"数据导入"页上传
3. 点 detail-scout 导入上一步的 JSON → 自动逐个抓详情 → 导出 → 再上传
4. 在仪表盘看分析，在 HR 对话页和 HR 聊天

---

## 💡 技术亮点

### WebFont 字形加密破解

Boss 直聘把薪资数字渲染在自定义 WebFont 里，DOM 文本只包含私有用区字符（`U+E031~U+E03A`）和分隔符。直接复制粘贴得到的是乱码。

**解法**：在 content script 阶段，按 `(i+1) % 10` 规律构建 PUA→数字 映射表：

```js
const map = {}
for (let i = 0; i < 10; i++) {
  map[String.fromCharCode(0xe031 + i)] = String((i + 1) % 10)
}
// U+E031 → "1", U+E032 → "2", ..., U+E03A → "0"
```

⚠️ 写代码时**不能直接把 PUA 字符写进字符串字面量**，编辑器/Git 会吞掉或转义。必须用 `String.fromCharCode` 动态构建。

### 两个扩展职责分离 + IndexedDB 缓冲

- 列表页和详情页 URL/DOM 结构完全不同，分两个扩展代码更简洁
- 不直传后端 → 用 IndexedDB 当本地缓冲层 → 扩展和后端解耦，抓取时不依赖后端在线

### HR 对话：3 选项策略

每条 HR 消息触发 LLM 生成 3 个不同策略的回复（稳重 / 热情 / 直接），用户挑选其一发送，被选中的存为"已发送"。LLM 同时输出 HR 意图分析和风险等级，辅助用户判断。

---

## 📂 项目结构

```
boss-claude3/
├── extension/
│   ├── list-scout/         # Chrome 扩展 1：列表抓取
│   └── detail-scout/       # Chrome 扩展 2：详情抓取
├── backend/                # FastAPI 后端
│   ├── api/                # 4 个 router
│   ├── services/           # AI 客户端 + Prompt
│   ├── config.example.py   # ← 复制成 config.py
│   └── requirements.txt
├── web/                    # Vue 3 前端
│   ├── src/
│   │   ├── views/          # 7 个页面
│   │   ├── components/     # 复用组件
│   │   └── stores/         # Pinia
│   └── package.json
└── scripts/
    ├── schema.sql          # MySQL 建表
    └── merge.py            # 历史 JSON 合并工具
```

---

## 🔒 隐私与安全

- `config.py`、`services/prompts.py`、`data/`、`个人信息/` 全部被 `.gitignore` 屏蔽
- 仓库里只保留 `*.example.py` 模板
- LLM API key 走环境变量，不入库
- 抓取频率受限，不对 Boss 服务器造成压力

本项目仅用于**个人求职数据分析**学习交流，请遵守 Boss 直聘的服务条款。

---

## 📄 License

MIT
