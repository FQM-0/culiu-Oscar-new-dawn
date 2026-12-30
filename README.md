# New Dawn · The Boy With Nothing

> 仓库地址：https://github.com/FQM-0/culiu-Oscar-new-dawn

## 项目简介

一款 44×44 像素风格的短篇叙事冒险游戏。主角一无所有，从零开始探索、攀爬、收集与战斗，一步步走向「New Dawn」。游戏带账号系统与全球排行榜：注册后进度与成绩保存在服务端 SQLite，前十名记入排行榜。

## 主要功能

- **像素冒险**：44×44 网格关卡、像素字体（Pixelify Sans / Press Start 2P）、角色移动与跳跃、场景交互
- **剧情节拍**：以「The Boy With Nothing」为主线推进，逐段解锁场景与能力
- **账号系统**：注册 / 登录 / 登出，密码哈希存储，会话 Cookie（HttpOnly + SameSite=Lax）
- **成绩上传**：`POST /api/runs` 记录本局表现（含合法性校验），个人最佳成绩随账号保存
- **全球排行榜**：`GET /api/leaderboard` 返回前十与本机用户排名
- **称号徽章**：内置少量管理员/共建者徽章（如 `oscar` → Admin）

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Python 3.13 + Flask 3.1（账号、成绩、排行榜 API + 静态托管） |
| 存储 | SQLite（`DATA_DIR/newdawn.db`，首次启动自动建表） |
| 前端 | 原生 HTML + CSS + JS：`static/index.html`、`style.css`（51 KB）、`script.js`（509 KB） |
| 字体 | 本地 ttf 像素字体，无外部 CDN 依赖 |
| 线上运行 | gunicorn（`gunicorn app:app`） |

## 项目架构

```
game/
├── app.py                  Flask 入口：页面/静态路由、账号 API、成绩与排行榜、/healthz
├── requirements.txt        flask / werkzeug / gunicorn（版本已锁定）
├── check.py                deploy-kit-v1 部署自检（12 项）
├── static/
│   ├── index.html          游戏页面（结构与 UI）
│   ├── style.css           全站样式（51 KB）
│   ├── script.js           游戏与前端逻辑（509 KB）
│   └── assets/fonts/       Pixelify Sans、Press Start 2P 等像素字体
└── data/                   运行时数据目录（newdawn.db 自动创建，已被 .gitignore 忽略）
```

### 接口

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/healthz` | 部署探活，返回纯文本 `ok`，不查库 |
| GET | `/` | 游戏页面 |
| POST | `/api/register`、`/api/login`、`/api/logout` | 账号 |
| GET | `/api/me` | 当前登录用户与最佳成绩 |
| POST | `/api/runs` | 上传本局成绩（校验后写库） |
| GET | `/api/leaderboard` | 排行榜（前十 + 本人名次） |

## 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DATA_DIR` | 项目根目录下的 `data/` | 运行时数据目录，SQLite 建在此处 |
| `NEWDAWN_DB` | `DATA_DIR/newdawn.db` | 自定义数据库路径（可选） |
| `SECRET_KEY` | 内置开发默认值 | 线上请通过环境变量注入，否则会话密钥可被预测 |

## 本地运行 / 部署

```bash
pip install -r requirements.txt

# 本地调试
flask --app app run --port 5000 --host 0.0.0.0

# 线上（SQLite 需单 worker 写，建议 1 个 worker + 多线程）
gunicorn -w 1 -k gthread --threads 4 app:app
```

## 自检

```bash
python check.py
```

预期输出「全部 12 项通过，可以提交到 GitHub 了」。
