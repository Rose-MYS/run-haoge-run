# 郝哥快跑 · 夏日追逐篇

三车道 3D 跑酷。郝哥从东街瓜市出发，沿河堤跑到码头。每关都有一条适合补心的路线和一条高分险路。通过三关后，选关页会解锁一命连跑。

## 怎么玩

运行 `node tools/serve-dev.js` 并打开 [本地游戏](http://127.0.0.1:8787/index.html?campaign=1)。也可以把仓库完整下载到本机，用现代浏览器打开 `index.html`。右上角双人图标可进入人物与街景。左右拖动旋转，点近看可查看脸部、衣领和袖口，金表与车头有特写。街景里可以上下拖动改变视角，近看瓜摊、修车铺、面馆、手推车、送货车和渡轮。旧版分段与无尽游戏仍可通过 `classic.html?campaign=1` 和 `classic.html?campaign=0` 打开。

| 动作 | 键盘 | 触屏 |
| --- | --- | --- |
| 换道、转弯、选路 | ← → 或 A D | 左右滑或点路牌 |
| 跳木箱和推车、二段跳 | ↑ 或 W | 上滑 |
| 钻棚、劈瓜、速降 | ↓ 或 S | 下滑 |
| 保熟冲刺 | E | 右下角按钮 |
| 暂停 | 空格、P、Esc | 暂停按钮 |
| 静音 | M | 喇叭按钮 |

吃瓜片攒 1 格，收金瓜攒 3 格，滑铲劈整瓜攒 6 格。攒满 12 格就能发动保熟冲刺，冲过路障并吸取附近的瓜。红叉货车不能跳过。到站、无伤和收齐三颗金瓜各奖一星。成绩保存在当前浏览器。

在地址后加 `?view=haoge`、`?view=huaqiang`、`?view=market` 或 `?view=ferry` 可直接查看模型。

## 开发与验证

- `summer/course.js` 管理三关路线、两条分支、碰撞和计分。其余游戏脚本也在 `summer/` 下。
- `summer/tailor.js` 基于原有 24 关节骨架重新生成脸部、服装和配饰。`geometry.js` 负责曲面和网格精度，`district.js`、`market.js`、`river.js` 构建街区，`showcase.js` 展示同一套模型。入口加载 `assets/published/summer.js` 运行资源包，打包脚本读取已有 `assets/published/cast.js` 和场景模型。Three.js 及加载器来自仓库内的 `js/vendor/`。见 [Three.js 许可](js/vendor/THREE-LICENSE.txt)。
- 打包使用新的输出文件名。浏览器测试需要 Python Playwright 和本机 Chrome。

```sh
node tools/build-single-file.js dist/summer.html --campaign
node tools/test-summer-routes.js
python tools/test-summer.py dist/summer.html
python tools/test-summer.py dist/summer.html --touch
python tools/test-summer-live.py dist/summer.html
```

## 旧版说明存档

下方为原版操作记录。旧版页面对应 `classic.html`，线上版本由主分支决定，可能与开发分支不同。

# 郝哥快跑 · Run Haoge Run

《郝哥快跑》是一款 3D 三车道追逃游戏。郝哥要从市集一路跑过老街和后巷，完成每段目标并抵达出口。

## 开始游玩

- [GitHub Pages 在线试玩](https://rose-mys.github.io/run-haoge-run/)
- 离线游玩请下载或克隆仓库，双击 `index.html` 或 Windows 下的 `打开游戏.bat`。
- 分为市集、老街、后巷三段逃脱，每段包含 3 个递增波次与独立过关目标，通过后记录检查点并评定 1~3 星；主菜单支持一键切换「分段逃脱 / 无尽模式」，内置跨模式「生涯战绩总览」与 18 项彩蛋图鉴，并提供「语音包」面板支持 18 条《征服》台词槽位的试听、单条替换与批量导入本地 MP3/WAV。分段版使用郝哥面部精修稿与持砍瓜刀的刘华强原片精修审核稿，搭配全套原剧/真人语音与纯 WebAudio 动态追逐 BGM。首次打开会下载角色包，两人加载完成后即可开跑。

| 操作 | 键盘 | 触屏 |
| --- | --- | --- |
| 换道 | ← → 或 A / D | 左右滑 |
| 绿灯时确认转弯 | 按对应的 ← 或 → | 向对应方向滑，或点转弯按钮 |
| 跳跃和二段跳 | ↑ 或 W | 上滑 |
| 滑铲和快速落地 | ↓ 或 S | 下滑 |
| 暂停 / 继续 | 空格、Esc 或 P | 暂停按钮 |
| 释放保熟技能 | E | 「保熟！」按钮 |
| 静音 | M | 扬声器按钮 |

## 开发

- 运行 `node tools/serve-dev.js`，打开 `http://127.0.0.1:8787/`。加 `?seed=42` 可复现布局，`?campaign=0` 可进入旧无尽模式。
- 运行 `node tools/build-single-file.js` 可生成 `dist/郝哥快跑.html`。也可以将新路径作为第一个参数。
- 运行 `python tools/test-gameplay.py` 执行玩法回归，或运行 `python tools/test-street-campaign.py index.html` 验证分段流程。需要本机 Chrome 和 Python Playwright。

各段长度、弯道和障碍配置位于 `js/street-campaign.js`，街景位于 `js/street-art.js`，主循环和玩法逻辑位于 `js/game.js`。GitHub Pages 从 `main` 分支根目录发布。

公开版随游戏提供两份现役模型的运行数据及合成音效。独立脸部贴图、录音、参考素材和完整离线成品由作者在本机管理。Three.js 的第三方许可见 [MIT 许可](js/vendor/THREE-LICENSE.txt)。

## 贡献者

- **Rose-MYS**（作者、策划与验收）
- **Google Antigravity (Gemini)**（AI 协作开发）
