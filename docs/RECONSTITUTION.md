# Chemistry Framework · Phase I reconstruction

## Inventory and boundaries

Phase I registers 12 Odyssey stages and four existing matter systems in one index. **Odyssey** preserves the guided narrative. **Universe** and **Laboratory** expose the same catalog identities as direct-entry views. The original Atlas and its instruments remain at `index.html#universe`. Canonical Odyssey links use `odyssey.html#chapter-NN`, with two digits. Direct-entry catalog routes use `#world/ID` and `#lab/ID`. The original instrument links use `index.html#system/ID`. The archive and index are available from the journey and direct-entry views.

| IDs | Origin and scientific owner | Scope |
| --- | --- | --- |
| `well`, `operators` | [Odyssey kernel](../src/models/odyssey.js) calls the shared well basis in [Structure Chemistry](../src/models/structure-chemistry.js) | Two-mode well, sampled positions, operator algebra and relative-phase evolution |
| `mirror`, `pair` | [Odyssey kernel](../src/models/odyssey.js) calls the shared real two-state eigensolver for the pair | Rectangle operations and one mirror coupling condition, followed by orthogonal two-site occupations |
| `ligand`, `ensemble`, `nucleation`, `kinetics` | [Ensemble kernel](../src/models/ensemble.js), with the [wetting kernel](../src/models/wetting.js) extending stage 06 | Selected d⁶ manifolds, canonical weights, classical seed sizes and abstract reversible kinetics |
| `polymer`, `defects` | [Assembly kernel](../src/models/assembly.js) | Stochastic radical chain lengths, an ideal conformation, and illustrative normalized material responses |
| `observer`, `composite` | [Observer kernel](../src/models/observer.js) | Synthetic inverse problem and a bilayer equivalent circuit with hypothetical conductivity laws |
| `chain` | [Coupled-chain kernel](../src/models/coupled-chain.js), with the analytic Hückel functions in [Structure Chemistry](../src/models/structure-chemistry.js) | One particle, finite open chain, orthogonal basis, nearest-neighbor coupling and a canonical bath |
| `water` | [Molecular symmetry kernel](../src/models/molecular-symmetry.mjs) and standalone `symmetry/` lab | Rigid ideal molecular geometry, exact group operations and atom permutations |
| `h2plus` | [H₂⁺ kernel](../src/models/h2plus.js) | Fixed nuclei with a nonorthogonal frozen-1s minimal basis and approximate spatial density |
| `gas` | [Physical gas kernel](../src/models/n2o4-ideal-gas.js) | N₂O₄ ⇌ 2NO₂ in a closed, thermostatted ideal gas with user-assigned kinetic and equilibrium inputs |

The top-level site and calculators use static HTML, CSS, browser JavaScript and same-origin JSON. The registry layer uses no DOM or third-party runtime. Odyssey groups its stage presentations in [ensemble.js](../src/ensemble.js), [assembly.js](../src/assembly.js) and [observer.js](../src/observer.js), with shared route and stage state in [odyssey.js](../src/odyssey.js). [matter-view.js](../src/matter-view.js) adds a perspective visualization of the pair. Camera and display layers read the pair results from the existing stage. The earlier [matter.js](../src/matter.js) owns existing Atlas scene geometry. [spatial-resolution.js](../src/spatial-resolution.js) owns common sizing, and [space3d.js](../src/space3d.js) owns the earlier Atlas perspective and interaction support.

The four legacy entries link to the original [Universe controller](../src/universe.js) and use its original adapter paths. The chain uses the site viewer and chain controls. Water uses the same-origin `symmetry/?molecule=water&embedded=1` instrument. H₂⁺ uses the original workbench, its `densitychange` event and the corridor. Gas uses the original workbench and its `trajectory` event. Water browser verification requires a checkout containing the standalone lab. Literature, curriculum and knowledge graph links keep their existing routing ownership.

## Registration and shared language

[data/matter.v1.json](../data/matter.v1.json) owns stable IDs for stages 00–11, display tags, model classifications, explicit scene mappings, and bilingual scopes and limitations. It holds a metadata overlay for the older systems. [data/systems.v1.json](../data/systems.v1.json) owns their original identity, composition, scale, view, conceptual links, boundary, assumptions, and source keys. The join derives paths and bilingual records using those values. [matter-registry.js](../src/matter-registry.js) exposes `join(manifest, legacyRegistry)` and a browser `load()` that fetches both same-origin manifests, validates them, and returns the same 16-record order. Each entry names its authoritative kernel, model explanation, and verification files. Rendering choices belong in scene mappings and the viewers.

The five scale indexes retain the Atlas vocabulary of quantum, molecular, condensed matter, interface and macroscopic systems. Several indexes can apply to one system. Shared tags are State, Interaction, Symmetry, Constraint, Energy, Statistics, Stability, Evolution, Transport, Response, Observation and Evidence. Tags organize related ideas while each entry’s scope and assumptions govern which quantities can be compared.

| Code | Meaning |
| --- | --- |
| A | Rigorous calculation within the stated model |
| B | Approximation with stated assumptions |
| C | Structural schematic |
| D | Visual metaphor |
| E | Unvalidated hypothesis |

The code string lists all applicable classifications. For example, an exact solution of a truncated Hamiltonian plotted with structural glyphs can carry A, B and C. Classifications indicate evidence scope. Verification links lead to derivations, internal numerical checks, or browser interactions, with their separate purposes identified in model notes.

## Overlap and ownership

| Apparent overlap | Owner and boundary |
| --- | --- |
| Original well and two-state studio versus Odyssey 00–03 | Both call primitives in `structure-chemistry.js`. The Odyssey kernel owns the two-mode preparation, Born sampling, single-mirror gate and electron filling. |
| Rectangle mirror versus molecular H₂O | The rectangle stage supplies a planar group action and parity test. The molecular model supplies three-dimensional atom coordinates, permutation and representation calculations. |
| Orthogonal pair, H₂⁺ and open chain | The pair owns detuning and orthogonal-site electron filling. H₂⁺ solves a nonorthogonal generalized eigenproblem and supplies nuclear repulsion. The Hückel chain adds finite nearest-neighbor sites and a one-particle thermal ensemble. |
| Finite Hückel chain versus polymer chain | The finite chain is a one-particle eigenproblem. Polymer length counts repeat units from stochastic reactions. Its bridge display is an independent graph. |
| Reversible three-state network versus two N₂O₄ models | Stage 07 uses first-order A ⇌ B and A ⇌ C. `n2o4-ideal-gas.js` owns the original dimensional rigid-vessel calculator. `n2o4.js` owns the older normalized activity demonstration, which uses its own inputs and units. |
| Schematic landscapes and rendered volumes | The 06 surface and nucleation curve represent separate models. Pair glyphs encode coefficient magnitudes, sign and occupation. They depict no continuous orbital or molecular surface. Legacy H₂⁺ separately provides a minimal-basis spatial density approximation. |
| Synthetic evidence versus design outputs | Stage 10 generates virtual responses from a fixed candidate table. Stage 11 inherits an equivalent circuit with two explicitly hypothetical conductivity relations. No calibration against experimental materials is claimed. |

Actual cross-stage state flow is confined to documented links. The 05 canonical calculation reads energies and degeneracies from 04. Stage 06 uses the temperature from 05 to express a barrier in units of kBT. Stage 11 reads the 03 off-diagonal coherence, 08 number-average polymerization degree, and 09 normalized diffusivity. Its two conductivity formulas fix how these values enter the illustrative circuit. Because none of these calibrates a material, the registry names the provenance and limits in each entry.

## Verification

From the project root run `node --test tests/matter-registry.test.cjs` to check order and stable IDs, source and evidence files, legacy metadata delegation, malformed input rejection, and browser-global loading in a DOM-free VM. The existing numerical model tests can be run together using `node --test tests/*.test.cjs`. Model regression and browser route acceptance are separate checks. Browser scripts that exercise the standalone molecular symmetry instrument require the full static site and suitable browser tooling.


## Integration contract · 0.9.0

The entry dispatcher keeps the old styles and workspace in inert templates on a fresh visit. Root or #origin opens odyssey.html#origin, preserving the quality query. The existing chapter controller owns the running session. The registry supplies identity and metadata. The origin adapter keeps one two-site camera, one display layer selection, one last guided chapter and one reusable instrument frame. The archive pauses updates in the guided runtime and renders a snapshot from observation-record.js without exposing the hidden candidate ID. Reference links open separately.

For the two-site example the public matrix and eigenvectors share the call to CFOdyssey.bond. Set Δ=3, g=2, Π=1 and n=2. The spectrum is ±2.5 E*, the occupied lower eigenvector satisfies b=2a up to global sign and the site populations are 0.4 and 1.6. The projected cloud radius represents coefficient magnitude, while lavender reference area represents occupancy. Camera zoom affects neither. The old system frame points to #system/ID and changes display focus without rebuilding when the mode changes. Its own controls remain authoritative. The Odyssey shortcut for those four systems resumes the guided path separately.

No inference across unconnected scales is licensed by the index. Only the two-site view adds a new shared 3D renderer. Other chapters retain their original projections. Archived lesson and legacy instrument content retains its original language. Standalone pages do not share in-memory progress across reloads. The project uses static JavaScript without a compilation or static type-check step.

Run tests/origin-browser.cjs against a local HTTP server using CF_TEST_URL and optionally CF_CHROMIUM. The regression exercises the real viewport harness at 390, 768 and 1280 pixels, out-of-range recovery, cross-mode parameter and layer retention, the archive, language switching and a six-site legacy instrument.

## Continuity I · 0.10.0

The shell owns browser history. Previous and next traverse all 16 entries without changing mode. Guided instruments use #guide/ID and keep the same iframe. The chapter map remains available for direct selection independently of progress. Navigation revisits the latest state of each object in this session. It does not undo experiments. The four instrument prompts supersede the earlier Resume Odyssey shortcut. Native instrument controls still have Chinese labels.

The finite open chain is the first Phase II mapping. CFChain returns pure and canonical site probabilities, partial energy variance terms and the fixed-Hamiltonian heat capacity. CFSpace uses the same result for the camera, instrument and archive. See docs/models/CHAIN.md. No fitted transfer from the two-site model or bulk material prediction is assumed.
