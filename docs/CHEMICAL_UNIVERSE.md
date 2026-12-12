# Chemical Universe · v0.7.0

## 导航与生命周期

空路由与 #universe 打开观察总览。#universe/0 至 #universe/4 分别定位量子、分子、凝聚态、界面和宏观区域。示意图支持拖拽、滚轮、双指缩放、方向键与按钮。导航示意不表示实际距离或预测关系。L2 仅提供规划说明和已有的物相判定知识。

#system/water、#system/h2plus、#system/gas 共用观察器。src/universe.js 在 hashchange 捕获阶段将工作台卡片移回原位，让原路由继续定位。知识节点经 linkNode 反查注册表。会话内保留视角、输入和时间帧，重新加载按路由使用初值。离开后暂停，返回需主动播放。未写入 Literature、IndexedDB 或备份。独立实验室在新标签页打开。

## 注册协议 v1

data/systems.v1.json 为受版本控制的静态资源，禁止直接插入外部输入。S = (B, X, C, F, O) 仅描述软件字段。boundary 对应 B，state 对应 X，controls 和 constraints 对应 C，interaction 和 law 对应 F，observables 对应 O。id 是永久路由键，scales 为可重叠的导航区域索引，view 选择适配器。concepts、lessons 和 models 指向知识库、课程和 CFCurriculum 路由，source 指向 docs/models 下同名 Markdown 文件。status 描述实现和模型性质，verification 指向回归依据，limit 声明边界。

新增区域可先提供带状态说明的知识链接。新增体系要先注册有实际实现的视图、模型引用和测试。规划内容不得安装可操作按钮。当前仅支持可信仓库数据，未开放外部导入。

## 表示和验证

- 水分子按需挂载同源实验室，隐藏目录并保留操作、矩阵、置换。Canvas 2D 投影与分子坐标独立。完整目录仍由原实验室维护。
- H₂⁺ 读取原计算卡片的 densitychange 事件。每个像素调用原 density，绘制 z=0 截面。颜色按当前帧最大值开方归一化，跨帧定量比较请读轴向曲线。像素有限，极小核间距可能重叠。势能图只标记 1–10 a₀ 范围内的态。
- 气相舱读取 trajectory 事件，逐帧使用原始积分结果，不再积分或插值。组分符号数按摩尔分数四舍五入，80 个或低画质 40 个，痕量组分可能不可见。数值读数优先。物理时间见 t，播放速度与求解无关。
- 无需 WebGL。低画质降低截面分辨率、组成符号数量、播放帧率和分子视口像素比。原有工作台脚本仍随主页加载，新增分子视口和截面按需初始化。
