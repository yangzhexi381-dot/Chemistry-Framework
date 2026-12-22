# Chapters 08–09 · Polymer chains and crystal defects

The chapter functions are exposed as `CFAssemblyChapters[8]` and `CFAssemblyChapters[9]`. The numerical model is available in the browser as `CFAssembly` and in Node through `src/models/assembly.js`. Run the checks with `node --test tests/assembly.test.cjs` from the project root.

## 08 · Radical polymerization

The state tracks the repeat-unit count of each live radical chain. Initiation loads a one-unit radical. Propagation adds one repeat unit to one randomly selected radical. Chain transfer leaves one dead chain and replaces its radical with a fresh one-unit chain, assuming immediate reinitiation. Combination termination chooses two distinct radicals uniformly and produces one dead chain with their combined length.

For a population of $r$ radicals, the four propensities in inverse model seconds are

$$
 a_{\rm i}=J_{\rm i},\qquad
 a_{\rm p}=k'_{\rm p}r,\qquad
 a_{\rm tr}=k'_{\rm tr}r,\qquad
 a_{\rm t}=k'_{\rm t}\binom r2.
$$

The initiation flux refers to the whole simulated volume. The propagation and transfer coefficients refer to each radical and absorb constant reactant concentrations. The termination coefficient refers to each unordered pair in this fixed volume. The direct stochastic simulation uses an exponential waiting time with rate $\sum_i a_i$ and chooses events in proportion to their propensities. Model time runs seven times faster than stage time. Changing a rate restarts the sample.

The bars show dead-chain number fractions in six bins with lower bounds of 1, 5, 10, 20, 40, and 80 repeat units. The first two moments give $DP_n=\sum_i N_in_i/\sum_i N_i$, $DP_w=\sum_i N_in_i^2/\sum_i N_in_i$, and Đ $=DP_w/DP_n$ for equal repeat-unit masses. End-group masses are omitted. $N_i$ counts chains of $n_i$ repeat units. The simulation maintains the cumulative histogram and a short recent sample for the conformation view.

The ideal-chain view projects a three-dimensional freely jointed chain with $DP-1$ links of length $b$. Uniform independent link orientations give $\langle R_e^2\rangle=(DP-1)b^2$. The display fits each projection to its panel and renders at most 1000 links. The bridge view is a separate nine-chain random graph. The probe controls the independent bridge probability between each pair. Highlighting follows the largest connected component. Molecular crosslink chemistry, excluded volume, gel thresholds, monomer depletion, disproportionation, chain-length-dependent rate constants, and viscosity feedback are outside the models.

## 09 · Vacancies, substitutional solutes, and grain boundaries

Inputs are a vacancy site fraction $c_v\in[0,0.03]$, substitutional solute site fraction $c_s\in[0,0.08]$, and inverse grain size $1/d\in[0,1]\;\mu\mathrm m^{-1}$. The zero inverse size gives the infinite-grain limit. Write $g=(1/d)/(1\;\mu\mathrm m^{-1})$. The lattice illustrates the three categories. The visible boundary count is a schematic cue, and the highlighted site exchange is an illustration of vacancy-assisted diffusion.

At fixed temperature the normalized effective diffusivity has parallel-path contributions

$$
\frac{D_{\rm eff}}{D_0}
=(1-f)\frac{c_v/0.01}{1+20c_s}+800f,
\qquad f=\frac{\delta}{d},\qquad \delta=1~\mathrm{nm}.
$$

$D_0$ is the matrix diffusivity for 1% vacancies in the solute-free matrix. The bulk term takes the dilute vacancy concentration as proportional to the supply of migration sites and treats solute trapping through a reduced mobile fraction. The grain-boundary channel represents faster transport parallel to the boundaries. The coefficient 800 is illustrative.

At the same fixed temperature the normalized strength is

$$
\frac{\sigma}{\sigma_0}=1+0.40\sqrt{g}+0.22\sqrt{c_s/0.04}-4c_v.
$$

$\sigma_0$ is the clean coarse-grain reference strength. The second term gives Hall–Petch scaling with $d^{-1/2}$, the third uses a square-root solid-solution trend, and the last is a phenomenological vacancy penalty. The coefficients describe an illustrative material. This model omits changes in defect equilibria and migration barriers, texture, segregation, boundary blocking, percolation of transport pathways, and very fine-grain departures from Hall–Petch behavior.

The tests check pure initiation against Poisson statistics, account for repeat units and radicals, compare simulated chain conformations with their mean-square distance, and cover material reference states and reachable chapter goals.
