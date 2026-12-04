# CF Literature · Phase 1

## Phase 0 仓库审计

基线 main 为 `61575a45e2eac096f5b7ddcbf6c40ae2494b8ef1`（#24），README 与站点均标记 v0.5.0-dev。项目用原生 HTML/CSS/JavaScript，通过 GitHub Pages 从仓库根目录提供静态页面。原站入口 `index.html` 使用页面标签和 hash 路由。已有 `#concept/<id>`、`#learn/…`、`#model.…` 深链接。现有 `data/knowledge.json` 有 67 个节点和 54 条关系，课业目录和章节数据位于 `data/curriculum/`。新增功能复用稳定节点 ID。

`src/app.js` 负责知识图谱和详情，`src/curriculum.js` 维护理论导航，`src/models/` 提供独立教学计算，工作台的 DOM 控制器负责绘图与输入。直觉检验已有经用户操作发起的 Crossref 题录查询。基线 Node 测试通过 76/76，仓库也设有单独的 Chromium 验收工作流。

## Phase 1 实现

| 文件或模块 | 职责 |
| --- | --- |
| `literature/index.html`、`reader.css`、`reader.mjs` | 独立工作台，文件选择或拖放、多篇切换、内嵌目录、页码导航、缩放旋转、搜索、文本选择、图表框选、深浅主题与侧栏 |
| `literature/pdf.mjs`、`text-layer.css` | PDF.js canvas 与可选文本层，采用 PDF 页坐标保存批注边界 |
| `literature/store.mjs` | IndexedDB 分开保存文档记录与 PDF Blob。文件 SHA-256 去重。删除同时移除原件和关联记录 |
| `literature/core.mjs` | 搜索匹配、PDF 题录识别、BibTeX/RIS/Markdown 导出、知识别名匹配 |
| `literature/backlinks.mjs`、`src/app.js` | 从原文页进入节点，节点详情显示确认过的本地文献链接，可返回对应原页 |
| `literature/backup.mjs` | `.cflib` 备份包含 PDF 和文献记录。恢复校验每个 PDF 的 SHA-256，在同一个事务提交，已有同文件时保留当前记录 |
| `literature/sw.js`、`offline-assets.json` | 仅为文献目录部署 Service Worker，缓存静态工作台、知识数据与 PDF.js 资源 |
| `literature/vendor/pdfjs/` | PDF.js `5.7.284` npm 分发的 legacy 构建，以及字体、CMap、ICC、WASM 和原始许可证 |
| `tests/literature-core.test.cjs`、`tests/literature-browser.cjs` | 数据层回归和浏览器端验收，使用合成 PDF 测试件 |

元数据以嵌入 PDF 信息和 XMP 为主。缺失标题时显示文件名，首面 DOI 与版权年份按可识别文本提取。可人工修正识别结果。全文搜索按页提取，以 Unicode 兼容归一化辅助匹配，显示引用片段保留原始文字。页面渲染保留原论文版式，复制和搜索取决于原 PDF 的字符映射与阅读顺序。

PDF.js 从同站静态文件加载，使用本地 worker。文献工作台施加仅允许同源连接的 CSP。无账户、API Key、AI 发送接口或遥测代码。工作台可先在 HTTPS/localhost 缓存后断网打开，也可直接通过本机 HTTP 服务离线使用。主站知识节点页面由原站部署提供，工作台内的概念识别使用缓存的知识数据。文献按站点来源和浏览器配置隔离，清除站点数据会清除本地文献及离线资源。

## 交付边界

- Phase 1 以页码和页内滚动位置恢复阅读。图表框选与批注均保存在本地，原 PDF 字节保持完整。无文本页显示可能为扫描页，并明确 OCR 尚未配置。
- 版式与字符映射依赖 PDF 原件。未适配加密 PDF、表单交互、OCR、解析失败文件、移动 Safari 真机、超大文献库压力测试。目录使用原文件书签，无书签时仍可搜索及翻页。
- BibTeX、RIS、JSON 和 Markdown 已提供导出。批量题录导入、文献关联缺口收集、DOI 版本合并属于后续工作。现有知识匹配只链接当前知识库实际节点，术语覆盖会随知识库扩展。
- Phase 2 待完成专业术语库、选区/段落翻译、译文对照、用户校正、可插拔模型与显式外发授权、个人知识卡片。工作台目前没有配置翻译或 AI 服务。
- Phase 3 待完成带可核对原文索引的 AI 精读、图表分析、证据链、跨文献比较与关系网络。Phase 4 待开发独立 CF Reader 浏览器扩展。
