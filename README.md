# 银闪闪 · SILVER SPARK

第二个站点：个人 IP 站。装我的梦、我的愿景、生活手记，以及工作的一面。

- **线上地址**：https://789561223355.github.io/silver-spark/
- **仓库**：https://github.com/789561223355/silver-spark
- **视觉方向**：镭射银箔 × 俏皮手账 × 原创 IP「闪闪」（一只镜面球小猫）
- **工作串联**：首页「工作的一面」和导航里的「工作台」都指向
  [经营工作台](https://789561223355.github.io/ops-desk/)；`ops-desk` 页脚也已补上
  「另一面 → 银闪闪」的回链，两边已双向串联
- **灵感来源**：[👧🏻做个人网站用到的skills和tips！](https://xhslink.com/o/6W6DsvhzsOk)
  （参考它的方法：先定风格 → 拆图层/拆元素 → 让 IP 形象有互动）

## 预览

纯静态、零构建，直接双击 `index.html` 即可（字体走 CDN，离线会降级）。

| 页面 | 内容 |
|---|---|
| `index.html` | 首页：IP 形象 / 我的梦 / 愿景 / 最近手记 / 工作的一面 / 关于我 |
| `notes.html` | 手记页：全部 flomo 手记 + 标签筛选 |
| `preview/` | 桌面全页、手记页、手机端截图 |

## 目录结构

```
index.html              首页
notes.html              手记页
css/style.css           全部样式（设计令牌在 :root）
js/site.js              ★ 身份、梦、愿景、工作、关于（改这里）
js/flomo.js             ★ 手记数据（由 tools/flomo_import.py 生成）
js/app.js               渲染 + 标签筛选 + 眼睛跟随鼠标
assets/mascot.svg       IP 形象「闪闪」
assets/favicon.svg      站点图标
assets/ops-home.png     「工作的一面」里的经营工作台预览图
tools/flomo_import.py   flomo HTML 导出 → js/flomo.js 的同步脚本
preview/                页面截图
```

## 改内容

打开 `js/site.js`：

- `name / nickname / mascotRole`：你的名字、IP 昵称、身份
- `heroIntro`：首屏介绍
- `dreams`：六张愿望卡（标题、说明、状态、色卡 `pink/sky/mint/butter/lilac`）
- `vision`：愿景长句 + 关键词 + 小注
- `work`：工作的一面（文案、链接、预览图）
- `about`：关于我、喜欢的东西、联系方式
- `flomo.baseTag`：公开手记使用的标签，默认「手记」

品牌名「银闪闪 / SILVER SPARK」出现在 `site.js`、`index.html` 和 `notes.html` 的 `<title>`、README。
占位内容（「你的名字」「闪闪」「you@example.com」等）都可以替换。

## flomo 打通（已实现 Scheme A）

### 方案 A：官方 HTML 导出 + 标签过滤（推荐，免费）

flomo 的官方 API 只支持**写入**，不支持读取；网页版可以导出 HTML（全部或按标签）。
本项目已经在 `tools/flomo_import.py` 里做好了读取、过滤、转换和图片复制：

1. 在 flomo 网页版打标签（例如 `#手记`，也可以加 `#梦`、`#日常`、`#工作`）；
2. flomo → 设置 / 账号详情 → 导出（全部）或点击标签导出 → 得到一个 `.zip`；
3. 把 `.zip` 放进 `_flomo/` 目录（没有就新建），或者直接告诉我文件路径；
4. 让 AI 帮你执行同步，或自己运行：

```powershell
# 让 agent 跑：它使用 DSH 自带 Python（需 lxml）
python tools/flomo_import.py --input _flomo/你的导出.zip --tag 手记
```

5. 刷新 `notes.html` 检查；发布时再 `git add / commit / push`。

规则与细节：

- 默认只同步包含 `#手记` 或 `#手记/子标签` 的 memo；其他笔记不会出现；
- 如果导出时已经按标签筛选过，可以加 `--all`；
- 图片会复制到 `assets/flomo/`，并写入 `js/flomo.js` 的 `images` 字段；
- 没匹配到任何笔记时会**中止**，不会清空现有手记；用 `--allow-empty` 可覆盖；
- `--dry-run` 只统计，不写文件、不复制图片；
- 当前 `js/flomo.js` 是示例数据（`"demo": true`），手记页会显示「示例手记」；
  真正同步一次之后会变成 `"demo": false` 并显示更新日期。

> 注意：flomo 的导出只包含「你当前能看到的」内容；数据多时导出需要等待，别关闭页面。
> 官方帮助：[存储与导出](https://help.flomoapp.com/basic/storage.html) ·
> [API & URL Scheme（只有写入）](https://help.flomoapp.com/advance/api.html)

### 方案 B：flomo 官方 MCP（可选，需要 flomo MAX）

flomo 的 MCP 连接可以搜索/读取旧笔记，但需要 MAX 会员和个人令牌（或 OAuth）。
如果你有 MAX，我可以在 DSH 里接上 MCP，并把「每周/每天拉取 #手记 → 更新
`js/flomo.js` → 推送」做成定时流程；需要你在 flomo 里生成令牌并授权。
目前还没有接，先用方案 A 即可。

## 设计说明

- **IP 形象**：一只镭射镜面球小猫「闪闪」，耳朵、身体、脸、眼睛、爪子分层绘制；
  眼睛会跟随鼠标转动（纯 SVG + JS，不依赖视频模型），手机端保持居中；
- **镭射银**：镭射渐变文字、镜面球切面、虹彩箔片卡片、银箔胶带、星星和闪粉；
- **俏皮手账**：粗描边、贴纸、偏移阴影、和纸胶带、手写感字体、卡片轻微倾斜；
- **工作串联**：首页「工作的一面」是一块深色的仪表盘窗口，和整站形成
  「可爱 vs 理性」的对照，并直接跳转到经营工作台；
- **字体**：中文标题 `ZCOOL KuaiLe`，英文/数字 `Fredoka`，正文系统中文黑体；
  通过 jsDelivr 的 Fontsource CSS 加载，离线自动降级；
- **响应式 + 无障碍**：移动端适配、可见键盘焦点、`prefers-reduced-motion` 降级、
  语义化标题与 aria-label；标签筛选按钮带 `aria-pressed`。

页面不是一次性生成后就结束：`index.html` 的内容由 JS 渲染，`site.js` / `flomo.js`
是你的内容源，后面改内容不用动 HTML。

## 线上发布

- 站点：https://789561223355.github.io/silver-spark/
- 仓库：https://github.com/789561223355/silver-spark （public）
- 已开启 GitHub Pages（`main` 分支 / 根目录 / HTTPS）
- `ops-desk` 页脚已补回链「另一面 → 银闪闪」

## 待替换 / 待确认

- 你的真实名字、IP 昵称、头像/照片（当前「闪闪」是原创占位 IP）
- 真实的梦想清单与愿景文案
- 你的小红书 / 微信 / 邮箱等联系方式
- flomo 公开标签（当前默认 `#手记`）
- 是否要用 flomo MAX 的 MCP 做自动同步

## 参考与致谢

- 方法参考：[👧🏻做个人网站用到的skills和tips！](https://xhslink.com/o/6W6DsvhzsOk)
- 风格与方法参考：[0代码基础也能做风格化网站？第二弹🙊](https://xhslink.com/o/84dVXhVBC0H)
- 字体：ZCOOL KuaiLe、Fredoka（SIL OFL，通过 jsDelivr / Fontsource 加载）
- 工作预览图来自自己的 [经营工作台](https://789561223355.github.io/ops-desk/)
