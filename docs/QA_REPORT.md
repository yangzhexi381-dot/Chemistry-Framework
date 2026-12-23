# v0.10.0 · Continuity I

Base 70d71ee. Local mirror: 82/82 Node tests, JS syntax and diff checks. Added independent heat capacity and site density checks. Chromium tested the 390 px chapter journey, WebGL and CPU fallback, and legacy atlas interactions. The new browser regression in tests/universe-browser.cjs checks navigation history, system arrows, embedded guidance, the dimer heat capacity and readout retention across modes. See PR checks for the full checkout. Mobile viewport simulation does not certify physical devices.

# v0.9.0 · Reconstitution I

基线 8ae15cf。局部工作副本的 Node 测试通过 80/80，src 与 src/models 下的 .js 通过 node --check。完整站点回归另见 PR 的 Actions 记录。

- Chromium 引导路径通过 390、768、844、1280 CSS px，修复数据加载前可点击章节但未响应的问题。
- 起源测试覆盖 390、768、1280 CSS px。切换模式、打开与关闭档案、修改语言、越界输入恢复、原有限链工作台均通过。双位点解析对照见 RECONSTITUTION.md。
- 原图谱通过 WebGL 与禁用 WebGL 回退检查。视口模拟未覆盖真机 GPU、长时发热或全部手势。

# Unreleased · H₂⁺ 核间距走廊

基线 `33e7e14973059fdf13aee64ac7cfce5360391007`。复用固定核 1s LCAO 体系和 CFSpace 透视渲染器；不变更课程、文献数据或模型公式。

- Node 103/103；包含位置与 R 双向对应、势阱、相位奇偶、节点以及 |ψ|² 一致性。脚本语法和差异检查通过。
- 新增 Chromium 走廊验收：键盘移动实际改变相机和 R；势阱站、近端、相位切换、中点密度零、能量图缩放、退出返回原工作台；禁用 WebGL 后保留透视交互和触控；覆盖 390、768、1280 CSS px 与横屏。
- 固定核模型、阈值点图和手机模拟均不是实验或真实设备表现的验证。

# v0.8.0 · 三维空间与有限链

PR 首轮 CI 在 details 的异步 toggle 完成前读取矩阵。回归用例已改为等待第二行可见，再断言双中心矩阵恰有两个 −1 耦合项。
基线 a7ca257e42e2a320afa79dd101bf8d54eff49276。新增独立模型、三维几何、渲染与操作层。未改原科学求解器、知识库、课程、文献存储或备份。

- Node 101/101。逐尺寸本征残差、独立小矩阵及热力学基准见 tests/coupled-chain.test.cjs。脚本语法和差异检查通过。
- Chromium 的 space-browser 验证 WebGL 后端、五个对象的相机定位、方向、触屏捏合、平移、复位、1 至 32 位点预设、矩阵非零项、反键态中点节点和气相相机独立性。
- universe-browser 禁用 WebGL，1280×860、390×844、844×390 通过。覆盖 3D 软件回退、状态传递、低画质采样数、二维截面对照、旧入口与历史。harness 390 / 768 / 1280 通过。
- curriculum-browser、molecular-symmetry-browser、literature-browser 通过。移动端为 Chromium 触屏仿真，未测真实设备、移动 GPU 和低端帧率。未验证真实材料性质。部署以对应 SHA 的 Pages 记录和线上复测为准。

# v0.7.0 · Chemical Universe

低速网络复测发现嵌入式实验室在脚本就绪前出现了可点击的播放按钮。补丁在收到实验室就绪信号后显示视口，增加加载阶段隐藏检查与操作列表断言。
基线 938ea6a559f5338db42f834a74d1ab1d88d3f3f1。开发前正式站 index.html 与 checkout 的 SHA-256 相同，版本 0.6.0。FE 正式入口链接指向 CF 根路径。

- Node 98/98。检查 src、科学模型、实验室、Literature 与新增测试语法。知识库 67 节点、54 条关系，课程和求解器原文件无改动。
- 本地 Chromium 运行 curriculum-browser、molecular-symmetry-browser、literature-browser、universe-browser 通过。覆盖旧路由、群操作与触屏捏合、PDF 与本地数据备份恢复、离线重载。浏览器 harness 总览宽度 390 / 768 / 1280 CSS px 通过。
- 新用例禁用 WebGL，1280×860、390×844、844×390 检查五尺度入口、旧工作台、教材与节点往返、低画质、H₂⁺ 读数与无效输入恢复、气相分压与暂停回放、刷新、溢出、资源响应和页面异常。修复测试揭示的概念路由前缀遗漏后复测通过。
- 限制：手机为触屏仿真，未测试实体设备。未逐像素校准密度场，未对科学模型进行新实验验证。外部翻译服务及 FE 内部渲染未纳入本地自动测试。线上结论以该提交对应的 Pages 与 Browser acceptance 工作流为准。

# 群论选律与三维实验

基线 `54157aa`（PR #40）。97 项 Node 测试、脚本语法及差异检查通过。

本地 Chromium 的课程与实验室套件均通过。验证群论选律可打开水分子的 C₂(z) 与 σ(xz)，前者交换两颗 H，后者使两颗 H 留在原位。两个入口均预选原子位置置换基。验收还覆盖实验室的返回链接、浏览器返回后继续检查电偶极跃迁，以及课程与实验室原有交互。

响应式检查页在 390、768、1280 px 均无整页横向溢出。视口测试为 Chromium 仿真。

# 分子对称性实验室 v1.0

基线 `c70b948`。95 项 Node 测试通过，包括下列模型验证，以及 CF 原有计算回归。新增实验室 Chromium 套件复核教材深链、暂停与拖动、视角与坐标独立、C₄⁴、C₅、表示约化、课堂全屏及触屏捏合。原课程与 Literature 套件通过。移动端使用 Chromium 仿真。

具体科学边界、数量核对和独立参照见[模型验收](models/MOLECULAR_SYMMETRY.md)。

# v0.6.0 工作台验收（2026-12-07）

基线 `9fd0d2a`（PR #37）。89 项基线测试通过。新版 91 项 Node 测试及脚本语法、Git 差异检查通过。

| 检查 | 实际结果 |
| --- | --- |
| 工作台 | 全局查询检索知识、课程、模型，匹配结果进入原目标。空结果及关闭、最近学习刷新恢复、旧课程及模型地址通过 |
| 图谱 | 67 节点、54 条关系、缩放分级、单指平移、双指缩放、焦点及返回通过 |
| 视口 | HTTP 检查页的 390、768、1280 px 无横向溢出。Chromium 采集桌面和触屏竖横屏运行画面，未作手机实机测量 |
| 课程与模型 | 结构化学 1–6 章、哈密顿算符路线、模型与正文往返、无效输入、计算与恢复通过 |
| 文献 | 合成双栏 PDF 导入、批注、知识往返、离线恢复、备份及恢复通过。翻译授权、限流与恢复使用模拟服务 |
| 科学边界 | 本版只改入口和索引。既有科学公式、假设和审核状态沿用 |

科学模型专项数值回归：

- H₂⁺ 的解析积分与独立空间求积、最小基组参考点、本征方程及解离边界通过。
- N₂O₄ 的解析平衡根、守恒、RK4 步长收敛、非物理解的拒绝通过。
- 丹尼尔电池的 298.15 K 参考条件下，Q = 1、10、0.1 分别为 1.1000、1.0704、1.1296 V。此处沿用固定 E° 的教学近似。铅酸电池按原有教学定性状态及计量进度进行回归。
- 结构模型的势阱归一化与边界、双能级残差和 Hückel 本征矢正交等既有检查通过。测试结果描述软件及数值行为，科学同行评审另行记录。

# 知识讲解目录（2026-12-05）

基线为 `133d598`。86 项 Node 测试通过，覆盖 67 个知识节点各归一个主题、六领域顺序、56 节教材条目以及目录、概念和模型链接。电化学第 8–10 章共 19 节，逐一比对迁移前后的摘要和公式，来源范围为站内既有教学提要。

Chromium 全套回归通过，覆盖从统计热力学目录展开概念、从电化学目录进入可逆电池热力学及丹尼尔电池、结构化学移动端慢加载、小节返回、搜索和重试。响应式检查页在 390、768、1280 px 逐个展开六领域并打开丹尼尔电池，无横向溢出。脚本语法及 Git 差异检查通过。浏览器验收使用模拟视口。

# 结构化学导航（2026-12-05）

基线为 `e948a95`。在 390 px Chromium 触屏仿真中延迟教材索引，复现了旧版点击小节后阅读区未进入视口、加载中的小节被提前提示为不存在。

85 项 Node 测试、脚本语法和差异检查通过。完整 Chromium 回归覆盖从「结构与成键」打开课程、慢加载期间的阅读区和准确提示、正文加载后的标题定位与焦点、章节与模型返回、失败后重试以及丹尼尔电池。响应式检查页的 390、768、1280 px 三种视口均验证课程与模型往返，并通过横向溢出检查。未在用户手机设备上复测。

# 丹尼尔电池（2026-12-05）

基线为 `d961826`。85 项 Node 测试通过，含标准电动势、反应商互为倒数、温度和活度边界。脚本语法和 Git 差异检查通过。

Chromium 通过从知识网络进入模型、计算 1.0704 V、拒绝无效活度、恢复默认参数、返回知识节点和直接打开模型链接的浏览器回归。`tests/browser-harness.html` 的 390、768、1280 px 视口均无横向溢出，铅酸电池状态切换通过。浏览器验收使用 Chromium，未覆盖手机真机。

# CF Literature 逐页翻译（2026-12-05）

基线为 `61fd199`。Chromium 移动模拟使用带 XMP 的双栏合成 PDF，验证导入、单次授权、拒绝和再次取消、授权后自动翻页、限流重试、空白页、会话缓存、选区发送和窄屏布局。浏览器翻译服务模拟用于覆盖失败分支和检查出站文本。另用合成文本访问真实 MyMemory 服务验证中文响应。

# CF Literature Phase 1（2026-12-02）

基线为 `61575a45e2eac096f5b7ddcbf6c40ae2494b8ef1`（v0.5.0-dev）。基线 Node 测试 76/76，开发分支 80/80。应用脚本与新增模块语法检查通过，Git 差异检查通过。

| 检查 | 实际结果 |
| --- | --- |
| 既有 Chromium 回归 | 理论路由、67 个知识节点与 54 条关系、移动端图谱平移缩放、原问题分析及题录检索状态通过 |
| 原站 HTTP 兼容性检查页 | 390、768、1280 px 无横向溢出。N₂O₄ 正常计算、无效温度提示、恢复参数、轨道态选择与页面导航通过 |
| PDF 工作台 Chromium 回归 | 合成双栏 PDF 经文件选择与拖放导入，重复文件去重、多文献切换、内嵌目录、跨页搜索、无文本页提示、选区高亮、旋转后标记保留、图表框选及局部预览通过 |
| 本地题录与知识回链 | 元数据编辑、文件夹与标签、收藏、笔记导出、已确认概念链接、CF 知识节点返回原页通过 |
| 持久化与离线 | 缓存就绪后，以 Chromium 离线模式重新加载，恢复第 2 页、该页滚动位置和笔记。完整备份下载、删除后恢复以及批注恢复通过 |
| 数据发送与布局 | 自动化监听期间观察到 0 个跨源请求、0 个非 GET 请求和 0 个未捕获页面异常。390、768、1280 px 工作台无横向溢出 |

本轮使用本机 HTTP 和 Headless Chromium 158.0.8127.0。PDF 和图表均为合成测试件。Safari/Edge 真机、加密 PDF、OCR、大规模文件和复杂出版社 PDF 的复制顺序仍待扩展验收。主站的在线题录检索与 Literature 的本地 PDF 路径分别测试。

# 验证我的直觉与文献检索（2026-11-18）

基线为 `6ecdcc8913688929c576bfa54925ac4b32f945aa`。用截图中的光化学问题覆盖从铅酸示例切换到独立输入的回归。原问题、体系条件、术语和可检验句子分别来自本次输入。匹配结果和概念链接指向同一份知识图谱的 67 个节点与 54 条关系之一。关系断言覆盖有效端点、11 条跨域关系和原有图谱的布局约束。

Node 测试 76 项通过。覆盖中文别名、带电化学式边界、多个主题、无明确节点、最初输入保留、Crossref 服务异常与空结果。真实 Crossref 接口返回 HTTP 200 和允许跨源读取的响应头。浏览器回归覆盖 390、768、1280 px、保存与恢复、可编辑查询、成功返回、失败及空结果、从题目跳到概念。当前本地环境禁止 Chromium 创建启动所需的套接字，浏览器回归由 GitHub Actions 执行。

外部检索在点击时发送检索词，检索结果为题录，由用户核对论文内容后判断证据。原问题拆解采用可审查的关键词和句式规则。已录入的光化学概念注明 IUPAC、DeVoe 及光驱动热力学研究来源。

# 还原旧版首页关系图与原生手机手势（2026-11-18）

基线主分支：963f387d234a4d27d89c5d88360c9f2bb3b6b910。用户提供 iPhone 截图并要求首页恢复旧版自由散点图，手指可直接平移及放大。此次将此前按六矩形切割的静态几何布局恢复为“全局黄金角螺旋”，但扩大节点物理间距，使用预计算文本包围盒和候选位置避让，保留节点原始名称和 tooltip。浅灰点阵背景及绿/紫双色节点贴近旧版；关系线不再只在总览中隐藏局部关系。保留 64 个节点、49 条真实关系，原数据和数值模型未修改。

交互实现 Pointer Events：单指拖动、双指捏合缩放及触点中心锚定，默认生效而不需要模式开关；鼠标拖动、Ctrl+滚轮及按钮依然可用。依然保留六个知识领域的定位入口和辅助索引。正式验收以本轮 Actions、Pages 与线上 Chromium 的真实运行结果为准；Chromium 手机模拟不等于 iOS Safari 真机测试。

# 结构化学模型边界修复（2026-11-18）

基线 main 为 `1c428bce92d26c3da3baa2e799991d981c84a6b6`。本地 Node v24.22.1 通过 15 个测试文件，展开为 68 个用例全部通过。数值回归检验近解离的 Morse 转折点及近简并、极小非零耦合的双态本征残差；浏览器脚本检验 Morse 深度改为 3 时绘出 v=5 而不绘出 v=6，恢复到 7 时 v=6 重现。

本地执行环境限制 HTTP 监听与 Chromium 启动。PR 浏览器验收及合并后的线上验收以 GitHub Actions 对应提交的运行记录为准。第 12 章、结构化学教材逐节覆盖及真机验收仍待补。

# 六大知识领域图谱排版与缩放修正（2026-11-18）

根据手机端实际反馈，前一版图谱仍有放大后名称重叠问题。本轮只重构绘图结构和样式：每个领域从 440 坐标单位扩展至 704 宽，采用核心节点/关联拓展的三列五行层次，共享一张 2440×1760 的 SVG；64 个节点和 49 条科学关系以及原有数学模型未修改。显示采取三个层级：总览（全部节点圆点可见、隐藏拥挤名称、保留跨领域线）、领域（核心名称出现）、深入放大（全部名称展开且按宽度分行）；不再用省略号截断名称。初始手机相机显示全图，领域按钮在同一 SVG 内放大定位。多前提关系汇合和现有出处链接保留，关系线在不同缩放层级控制视觉密度。

科学纯几何测试核对全部文字完整性与标签占位框不重合；Chromium 验收还将通过 SVG `getBBox()` 检查实际缩放后的标签重叠，测试 390/768/1280 宽度的横向溢出以及原理论和模型深链接。最终测试结果以对应 GitHub Actions 为准；不声称已在真实移动设备上检验。

# 六领域关系图的层次、可读性与移动端操作修复（2026-11-18）

用户提供的手机截图对应旧版螺旋式关系图，节点文字严重相互遮挡；同时，PR #17 的六领域统一网络虽然保留全部 64 节点与 49 条真实关系，但默认缩放到窄屏之后也难以阅读。本次修改保持原有 `data/knowledge.json`、科学关系与已部署的其他模型不变；图形使用稳定两层排布，主概念置上、次级节点在下，并按实际节点数居中布局。不再让十几个标签在环形轨道上重叠。

移动端首次打开图谱时自动聚焦“物质与组成”，全景通过“完整网络”按钮恢复；其余领域的跳转均移动同一 SVG 相机，不重新筛选或分割节点。放大时展示次级节点标签，点击区域扩至更大的可点圆。默认触摸不捕获页面纵向滚动，开启“手指平移”后才可拖动。数据层当前含 10 个实际连通分量，其中 6 个节点没有编码关系，此信息在图内说明。仅显示已有真实联系，不虚构全学科依赖。

新的单元测试验证节点距离、关键知识层级、所有 49 条原关系的端点、图连通性及孤立节点；Chromium 接受测试新增 390px 移动设备模拟，涵盖首次局部聚焦、完整网络复位、触控模式与原有深链接。真实手机 Safari/Android 浏览器的视觉结果仍需实机观察。

# 单张节点关系网络与辅助索引融合（2026-11-18）

在 PR #16 的六组概念卡片上恢复主关系图。以 1460×1110 的稳定二维几何空间组织六个研究领域，六个领域同处一个 SVG，展示 `data/knowledge.json` 原有全部 64 个节点和 49 条关系。其中 8 条跨域关系显示为强调连线；多前提关系汇聚至公共节点，再由该节点指向结论，不伪造简单因果。领域按钮不是过滤器，而是对这张图进行相机定位；提供放大、缩小、复位和拖动。概念卡片下移到可展开的辅助索引，作为文字检索式补充。

保留节点 `#concept` 和理论/模型链接，原有数学公式、物种计量与关系描述无任何修改。纯图形几何放在 `src/network-graph.js`；`tests/network-graph.test.cjs` 验证每条边、全部节点及多前提汇合点，Chromium 线上回归验证 SVG 渲染、缩放、领域跳转、模型/理论深链接、390/768/1280 px 无页面横向溢出。响应式浏览器模拟不等于真实设备验收。

# 全部视角统一知识地图（2026-11-18）

根据用户截图，旧版“全部视角”将全部知识节点用旋转散点布局堆在同一 760×420 SVG 里，手机标签不可辨，随后新增的物质与动力学视角又分立成多个筛选界面。本次保留现有 `data/knowledge.json` 全部 64 个节点与 49 条关系、原科学公式与数值模型，重构纯布局和导航：页面以物质/结构/统计热力学/动力学/电化学/分析六个知识层次组织，节点默认可见前六个并可展开余下节点；8 条真实编码的跨领域关系作为可点击的桥梁，保留类型与条件；原完整关系列表改成折叠区。

原有 `#concept/*`、`#model.*`、`#learn/pc.11.*` 依然有效。新增 `src/unified-map.js` 提供纯逻辑分组与跨域关系分类；浏览器测试检验 64 节点、49 关系、6 组、8 桥、模型与课程深链接、不同视口不溢出。保留 `CFGraphViews` 旧纯选择函数作为内部兼容接口，不再在用户界面拆设“物质与组成”“反应与机理”独立过滤按钮。最终部署与 Chromium 验收按对应 SHA 工作流验证，真机 Safari/Android 尚未包括。

# 修复空白的“物质与组成”知识视角（2026-11-18）

原数据库虽有量子、动力学、电化学和模型节点，却没有 `chemical_entity` / `phenomenon` 节点，导致该视角始终筛出 0 个节点（用户真机截图）。新增 6 个元素节点及 9 个源自现有体系的具体化学物种，并记录元素计量、净电荷、来源、假设及限制；每个元素和物种都有有效关系，共 11 条。原有 49 个节点、38 条关系及现有模型计算代码不修改。视角筛选改为 `chemical_composition` 领域；兼容同一物种可能属于不同科学专题。新增 H₂⁺、N₂O₄、铅酸和 Hückel 体系的模型深链接。

新增 `tests/materials-view.test.cjs` 检查 15 节点、11 关系、全部节点连通、元素计量与铅酸总反应守恒；Chromium 测试模拟切换物质视角、读取化学式并点击 H₂⁺ / N₂O₄ 的模型入口，另核查移动端横向溢出。所有新增节点标记 `in_review`，部署后验收与实际手机测试区分。验收结果以 GitHub Actions 实际运行记录为准。

# “反应与机理”视角动力学图谱补全（2026-11-18）

修复此前筛选仅识别 `chemical_process` 与 `mechanism` 类型、忽略 `chemical_kinetics` 领域的缺陷。按现有节点和关系将第11章的10个知识节点、反应速率、热力学—动力学区分及铅酸电池放电案例展示在“反应与机理”；新增两条带假设、限制和来源的“定义衔接”“应用示例”关系，从而避免单独展示孤立电池节点。视角共有13个节点与14条满足全部前提节点可见的关系。

`src/graph-views.js` 将纯图谱筛选与完整前提的关系选择从 UI 分离；反应视角使用分行布局，避免手机上十多个知识点堆成一团。没有改变原有动力学教材数据、结构模型计算与知识定义。新增数据单元测试及 Chromium 交互回归。最终部署与浏览器验收以 Actions 运行记录为准。

## 结构化学七组模型融合（2026-11-18）

根据用户提供的结构化学互动 HTML，将七个原有实验拆解并融入四模块体系：独立数值内核 + 局部 DOM/Canvas 渲染 + 带前提的知识节点和跨模块链接，避免复制原 HTML 的独立导航和全局样式。数学公式与适用条件见 [结构化学整合记录](STRUCTURE_CHEMISTRY_INTEGRATION.md)。科学节点仍为 `in_review`；部署与浏览器验收结果以本次 GitHub Actions 为准。

# 页面布局合并与验收（2026-11-18）

本次仅做 HTML 页面结构、导航路由与 CSS 改动：五个顶层导航合并为四个，电化学电池体系成为工作台页面内的子模块，旧 `#electrochem` 仍可定位；原电化学 8—10 节静态理论块原样移动到“理论工具”的统一理论板块，与已有第11章动力学深入理论共置。计算模块、数据 JSON、公式与解释文本均未修改。

同步更新静态 DOM 结构测试与 Chromium 浏览器验收，覆盖四按钮、两个集成模块、三个电化学章节面板、动态动力学、旧链接、电池状态切换、不同视口。实际测试/部署结果以本次 GitHub Actions 对应 SHA 为准。真实 Android/iOS 硬件验收仍未开展。

**Chromium 交互回归修复：**原电化学节点的 `equations` / `assumptions` / `limitations` 字段为字符串，而较新的知识节点使用数组。首次跨模块点击暴露了 `.join` / `.map` 类型不兼容；本轮在图谱显示层统一解析两种已有格式，保留原始来源数据，并由跨模块浏览器测试实际验证。不得将静态数据检查视为视觉验收。

# 统一知识网络跨模块整合（2026-11-18）

以 `5c524e5a4dda119afb57d2468acab5982c64b5ba` 为基线，`data/knowledge.json` 新增 `module_paths` 作为五个模块共享知识关系，概念以 `#concept/<id>` 统一跳转；问题判断与模型提供直接关系图链接，旧 `#learn/pc.11.x` 保留。可见界面移除独立教材类标签，来源、页码和审核状态仍保留。未修改科学计算模型，动力学数据仅修改总览摘要和领域显示名。

新增 `tests/module-knowledge.test.cjs`，检查路径与关系引用、来源及链接。Chromium 测试新增五模块交互和问题判断链接，最终结果以 GitHub Actions CI 与 Pages 发布后的线上工作流为准。真实 Android/iOS 硬件验收另行进行。

# 浏览器验收自动化（2026-11-18）

新增 `.github/workflows/browser-acceptance.yml`：PR 环境用临时 HTTP 服务运行 Chromium/Playwright；当 GitHub Pages 发布工作流成功结束时，以相应部署版本 SHA 检出源码，并对线上 Pages 地址进行相同的交互测试。检查包括第11章原有固定链接、理论工具页加载与旧路由、知识图谱至教材点击、搜索、自测、浏览器后退/前进、三种 CSS 宽度、模型路由和 503 恢复。测试脚本使用 Playwright 管理的 Chromium，不代表真实 Android 或 iOS 设备验收。实际通过记录以 GitHub Actions 本次运行结果为准；未运行时不得标为成功。

# 理论工具内嵌教材知识（2026-11-18）

本次仅调整信息架构：将原独立 `#learn` 页面嵌入 `#theory`，移除第06个顶层导航按钮。保留 `#learn/pc.11.x` 深链接和 `#learn` 旧入口，并让普通 `#theory` 导航首次打开时加载章节内容。第十一章的 JSON 数据、知识关系图、独立科学计算均未修改。

新增 `tests/theory-curriculum.test.cjs`，检查唯一页面入口、嵌套结构、旧链接路由和模型入口保留。`tests/curriculum-browser.cjs` 补充主选项卡、内嵌页和普通理论页访问的可选浏览器验收。实际 CI 与 GitHub Pages 部署应以本次 PR 工作流状态为准；未运行的手机端交互和响应式浏览器检查不可声称通过。

# 第十一章知识关系图扩展（2026-11-18）

本次以主分支 `898d4eb8b21bd5c66dca8df7472c34223d69ff69` 为基线，新增十个教材关联图谱节点及十四条带前提的关系，新增章节专属视角和节点到教材的固定链接。关联式的类型区分教学依赖、受限推导、经验关系和机理约束，避免混同。图谱节点摘要基于已发布的 `pc-11.json`；相关来源与页码留在节点数据中。

新增 `tests/kinetics-graph.test.cjs`，检查 11.1—11.10 完整覆盖、教材引用、公式镜像一致性、关系端点、唯一标识及链接安全。原有模型无改动。

实际 GitHub CI 检查及 Pages 部署需以本次 PR 的工作流结果为准；本次未完成真实设备/浏览器交互验收，不能将 Node 测试作为视觉和科学内容的全面验证。已有知识节点仍处于相应的审核状态。

# 动力学教材扩展（第十一章）

仅集成第11章，复核、程序检查与浏览器测试范围见 [教材整合记录](TEXTBOOK_INTEGRATION.md)。第12章尚未发布；此前计算模型的旧测试记录不作为新增教材知识的验收依据。

# v0.4.0 audit and v0.5.0-dev acceptance report

Date: 2026-11-17 (Asia/Shanghai). Baseline main: `cb46800c2c77caa4bd2715a8789bf6bb54d15ec0`. Local baseline audit fix commit: `95672c0`; published GitHub fix commit: `fbd52dde997724d7bad8047aec0c9f47ab97318e` (identical tree). Final PR head is recorded by Git and the PR, rather than embedding a self-referential SHA in this document.

## Actual baseline

Cloned the existing public repository and inspected main plus its two existing feature/fix branches and recent commits. Main is the merge of PR #2 (v0.4.0), with separate JSON, DOM-independent model scripts, UI scripts and zero-dependency Node tests. No package manager/build framework was introduced.

GitHub Actions for main `cb46800`: tests run 44114683495 **success**; Pages build/deployment run 44114682963 **success**. Hosted page visibly displayed v0.4.0 and loaded its gas model. These statuses establish deployment success, not scientific validation.

Baseline local `node --test tests/*.test.cjs`: **17 passed, 0 failed**. All original source syntax checks passed. N₂O₄ κ was already clearly labelled user-assigned with consistent units; 1 mmol L⁻¹ s⁻¹ equals 1 mol m⁻³ s⁻¹. No recurrence of the old undefined `last.dg` direction bug was observed.

## Corrections and implementation

- N₂O₄: separately stable equilibrium expressions; explicit floating-point support boundaries; rejection of derived pressure/rate overflow; stale UI results cleared after failure. Added regression tests for extreme scales, physical sample bounds and Helmholtz dissipation. An independent reviewer reproduced the original small-K cancellation and large-K overflow. The model remains phenomenological and is not experimentally calibrated.
- H₂⁺: analytical frozen-1s integrals, symmetry-based generalized eigensolve, nuclear repulsion, normalized approximate density, energy and density UI, knowledge node/relationship and model specification. Independent spatial quadrature, residual, normalization and limiting-case tests passed. The approximately 2.493 bohr minimum is explicitly a finite-basis prediction.
- Electrochemistry: reversible Nernst/Gibbs API and extension contract only; no full cell kinetics, SOC or new electrochemical UI.
- Maintenance: repository AGENTS.md, provenance, version display and documentation updated. Existing knowledge nodes largely remain draft with incomplete sources; this work does not certify the whole dataset.

## Automated checks actually executed

Environment: Node v24.22.1 locally; existing GitHub workflow uses Node 22.

```sh
node --test tests/*.test.cjs
for f in src/*.js src/models/*.js; do node --check "$f"; done
git diff --check
```

Final local result: **29 tests passed, 0 failed, 0 skipped**; source syntax and whitespace checks passed. Tests cover software validity, independently calculated mathematics, scientific consistency and existing normalized-model regressions. Browser checks below are separate from this count.

## Browser interactions actually checked

Used Chromium via the browser/computer interface and a temporary local preview. Browser DevTools is disabled by environment policy; no attempt was made to bypass it. A committed `tests/browser-harness.html` provides genuine iframe CSS viewport sizing for reproducible checks without changing browser policy.

| Check | Observed result |
|---|---|
| Existing hosted v0.4.0 | Knowledge loaded (31 nodes/13 relations); model tab displayed gas outputs |
| Development initial H₂⁺ at R=2 | S=.586453, εg=−1.053771, repulsion=.500000, Eg=−.553771, Eu=−.160854 |
| Bonding/antibonding selection | State label and density curve updated |
| R=0 | Visible error; energy values cleared |
| H₂⁺ reset | R=2 and calculated values restored |
| R=20 | Energies/density calculated; energy-plot range notice displayed |
| Gas V=0 | Visible error; previous pressure cleared to “—” |
| Gas reset | Default calculated output restored |
| Knowledge | 32 nodes/14 relations; H₂⁺ found under structure/bonding and its detail/assumptions opened by clicking its SVG circle |
| Other pages | Theory and electrochemistry pages became visible; intuition rule returned the thermodynamics/kinetics distinction |
| Console | No project-origin errors observed; browser-extension metadata errors were present and are not project errors |

| Iframe outer width | Content client/scroll width | Result |
|---:|---:|---|
| 390 px | 375 / 375 px | No page-level horizontal overflow; form controls and SVGs stayed inside the viewport |
| 768 px | 753 / 753 px | No page-level horizontal overflow; model card/chart visually inspected |
| 1280 px | 1265 / 1265 px | No page-level horizontal overflow; model card/chart visually inspected |

The 15 px difference is the vertical scrollbar. These are CSS viewport checks, not real phone/tablet hardware or Safari emulation. Small-viewport SVG text was enlarged after visual inspection. Browser acceptance is not yet automated in GitHub Actions.

## Remaining work and limits

1. Actual Android/iOS/Safari acceptance and broader accessibility checks remain open.
2. Existing knowledge metadata/provenance needs systematic expert review; no full schema migration was done. Existing browser storage recovery behavior is not comprehensively tested.
3. H₂⁺ lacks basis exponent optimization, extended basis, accurate united-atom physics, nuclear vibration and precision reference comparison; the current independent verification is within its stated approximation.
4. N₂O₄ lacks sourced K(T), kinetic calibration and nonideal gas physics. Extent reconstruction can still lose relative precision for extremely minor species; unsupported arithmetic fails explicitly.
5. Electrochemical dynamics and a quantitative electrochemical UI are intentionally deferred.
6. The production website remains on main/v0.4.0 until the maintainer authorizes merging and publication. No license was selected on the user's behalf.

## Models and tools actually used

Codex primary agent plus one separate scientific-review agent (inherited model configuration). The runtime did not return a verifiable exact underlying model ID; no claim is made that Luna, Sol or another specific model was selected. The reviewer derived equations, independently computed quadrature references, implemented the H₂⁺ tests and reviewed final science.

Tools: GitHub connector (repository/branch/commit/Actions reads and PR creation), Git CLI, Python standard library for file edits/JSON, Node native test runner and VM, public web search/open for primary lecture notes, browser/computer interface for interaction/viewport checks, and temporary local preview. No paid service, AI API, secret or private research data was added.

## 结构化学基础第 4–6 章（2026-12-05）

- 基线 main 为 `54d17a54d1881de6454698dd812b24770e2e39d4`。根据第 5 版目录核对 21 个一级小节，抽核章节正文和代表性公式。第 1–3 章仅选编六节作为前置概念。
- `node --test tests/*.test.cjs` 通过 82 项，覆盖页码偏移、内容结构、链接闭合、模型回归和来源标注。JavaScript 语法与 `git diff --check` 通过。
- Chromium 经 HTTP 验证教材直达、书目与章节选择、小节之间跨章跳转、图谱互链和对称性模型，原物化课程与图谱验收通过。`tests/browser-harness.html` 模拟的 390、768 和 1280 px 宽度无横向溢出。
- 独立算例复核八面体 d⁶ 的电子成对能差、四中心均匀 π 开链总能量及等性 sp³ 夹角。模型适用条件记录在各节。文本的逐页独立科学审核和真机检查仍待补充。

## 结构化学学习目录（2026-12-05）

- 基线 main 为 `6ba3a1ddcebb42b4c243bc8e0b069e16e3b74b19`。结构化学从 CF 首页进入原生目录，课程、条件和模型计算复用现有数据。
- 83 项 Node 测试和 JavaScript 语法检查通过。新增回归检查从目录可达全部六章、已有七个结构模型，以及每个教材链接的真实小节 ID。
- Chromium 完成首页到目录、势阱模型和教材来回导航，原有条目、图谱和物理化学课程的浏览器回归通过。响应式 harness 在 390、768 和 1280 px 无横向溢出。
- 主分支 push 使用检出的提交执行浏览器验收，Pages 工作流成功后再检查线上地址。

## 三维渲染与 UHD

- 基线 main 为 `ece3938781e7a337c16c97cf127830c432cb36a2`。五区全景、体系观察器、核间距走廊、原子轨道及分子对称性实验室使用共享 UHD 画布预算。绘制层整理受光、几何边缘和深度遮挡。
- 105 项 Node 测试、JavaScript 语法检查和 `git diff --check` 通过。Chromium 的空间、观察器、走廊、分子对称性、课程和 Literature 回归均通过。响应式 harness 在 390、768 和 1280 px 宽度通过，观察器另验 844 × 390 px 横屏。
- 浏览器验收测量各路由内 16:9 画布的 3840 × 2160 实际像素及 WebGL 绘图缓冲，检查水分子嵌入画质、FE 同源画质偏好、低画质切换和移动端 Canvas 回退。触摸、键盘移动、气相播放、轨道选态和原有模型读数通过。真机图形性能仍待测量。

## 空间材质与照明复验

- 基线 main 为 `eafa0a11fc2d99eecaa27c140f050bb006336b7e`。更新化学空间材质、背景照明、走廊透视和分子轮廓。
- 105 项 Node 测试、JavaScript 语法和 Git 差异检查通过。Chromium 的空间、观察器、走廊和分子对称性回归通过，覆盖 3840 × 2160 的 WebGL 绘图缓冲、Canvas 回退、触屏操作、原有模型读数和 390 px 手机布局。图形性能在实体设备上待测。

## Animation vs. Chemistry · Phase I

基线 fecf99b。通过 GitHub 按路径提取，非完整克隆。本地 Node 原有 41 项及新增 6 项通过。模型检查覆盖非有限输入、越界、恢复、抽样、时间相位、算符、群操作和填充。未把本地子集计作全库 CI。

Chromium 经 HTTP 使用 tests/browser-harness.html，390、768、1280 CSS px 均从全景进入、返回、切换科学模型、知识体系、图谱，内容宽度等于视口宽度。独立旅程另以 390×844、768×1024、1280×800、844×390 逐章操作。复核触控、键盘滑条、抽样、演化、对称通道、耦合归零与恢复、占据、切换英文、手记和重开。画面复核后修正稀疏直方图截断、角色遮挡和返回时制备态一致性。离线构建在 1280×720 加 ?quality=4k 得到 3840×2160 缓冲区。未测实体手机、Safari、持续 4K 帧率或外部用户理解效果。

## Animation vs. Chemistry · 00–11 发布候选

在 PR #48 已验证的 eacec61 上新增第 04–11 章。按路径提取的本地测试集共 70 项通过。覆盖自旋交叉、正则分布、临界核与润湿几何、详细平衡、质量守恒、聚合事件计量与分布、材料极限、六种仪器和跨章复测。测试基准及适用范围见 docs/models 下各模型说明。

本地 HTTP + Chromium 133。tests/odyssey-browser.py 在 390×844、768×1024、844×390 触屏模拟与 1280×800 鼠标模式通过，全程无页面异常或 HTTP 4xx/5xx。逐章检查地图、科学手记、控制、盲样推断、切换英文、复合膜留样和重置。额外检查独立进入 03 的通道初值及 06 的润湿极限。tests/continuity.test.cjs 通过实际控制回调和时间推进检查 04–11 的目标与样品保持。章节地图可跳转，不记录外部账号或持久化。未覆盖实体移动设备或 Safari。画面为分层投影，科学模型按注明的假设简化。
