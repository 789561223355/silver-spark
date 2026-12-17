# 一根茜草 · YIGEN QIANCAO

第二个站点：个人 IP 站。装我的梦、我的愿景、生活手记，以及工作的一面。

- **线上地址**：https://789561223355.github.io/silver-spark/
- **仓库**：https://github.com/789561223355/silver-spark
- **视觉方向**：镭射银 × 粉彩 × 春日新绿 × 俏皮手账
- **IP 形象**：小茜，绿色长发、黑色猫耳兜帽、白色猫猫发饰的 Q 版少女。
  参考图由本人提供并已获授权，直接用原图去背成透明立绘，不再重画。
- **工作串联**：首页「工作的一面」和导航里的「工作台」都指向
  [经营工作台](https://789561223355.github.io/ops-desk/)；`ops-desk` 页脚已补回链
  「另一面 → 一根茜草」，两边已双向串联

## 预览

纯静态、零构建，直接双击 `index.html` 即可（字体走 CDN，离线会降级）。

| 页面 | 内容 |
|---|---|
| `index.html` | 首页：IP 形象 / 我的梦（含图片洞洞板）/ 愿景（含图片洞洞板）/ 最近手记 / 工作的一面 / 关于我 |
| `notes.html` | 手记页：全部 flomo 手记 + 标签筛选 |
| `preview/` | 桌面全页、手记页、手机端截图 |

## 目录结构

```
index.html               首页
notes.html               手记页
css/style.css            全部样式（设计令牌在 :root）
css/mascot-mask.css      小茜剪影遮罩（由 xiaoqian.png 自动生成，用于局部光影）
js/site.js               ★ 身份、梦、愿景、工作、关于（改这里）
js/flomo.js              ★ 手记数据（由 tools/flomo_import.py 生成）
js/app.js                渲染 + 标签筛选 + 眼球层跟随、3D 轻摆和场景视差
js/board.js              图片洞洞板：上传 / 替换 / 拖动排版 / 本地保存
assets/xiaoqian.png      IP 小茜全身透明立绘（授权参考图去背）
assets/xiaoqian-head.png 头像 / 半身立绘（底部淡出，用于手记页和关于）
assets/favicon.png       站点图标
assets/leaf-sprig.svg    春叶贴纸
assets/leaf-pattern.svg  春叶底纹
assets/board/*.webp      洞洞板默认图（参考文件 01 / 02 里的 4 张图）
assets/ops-home.png      「工作的一面」里的经营工作台预览图
tools/flomo_import.py    flomo HTML 导出 → js/flomo.js 的同步脚本
preview/                 页面截图
```

## 改内容

打开 `js/site.js`：

- `name / nickname / mascotRole`：你的名字、IP 昵称、身份
- `heroIntro`：首屏介绍
- `dreams`：六张愿望卡（标题、说明、状态、色卡 `pink/leaf/sky/mint/butter/lilac`）
- `vision`：愿景长句 + 关键词 + 小注
- `work`：工作的一面（文案、链接、预览图）
- `about`：关于我、喜欢的东西、联系方式
- `flomo.baseTag`：公开手记使用的标签，默认「手记」

品牌名「一根茜草 / YIGEN QIANCAO」出现在 `site.js`、`index.html` 和 `notes.html`
的 `<title>`、README；IP 昵称是「小茜」。
占位内容（「你的名字」「you@example.com」等）都可以替换。

## 图片洞洞板（01 / 02）

「01 我的梦」和「02 愿景」原有的文字内容没有改，各自新增了一块图片洞洞板：

- **默认图**：来自参考文件《愿景板 · 蓝图》的 01 / 02 四张图片，已存到
  `assets/board/`；之后的改动只影响当前浏览器，不会改动这些默认文件；
- **上传**：点「＋ 上传图片」可以一次选多张，图片会自动压缩（最长边 1000px）；
- **替换**：直接点某张照片，选择新图替换；
- **排版**：拖动照片摆放；已聚焦照片时也可以用方向键微调（Shift 加速），
  拖动的照片会置顶；
- **删除**：悬停照片点右上角「×」（触屏上会直接显示）；
- **恢复默认**：清空这块洞洞板的上传记录，恢复默认图和排版，会先确认；
- **保存**：所有上传图片、位置和层级存在当前浏览器的
  `localStorage`（key：`qiancao_pegboards_v1`）。也就是说，**只有当前浏览器能看到你的改动**；
  换电脑、换浏览器、无痕窗口，或别的访客打开时，看到的都是默认图。刷新页面不会丢。
- 默认图定义在 `js/board.js` 的 `DEFAULT_ITEMS`，可以替换成自己的图片路径；
  如果要让所有访客看到同一套上传结果，需要再接入线上存储或后台。

> 如果参考文件里的默认图片不是你自己的素材，正式公开前建议换成自己拍的/有授权的照片；
> 洞洞板里的图都可以直接替换或删除。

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

- **IP 形象**：小茜。使用已授权的参考图做透明去背（`assets/xiaoqian.png` 是全身立绘，
  `assets/xiaoqian-head.png` 是底部淡出的头像/半身），保留了原图的绿色长发、猫耳兜帽、
  白猫/小幽灵发饰、黑绿哥特洋装、白玫瑰和青苹果挂饰；
- **鼠标跟随**：整身会随鼠标做 3D 轻摆；眼睛用同一张立绘裁出的两个局部叠层做真实平移
  （不是额外贴星芒），所以瞳孔、高光和眼白会一起在眼眶里跟随；另外加了随光移动的
  高光/阴影、地面阴影、小舞台和前景叶片，让小茜不像一张平贴在背景上的贴纸。
  原图是单张立绘，头部/身体/头发若要像 Live2D 那样分层摆动，仍需要分层原稿
  （PSD 或分层文件）；漂浮、流光、悬停、标签筛选等原有页面特效都保留了；
- **首屏镭射标题**：「会反光」用新的镭射箔叠层——银白高光、粉绿蓝紫折射色、
  深绿细描边和贴纸投影；色带会缓慢流动，另有一道镜面高光定时扫过，避免一整段
  只靠从蓝到红的普通彩虹渐变；
- **镭射银 × 春日绿**：在银箔、粉彩和镜面卡片里叠进叶绿；新增了春叶底纹、
  春叶贴纸、绿色色卡和绿色点缀，像一片会反光的春天；
- **俏皮手账**：粗描边、贴纸、偏移阴影、手写感字体、卡片轻微倾斜；
- **洞洞板**：01 / 02 各有一块带孔点底纹的图片板，照片用纸胶带贴在板上；
  支持上传、替换、删除、拖动/方向键排版，样式沿用整站的银箔粉彩与粗描边卡片；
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
- `ops-desk` 页脚已补回链「另一面 → 一根茜草」
- 新站名已改为「一根茜草」，仓库 slug 仍是 `silver-spark`；
  如果要把网址也改成新名字，需要同时更新 `ops-desk` 的回链。

## 待替换 / 待确认

- 你的真实名字（当前「你的名字」还是占位）
- 真实的梦想清单与愿景文案
- 你的小红书 / 微信 / 邮箱等联系方式
- flomo 公开标签（当前默认 `#手记`）以及你的导出文件
- 是否要用 flomo MAX 的 MCP 做自动同步
- 如果以后想让头部、头发、身体像 Live2D 一样分层摆动，是否有分层原图（PSD / 分层文件）
- 洞洞板现在是本机浏览器保存；是否要接线上存储，让所有访客看到你上传/排好的图片
- 参考文件里的默认图片是否已有授权，或者要换成自己的照片

## 参考与致谢

- IP 形象参考图：由本人提供并已获授权
- 洞洞板默认图片：来自本人提供的参考文件《愿景板 · 蓝图》的 01 / 02 图片
- 方法参考：[👧🏻做个人网站用到的skills和tips！](https://xhslink.com/o/6W6DsvhzsOk)
- 风格与方法参考：[0代码基础也能做风格化网站？第二弹🙊](https://xhslink.com/o/84dVXhVBC0H)
- 字体：ZCOOL KuaiLe、Fredoka（SIL OFL，通过 jsDelivr / Fontsource 加载）
- 工作预览图来自自己的 [经营工作台](https://789561223355.github.io/ops-desk/)
