# Codio

个人 AI 电台 — PWA 前端 + Node 中枢。
<img width="936" height="1324" alt="image" src="https://github.com/user-attachments/assets/b0e71bd5-d677-416a-be53-0ffed2b12335" />
<img width="890" height="1336" alt="image" src="https://github.com/user-attachments/assets/d014f1cc-7550-420a-b537-69968442eb92" />


## 快速开始

```bash
# 根目录安装（workspaces: web + server）
npm install

# 同时启动前端 :8080 与后端 :3000
npm run dev
```

浏览器打开 **http://localhost:8080**

仅前端：`npm run dev:web`  
仅后端：`npm run dev:server`

## 目录

```
codio/
├── web/              # PWA 前端 (Vite + React)
├── server/           # API + WebSocket
├── user/             # 品味语料 taste.md, routines.md …
├── prompts/          # DJ 人格 dj-persona.md
├── data/             # 运行时状态 state.json
└── .env              # 从 .env.example 复制
```

## 端口

| 服务 | 端口 |
|------|------|
| 前端 | 8080 |
| 后端 API / WS | 3000 |

开发时 Vite 代理 `/api` 与 `/stream` → 3000。

## API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/now` | 当前播放 |
| POST | `/api/chat` | 与 DJ 对话 `{ "message": "..." }` |
| GET | `/api/taste` | 用户语料 |
| GET | `/api/plan/today` | 今日计划 |
| POST | `/api/transport` | 播放控制 play/pause/seek/next |
| WS | `/stream` | 实时推送 now + messages |

## 大脑（BRAIN_PROVIDER）

复制 `.env.example` → `.env`：

| 值 | 说明 |
|----|------|
| `mock` | 默认，关键词回复，无需 API Key |
| `openai` | 任意 OpenAI 兼容 API |
| `claude` | 本机 `claude` CLI（Max 订阅） |

## 网易云

已内置 [NeteaseCloudMusicApi](https://github.com/Binaryify/NeteaseCloudMusicApi)，`npm run dev` 会**同时启动**三个服务：

| 服务 | 端口 |
|------|------|
| 前端 | 8080 |
| Codio API | 3000 |
| 网易云 API | 3001 |

`.env` 中默认：

```
NCM_BASE_URL=http://localhost:3001
```

单独启动网易云：`npm run ncm`  
有 Docker 时：`npm run ncm:docker`

检查连通：`curl http://localhost:3000/api/health` → `"ncmOk": true`

## 用户语料（让 DJ 更懂你）

编辑 `user/` 目录：

- `user/taste.md` — 口味与避雷
- `user/routines.md` — 作息与时段
- `user/mood-rules.md` — 心情 → 播歌规则
- `user/playlists.json` — 主题歌单

详见 `user/README.md`。改完重启 `npm run dev`。

## 试试

1. 底部输入 `something chill tonight` 或 `今晚有点累`
2. 点击播放键开始播音
3. 右下角应显示 **CONNECTED**

**对话记录**：每次打开/刷新页面会开始新会话（仅保留一条欢迎语）。播放状态会写入 `data/state.json`，聊天内容不会落盘。

## DJ 口播（TTS）

**默认：Edge TTS（免费）** — 无需 API Key，使用微软 Edge 在线语音。

```env
TTS_PROVIDER=edge
EDGE_TTS_VOICE=zh-CN-YunxiNeural   # 可换其他 Neural 音色
```

| 方案 | 费用 | 配置 |
|------|------|------|
| **edge**（默认） | 免费 | 无需 Key |
| **browser** | 免费 | `TTS_PROVIDER=browser`，用浏览器系统朗读 |
| **fish** | 付费 | `TTS_PROVIDER=fish` + `FISH_AUDIO_API_KEY` |

检查：`curl http://localhost:3000/api/health` → `"tts": true, "ttsProvider": "edge"`

对话后 **VOICE… → 自动播报**，可 **REPLAY**。音频缓存在 `cache/tts/`。

## 白卡歌词页

播放器点 **LYRICS** 进入：大波形 + 白卡片 + 滚动歌词（网易云 LRC）+ 当前字绿色高亮。  
左上角 **← RADIO** 返回主界面。
