<p align="left">
  <img src="./site/logo.svg" width="64" height="64" alt="DouyuPro Logo">
</p>

# DouyuPro

斗鱼网页直播间的油猴脚本（Userscript）。基于 [DouyuEx](https://github.com/qianjiachun/douyuEx)（MIT）精简改写，重做了导播台风格的面板与开关，仅保留观看直播时真正用得上的功能。

- 下载页面：[douyu.daosilin.com](https://douyu.daosilin.com)
- 脚本直装：[douyupro.user.js](https://douyu.daosilin.com/douyupro.user.js)
- 作者：`@ZUOAJ`

## 安装使用

1. **安装用户脚本管理器**：在浏览器中安装 [Tampermonkey](https://www.tampermonkey.net/)、[ScriptCat 脚本猫](https://scriptcat.org/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
   > Chrome / Edge 138+ 若脚本未生效，请在浏览器扩展管理页开启「允许用户脚本」或「开发者模式」。
2. **安装脚本**：访问 [douyu.daosilin.com](https://douyu.daosilin.com) 点击「一键安装脚本」，或将本仓库构建出的 `dist/douyupro.user.js` 拖入脚本管理器。
3. **打开面板**：进入任意 `douyu.com` 直播间，点击页面左上角带指示灯的 **PRO** 按钮（窄屏下位于左下角）即可展开控制面板。

## 功能一览

面板的开关均保存在本地。

| 分区 | 包含功能 |
| --- | --- |
| **清爽** | 一键场景预设（纯净看播 / 挂机省电 / 房管主播，支持撤销）、去掉广告位、屏蔽全屏礼物特效与横幅、隐藏连麦 PK 与活动挂件、夜间页面、隐藏进场条、去掉弹幕底色、折叠 20 秒内重复弹幕、下播关闭推荐跳转、切标签继续播放（不劫持手动暂停）、恢复被关闭的弹幕层 |
| **画面** | 进入自动选最高画质、进入自动网页全屏、0.5×–2.0× 倍速与局部缩放（带一键归位）、四档实时滤镜、音量 100%–300% 限幅增益、一键无水印纯净截图、睡眠定时（倒计时渐隐 / 下播自动停）、仅听声音省电模式、画面滚轮调音量、影院模式、低频轻压缩音效、阻止 P2P 上传 |
| **弹幕** | 实时字号调节、输入框放宽至 120 字、图片链接直接显示、每条弹幕附带 `+1`、关键词屏蔽（支持正则）与主播/房管/特别关注高亮、时间戳显示、近 10 分钟弹幕热度迷你曲线与「高能」提示、右键收藏/屏蔽/复制/`+1`、可点发/删改的常用语与收藏库、发送后出现检查、60 秒去重双选项投票、小尾巴 |
| **小窗与监控墙** | 当前直播原生画中画；多路监控墙（6 种分屏、开墙自动静音主画面、支持粘贴完整斗鱼网址、空格子直接点选当前开播的关注主播、移入出声或点击锁声、双击全屏、Esc 关闭）；可自由缩放的悬浮小窗与多开浏览器弹窗 |
| **互动** | 自动读取背包免费道具一键点选（免手填礼物 ID）、指定礼物/道具数量与间隔送礼（单次上限 200，可随时中止）、`关键词=回复` 自动回复、送礼按模板道谢（支持 `{name}`）、房管关键词命中禁言、一键用掉背包全部高能弹幕卡并提交审核（不自动确认发送）、房间最近弹幕记录 |
| **游戏** | 钓鱼（默认仅当前页有效，可选进房自动续钓，全天 / 仅大赛时段）、宝宝骑士、合成大西瓜、保卫鱼娘同页统一控制 |
| **BET** | 分析宝宝巴士和星穹航线各自命中星级前三的标的，对照最近最多 1,000 局的命中率与官方概率，并标注久未出现的标的。可查看最新结果、最近 10 局及全部标的统计。数据来自电饭宝，查看时每 30 秒刷新 |
| **签到** | 严格手动点击触发：新增「今日一键全签」（开播关注 + 鱼吧 + 客户端 + 等级奖励四步进度条）、背包荧光棒与 24h 临期道具提醒、粉丝牌批量续牌（确认前显示实际库存与牌数） |
| **全局与关于** | `PRO` 按钮可拖拽与贴边收起、点击面板外部关闭、首次使用轻引导、全局快捷键与 `Alt+B` 老板键、配置 JSON 导入/导出与一键恢复默认 |

## 明确不做

- 不做弹幕刷屏
- 不做抢红包、寻宝
- 不做直播录制或视频下载
- 不做后台静默轮询签到

## 使用与权限说明

- 本脚本为第三方开源项目，与斗鱼官方没有任何关联。
- 所有逻辑均在本地浏览器中运行，脚本仅匹配 `*.douyu.com` 与 `*.douyucdn.cn`。BET 页签通过 `dianfanbao.cc` 的公开接口读取记录，请求不携带登录 Cookie。
- 钓鱼、送礼、续牌、签到和禁言都会作用于当前登录账号。送礼和续牌在发出前都会弹窗二次确认，单次送礼数量上限为 200。
- 自动网页全屏、自动选最高画质等依赖斗鱼页面按钮的功能，在斗鱼网页改版后可能局部失效。

## 目录结构

```text
.
├── build.mjs             # 打包脚本（合并油猴脚本并生成静态下载页）
├── package.json
├── wrangler.jsonc        # Cloudflare Workers 静态资源部署配置
├── src/                  # 油猴脚本源码
│   ├── meta.js           # UserScript 元信息
│   ├── core.js           # 配置存储、请求封装、弹幕/发送基础工具
│   ├── panel.js          # 导播台面板框架与 PRO 悬浮入口
│   ├── clean.js          # 清爽模块
│   ├── play.js           # 画面与播放模块
│   ├── danmaku.js        # 弹幕增强模块
│   ├── windows.js        # 画中画、小窗与多路监控墙
│   ├── interact.js       # 送礼、回复、道谢、禁言模块
│   ├── games.js          # 钓鱼及内嵌游戏桥接
│   ├── bet.js            # 宝宝巴士与星穹航线数据
│   ├── tasks.js          # 手动签到与续牌模块
│   ├── about.js          # 关于页
│   ├── main.js           # 入口启动
│   └── ui/theme.css      # 面板与页面样式
├── site/                 # 下载页源码（HTML / CSS / JS）
├── preview/index.html    # 本地面板预览页（不请求斗鱼）
├── vendor/               # 第三方及内嵌依赖
│   ├── mpegts.min.js     # 监控墙拉流依赖
│   └── games/            # 宝宝骑士、合成大西瓜、保卫鱼娘内嵌脚本
└── dist/                 # 构建产物（可直接部署为静态站点）
    ├── douyupro.user.js
    ├── index.html
    ├── style.css
    ├── app.js
    └── _headers
```

## 本地开发与构建

需要 Node.js 18+。执行构建：

```bash
npm run build
```

构建完成后会在 `dist/` 中输出：

- `dist/douyupro.user.js` — 完整可安装的油猴脚本
- `dist/index.html`、`dist/style.css`、`dist/app.js` — 自动注入当前版本号、文件体积与 SHA-256 校验值的静态下载页

> 如果只希望测试面板样式，可以直接在浏览器打开 `preview/index.html`（不会向斗鱼发起请求）。

### 部署下载页

`dist/` 目录本身即为完整的静态站点，可直接部署到 **Cloudflare Workers**、Cloudflare Pages、Vercel、GitHub Pages 或 Nginx，同时提供下载页与 `/douyupro.user.js` 安装直链。

仓库已内置 `wrangler.jsonc` 与 `site/_headers`，在 **Cloudflare Workers** 绑定 Git 仓库时填写：

- **Build command**：`npm run build`
- **Deploy command**：`npx wrangler deploy`

## 致谢与协议

- 精简改写自 [qianjiachun/douyuEx](https://github.com/qianjiachun/douyuEx)（MIT License）。
- 监控墙拉流使用 [mpegts.js](https://github.com/xqq/mpegts.js)。
- 本项目基于 [MIT License](./LICENSE) 开源。
