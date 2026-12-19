# 一根茜草 · YIGEN QIANCAO

第二个站点：个人 IP 站。装我的愿景板、生活手记，以及工作的一面。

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
| `index.html` | 首页：IP 形象 / 愿景板（四组文案 + 图片洞洞板）/ 最近手记 / 工作的一面 / 关于我 |
| `notes.html` | 手记页：全部 flomo 手记 + 标签筛选 |
| `preview/` | 桌面全页、手记页、手机端截图 |

## 目录结构

```
index.html               首页
notes.html               手记页
css/style.css            全部样式（设计令牌在 :root）
css/mascot-mask.css      小茜剪影遮罩（由 xiaoqian.png 自动生成，用于局部光影）
js/site.js               ★ 身份、愿景、工作、关于（改这里）
js/flomo.js              ★ 手记数据（当前由 flomo MCP 同步；也可用 tools/flomo_import.py）
js/app.js                渲染 + 标签筛选 + 眼球层跟随、3D 轻摆、场景视差、可拖贴纸、引导气泡和 Markdown 愿景编辑
js/board.js              愿景板图片洞洞板：上传 / 替换 / 拖动排版 / 本地保存
assets/xiaoqian.png      IP 小茜全身透明立绘（授权参考图去背）
assets/xiaoqian-head.png 头像 / 半身立绘（底部淡出，用于手记页和关于）
assets/favicon.png       站点图标
assets/leaf-sprig.svg    春叶贴纸
assets/flower-sticker.svg 手绘小花贴纸
assets/leaf-pattern.svg  春叶底纹
assets/board/*.webp      洞洞板默认图（参考文件 01 / 02 里的 4 张图）
assets/flomo/*           从 flomo 同步下来的手记配图
assets/ops-home.png      「工作的一面」里的经营工作台预览图
tools/flomo_import.py    flomo HTML 导出 → js/flomo.js 的备用同步脚本
preview/                 页面截图
```

## 改内容

打开 `js/site.js`：

- `name / nickname / mascotRole`：你的名字、IP 昵称、身份
- `heroIntro`：首屏介绍
- `vision.title / intro`：合并后的愿景板标题「愿景板 · 蓝图」和副标题
- `vision.groups`：四组愿景（01 事业/项目/创作、02 财务/生活方式、
  03 身心/节奏、04 关系/成长），每组有 `index`、`title`、`subtitle`、`items`、`tone`；
  原 01「我的梦」+ 02「愿景」两块已合并，四组文案来自作者的愿景板
- `work`：工作的一面（文案、链接、预览图）
- `about`：关于我、喜欢的东西、联系方式
- `flomo.baseTag`：公开手记使用的标签，目前是「札记本」

品牌名「一根茜草 / YIGEN QIANCAO」出现在 `site.js`、`index.html` 和 `notes.html`
的 `<title>`、README；IP 昵称是「小茜」。
占位内容（「你的名字」「you@example.com」等）都可以替换。

## 图片洞洞板（愿景板）

原「01 我的梦」和「02 愿景」已合并成一块「愿景板 · 蓝图」；两边原来的图片
洞洞板也合并成一块，四组愿景文本按参考文件的 01–04 架构放在同一块愿景板里：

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
  合并前分别存在 `dream` / `vision` 里的图片会尽量合并到这块板里；如果旧排版看起来
  挤在一起，可以直接拖动，或点「恢复默认」换成新的四图排版。
- 默认图定义在 `js/board.js` 的 `DEFAULT_ITEMS`，可以替换成自己的图片路径；
  如果要让所有访客看到同一套上传结果，需要再接入线上存储或后台。

> 如果参考文件里的默认图片不是你自己的素材，正式公开前建议换成自己拍的/有授权的照片；
> 洞洞板里的图都可以直接替换或删除。

## 愿景文字也可以直接在页面上改（支持 Markdown）

点愿景标题下方的 **「✎ 编辑文字」**，就可以直接改：

- 愿景板标题和说明；
- 四组方向的小标题、副标题；
- 每条愿景文字：可以直接改，也可以用每组底部的「＋ 加一条」新增、每条右侧的「×」删除。

也可以点 **「Markdown 编辑」**，把整块愿景写成 Markdown：

```markdown
# 标题
说明

## 第一组方向
副标题

- 一条愿景
- 另一条愿景

## 第二组方向
...
```

用 `#` 写标题、`##` 写方向、`-` 写每条愿景；正文支持 `**加粗**`、`*斜体*`、
`~~删除线~~`、`` `代码` ``、`[链接](https://example.com)`。右侧有实时预览；
四个方向按顺序对应 01–04，需要正好四个 `##` 方向。直接编辑文字时，
带 Markdown 的字段会显示原文，点「✓ 完成」后会重新排版；在 Markdown 面板里改完
按「应用到愿景板」即可，也可以 `Ctrl / Cmd + Enter`。

两种编辑方式都自动保存在当前浏览器的 `localStorage`（key：`qiancao_vision_text_v1`），
刷新后还在；点 **「恢复默认文字」** 可以清空修改，回到 `js/site.js` 里的原文。
图片洞洞板的「恢复默认」只管图片，不会动文字。

> 和图片洞洞板一样，文字编辑只影响当前浏览器，不会自动同步给其他访客。
> 如果希望把改好的文字固定成所有人都能看到的版本，把定稿告诉我，或直接改 `js/site.js`
> 后重新发布即可。

## flomo 已连接（当前公开标签 #札记本）

网站首页的「最近的手记」和 `notes.html` 现在读的是真实 flomo 数据，不再是示例。
2026-12-18 通过 DSH 的 flomo MCP 同步了 `#札记本` 标签下的 3 条笔记，其中 1 条带图，
图片已存到 `assets/flomo/`。标签下目前这 3 条都是 2025-06-18 的；要更新，给新笔记打上
`#札记本` 后让 AI 再同步一次即可。

- **公开范围**：`js/site.js` 的 `flomo.baseTag` 现在是 `札记本`；只有这个标签下的
  笔记会出现在网站，其他 flomo 内容不会上传；
- **网站是纯静态的**：不会自己实时连 flomo。新增/修改笔记后，跟 AI 说「同步一下 flomo」，
  AI 会通过 MCP 重新拉取并更新 `js/flomo.js`，再推送上线；
- **换公开标签**：告诉 AI 要换成哪个标签（或给想公开的笔记打上 `#札记本`），改
  `js/site.js` 的 `flomo.baseTag` 后再同步；
- **配图**：同步时会把笔记图片下载到 `assets/flomo/`，避免 flomo 的临时签名 URL 过期；
  手记卡片显示缩略图，点图可以看原图；
- **备用方案**：`tools/flomo_import.py` 仍支持官方 HTML 导出（`--tag` 默认已改为
  `札记本`）；不能用 MCP 时可以用，图片会复制到 `assets/flomo/`，没匹配到内容时会
  中止，不会清空已有手记。

> 官方 API 仍只支持写入，不能直接从浏览器读；现在的「串联」是 AI 通过插件读取后
> 写入网站静态数据的一层同步。MCP 需要 flomo MAX 和令牌，目前已经配置好。
> 官方帮助：[存储与导出](https://help.flomoapp.com/basic/storage.html) ·
> [API & URL Scheme（只有写入）](https://help.flomoapp.com/advance/api.html)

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
- **Framer Gallery 风格借鉴**：参考 Akshat Portfolio 的可玩贴纸、Cactus District 的花朵/团块和奶油绿粉配色、Taliahhh 的剪贴本质感、Lauri Math School 的粉彩卡片和手绘线、Healing Hearts 的粉彩 + 定制插画、Josh Birch 的“角色当主角”，在原有骨架上加了：
  - 首屏贴纸可以拖动、点一下会弹；花朵贴纸同样可以玩；
  - 愿景板旁多了一个小茜引导气泡，点一下会换一句话；
  - 愿景标题和四组卡片标题加了手绘波浪线，卡片后面加了粉彩团块，首屏加了手绘小花；
  - 新资产是 `assets/flower-sticker.svg`，其他仍是原来的镭射、粉彩和春叶体系；
- **洞洞板**：合并后的愿景板有一块带孔点底纹的图片板，照片用纸胶带贴在板上；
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
- 你的小红书 / 微信 / 邮箱等联系方式
- flomo 公开标签目前是 `#札记本`；以后若想改公开范围告诉我
- 是否要把 flomo 同步做成定时任务（目前是每次让 AI 手动同步）
- 如果以后想让头部、头发、身体像 Live2D 一样分层摆动，是否有分层原图（PSD / 分层文件）
- 洞洞板现在是本机浏览器保存；是否要接线上存储，让所有访客看到你上传/排好的图片
- 参考文件里的默认图片是否已有授权，或者要换成自己的照片

## 参考与致谢

- IP 形象参考图：由本人提供并已获授权
- 洞洞板默认图片：来自本人提供的参考文件《愿景板 · 蓝图》的 01 / 02 图片
- Framer Gallery 风格参考：[Akshat Portfolio](https://www.framer.com/community/gallery/akshat-portfolio/)、[Cactus District](https://www.framer.com/community/gallery/cactus-district/)、[Taliahhh](https://www.framer.com/community/gallery/taliahhh/)、[Lauri Math School](https://www.framer.com/community/gallery/lauri-math-school/)、[Josh Birch Design](https://www.framer.com/community/gallery/josh-birch-design/)、[Healing Hearts](https://www.framer.com/community/gallery/healing-hearts/)
- 方法参考：[👧🏻做个人网站用到的skills和tips！](https://xhslink.com/o/6W6DsvhzsOk)
- 风格与方法参考：[0代码基础也能做风格化网站？第二弹🙊](https://xhslink.com/o/84dVXhVBC0H)
- 字体：ZCOOL KuaiLe、Fredoka（SIL OFL，通过 jsDelivr / Fontsource 加载）
- 工作预览图来自自己的 [经营工作台](https://789561223355.github.io/ops-desk/)
