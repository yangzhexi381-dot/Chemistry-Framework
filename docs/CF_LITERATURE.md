# CF Literature

## Phase 0 仓库审计

基线 main 为 `61575a45e2eac096f5b7ddcbf6c40ae2494b8ef1`（#24），README 与站点均标记 v0.5.0-dev。项目用原生 HTML/CSS/JavaScript，通过 GitHub Pages 从仓库根目录提供静态页面。原站入口 `index.html` 使用页面标签和 hash 路由。已有 `#concept/<id>`、`#learn/…`、`#model.…` 深链接。现有 `data/knowledge.json` 有 67 个节点和 54 条关系，课业目录和章节数据位于 `data/curriculum/`。新增功能复用稳定节点 ID。

`src/app.js` 负责知识图谱和详情，`src/curriculum.js` 维护理论导航，`src/models/` 提供独立教学计算，工作台的 DOM 控制器负责绘图与输入。直觉检验已有经用户操作发起的 Crossref 题录查询。基线 Node 测试通过 76/76，仓库也设有单独的 Chromium 验收工作流。

## Phase 1 实现

| 文件或模块 | 职责 |
| --- | --- |
| `literature/read.html`、`reader.css`、`reader.mjs` | 独立工作台，文件选择或拖放、多篇切换、内嵌目录、页码导航、缩放旋转、搜索、文本选择、图表框选、深浅主题与侧栏 |
| `literature/pdf.mjs`、`text-layer.css` | PDF.js canvas 与可选文本层，采用 PDF 页坐标保存批注边界 |
| `literature/store.mjs` | IndexedDB 分开保存文档记录与 PDF Blob。文件 SHA-256 去重。删除同时移除原件和关联记录 |
| `literature/core.mjs` | 搜索匹配、PDF 题录识别、BibTeX/RIS/Markdown 导出、知识别名匹配 |
| `literature/backlinks.mjs`、`src/app.js` | 从原文页进入节点，节点详情显示确认过的本地文献链接，可返回对应原页 |
| `literature/backup.mjs` | `.cflib` 备份包含 PDF 和文献记录。恢复校验每个 PDF 的 SHA-256，在同一个事务提交，已有同文件时保留当前记录 |
| `literature/sw.js`、`offline-assets.json` | 仅为文献目录部署 Service Worker，缓存静态工作台、知识数据与 PDF.js 资源 |
| `literature/vendor/pdfjs/` | PDF.js `5.7.284` npm 分发的 legacy 构建，以及字体、CMap、ICC、WASM 和原始许可证 |
| `tests/literature-core.test.cjs`、`tests/literature-browser.cjs` | 数据层回归和浏览器端验收，使用合成 PDF 测试件 |

元数据以嵌入 PDF 信息和 XMP 为主。缺失标题时显示文件名，首面 DOI 与版权年份按可识别文本提取。可人工修正识别结果。全文搜索按页提取，以 Unicode 兼容归一化辅助匹配，显示引用片段保留原始文字。页面渲染保留原论文版式，复制和搜索取决于原 PDF 的字符映射与阅读顺序。

PDF.js 从同站静态文件加载，使用本地 worker。CSP 将连接限制为本站与 MyMemory 翻译接口。无账户、API Key 或遥测代码。工作台可先在 HTTPS/localhost 缓存后断网打开，也可直接通过本机 HTTP 服务离线使用。主站知识节点页面由原站部署提供，工作台内的概念识别使用缓存的知识数据。文献按站点来源和浏览器配置隔离，清除站点数据会清除本地文献及离线资源。

## 逐页翻译

阅读区的 **翻译** 面板提供 **译本页**、**译选区**、**翻页自动译**。单次授权只适用于本次操作。自动翻译授权限于当前打开的论文，关闭面板、切换文献或重新打开页面后结束。应用按 UTF-8 字节大小切分文本，用 MyMemory 获取英译简体中文，并在当前标签页复用成功译出的文本段。扫描页需要先 OCR。机器译文以原 PDF 的文本层为输入，双栏段序、公式、数值与单位应对照原文核对。

完整 PDF、用户批注和笔记保存在本机。在线服务仅接收所授权范围的提取文本。服务免注册，匿名额度和单请求上限见 [MyMemory API](https://mymemory.translated.net/doc/usagelimits.php)。离线时可继续阅读 PDF，已译文本在当前标签页可再次查看。

## 交付边界

- Phase 1 以页码和页内滚动位置恢复阅读。图表框选与批注均保存在本地，原 PDF 字节保持完整。无文本页显示可能为扫描页，并明确 OCR 尚未配置。
- 版式与字符映射依赖 PDF 原件。未适配加密 PDF、表单交互、OCR、解析失败文件、移动 Safari 真机、超大文献库压力测试。目录使用原文件书签，无书签时仍可搜索及翻页。
- BibTeX、RIS、JSON 和 Markdown 已提供导出。批量题录导入、文献关联缺口收集、DOI 版本合并属于后续工作。现有知识匹配只链接当前知识库实际节点，术语覆盖会随知识库扩展。
- Phase 2 已交付选区和逐页翻译、原译对照及外发授权。专业术语库、用户校正、可插拔模型和个人知识卡片待补。
- Phase 3 待完成带可核对原文索引的 AI 精读、图表分析、证据链、跨文献比较与关系网络。Phase 4 待开发独立 CF Reader 浏览器扩展。
