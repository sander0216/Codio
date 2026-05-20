# 用户语料 — 编辑指南

这些文件决定 Codio **说话方式**和**选歌品味**。改完保存即可，**重启 `npm run dev` 后**下一条聊天生效。

| 文件 | 作用 |
|------|------|
| `taste.md` | 喜欢什么、讨厌什么 |
| `routines.md` | 一天里各时段听什么 |
| `mood-rules.md` | 用户说什么心情 → 怎么播 |
| `playlists.json` | 主题歌单（结构化，方便 DJ 引用） |

`prompts/dj-persona.md` 在项目根目录 `prompts/`，改 DJ 人设和 JSON 格式要求。

## 怎么验证改好了

1. 重启后端（或整个 `npm run dev`）
2. 打开 http://localhost:8080 ，发：`今晚有点累，放点轻的`
3. 看 DJ 是否避开你写的「不要」风格、口播是否更短更暖

## 查看当前语料（API）

```bash
curl http://localhost:3000/api/taste
```
