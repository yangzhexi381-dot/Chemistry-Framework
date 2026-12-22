# Chapters 04–07 model notes

The pure JavaScript functions in `src/models/ensemble.js` can run in Node or in the browser. The controls and projections are in `src/ensemble.js`. The artwork uses the equations below for energy levels, populations, curves, and displayed values.

## 04 · Competition in an ideal d⁶ ligand field

Δ is the selected geometry's splitting between orbital groups. P is the energy penalty per doubly occupied orbital, both in kJ/mol. The orbital energies have a zero barycenter, and each occupation represented below uses the maximum spin consistent with that particular occupation.

| Geometry | Orbital levels | Lower-spin state | High-spin state |
| --- | --- | --- | --- |
| Octahedral | Three at −2Δ/5, two at +3Δ/5 | t₂g⁶, S = 0, E = −2.4Δ + 3P, g = 1 | t₂g⁴e_g², S = 2, E = −0.4Δ + P, g = 15 |
| Tetrahedral | Two at −3Δ/5, three at +2Δ/5 | e⁴t₂², S = 1, E = −1.6Δ + 2P, g = 9 | e³t₂³, S = 2, E = −0.6Δ + P, g = 10 |

Here g combines the applicable selections of singly or doubly occupied degenerate orbitals with the spin multiplicity 2S + 1. For example, three choices of the doubly occupied t₂g orbital give 3 × 5 = 15 for octahedral high spin. The spin competition crosses at Δ = P for both geometries in this model. Geometry selection uses the same slider for the splitting of either geometry. Other terms, covalency, vibrational contributions, distortions, and spin–orbit coupling are omitted. In particular, an omitted occupation can have energy coinciding with the two displayed occupations at a model crossing.

## 05 · Canonical populations

This chapter inherits the two spin manifolds and their degeneracies from Chapter 04. For temperature T in K, E₀ = min(Eᵢ), and R = 0.008314462618 kJ/(mol·K),

```text
wᵢ = gᵢ exp[−(Eᵢ−E₀)/(RT)]
Z₀ = Σwᵢ
pᵢ = wᵢ/Z₀
U  = Σpᵢ Eᵢ
F  = E₀ − RT ln Z₀
S  = R ln Z₀ + (U−E₀)/T
```

The energy offset keeps the exponent nonpositive, including near the low-temperature limit. Equal energies yield probabilities proportional to degeneracy. An isolated ground manifold with degeneracy g retains R ln g in the model. The entropy plot uses R ln(g₁ + g₂) as its high-temperature limit. The target is 80% of the largest attainable minority population over the slider range, allowing the activity to work with any Chapter 04 settings. Temperature changes compare equilibrium distributions.

## 06 · Landscape and nucleation

The left projection uses a schematic molar free energy G(q,v) with dimensionless coordinates q and v, positive energy scale A, and bias b = −0.65A.

```text
G(q,v) = A[(q²−1)² + 0.7v²] + b(3q−q³)/4
∂G/∂q = (q²−1)(4Aq−3b/4)
```

At v = 0 the two minima lie at q = ±1 with values ±b/2. The lower-energy product basin is at +1 and the intervening saddle is at q = 3b/(16A). The plotted surface uses one fixed vertical scale so changes in A affect the visible terrain.

The right plot describes spherical, homogeneous nucleation. It uses γ in mJ/m², Δgᵥ in MJ/m³, and r in nm.

```text
ΔG(r) = 4πγr² − (4π/3)Δgᵥr³
r*    = 2γ/Δgᵥ
ΔG*   = 16πγ³/(3Δgᵥ²)
```

The surface and volume terms each acquire a factor of 10⁻²¹ J when evaluated in the display units. Chapter 05 supplies T for reporting microscopic ΔG in units of kBT. For γ = 10 mJ/m² and Δgᵥ = 10 MJ/m³, the critical radius is 2 nm. The normalized right-hand profile is 3u² − 2u³, where u = r/r*. The prepared seed evolves down this profile under du/dτ = u(u−1) in model time, bounded by the displayed domain. Subcritical seeds shrink and supercritical seeds grow. The animated basin crossing illustrates the ensuing change of state. Grain growth, random barrier crossing, and the relationship between this schematic molar landscape and a microscopic nucleation pathway are outside the model.

## 07 · Competing reversible paths

The network is A ⇌ B and A ⇌ C, with one noninteracting, well-mixed population and energies (0, −4, 2) kJ/mol. Each path shares a transition-state energy for both directions and a prefactor ν = 60 s⁻¹.

```text
kᵢⱼ = ν exp[−(E‡ᵢⱼ−Eᵢ)/(RT)]
dp_B/dt = k_AB p_A − k_BA p_B
dp_C/dt = k_AC p_A − k_CA p_C
p_A = 1 − p_B − p_C
```

Subtracting the stationary populations leaves a homogeneous two-variable linear system, which the model evaluates using its two eigenvalues. The initial product flux fraction for B from pure A is k_AB/(k_AB + k_AC). The catalysts control lowers the A ⇌ B transition-state energy by 8 kJ/mol and multiplies both rate constants on that path by exp[8/(RT)]. Detailed balance gives the same ratios of stationary populations because their energies are fixed. The horizontal lines on the time plot mark these stationary populations. The activation paths on the left are schematic interpolations through the endpoint and transition-state energies.

Run `node --test tests/ensemble.test.cjs` for analytic crossings, thermodynamic consistency, nucleation geometry, detailed balance, kinetic conservation, input checks, and chapter-activity coverage.
