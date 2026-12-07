# Electrochemical model extension contract

Status: used by the Daniell cell teaching model in the CF workbench. Fitted kinetics and SOC simulation are future extensions.

`CFModels.electrochemicalCell.reversible({temperatureK, electrons, standardEmfV, reactionQuotient})`
returns reversible `emfV [V]` and `deltaGJMol [J per mol of reaction as written]`.
The overall cell reaction must specify positive integer electron transfer n and an activity-based dimensionless Q; E° must correspond to that reaction and temperature.

Equations: E=E°−RT ln(Q)/(nF); ΔrG=−nFE. R=8.31446261815324 J mol⁻¹ K⁻¹, F=96485.33212 C mol⁻¹. These thermodynamic relationships do not determine actual loaded voltage. Q=0, negative activities, or non-finite values are rejected.

Future independent modules will accept explicitly sourced electrode reactions and standard potentials; exchange-current density, transfer coefficient and electrode area for kinetics; electrolyte resistance for ohmic loss; diffusion coefficients/geometry/boundaries for mass transport; species inventories and capacity for SOC dynamics. Their outputs must report each signed voltage contribution and the current/charge convention. No default measured parameters are supplied. A future adapter should return `{reversible, kineticLoss, ohmicLoss, transportLoss, state, evidence}` with units and provenance, and enforce mass/charge balances. This release does not instantiate that adapter or couple it to the lead-acid progress illustration.

Sources: IUPAC Gold Book equilibrium thermodynamics and NIST CODATA constants. Numeric tests use Q=1, a Nernst decade, ΔG/electrical-work consistency and equilibrium E=0.

## Daniell cell in the CF workbench

The theory outline links the reversible EMF and electrolyte activity concepts to this workbench. The original CF summaries for chapters 8–10 live in the shared textbook reader under `#learn/pc.8.*` through `#learn/pc.10.*`. The workbench entry is `#model.daniell`.

The Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s) adapter uses n=2 and Q=a(Zn²⁺)/a(Cu²⁺). It retains the Framework Engine example's nominal E°=1.100 V and its input bounds of 273.15–373.15 K and 0.01–10 for each dimensionless ion activity. It treats the solids as pure and keeps E° fixed as a teaching approximation. Temperature changes only the Nernst correction. The model gives reversible electromotive force in volts and dimensionless Q. Polarization, ohmic losses and liquid-junction potentials are outside its scope. At 298.15 K the rounded benchmarks for Q=1, 10 and 0.1 are 1.1000, 1.0704 and 1.1296 V, respectively.

在 v0.6.0 工作台中，「常用模型」及全局检索可进入同一丹尼尔电池模型。数值实现、输入范围与基准算例沿用本页。铅酸蓄电池的独立书签为 `#model.lead-acid`，打开既有定性教学区。
