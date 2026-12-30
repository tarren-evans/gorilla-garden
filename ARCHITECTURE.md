# Gorilla Garden architecture and continuity

Baseline: v0.0.2 GROWING ADVENTURE, 424c46d1c45807ffadcb00940ef29107fbb98afc.

## Current architecture
- `src/main.js`: composition root, renderer, lifecycle, save orchestration and expansion transaction.
- `src/data/crops.js`, `farms.js`, `levels.js`, `progression.js`: crop definitions, farm metadata, level and progression rules.
- `src/gameplay/farming.js`: shared state and interaction facade; carrot and vegetable state paths still differ internally. `economy.js` supplies economy settings; `effects.js` supplies feedback.
- `src/world/runtime.js`: loaded farm ownership, staged expansion and gate; `registry.js`, `connections.js`, `navigation.js` and `collisions.js`: spatial topology and movement. `garden.js` and `expansion.js`: farm geometry; `vegetable-visuals.js`: vegetable stages.
- `src/ui/farm-shop.js`: shared market UI; `vegetable-shop.js`: vegetable service adapter; `navigation.js`: menu lifecycle.
- `src/data/adventure-save.js`: versioned primary/recovery save, validation, offline cap; `preferences.js`: look sensitivity.
- `scripts/generate-sw.mjs`: production cache generation; Pages workflow deploys main.

## Development contract
Use one inventory, currency, crop lifecycle and interaction framework for future crop farms. Move crop-specific rules into definitions, geometry and visual adapters. Existing carrot/vegetable branches are technical debt, not a pattern to duplicate. Animal systems may require a separate lifecycle. Preserve save compatibility and transaction conservation. Keep farm gate/path geometry and collision clearances explicit. No production save resets or publication during development without approval.

## Next work
Developer sandbox: local Vite development build only, explicit ?dev=1, memory-only adventure and preferences, visible badge. Reload discards sandbox. Existing ?expansion=1 remains an ephemeral vegetable playtest. Developer controls and regression acceptance follow separately. Farm 03 Berry Garden remains outstanding; vegetable shop sign, improved coin design, simpler child-friendly purchasing and shared crop-engine consolidation remain queued.

## Verification
Record exact commit, changed files, recovery location, test results and manual acceptance at each checkpoint. Run syntax checks, production build, save isolation and gameplay regression before release. Never treat build success as visual acceptance.


## Batch 12 accepted architecture (2026-12-12)
- Shared annual crop lifecycle and interaction dispatch: `src/gameplay/crop-engine.js`.
- Registry-driven pricing and shared transaction guards; legacy carrot counters and vegetable inventory adapters remain for save compatibility.
- Shared visual stage mapping: `src/gameplay/crop-visual-state.js`; existing crop-specific geometry and effects retained.
- Shared persistence boundaries: `src/gameplay/crop-persistence.js`; offline growth capped at 24 hours, watered crops only.
- Developer controls accepted; development-only memory storage remains isolated from normal Adventure.
- Manual acceptance completed for Steps 12.1 through 12.5, including offline growth.
- Next: Batch 13 shared grass, soil, leaf and wood materials; 14 countryside; 15 coin/shop/inventory; 16 Collections; 17 farm connections; 18 Berry Garden.
- Perennial crops, fully generalized inventory and animal lifecycle are not yet implemented. No release or publication in Batch 12.

## Batch 13.1-13.2 material foundation (pending visual acceptance)
- `src/world/materials.js`: scene-lifetime shared Lambert palette and five cached procedural surface textures. Shared instances are read-only by convention; clone for mutable color. Do not dispose shared resources from individual farms.
- `src/world/surface-pixels.js`: deterministic 128px neutral textures, no external assets. Garden surfaces and crop leaves/wet soil use explicit semantic roles; other props retain original flat colors through shared palette.


## Batch 13 accepted architecture (2026-12-12)
- Shared scene-lifetime material and texture cache: `src/world/materials.js`; shared materials are not to be mutated or disposed by callers. Mutable clones share texture maps.
- Deterministic 128x128 RGBA procedural surfaces: grass, soil, wetSoil, leaf, wood, bark, canopy, water, paint, path, petal, pollen, enamel. Linear filtering and mipmaps; grass repeats eight times.
- Both farms visually accepted on TARTAR through Step 13.3B, including paths, flowers and original watering station. No new errors reported.
- Estimated texture payload for all 13 surfaces with mipmaps: 1.08 MiB, excluding driver overhead. Not a measured GPU allocation or mobile FPS result.
- Mobile performance acceptance deferred until published PWA checkpoint. No commit or publication in Batch 13.
- Next: Batch 14 countryside background, then 15 coin/shop/inventory, 16 Collections, 17 farm connections, 18 Berry Garden.

## Batch 14.1–14.2 countryside
- One visual-only countryside root, independent of farm terrain and actors.
- Reserved 15-farm grid and every connection remain flat below existing geometry.
- Deterministic rolling terrain outside the grid, one static vertex-colored mesh. No collision, progression, save, camera or crop changes.
- Trees, distant scenery, atmosphere and visual tuning deferred.


## Batch 14 accepted architecture (2026-12-12)
- Shared countryside modules: layout, surface, vegetation, rural properties, water, sky; runtime integration. Decorative scenery is separate from playable collisions and progression.
- Reserved 15 farms and 22 potential connections; deterministic terrain 40,448 triangles, 379 natural vegetation placements, four rural properties, two ponds, distant stream and near-farm river, 18 cloud clusters.
- Step 14.8 optimizes cloud matrix translation and batches rural roofs; developer FPS toggle reports FPS, draw calls and rendered triangles.
- TARTAR user-reported acceptance: first-person 121 FPS / 252 calls / 80,980 triangles; overhead 121 FPS / 545 calls / 83,680 triangles. These are observed desktop samples, not mobile targets or worst-case budgets.
- Accepted production: 54 modules, JS 648.35 kB / gzip 171.49 kB; CSS unchanged. Preserve visual quality; investigate overhead draw calls as farms expand. Mobile performance remains deferred until PWA publication.
- No gameplay, save, economy or progression changes in Batch 14; no commit or publication.
- Next Batch 15: CamCamCredits coin, illustrated inventory, simplified shared shop, vegetable shop sign; then Collections, farm connections and Berry Garden.


## Step 15.7 accepted visual economy checkpoint (2026-12-12)
- Steps 15.1 through 15.6 manually accepted on TARTAR. Nine shared SVG icons including CamCamCredits; compact illustrated inventory; shared visual shop controls; vegetable shop sign; responsive CSS.
- Preserve prices, save schema, progression and existing transaction guards. Mobile usability and performance remain pending publication testing.
- Accepted build: 55 modules; JS gzip 173.28 kB; CSS gzip 4.47 kB; nine cached resources.
- Next 15.8: first-person arm and leg visibility using existing animation; prevent camera clipping. 15.9: flush farm ground with countryside, preserve collisions and walkable surfaces. 15.10: final Batch 15 regression and recovery.
- Batch 16 dynamic collections; Batch 17 standardized farm connections, gates and gravel clearance (no gravel under planters, fences or other objects; correct Farm01/02 overlaps); Batch 18 Berry Garden.


## Step 15.10 accepted Batch 15 checkpoint (2026-12-12)
- Steps 15.1 through 15.9 manually accepted on TARTAR; no further limb or terrain adjustments requested.
- First-person limbs share original geometry, materials and animation; overhead appearance preserved. Farm terrain aligned within 0.02 units of walkable ground; 15 farm sites and 22 connections protected, 40448 terrain triangles and 379 vegetation placements preserved.
- Accepted production: 56 modules, JS gzip 173.54 kB, CSS gzip 4.47 kB, nine cached resources. Mobile testing remains pending publication.
- Next Batch 16: dynamic collections reflecting actual harvests and unlocked crops, rare variants and persistent progress. Preserve existing saves and developer isolation.
- Batch 17: standardized farm connections, gates, walking clearances and gravel only where appropriate; correct Farm01/02 overlaps. Batch 18: Berry Garden.
- No commit or publication at this checkpoint.


## Step 16.6 accepted Batch 16 checkpoint (2026-12-12)
- Registry-driven Collections, lifetime harvest counts, independent rare variants, persistent unseen discovery metadata and legacy save compatibility.
- Illustrated cards, grayscale undiscovered items, NEW acknowledgement, top-center harvest banners and discovery chimes, home +N unique unseen badge manually accepted on TARTAR. Retain repeated harvest banners and simplified exit.
- Seven Collections test groups plus 98 numbered crop tests and existing world, material, animation and developer regressions. Developer storage isolation preserved.
- Accepted production: 58 modules, JS gzip 175.78 kB, CSS gzip 5.06 kB, nine cached resources. Mobile performance and independent browser restart persistence verification pending.
- Next: prepare v0.0.3 GARDEN BLOOM for PWA mobile testing, then commit, merge and push after release checks. Batch 17 farm connections and Batch 18 Berry Garden deferred until publication.
- No commit or publication at this checkpoint.


## Step 17.7 accepted Batch 17 checkpoint (2026-12-12)
- Published baseline v0.0.3 GARDEN BLOOM, HEAD d2f5d636a22e57098447a95010fb6014f764c6bb. Batch 17 remains uncommitted.
- Shared connection geometry, fence layout, access controller and traversal layout. 15 planned farms, 22 connections, 44 reciprocal openings, 330 progression scenarios and 15 reachable stages validated in simulation.
- Farm 01 and 02 grass interiors, gravel bridge, gate progression and collision manually accepted. Future farms are not yet playable.
- Clouds hidden in overhead gameplay, continuous drift retained, hidden matrix writes suspended; first-person and menu atmosphere preserved. User accepted visual result.
- Accepted build: 61 modules, JS gzip 176.38 kB, CSS gzip 5.06 kB, cache e57095e1db497fe958a0bf6f. Mobile performance not measured for Batch 17.
- Next: Batch 18 Farm 03 Berry Garden, reusable berry lifecycle, progression and persistence; preserve published release until separate publication checkpoint.

## Batch 20 accepted Orchard Harvest checkpoint (2026-12-27)
- Release candidate v0.0.5 ORCHARD HARVEST. Published starting baseline: v0.0.4 BERRY BLOOM, 1fa15dd83d57912a02cd43369d5efcadb79e6394.
- Four playable farms. Farm 04 has six fixed apple/pear tree sites, a Fruit Stand, water station, gravel approaches and reciprocal Farm 03 gate. Farm 05 and later remain inaccessible.
- Farm 04 unlock: 15 lifetime berries and 175 CamCamCredits at the Berry Shop. Fruit uses shared water and currency, initial and repeat growth, retained trees, persistent lifetime harvest/discovery counts and the existing 24-hour offline cap.
- Orchard balance: apple 40 seed / 120s initial / 60s repeat / 4 fruit / 12 sale; pear 55 / 150s / 75s / 5 / 14. No balance change in release promotion.
- Existing save version and keys remain intact; orchard payload is ownership-gated. Developer mode is localhost Vite only, memory-only, and absent from production access. Preview files are development-only and excluded from the deployment artifact.
- Steps 20.1-20.7 accepted by user. Step 20.8 R1: 36/36 regression files, 27/27 candidate hashes, 128/128 protected repository inventory, two deterministic production builds; independent worker install, offline-byte and cache-recovery simulations passed. Browser installation/offline and deployed Pages acceptance are separate checks.
- Qualified pre-promotion build: 80 modules, JS 698.09 kB / gzip 186.45 kB, CSS 22.88 kB / gzip 5.06 kB; 9 cached assets. Pre-promotion cache b5d4efaba6f1ca131d8ed0cc.
- Release promotion changes display/version metadata and this continuity record only. Next planned farm: Farm 05 Pumpkin Patch; requirements 20 fruit and 250 CamCamCredits are informational until implemented.

## Batch 22 accepted Pumpkin Harvest checkpoint (2026-12-27)
- Release candidate v0.0.6 PUMPKIN HARVEST. Starting baseline: v0.0.5 ORCHARD HARVEST, d23f28b9d86ee134c1284e3f84903f35dc01cb6d.
- Five playable farms. Farm 05 Pumpkin Patch has six large recessed garden beds, three pumpkin and three corn plots, winding paths, a shop and shared water. Farm 06 and later remain locked.
- Farm 05 unlock: 20 lifetime fruit and 250 CamCamCredits at the Fruit Stand. Pumpkin: 45 seed / 120s growth / 2 yield / 40 sale. Corn: 35 seed / 90s growth / 3 yield / 22 sale. Both crops are annual and require replanting.
- Shared resources, lifetime discoveries and normal ownership-gated save persistence; legacy and offline restore, save-before-commit and locked-save rejection covered by automated tests. Developer infinite seeds fill capacity and prevent purchasing until disabled.
- Steps 22.1-22.5 accepted; manual developer gameplay confirmed repeat harvest and replanting with infinite seeds disabled. Step 22.5: 45/45 regression files passed. Normal Adventure progression and persistence covered by automation; manual normal-mode PWA acceptance remains a separate check.
- Release promotion changes metadata and this continuity record only. Next planned farm: Farm 06 Chicken Farm; six individually modeled family chickens. Unlock requirement of 15 large crops and 350 CamCamCredits remains informational until implemented.

## Batch 24 accepted Chicken Farm checkpoint (2026-12-27)
- Release v0.0.7 CHICKEN FARM. Starting baseline: v0.0.6 PUMPKIN HARVEST, 0142f777d318abfe134f5d82ca75fa72a01f2b49.
- Six playable farms. Farm 06 houses Becki, Barb, Pecker, Ryder, HeiHei and Wynonna as permanent named residents, with unique photo-inspired plumage and silhouettes. Six nests, coop, feed shop, feeder, shared water trough, four-sided refill access, roaming, occasional worm foraging and floating care hearts.
- Farm 06 unlock: 15 lifetime large crops and 350 CamCamCredits at Pumpkin Shop. Chicken care: 5 credits per feed, one feed and one water per care, 60 seconds per egg, 12 credits per egg sale, 99 feed capacity. Worms and hearts are visual only; birds cannot die, be sold or replaced.
- Shared animal-care adapter, common ledger, egg collection discovery, strict ownership-gated snapshots, offline growth, legacy compatibility and save-before-world-commit purchase rollback. Developer sandbox stays in memory only.
- Steps 24.1 through 24.5 accepted; user confirmed manual gameplay and visuals. Step 24.5: 57/57 regression scripts passed. Farm 07 Duck Pond remains locked; next milestone is 20 lifetime eggs and 450 credits.
- Deferred unified walkway refinement: interior gravel texture scale/stretch, Farm 05 to Farm 06 visual path mismatch, and optional consistent interior walkways across Farms 01-06. Preserve all bridge openings, obstruction clearance and existing locomotion; avoid gravel beneath props.
- Promote metadata and this continuity checkpoint only; keep existing saves, approved chicken models, care effects and gameplay unchanged. Next farm: Duck Pond.

## Batch 26 accepted Duck Pond checkpoint (2026-12-28)
- Release v0.0.8 DUCK POND. Starting baseline: v0.0.7 CHICKEN FARM, 14c8bdbdf9a2ff5ab7bc49d2dcefdbc34832b4a0.
- Seven playable farms. Farm 07 features six permanent named ducks: Puddle, Splash, Pebble, Sunny, Ripple and Waddles. Distinct models, pond, roaming and swimming, shelter with six individually named nests, corrected outer cubby clearance, feeder, water, shop and care hearts.
- Farm 07 unlock: 20 lifetime chicken eggs and 450 CamCamCredits. Duck care: 7 credits per feed, one feed and one water per cycle, 90 seconds per egg, 18 credits per egg sale, 99 feed capacity. Shared ledger and animal-care engine; permanent residents cannot be sold or replaced.
- Normal Adventure ownership, legacy saves, offline care-cycle completion, discovery counts, failed-save rollback and developer sandbox isolation remain protected. Farm 08 Rabbit Garden stays locked pending implementation.
- Step 26.4 manual shelter and gameplay acceptance; release authority requires all 64 regression scripts. No save migration outside the existing runtime.
- Deferred environment overhaul: natural gravel texture scale, organic edges, continuous bridge-to-path connections, simple deterministic grass tufts and vegetation, consistent farm surfaces. Preserve collision and progression; do not change during farm-by-farm gameplay buildout.
- Promote metadata and continuity only. Next farm: Rabbit Garden.

## Batch 28 accepted Rabbit Garden checkpoint (2026-12-28)
- Release v0.0.9 RABBIT GARDEN. Starting baseline: v0.0.8 DUCK POND, 5eb280dcfd7fb2607ee5d490f100a4c936a0eb54.
- Eight playable farms. Farm 08 has six permanent named rabbits: Clover, Cotton, Pepper, Mocha, Biscuit and Patches. Individual models, stable lop ears, hopping, nibbling, grooming and scheduled hutch rest; four carrot beds and shared Farm 01 carrot artwork.
- Farm 08 unlock: 25 lifetime duck eggs and 550 CamCamCredits. Rabbit care uses one regular carrot and one water per 60-second cycle; one compost bag per cycle, sale value 24 credits. Ready compost is visible at the hutch and in the HUD; first discovery uses animal:rabbitCompost.
- Both Farm 07-to-08 and Farm 03-to-08 links activate on normal ownership. Legacy saves, offline cycles, atomic save rollback and developer sandbox isolation remain protected. Farm 09 Sheep Meadow remains locked pending implementation; planned requirements are 20 lifetime carrots, 10 completed rabbit care cycles and 700 credits.
- Step 28.5 manual acceptance; release authority requires all 76 regression scripts. Permanent resident animals are not sold or replaced.
- Deferred environment overhaul: natural world-scale gravel texture, organically blended edges, bridge-to-path continuity, deterministic modest grass tufts and vegetation, consistent farm surfaces. Preserve collision and progression; defer until gameplay buildout. Compost fertilizer use can be considered later.
- Promote metadata and continuity only. Next farm: Sheep Meadow.

## Farms 09 and 10 accepted checkpoint (2026-12-29)
- Release v0.0.10 MEADOW FRIENDS. Starting baseline: v0.0.9 RABBIT GARDEN, d25474293fa87f2e5d833be5dcd4fe68824492d8.
- Farm 09 Sheep Meadow: six permanent residents, shorn first-care state, renewable wool, sleeping shelter, flowers and care hearts. Unlock: 20 lifetime carrots, 10 rabbit care cycles and 700 credits.
- Farm 10 Pig Farm: six permanent residents, flat coat markings, hay bales, sleeping shelter, care hearts, compost and The Pit. Unlock: 25 lifetime wool and 850 credits.
- Farm 10 links to Farms 01 and 09 only after ownership; Farm 11 remains locked. Farm 02 to Farm 09 is not connected. Preserve the reserved Farm 10 to Farm 11 intersection.
- Normal Adventure validates and saves farm ownership and care state, including legacy saves, offline cycles and failed-purchase rollback. Developer storage remains isolated.
- Step 31.4 visual acceptance and Step 31.5 persistence qualification; release requires all 93 regression scripts and reproducible PWA builds.
- Deferred environment overhaul: natural gravel texture scale and edges, bridge-to-path continuity, modest deterministic grass tufts, consistent farm surfaces and protected collision/progression. Compost fertilizer use remains a future option.
