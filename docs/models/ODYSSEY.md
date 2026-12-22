# cf.odyssey.v1 · 从虚无到成键

状态为解析教学模型和独立电子近似，经数值回归，尚未经外部科学审阅。入口为全景的独立旅程。它串联多套边界，沿用 systems.v1 的字段语义，不把跨体系叙事注册成第五个物质体系。原工作台中的 structure.infinite_well、structure.two_state_coupling 与 #system/chain 可分别扩展波函数、双态和开链。

## 边界与状态

00–01 采用质量 m、长度 L 的一维无限深势阱。由两端零边界和归一化，ξ=x/L，uₙ=√2 sin(nπξ)，能量单位 E₁=π²ℏ²/(2mL²)。取 n=1,2，时间 τ=tE₁/ℏ。略去整体相位后 ψ=cosθ u₁+sinθ exp(−3iτ) u₂。连续场的前缘显示实部、虚部和每单位 ξ 的概率密度。纵深重复线仅给出空间感。第一章测量在 τ=0 进行，独立同分布抽样，不模拟单次投影后再测。Cauchy–Schwarz 给出拒绝抽样包络 4。40 个等宽箱按频率除以箱宽，最多保留最近 4096 次。频率柱和密度曲线共用自适应纵轴。

H/E₁=diag(1,4)，阱中心反射 P=diag(1,−1)，交换 X=σx。在制备时刻比较 Hv 与 v 及两种有序乘积。[H/E₁,X] 的非对角元为 −3、3，对归一化 v 的输出范数为 3。[H,P]=0。作用键重置时间后应用 P 或 X，忽略整体符号。H 的直接作用一般不保范，故只显示其向量，不将其当作时间传播。

## 约束与相互作用

02 取 C₂ᵥ 矩形操作在平面的作用，两个翻转按异或组合。标记不属于几何对象。与阱相连的是镜映奇偶性概念，未把阱真的变为分子。镜映后矩阵元获得 pA pV pB，故对镜映群求平均产生 Π=(1+pA pV pB)/2。仅检验 σyz，自由选择 B 和耦合扰动 V 的奇偶性，A 偶。允许不保证非零。

03 固定正交基、独立电子、零温。以 E* 为正能量单位，实对称矩阵对角元 ±Δ/2，非对角 −gΠ。Δ ∈ [−4,4]，g ∈ [0,2]。从特征多项式得 ε²=Δ²/4+g²Π²。当 Δ=3，g=2，Π=1，低态满足 4a=2b，双占据时 A 有 2/5 个电子。简并时显示一组任选正交基，电子数等权分配。金柱为位点占据，环是系数符号和大小的图示，不对应三维轨道等值面。强行令 g=0 或关闭通道不会消除非零 Δ。没有预测核间平衡距离或实际键稳定性。

## 实现和验收

计算调用 CFStructureModels.wellWave 和 twoState，新增接口位于 src/models/odyssey.js。控制器保存制备、操作、镜映和占据，动画按 dt 推进，慢帧限制单步，非实验时钟。Canvas 采用 CFSpatialResolution，连续慢帧后降至 CSS 分辨率。山谷、角色、光晕与过场是隐喻。独立手记列明公式边界。后续章节的模型参见 ENSEMBLE、ASSEMBLY、OBSERVER 文档。

数值基准由上述解析推导和 tests/odyssey.test.cjs 的独立积分、抽样累积概率、矩阵残差和极限检验给出。抽样基准 ∫₀¹ᐟ⁴ 2sin²(πξ)dξ=1/4−1/(2π)。

### Origin 0.9.0

The bond result exposes its real symmetric matrix in row-major order in units of E*. All modes read this result. In the projected two-site view, signed coefficients refer to the selected real basis and global sign convention. Glyphs do not represent a spatial electron density. See [the integration and validation record](../RECONSTITUTION.md).
