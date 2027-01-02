**R11f · 查询更新 116**  [增量发布说明](https://github.com/vearvip/mcpdict-frontend/blob/feat/local-word-dictionary/deploy/query116.md)

# 汉字音典 R11f · backend

正式发布分支为 **feat/local-word-dictionary**。先在 vearvip 原库提交源码与发布文件，再由服务器按两个完整提交号拉取。参见[发布步骤](https://github.com/vearvip/mcpdict-frontend/blob/feat/local-word-dictionary/deploy/README.md)。

release/server.js 为正式站构建文件。在线提取使用 scripts/online_tables.py 与 scripts/word_tsv.py，包含 GitHub 原始文件访问失败时的回退修复。数据和运行环境由服务器单独管理。

---

以下为历史开发文档。旧版部署、建库及自动任务说明不适用于 R11f 正式站。

# 汉字音典 服务端 
## 项目介绍
> 汉字音典服务端，基于[Bun](https://github.com/oven-sh/bun)和[Elysia](https://github.com/elysiajs/elysia)开发，数据源于[osfans/MCPDict](https://github.com/osfans/MCPDict)

当前是`服务端仓库`，`前端仓库`请访问:[vearvip/mcpdict-frontend](https://github.com/vearvip/mcpdict-frontend)
## 项目依赖
  - 运行环境：[Bun](https://github.com/oven-sh/bun)
  - 服务端框架：[Elysia](https://github.com/elysiajs/elysia)
  - 第三方库：
    - 汉字处理工具库：[@vearvip/hanzi-utils](https://github.com/vearvip/hanzi-utils) 
## 接口文档地址
> [https://server.mcpdict.vear.vip/swagger](https://server.mcpdict.vear.vip/swagger)
## 快速上手
### 开发阶段
#### 安装依赖并同步字表和词表
需要 Bun 和 Python 3.9+。定时任务可继续调用 `bun run db` 或 `bun run scripts/unzipdb.ts`。
```bash
bun install
bun run db
```
字表来自 osfans/MCPDict 最新正式 APK。坐标和音典词表锁定到同一次 master 提交，分别取自 `tools/tables/output/_詳情.json` 和 `wordtools/tables`。即使 APK 尚未迁移，字表也会使用 WGS-84 坐标。词表优先采用字表同名点的坐标，其余保留词表坐标并标注来源坐标系。接口 `/dialect` 在原有字段之后追加第 25 项 `WGS84` 或 `BD09`。

同步在临时目录里校验两个数据库，成功后替换 `src/database/mcpdict.db` 和 `src/database/wordlists.sqlite`。下载或校验失败会以非零状态退出，保留旧文件。发布时一起打包这两个文件，重建并重启服务以重新加载数据。脚本不创建定时任务或自动部署。

- `bun run createdb` 用 Docker 构建字表后走同一同步流程。旧入口 `python3 scripts/mcpdict_builder.py` 也会同步词表。
- `bun run sync:words` 只更新音典词表。已撤下的音典表会移除，本地方音图鉴存档会保留。
- 方音图鉴默认不抓取、不展示。手动同步可用 `bun run sync:words --atlas`，限流后可续传。服务端设置 `SHOW_ATLAS_WORDS=true` 才展示该来源。

#### 启动项目
```bash
bun run dev
```
> 打开 http://localhost:3000/swagger 查看当前接口文档

### 部署阶段
#### 打包docker镜像
```bash
bun run build
``` 
#### 运行docker镜像 
```bash
bun run work
``` 

 
## LICENSE
本项目使用 [MIT](./LICENSE) 开源协议

