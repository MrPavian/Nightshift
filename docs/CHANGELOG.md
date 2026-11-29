# Changelog






## 2026-11-29 — „Depot Nord“: torch beam as a rule, visible noise, speech bubbles (Claude)

- Owner asked whether guards react to sounds and to a brief glimpse in their torch light. Sounds and glimpses already counted; the torch was only drawn. Now it is a rule: narrow beam (25°), range 10 m × difficulty, lights what it hits fully even in the dark, suspicion rises 2.5× faster in it, fresh paint in it is noticed at once (suspicion 0.6). The beam swings slightly on patrol and wider while searching; the drawn cone shows it as a brighter strip and the scene's torch light points the same way.
- Noise rings around the writer, as large as the hearing radius of steps and painting.
- Speech bubbles on state changes (gender-neutral lines).
- Balance: a new hiding spot in the dark corner at the end of the main wagon (34,19), so the piece can be painted in rounds while guards pass. The quiet route in tests and the browser check now waits on the street, enters through the dark gap and paints in rounds; „Hart“ is now genuinely hard (the scripted route does not solve it).
- Tests: torch beam (range, narrowness, faster suspicion, swing); quiet run updated; 270/270.

## 2026-11-29 — „Depot Nord“ graphics pass 1 (Claude)

- **Figures:** finer voxels (3.5 cm), built from torso, legs and arms on pivots; walk, sneak, run and paint animations; writer with hood, scarf, backpack, cargo trousers and can; guards with cap, reflective band and torch. The writer gets a faint fill light and a ground ring so the player always finds them; standing upright while painting.
- **Wagons:** buffers, coupler, end ladders, grab rails, marker lights, roof dirt, fictional number plate, grime streaks under the windows, varied rust; faded traces on the sides (buffed patches and abstract strokes – no letters, no names).
- **Light:** light shafts as soft shader cones that fade towards the ground and edges; ambient occlusion (GTAO) on „Hoch“; film grain and vignette; one flickering workshop lamp; graphics quality „Hoch“/„Niedrig“ in the planning (stored; phones start on „Niedrig“; browser checks use „Niedrig“).
- **Terrain:** ballast stones, litter on the wasteland, weed tufts, pallets, tyres, rubbish bags, a cable duct along the yard edge, track signals – all low decoration, walkable cells stay walkable.
- **Escape:** construction fence over the wasteland, then an alley between houses with lit windows and bins, city glow on the horizon; animated runner and pursuer.
- Fix: graffiti decal no longer drawn over the writer (no depth offset); camera keys work while paused.
- Tests: `tests/game-voxels.test.js` (4: meshing, figures, wagon, props and budgets); 269/269. The old single-mesh figure is removed.

## 2026-11-29 — 18 more graffiti fonts (Claude)

- Owner asked for more choice. Added 18 fonts from the Google Fonts repository, unmodified, hash-pinned, with licence text: Rock Salt, Chewy (Apache 2.0); Knewave, Mansalva, Caveat Brush, Gochi Hand, Lacquer, Bagel Fat One, Titan One, Rubik Wet Paint, Kavoon, Freckle Face, Bowlby One, Black Ops One, Rubik Spray Paint, Faster One, Rubik Dirt, Bangers (SIL OFL 1.1). Now 23 fonts: 8 for tags, 10 for throw-ups, 11 for pieces.
- Catalogue `src/fontgen/fonts.js` now states per font which formats it serves and whether it has real lowercase descenders; formats read their fonts from it.
- „Neue Vorschläge“ walks through the whole selection of a format; bombings mix rotating pairs of throw-up and tag fonts and list them.
- Mission „Depot Nord“: „Andere Vorschläge“ in the paint dialog.
- Tests: catalogue (formats, no duplicates, at least 8 fonts per format) and rotation through all fonts; 265/265.

## 2026-11-29 — NIGHTSHIFT game design 01 and first playable slice „Depot Nord“ (Claude, D-020)

- `docs/GAME_DESIGN_01.md` v0.2, approved by the owner: real-time stealth tactics with pause in the graffiti genre; missions in phases and areas; fictional equipment; escape sequence; difficulty levels by time pressure; fine, detailed voxel art with a dark, realistic look and strong lighting. Real access routes, keys and tools for rail sites are out of scope; live tracks are deadly hazards.
- `research/GAME_RESEARCH_TIME_ATMOSPHERE_01.md`: first research round (Claude) – no published per-format timings found; time values stay game values tuned by playtests.
- Logic `src/game/stealth/` (pure, deterministic 20 Hz): grid with light and shadow, A* path finding (never onto the live track), sight cones that reach further in light, noise, guard state machine (calm, suspicious, alarm) with a moment to react, fresh paint makes guards suspicious, real-time painting with progress kept, blackbook draft paints 20 % faster, three difficulty levels, quick save/restore, escape sequence (three lanes, jump, duck, stamina, pursuer distance), stars for objectives and staying unseen only. Mission „Depot Nord“ as data (`nightshift.mission.v1`).
- Voxel models generated in code (`voxels.js`): wagons with doors, windows, bogies, rust and faded stripe; containers, hall, guard hut, masts, fences, gate, low wall, figures, track bed with rails and sleepers.
- Page `mission/`: Three.js world with moonlight, sodium floodlights with shadows, visible light shafts in haze, bloom, wet reflective patches, guard torches; planning (writer name, difficulty, ladder, blackbook draft), HUD (time, phase, area, visibility, cans, equipment), controls for mouse/touch/keyboard, paint dialog with font-generator proposals drawn onto the wagon, escape view, result with stars and morning photos.
- Tests: `tests/game-stealth.test.js` (12); browser check `tools/game/check-mission.mjs` (planning, automatic quiet run with painted piece and photo, escape). Deployed under `/mission/`; `/spiel/` links to it.

## 2026-11-29 — Game prototype 0.1: one night at the corner (Claude, D-019)

- Owner decision D-019 after the plan `docs/GAME_PROTOTYPE_PLAN_01.md` (with attention meter).
- `src/game/night.js`: pure night logic – six fictional walls with size and busyness, formats Tag/Throw-up/Piece with time, cans and attention costs, wall slots (one main area, 2–3 tags, pieces only on large walls), modes „Normale Nacht“ (22–5 Uhr, 20 Dosen) and „Bombing-Nacht“ (3 h, 14 Dosen, no pieces), end by morning, attention, paint, time or choice; points for quantity, visibility, spread and variety only.
- `spiel/`: Three.js isometric scene with procedural wall textures (brick, roll door, concrete, container, wood, plaster), street lamps; wall list for keyboard/touch, click on walls in the scene; four font-generator proposals with the writer name; painting reveals the work on the wall texture (instant with reduced motion); morning view with photos and points; writer name and night history in localStorage with fallback.
- Tests: `tests/game-night.test.js` (8); browser check `tools/game/check-game.mjs` plays a short night automatically. Deployed under `/spiel/` with link on the start page.

## 2026-11-29 — Academy lowercase sheets a–z stored and shown in the gallery (Claude)

- Owner handed over all 26 lowercase study sheets (a–z; WebP 1536 × 1024, made with ChatGPT). Stored unchanged under `assets/design/reference/academy-lowercase/` with SHA-256 in `manifest.json` and 480 px thumbnails.
- `README.md` states status (version 1, draft, not reviewed) and first observations (e.g. „Oberlänge“ on the a, „Auge“ for the counter of a/b/d, universal-looking percentages, stroke-order claims). Owner decision: the l with a right-angled foot is intended, and all 26 sheets go into the Academy.
- `data/academy/lowercase-reference.v1.json`: sheet, thumbnail, practice word and first notes per letter (15 notes on 12 sheets, one general note on the missing x-height lines); review is a first AI look, not a full check.
- Gallery `academy/`: upper- and lowercase on one page (`#gross`, `#klein`, `#a`–`#z`), paging within each set, owner note on the l. Pages deploy copies `academy-lowercase`. The PDF booklet still covers uppercase only.
- Tests: `tests/academy-lowercase-reference.test.js` (3, incl. hashes against the manifest); gallery check now 52 cards and detail views a/l/z.


## 2026-11-29 — Font generator 0.1 for game artworks (Claude, D-018)

- Owner decision D-018: render Tags, Throw-ups, Pieces and Bombings from licensed graffiti fonts for the game, alongside the own generator. Plan: `docs/FONT_GENERATOR_PLAN_01.md`.
- Fonts (unmodified, SHA-256 pinned, licence text alongside): Sedgwick Ave, Sedgwick Ave Display, Rubik Bubbles, Bungee (SIL OFL 1.1), Permanent Marker (Apache 2.0); `assets/fonts/graffiti/`.
- `src/fontgen/ttf.js`: own minimal TrueType reader (cmap 4/12, glyf incl. composites, hmtx); no new dependency, fonts are read directly instead of converted.
- `src/fontgen/generate.js`: layout (spacing, slant, baseline flat/wave/jump/arc, rotation jitter) and four formats: Tag (one colour, optional underline), Throw-up (fill, merged outline, optional drop shadow), Piece (gradient, outline, 3D block, highlight edge, cloud, sparkles), Bombing (wall with 1–2 throw-ups and 3–5 tags). Four deterministic proposals per seed; game export `nightshift.game-artwork.v1` with fonts and licences.
- Page `generator/` (German UI, archive tokens, state in URL hash, SVG/PNG/JSON download); deployed to Pages with link on the start page.
- Tests: `tests/fontgen.test.js` (8); browser check `tools/fontgen/check-generator.mjs` in `test:browser`.

## 2026-11-20 — Archive: no stale app after a deploy; prominent original-image link (Claude)

- After the Gate 3 deploy the owner still saw the old archive („Diesen Eintrag gibt es nicht“ on the new routes). The service worker fetched network-first, but through the browser's HTTP cache, which GitHub Pages allows to keep files for 10 minutes.
- Comparison cards and specimen pages: the link to the original image is now a prominent button at the top („Bild ansehen bei <Archiv> ↗“), with the note that the image stays with the collection. Images remain link-only (owner choice 20.11.: no embedding, no own diagrams for now).
- `archive/sw.js`: requests and the install pre-cache now revalidate with the server (`cache: 'no-cache'`); cache name bumped to `blackbook-archive-v4-de`, so old caches are removed on activation.

## 2026-11-20 — Letterform comparison library, Gate 3 (Claude)

- Owner started Gate 3 after the pilot gate opened (20 eligible glyph observations, 3 institutions).
- New views in `archive/comparison.js`: letter comparison `#/vergleich/buchstabe/<A–Z>` (identical observation cards, selection via `?auswahl=`, side-by-side comparison with tag overlap and an independence note), feature comparison `#/vergleich/merkmal/<tag>` with a „what this comparison shows and what not“ panel, findings shown separately as interpretation with basis and limits. Landing lists letters A–Z (letters without observations are not linked), features by group and findings. Object detail links each glyph to its comparison.
- Builder: German labels for the README feature tags; tags outside the list stay exported, are shown with their original name and produce the build warning `CMP_UNLISTED_FEATURE` (12 warnings, 9 tags). No research data changed.
- Gate closed → letter and feature views show the gate message, no cards.
- Tests: 5 new unit tests (232/232); archive smoke covers 6 new routes; proof screenshots in `docs/reports/proof/comparison/` re-captured plus 3 new ones.

## 2026-11-20 — Integration of #34–#43 into `main` (Claude)

- Integration branch `claude/integrate-2026-11-20` merges, in order: #39 (contains #34, #36, #38), #40, #42, #43.
- #43 repaired first: archive export rebuilt with `tools/archive-build.mjs` and the C06 proof manifest re-captured; no content changes.
- Conflicts only in `docs/STATUS.md` and `docs/CHANGELOG.md`; both sides kept. Comparison data identical to #40, Academy data identical to #42, Dortmund research identical to #43.
- Build after integration: 60 specimens, 27 inspected, 20 eligible glyph observations from 3 institutions; pilot gate open. Gate 3 not started.
- Archive: 31 entries, 128 claims, 32 sources. Tests: 227/227 unit, all browser checks and `--check` gates pass.

## 2026-11-20 — Academy lowercase and numerals (content draft)

- Added a structured content package for all 26 lowercase letters and 10 lining numerals.
- Each character has letter-specific anatomy, construction guidance, proportion rules, five structural variations, three original graffiti-transfer directions and at least three learning tasks.
- Explicitly separates lowercase x-height/ascender/descender guides from the lining-numeral figure-height system.
- Documents single-/double-storey a and g, numeral ambiguity pairs, and optional rather than universal conventions such as slashed zero and crossed seven.
- Added contract tests for character coverage and content completeness.
- No SVG study sheets or print exports have been generated yet; all content remains draft and requires visual proof production and owner review.

## 2026-11-20 — Dortmund / Ruhrgebiet source access update

- Opened five Dortmund photographs from Benito Barajas' *Lost Spaces Graffiti* (Pixelprojekt Ruhrgebiet, 2010) and recorded page-level composition observations only.
- Added the series' exact location/year metadata and photographer-held rights notice; no images copied and no individual glyphs transcribed.
- Opened *ALL SURFACE* retailer preview images; retained them as acquisition leads only, not as a representative or glyph-level sample.
- Updated the Dortmund visual source-access map, coding rubric and INGRID Q01–Q06 execution log.
- Re-tried the public INGRID SPARQL endpoint; no result rows returned. No Dortmund counts or frequency claims added.


## Build 0.6 — Full Alphabet / Glyph Relationships

- Added A–Z glyph addressing.
- Carried forward authored contour masters for A, B, G, R and S.
- Added provisional geometric bases for remaining letters.
- Added four style-profile variants and basic word-level spacing/overlap.
- Added Solid, Fade, Chrome and Split fill treatments.
- Retained SVG export, local blackbook archive and Three.js wall preview.

### Known limitations

- Only five letters have authored contour masters.
- The other 21 letters are provisional bases.
- Style families are early visual profiles, not yet complete historical/style grammars.
- Current letter bridges are mostly decorative; they are not genuine contour joins.
- Diagnostics such as join count and sketch estimate are heuristic, not geometric quality measurements.

## Project initialization

- Added project README, architecture and roadmap documentation.


## Documentation and collaboration foundation

- Added `AGENTS.md` for AI coding-agent instructions.
- Added `CONTRIBUTING.md` for human and AI collaboration.
- Added project brief, AI handoff, style taxonomy/research framework and decision log.
- Expanded the roadmap with concrete 0.7 work packages and release gates.
- Linked onboarding documentation from the repository README.


## THE BLACKBOOK ARCHIVE — project definition

- Added the archive masterprompt and a dedicated phased roadmap.
- Established the research library under `research/` as the editorial source of truth and the in-game archive as its presentation layer.
- Added archive onboarding links to the README and AI handoff.


## Research library — first populated pass

- Added the research index, source/evidence methodology and rights-handling rules.
- Added initial source-backed notes on NYC history, lettering styles, practices/formats, writers/crews, visual references and glyph construction.
- Marked provisional definitions and open research gaps rather than presenting them as settled universal terminology.


## Research deepening — Synthesis 01

- Added a cross-linked research synthesis connecting early New York writing, Bronx oral histories, tag/throw-up/piece distinctions, subway-car formats, selected style terminology and generator implications.
- Added and attributed further primary/institutional and scholarly sources: Joe Austin, Bronx County Historical Society oral histories, Anna Waclawek, Abram Coetsee and MFA Boston.
- Recorded disputed/secondary attributions and open primary-source verification tasks rather than presenting them as settled fact.


## Research deepening — five specialist dossiers

- Added source-led dossiers on PHASE 2 and bubble lettering; TRACY 168, Wild Style and inter-letter connections; RAMMELLZEE and KASE 2; 3D and blockbuster lettering; and women writers in early New York.
- Distinguished historical crew/name usage from later visual style terminology.
- Preserved disagreements around invention/priority claims and documented underrepresentation.
- Added explicit generator design inferences while keeping them separate from historical evidence.
- Cross-linked the new dossiers through the research index and related files.


## Research deepening — subway transition and Europe

- Added a source-led account of New York’s Clean Car/Clean Train campaign, the spring 1989 graffiti-free declaration and the continued cultural life of writing beyond subway cars.
- Added a regional account of 1980s European style writing, focusing on Amsterdam, Paris, Cologne-Düsseldorf and Hamburg.
- Distinguished documented policy milestones from broader cultural claims and attributed retrospective firsts.
- Documented transnational circulation through media, travel, exhibitions, crews and writer contacts.
- Updated the research index and cross-links.


## Research deepening — lettering, blackbooks and aerosol practice

- Added a structural vocabulary and composition model for graffiti lettering, based on Daniel Berio’s computational research and qualified as analytical rather than universal practitioner terminology.
- Added a dossier on blackbooks as sketch space, peer-learning environment, social object and archive, using Janice Rahn’s ethnography and Getty documentation.
- Added a material-culture dossier on aerosol cans, valves, caps, spray patterns and surface interaction, distinguishing manufacturer retrospectives from ethnographic and academic sources.
- Added explicit NIGHTSHIFT data-model and generator implications without presenting them as historical facts.
- Updated the research index.


## Research deepening — pair logic and handstyle movement

- Added a contextual model for letter-pair compatibility, anchor zones, connection types, occlusion and whole-word validation.
- Added a handstyle dossier covering gesture trajectories, stroke order, velocity, motor dynamics and gesture-first versus shape-first generation.
- Grounded movement-centric findings in Daniel Berio and Frederic Fol Leymarie’s computational research; explicitly labelled pair-logic rules as NIGHTSHIFT engineering hypotheses.
- Updated the research index and related-file links.


## Research deepening — alphabet test matrix and glyph variants

- Added a 26-letter structural test matrix and per-glyph construction checklist.
- Defined synthetic regression words, glyph-level and word-level acceptance criteria, provenance fields and a staged implementation sequence.
- Grounded computational methods in Berio et al.'s StrokeStyles and AutoGraff research while clearly separating NIGHTSHIFT design inference from historical claims.


## Research deepening — semantic glyph construction library

- Added a technical specification for semantic glyph graphs, stroke primitives, junction/topology relationships, counters/apertures, width profiles and connection anchors.
- Defined per-glyph graph templates, an authoring workflow, validation requirements and a staged path from the five existing authored masters to a complete alphabet.
- Grounded computational concepts in StrokeStyles, Sketching and Layering Graffiti Primitives, and AutoGraff; distinguished NIGHTSHIFT engineering proposals from historical claims.


## Build 0.6 implementation audit — glyphs and SVG layers

- Audited the actual prototype glyph maps and SVG render pipeline.
- Recorded counter/fill-rule and render-layer inconsistencies, background-colored counter patches, decorative bridge/join diagnostics, and the distinction between presentation presets and structural style grammars.
- Added a normalized glyph-data proposal, remediation sequence and render-layer regression matrix. No prototype code was changed in this audit commit.


## Architecture decision — Claude-led integrated Three.js generator

- Recorded the project owner's decision to delegate production generator implementation to Claude with Three.js integrated into the actual generator workflow.
- Clarified that Build 0.6 is a reference prototype, not the final architecture; do not build another HTML/JSON-only generator as the end product.
- Retained editable vector geometry and SVG interoperability, with HTML as a possible shell and JSON as a possible project-data format.
- Updated contributor guidance, architecture, project brief, roadmap and AI handoff so future implementation briefs align with this direction.


## Autonomous research workflow

- Added a persistent autonomous work prompt for the ChatGPT research/specification role, defining uninterrupted deliverables through the A–Z glyph contract, system responsibility map, Claude implementation brief and review package.
- Linked the work prompt from the AI handoff so future sessions can resume the same workflow without re-establishing instructions.


## Glyph master specifications — A, B, G, R, S

- Added detailed source-code-grounded specifications for the five existing custom contour records.
- Defined per-letter semantic construction proposals, identity invariants, counter/aperture handling, candidate anchors, variant families and isolated/pair/word test cases.
- Explicitly separated verified v0.6 code facts from engineering proposals and unverified visual quality; no visual certification is claimed.


## Normalized glyph data contract — A–Z

- Added a versioned conceptual contract separating semantic glyph graphs, editable vector contours, counters/apertures, metrics, anchors, style variants, maturity/provenance and derived render state.
- Defined deterministic regeneration, structured validation issues, SVG/Three.js synchronization principles and migration requirements for the v0.6 legacy glyph data.
- Kept uncalibrated measurements explicitly pending rather than inventing production metrics.


## Generator responsibility map

- Defined subsystem ownership and interfaces for semantic glyph construction, style grammar, composition solving, integrated Three.js editing, vector/SVG interchange, project persistence and diagnostics.
- Resolved the D-003/D-009 architecture relationship: Three.js is a first-class live editor surface, while canonical semantic/vector state remains authoritative and edits flow through model commands.


## Glyph review package and Claude handoff

- Added the A–Z review package with maturity inventory, pair/word-context matrices, style-family proof requirements, automated checks and human review criteria.
- Added the phased Claude implementation brief for Build 0.7, including canonical model, topology, integrated Three.js editor, composition solver, SVG/persistence, test coverage and explicit release gates.


## Research deepening — initial style grammar specifications

- Added a four-family style grammar dossier for Bubble/Throw-up, Blockbuster, Straight Letter and Wildstyle Study.
- Grounded the terminology and structural observations in Gottlieb's expert-classification research, Macdonald's ethnography, Joe Austin's historical study and DAIM's practitioner interview.
- Explicitly documented disagreement over letterform versus piece-style categories.
- Separated letterform grammar, composition grammar, practice/form context, surface and rendering treatment in the product model.
- Added construction parameters, constraints, failure states and acceptance tests while marking implementation rules as NIGHTSHIFT design inference.
- Updated the central style taxonomy and Claude handoff references.


## Style grammar compatibility and parameter contract

- Added independent profile axes for letterform grammar, composition grammar, practice/form context, surface and rendering.
- Defined compatibility levels, parameter ownership and dependency graphs for Bubble, Straight/Block, Compact, Block-fit and Interlocking behavior.
- Distinguished hard topology/identity constraints from soft preferences and specified override/validation behavior.
- Defined explicit preset serialization and compatibility test fixtures.


## 2026-11-14 — A/B/G/R/S construction handoff

- Added a Claude-ready glyph-specific implementation specification and machine-readable contract.
- Documented exact v0.6 contour counts, provisional component proposals, topology distinctions, anchor review requirements and registered operation IDs.
- Specified topology-consistent rendering, typed Three.js edits, acceptance fixtures and maturity gates.
- No production glyph geometry, visual review, calibration or implementation is claimed by this documentation update.


## 2026-11-14 — Specification integration audit and work order

- Added a persistent ChatGPT research/specification work order with dependency-ordered deliverables and role boundaries.
- Audited the A/B/G/R/S handoff against the glyph parameter, construction and geometry contracts.
- Verified all 25 registered parameter operations have matching semantics and declared write targets.
- Clarified G's intended aperture identity versus unresolved legacy-import classification; the aperture-width operation now has explicit classification and calibration preconditions.
- No runtime implementation or visual approval is claimed.


## 2026-11-14 — Claude 0.7A implementation ticket pack

- Broke the first A/B/G/R/S implementation slice into seven dependency-ordered tickets with explicit acceptance criteria and failure behavior.
- Separated repository reconnaissance, legacy import, semantic mapping, geometry validation, topology-correct rendering, proof sheets and the first Three.js command loop.
- Linked the ticket pack from the roadmap, implementation brief and research index. No implementation completion is claimed.


## 2026-11-14 — A–Z, style grammar and solver/generator work packages

- Added a staged A–Z glyph authoring plan with neutral construction briefs, topology risks, wave priorities and maturity gates.
- Added a first supported style grammar slice with independent axes, resolver-only behavior and honest capability statuses.
- Added relationship solver and procedural generator integration readiness with safe relationship phases and deterministic four-concept acceptance.
- Added machine-readable alphabet authoring contract and Claude ticket pack 0.7B/0.8A.
- Marked specification work packages W02.1–W02.5 complete in the ChatGPT work order. No additional glyph geometry, production implementation or visual approval is claimed.


## 2026-11-14 — BLACKBOOK ARCHIVE information architecture and pilot

- Added archive audiences, multi-axis taxonomy, navigation, entry layout, learning paths, capability-based generator links and UX brief.
- Added six source-linked editorial pilot drafts: handstyle, bubble lettering, Wildstyle, wholecar, aerosol caps and letter anatomy.
- Added Claude implementation tickets for content schema/pipeline, search/navigation, visual learning, generator bridge and ingame integration.
- Pilot content remains draft; claim-level source verification and image-rights review are explicitly outstanding.


## 2026-11-14 — BLACKBOOK ARCHIVE research deepening

- Added a six-record NYC source register with source limitations, inspected scope, access dates and rights cautions.
- Added a historical evidence map covering multiple origins, writing culture vs. policy, the 1989 transit-fleet milestone, blackbook preservation and institutional recognition.
- Added six further draft archive entries on writing, blackbooks, Clean Train, sequential train photography, preservation networks and institutional recognition.
- Added archive regression cases for historical nuance, source integrity, image rights, search, navigation and capability-gated generator handoff.
- Chalfant Smithsonian record remains provisional because direct page retrieval failed; no image rights are inferred. No archive runtime or tests are claimed as implemented/executed.



## 2026-11-14 — Cross-domain test preparation

- Added glyph-level stress cases for A/B/G/R/S counters, apertures, joins and identity.
- Added 12 pair-level relationship probes, eight controlled word fixtures, grammar isolation tests and generator determinism/rejection tests.
- Extended proof-sheet recommendations for negative-space masks, clearance, maturity, grammar isolation and rejected candidates.
- Test cases are prepared for Claude implementation; no execution or maturity promotion is claimed.



## 2026-11-14 — Martha Cooper and German graffiti research

- Added a dedicated Martha Cooper dossier and identified the Martha Cooper Library at URBAN NATION as a core research gateway for rare books, fanzines and 1980s/1990s graffiti periodicals.
- Added a German scene history dossier with a substantial Dortmund/Ruhrgebiet section, alongside Berlin, Hamburg, Munich, Cologne/Düsseldorf and eastern Germany.
- Added a source-attributed writer/crew register covering Too Strong, ATOM ONE / Der Lange, Pure Doze / DOZE, Silo Nation, TUF/TRD, ODEM, DAIM and Ma'Claim participants.
- Clarified that Silo Nation is treated as a hip-hop community/network and jam culture, not automatically as a graffiti crew; ATOM ONE and Pure Doze are separate people.
- All entries remain research drafts. Crew memberships, dates and image rights require further item-level verification.



## 2026-11-14 — German scene Blackbook content and QA

- Added nine German-scene archive drafts: Dortmund Style, Silo Nation, Too Strong, ATOM ONE / Der Lange, Pure Doze / DOZE, DAIM, Ma'Claim, ODEM and Martha Cooper Library.
- Added twelve regression fixtures covering entity distinctions, regional scene coverage, aliases, source confidence and rights handling.
- Kept Silo Nation distinct from graffiti crews and ATOM ONE distinct from Pure Doze.
- Content and tests remain editorial/test-design deliverables, not runtime implementation or publication approval.



## 2026-11-14 — Additional German scene research

- Added research on Stylefile as a German publication platform, 1UP, Berlin Kidz, MOSES & TAPS, LOOMIT, OZ and CAN2.
- Added six Blackbook draft entries and ten further archive regression fixtures.
- Added City of OZ and scholarly context to avoid flattening OZ's work into sensationalist press accounts.
- DARKO, VANDALZ and THE FÖNS are recorded as unresolved leads only; no unverified profiles or crew affiliations were invented.




## 2026-11-14 — German publication and archive bibliography

- Added a publication-level source map for *EINE STADT WIRD BUNT*, DECADES Vol. 1, Stylefile and the Martha Cooper Library.
- Indexed five Stylefile issue records at differing evidence levels; explicitly preserved the conflicting Stylefile 1 date rather than silently reconciling it.
- Added ten publication, OPAC, provenance and rights regression fixtures.
- Specific Martha Cooper Library holdings remain unclaimed until exact OPAC records are inspected.



## 2026-11-14 — Hamburg magazine bibliography

- Added source-graded serial-publication records for Daily Bombs, Dosenspuk, Beastie Boyz, BACKSPIN, Sketches and Rock 'n' Roller.
- Preserved the BACKSPIN 1993/1994 date conflict and title spelling variants pending primary issue inspection.
- Added Hamburg-specific archive regression fixtures.



## 2026-11-14 — Berlin DECADES trilogy bibliography

- Added separate bibliographic records for all three DECADES volumes (1990–2020).
- Recorded publisher-listed portrait subjects and historical framing with attribution.
- Added regression tests preventing the trilogy from being flattened or its curated name lists treated as complete rosters.


## 2026-11-14 — 0.7A-T01/T02: canonical glyph registry (first production code)

- Added the T01 reconnaissance report and implementation plan (`docs/IMPLEMENTATION_PLAN_0_7A.md`) and decision D-011 (browser-native ES modules, Node test runner, dependency-free canonical model).
- Added `tools/extract-v06-paths.mjs` and the hash-verified legacy snapshot `data/legacy/v06-glyph-paths.json` (exact v0.6 path strings with line locators).
- Added the canonical glyph registry (`src/glyph/`): A/B/G/R/S as `x.master` at `authored-contour`; 21 letters as `x.provisional`, reference-only. Stable glyph/variant/contour/segment/node/negative-space IDs.
- A/B/R inner paths imported as provisional counters (B: upper/lower by measured position); S `none-in-master`; G `apertureStatus: interpretation-required` with no synthesized geometry.
- Added a schema/integrity validator (maturity requires passed reviews; legacy geometry drift and snapshot hash checks).
- New measured findings: A's counter has the same winding as its outer contour; D/O/P/Q carry undeclared multi-subpath topology.
- Tests: 22 passing (`npm test`). The v0.6 prototype is unchanged.

### Known limitations

- No geometry/topology validation yet (self-intersection, containment, clearance): ticket T04.
- No semantic components, anchors or calibrated metrics yet: T03 and later calibration.
- No renderer or editor yet; the modules have not been run in a browser.


## 2026-11-14 — 0.7A-T03: semantic overlays and topology declarations

- Added the A/B/G/R/S semantic overlay (`data/semantic/abgrs-semantic-overlay.v1.json`, `src/glyph/semantic-overlay.js`): contract component proposals with stable IDs, junction candidates, identity-invariant and counter-protection constraints, declared topology signatures.
- Only counter boundaries are mapped to geometry; all other components are `provisional-unmapped` with reviewable candidate segments and a stated basis. Geometry is unchanged.
- G aperture: explicit `interpretation-required` record with observations and blockers; `glyph.G.set-aperture-width` is gated and cannot commit.
- Generated identity/topology report: `docs/reports/T03_TOPOLOGY_REPORT.md` (`npm run report:topology`).
- Added a headless-browser smoke test (`npm run test:browser`); the model runs unchanged in Chrome with identical geometry hashes.
- Tests: 37 passing.


## 2026-11-14 — 0.7A-T04: geometry validator vertical slice

- Added the geometry validator (`src/glyph/validate-geometry.js`) running all 10 contract stages, with certified curve flattening, exact line predicates, Jordan-curve crossing certificates, containment, fill-rule evaluation, negative-space classification, clearance measurement (closest points, error bound, filled/unfilled side) and identity checks.
- Validator profile `data/validator-profiles/legacy-v06.v1.json`: numerical parameters only; no calibrated thresholds, so clearance is measured and reported, never passed or failed.
- Results: A/B/G/R/S pass all hard checks; 25/26 letters pass; provisional Q fails with an undeclared crossing (tail). G's unfilled space is proven exterior-connected; its aperture stays unclassified. A's counter needs `evenodd`.
- Contract fixtures implemented as tests (render parity deferred to T05; channel corridor analysis deferred).
- Semantic overlay 1.1.0 records the G connectivity proof.
- Report: `docs/reports/T04_VALIDATION_REPORT.md` (`npm run report:validation`). Tests: 61 passing.


## 2026-11-14 — 0.7A-T05: topology-correct monochrome renderer

- One derived render model (outer contours + declared counter holes, re-oriented for fill-rule independence) feeds SVG fill/outline and Three.js meshes (`src/render/`, `src/editor/three-glyph.js`).
- Holes are genuine: no background-colour painting. Invalid (Q) or undeclared (D/O/P) topology is refused with structured errors.
- Raster proof in headless Chrome: counters show light, dark and textured surfaces exactly in SVG and Three.js; silhouettes agree outside a 1-px edge band; the legacy paper-colour patch is detected as a negative control. Proof sheet and manifest in `docs/reports/proof/T05/` (`npm run proof:render`).
- Added `three@0.187.0` as a pinned dependency used only in `src/editor/` (D-012).
- Tests: 72 passing.


## 2026-11-14 — 0.7A-T06: proof sheets, review package and test page

- Proof run `run.0.7A-T06.1693b6ee52ef` in `docs/reports/proof/T06/`: manifest per contract, checksums, per-glyph validation reports, SVG plates (glyph identity + thumbnails, semantic/topology diagnostics, 12 pair and 8 word fixtures). `npm run proof:run`.
- Mixed fixtures are marked `partial-provisional-coverage`; unrenderable provisional letters (D, O, Q) appear as explicit missing slots with reasons.
- Review records (`src/proof/review.js`): protocol rubric enforced, review stored separately from automated results, maturity only proposed, never applied.
- Build-free test & review page `review/index.html` (live A–Z, SVG + Three.js viewer, word tester, plates, review form with JSON export).
- GitHub Actions CI (`.github/workflows/ci.yml`): unit tests, artifact freshness checks, headless-browser tests.
- Tests: 86 passing.


## Research deepening — Martha Cooper Library catalogue verification

- Added an exact-title OPAC record check for *Eine Stadt wird bunt* (MCL 0003815) and Katrin Kaiser's *Graffiti in der gesellschaftlichen Kontroverse* (MCL 0003386).
- Recorded catalogue metadata and displayed holding status separately from inspected publication content and image reuse rights.
- Documented the MCL's closed-stack/reference-library access model and the live OPAC server limitation encountered during this pass.
- Left serial-title holdings unconfirmed pending exact-title/issue searches against a functioning catalogue.

- Follow-up exact-title search identified the MCL holding *Stylefile — blackbook — sessions* (record 0003185, 2003); classified as a book, not a *Stylefile Magazin* issue.


## Research deepening — Hamburg periodical network and Stylefile continuity

- Added a source-graded dossier linking Daily Bombs, Dosenspuk, Beastie Boyz and Backspin through editor/writer biographies published by EINE STADT WIRD BUNT.
- Recorded Daily Bombs #13 as a late-2025 issue reported in January 2026, without implying continuous publication since 1992.
- Verified Stylefile #61 (2025 COMEBACKfile) and #62 (ROBOTfile, release 2026-11-01) against official publisher product pages; documented the publisher's own account of the 2025 trademark restart.
- Kept retrospective zine catalogues at discovery/secondary evidence level and added issue-level verification and image-rights tasks.


## Research deepening — Dortmund Style and Ruhrgebiet

- Added a source-backed dossier on Dortmund writing from 1983 onward, TUF, the 1987 *Da kukse wa* publication, block-letter tendencies, trainwriting context and the 1994–1998 compositional development recalled by ATOM ONE.
- Translated the evidence into a provisional Dortmund Block grammar study with explicit hypothesis labels, calibration questions and human-review gates.
- Preserved distinctions among crew, person, publication, style and hip-hop network; no image reuse rights are inferred.


## Research deepening — Dortmund visual corpus and archive access

- Mapped *Da kukse wa* (1987) as a period piece / wall / scene document and *ALL SURFACE* (2022) as a separate tag / handstyle corpus.
- Added VR-009 to the visual-reference database with item-level rights cautions and a prohibition on copying identifiable tags or pieces into generator templates.
- Recorded the Dortmund U / ILOVEGRAFFITI digital access route and its current browser-verification limitation; no image inspection or reuse is claimed.


## Research deepening — Dortmund tagging archive and bibliographic verification

- Added a bibliography and provenance dossier for *ALL SURFACE* and *Da kukse wa* using the Deutsche Nationalbibliografie and institutional Dortmunder U / Stiftung Historische Museen Hamburg records.
- Preserved the *ALL SURFACE* page-count discrepancy (238 pages in the DNB vs. 244 in specialist retail and museum event descriptions) instead of silently selecting one.
- Strengthened reprint provenance for *Da kukse wa* while keeping the retailer's “identical except preface” claim uncollated.
- Clarified that the Amsterdam influence narrative is an attributed account and that tag contributors must not be conflated with TUF membership.


## Research deepening — Dortmund scholarly style analysis and oral-history source map

- Added the official Springer records for Harald Hinz's Dortmund local-style chapter and Rahel H. Grothus's longitudinal MASON analysis in *Dirty Hands* (2022).
- Recorded the accessible summary's three formal attributes (sharp contours, consistent stem thickness, opaque fill) as a provisional, non-universal style hypothesis.
- Extracted dated first-person source leads cited by Hinz (SHARK, 30 January 2020; Krell/COLE/CHANA, 14 February 2020; David Radon, 9 December 2020) without inventing interview content.
- Added Laura Maria Lintzen's 2025 ethnography as a current, broader German scene-history source; full chapters remain access-limited.
- No images, signatures or copyrighted chapter figures were copied; full-text inspection and practitioner review remain open.


## Research deepening — Dortmund oral-history documentary access

- Recovered accessible English-subtitled video routes for *The Rise of Graffiti Writing — Dortmund, Berlin & Frankfurt* and *Writing on Trains: Dortmund & Frankfurt*.
- Cross-checked the documentary trail against Harald Hinz's 2022 chapter, which cites SHARK's 30 January 2020 communication and the series.
- Added an episode access map and a timecoded claim-verification protocol; no interview statements are quoted or inferred before viewing.


## Research deepening — Dortmund MASON longitudinal publication corpus

- Added source mapping for *Graffiti Dortmund: Die Kunst der Sachbeschädigung* (1996), *MASON — The Essence of Writing 1986–2019* (2020) and Grothus's 2022 longitudinal study.
- Added VR-010 with bibliographic metadata, access routes and item-level rights cautions.
- Kept the individual MASON corpus separate from city-level style claims; no third-party Issuu upload or preview was treated as licensed source material.


## Research deepening — Dortmund oral history and visual chronology

- Added ATOM ONE #040 and TWISTER / JEZUS / PRIDE #059 as first-person interview source routes, with their editorial topic summaries and transcription limitations.
- Identified *IRON CITY — Graffiti Dortmund* (2002) as a key regional visual chronology covering advertised material from 1983 through the early 2000s.
- Added VR-011 and a source-graded dossier; kept audio claims and image-level observations unverified until direct inspection.
- Clarified that Episode 21's description and the separately linked “Writing on Trains” YouTube upload are not yet proven to be the same numbered episode.


## Research deepening — Dortmund trainwriting contemporary sources, 1997–1999

- Inspected *BOMBER* magazine #14 (October–December 1997), including its review of *Rolling Thunder 001* and *King of the Line*.
- Inspected the dated *Endstation* #14 report “Dortmund - Haupt Bahn Hof” (8 March 1999), preserving its claims about 1996–1999 activity and 1998 security / cleaning changes as attributed reporter statements.
- Located an MCL catalogue search result for *IRON CITY* (2002), but the catalogue server was unavailable on opening; current holding status remains unconfirmed.
- Added VR-012 and a contemporary-source dossier; no photographs were copied and no unverified totals were promoted to facts.



## Research deepening — Dortmund moving-image archive and media access

- Added a provenance dossier for *Rolling Thunder 001*, *King of the Line* and the unresolved *Graffiti Dortmund 1994* film lead.
- Located a current specialist retailer listing for a used *Rolling Thunder 001* VHS, with seller-supplied MASmedia / SHARK TV production metadata; cross-checked its 40-minute Dortmund trainwriting description against the 1997 *BOMBER* review.
- Recorded the *King of the Line* ISBN lead and separated contemporary interface description from secondary catalogue metadata.
- Preserved the 1994 Google Video reference as an unresolved historical link; no surviving copy or original ID is claimed.
- Added VR-013. No media has been watched, copied, digitized or cleared for reuse.



## Research deepening — Dortmund publication bibliography and visual corpus

- Added a source-audited dossier distinguishing *Da kukse wa* (1987), *Graffiti Dortmund: Die Kunst der Sachbeschädigung* (1996), *IRON CITY* (2002), the MASON retrospective (2020) and *RIO — The Process of Writing* (2023).
- Recorded the 1996 title's unresolved 80-page (ILOVEGRAFFITI 2009) versus 160-page (retail catalogue) discrepancy; no extent was silently selected.
- Documented the low-resolution Issuu preview trail without treating historical free viewing as a license or current access guarantee.
- Added VR-014; page-level visual inspection and item-level image permissions remain outstanding.



## Research deepening — *Da kukse wa* 2020 reprint access

- Verified original 1987 publication roles and interviewees against Marianne Brentzel's author page and excerpt.
- Confirmed the 2020 reprint / online brochure provenance through the official Dortmunder U *I WAS HERE* exhibition page.
- Located a current specialist-retailer listing for the 36-page German A4 landscape second edition (€75, listed in stock at time checked); page count and “identical except preface” remain seller claims pending collation.
- Added VR-015 and a dedicated access dossier; no images were copied and no reproduction rights inferred.


## Research deepening — Dortmund 1987 local writing glossary

- Extracted the six-term “Writer-ABC” from Marianne Brentzel's official *Da kukse wa* excerpt: black-book, charakter, getting fame, piece, tag and whole car.
- Mapped terms to distinct archive/practice, figurative, motivation, artwork/lettering and train-format concepts; no universal definitions or generator parameters inferred.
- Added a dedicated glossary dossier, cross-reference in GRAFFITI_FORMATS.md and VR-016.


## Research deepening — Dortmund *ALL SURFACE* tagging and handstyle corpus

- Added a dedicated dossier for *ALL SURFACE – Tagging in Dortmund* (2022), recording publisher metadata, advertised 1980s/1990s tag corpus and attributed SHARK / Amsterdam recollection with explicit evidence limits.
- Added VR-017 and an item-level inspection protocol separating tags/handstyles from pieces and train formats.
- Identified Stadtarchiv Dortmund / Archive.NRW as a contextual photograph, film and press archive route; recorded the online CC BY-SA 4.0 statement without assuming that a specific graffiti holding exists or that off-site items share that license.
- No book pages or images copied; no signature cloning or reuse rights inferred.


## Research deepening — INGRID database and Dortmund image corpus route

- Identified the DFG-funded University of Paderborn / KIT INGRID database as a free scholarly access route with more than 100,000 annotated graffiti records on the official project page and explicit Dortmund coverage in research literature.
- Preserved corpus-size snapshots from DBIS and a 2023 research article rather than forcing one total; added a stratified Dortmund query and item-level rights protocol.
- Recorded the JavaScript-only database interface and timed-out SPARQL endpoint as access limitations; no Dortmund records or images were inspected.
- Added VR-018 and a separate MK&G Dortmund urban-photography context route (VR-019); explicitly did not claim graffiti content or reuse rights for those contextual photographs.


## Research deepening — INGRID ontology, annotation and licensing

- Inspected the official INGRID ontology and illustrated research manual; documented its dimensions for graffiti type, lettering style, design elements, context, materiality, technique, language/function, chronology and provenance.
- Recorded the human annotation method and the manual's explicit caution about ambiguity in style and genre labels.
- Clarified the 2023 article's licensing report: original images CC BY-SA 4.0, generated metadata CC0, knowledge graph CC BY 4.0, subject to current item-level credit and license checks.
- Added a proposed INGRID-to-NIGHTSHIFT crosswalk as a research aid only; no editor implementation or record-level visual analysis is claimed.


## INGRID promoted to P1 — corpus coverage, rights and editor research workflow

- Promoted INGRID to NIGHTSHIFT's foundational research stream rather than treating it as one source among many.
- Added the INGRID → NIGHTSHIFT ontology crosswalk and Dortmund-first research workflow, including image-level distinctions, annotation depth, missingness, near-duplicate handling and stratified sampling.
- Corrected corpus metrics: official page approx. 150,000 images / 99,962 annotated as of July 2023; 2023 article approx. 136,000 photographs across nine named cities including Dortmund; July 2022 graph snapshot 130,689 graffiti resources / 178 cities / 682,748 image files. These are distinct snapshots and units.
- Clarified public subset and license layers (images CC BY-SA 4.0, metadata CC0, graph CC BY 4.0 in the 2023 paper); commercial product use requires written rights clarification.
- No Dortmund query result count or record-level visual sample is claimed yet.


## 2026-11-14 — INGRID Dortmund SPARQL query pack (W02.32)

- Inspected the official INGRID-KG SPARQL query catalogue and its documented examples for city/date, type, style, carrier medium, technique, colour and lettering text.
- Added six Dortmund-adapted SPARQL templates: corpus count, recording-year distribution, type distribution, lettering-style distribution, technique × medium and a manual-inspection sample.
- Recorded the endpoint execution failure in the current research client as an access limitation, not as endpoint downtime; no Dortmund result counts are claimed.
- Added explicit safeguards for recording date vs. creation date, missing annotation values, collection bias, and type/style distinctions.


## 2026-11-14 — INGRID query audit and C01 kickoff

- Re-audited the Dortmund SPARQL query pack against the official INGRID-KG query catalogue (examples 18, 20–23, 31–32) and the upstream `dice-group/Ingrid` RDF converter.
- Identified a namespace discrepancy between the catalogue's `grfo:` query examples and the converter's `grfp:` annotation-property namespace. Marked dependent queries provisional pending live graph confirmation.
- Recorded two public-endpoint access failures and local DNS failure; no result counts are claimed.
- Opened GitHub issue #4 for Claude's C01 / 0.7A-T07 canonical Three.js edit loop, with required behavior and acceptance criteria.


## 2026-11-14 — 0.7A-T07: first end-to-end editor command loop

- Editor store and command bus (`src/model/`): typed command envelopes, expected-revision checks, atomic validate-then-commit, canonical patches, undo/redo through the validator, preview without persistence, save/load.
- Editor page `editor/` (Three.js): drag contour nodes of A/B/G/R/S with live provisional preview, commit on release, rejection with reasons and scene restore, Escape cancel, nudge buttons/arrow keys, undo/redo, zoom/pan that never touches the model, save to browser/file.
- First enabled operation `contour.move-node` (D-013); all parameter operations remain disabled until calibrated.
- 0.7A first-slice release gate met. Proof: `docs/reports/proof/T07/`. Tests: 99 passing plus scripted browser edit loop. Closes C01 (#4).


## 2026-11-15 — C02 wave 1: authored C, D, O, P, Q

- New authoring snapshot `data/glyphs/authored/c02-wave1.v1.json` (original, Claude-authored, review pending) and importer `src/glyph/import-authored.js`; the v0.6 bases remain as reference-only second variants.
- C (classified exterior aperture with an authored mouth construction), O, D, P and Q (one enclosed counter each, Q with an explicit tail) pass all hard checks. All 26 letters now validate and render.
- Semantic overlay 1.2.0 adds component proposals and identity profiles for the five letters; reports, proof run, test page and editor follow the authored set automatically.
- Report: `docs/C02_GLYPH_AUTHORING_REPORT.md`. Tests: 111 passing plus browser tests.

## 2026-11-15 — C02 wave 2: authored E, F, H, I, L, T masters

- `data/glyphs/authored/c02-wave2.v1.json`: bar-and-stem masters normalised to the family (stems 26, bars 23, shared 59–81 middle band); v0.6 bases kept as reference-only variants.
- Semantic overlay 1.3.0 with component proposals, junctions and identity profiles; new decidable identity check `no-enclosed-counter`.
- 16/26 letters authored; GHOST is fully authored. Reports, T06 proof run and T07 editor proof regenerated.
- Tests: 118 pass; browser SMOKE, REVIEW-PAGE and EDITOR-PASS.

## 2026-11-15 — C02 wave 3: authored K, M, N, V, W, X, Y, Z masters

- Diagonal letters constructed from parallel stroke edges at a perpendicular thickness of 25 (`tools/lib/wave3-construction.mjs`, verified against the committed paths).
- Overlay 1.4.0 with components that partition every outline; junction kinds `branch` and `crossing`.
- 24/26 letters authored; all six word fixtures are fully authored. Tests: 123 pass; browser smoke, review page and editor pass.


## 2026-11-15 — C02 wave 4: authored J, U masters (C02 authoring complete)
- `data/glyphs/authored/c02-wave4.v1.json`: original masters for U (two stems, base curve with a wall of 23) and J (stem with a left hook). Both end exactly at the baseline.
- Overlay 1.5.0: components and junctions for J and U.
- All 26 letters now have an editable authored master; none is reviewed.
- The `OP_NOT_EDITABLE` protection test now runs on the pure v0.6 import.
- Tests: 126 passing plus browser tests (smoke, review page, editor).

## 2026-11-18 — C03: style grammar resolver (Bubble, Straight, Blockbuster; Wildstyle study)
- `src/style/resolver.js` and `src/style/polygon.js`, with contract `contracts/style-resolver.v1.json`. Styles change the monochrome geometry of the authored masters through registered, validated, deterministic operations. Every step is reported with status and reason.
- Axes are kept separate: letterform and composition change geometry; practice context and rendering do not.
- Wildstyle is a study mode: interlocking is skipped until C04.
- Proofs and report in `docs/reports/proof/C03/` (`node tools/proof-styles.mjs`); 7 new tests. Report: `docs/C03_STYLE_RESOLVER_REPORT.md`.

## 2026-11-15 — C06: THE BLACKBOOK ARCHIVE, first edition

- Executed immediately after C01 under the owner-approved sequencing override (C02–C05 deferred, not cancelled).
- Content pipeline:
  - `research/archive/entries/` (27 entries), `TIMELINE.md` (20 events) and `LEARNING_PATHS.md` (4 paths) are compiled by `npm run archive:build` into `data/archive/archive.v1.json`, with 96 claims and 32 cited sources.
  - The validator rejects unsourced claims, dead links, leads in published entries, placeholders, unknown capabilities and invalid bridge parameters.
- Archive UI `archive/`:
  - Pages: start, search with aliases and type/region filters, entry detail with claim sheets, timeline, scenes, learning paths with progress, A–Z, sources.
  - German interface, English entry text.
  - Responsive and accessible; offline via service worker and bundled OFL fonts.
- Original SVG diagrams are rendered at build time; seven diagrams, two of them from NIGHTSHIFT's canonical glyph geometry.
- Editor bridge contract 1.0.0 (`src/bridge/editor-bridge.js`, `docs/EDITOR_BRIDGE_CONTRACT_01.md`):
  - Four verified capabilities (anatomy, contour edit, word tester, proof sheets) with receivers in `review/` and `editor/` and a return link to the archive.
  - Three future capabilities are shown as unavailable (C03–C05).
- The T07 editor proof was re-run because `editor/editor.js` gained the bridge receiver; it passes with all 13 steps.
- Tests: 123 passing; `tools/archive-smoke.mjs` covers 40 views at 360 px, 27 claim sheets and 4 bridge targets. Proof: `docs/reports/proof/C06/`.
- Pages: the archive is deployed at `/archive/`; the site root now links archive, review page and editor.

## 2026-11-15 — C06: complete German edition of the archive

- Owner decision: the archive is completely German; a complete English edition follows after C07 (roadmap section “Sprachausgaben”, D-015).
- Edition-aware pipeline:
  - entry sources in `research/archive/de/`, output `data/archive/archive.v1.de.json` (schema 2.0, `language: "de"`);
  - German section headings are parsed (`SECTION_HEADINGS`);
  - NYC ledger claims are cited through German entry claims and are no longer shown verbatim in English.
- All entries, claims, timeline, paths and diagram labels rewritten in German.
- IDs aligned with the 30-entry launch plan where possible: `history.modern-name-writing`, `history.global-circulation`, `scene.paris-banlieue`.
- New entry `concept.local-terms` and new path `path.how-the-archive-remembers`. Totals: 28 entries, 110 claims, 5 paths.
- Fixed: the section “Woran man es erkennt” (formerly “How to recognize it”) was never rendered because of a key mismatch; a test now guards this.
- Editor bridge 1.1.0 adds German descriptions.
- Tests: 125 passing; the archive smoke covers 42 views, 28 claim sheets and 4 bridge targets.

## 2026-11-15 — C06: archive revised against styleguide; content merged with claim/source matrix

- UI follows `BLACKBOOK_ARCHIVE_STYLEGUIDE_01.md` and `ARCHIVE_DESIGN_SYSTEM_01.md`:
  - dark ink environment, paper reading sheet, one accent, no per-type colours;
  - nine primary sections, breadcrumbs, phone menu;
  - status vocabulary §5;
  - WCAG AA contrast test.
- Archive schema 2.1: claims cite the central claim/source matrix and the Dortmund audit register (`matrix:ID`); strength, status, main source and limitation are shown per claim.
- 34 existing claims linked to registers. New draft entries: Wildstyle, Aerosol, Getting Up/Bombing; DOR-05 on Dortmunder Style. Totals: 31 entries, 128 claims.
- Tests: 128 pass; archive smoke covers 51 views and 31 claim sheets; proofs on phone, tablet and desktop.

## 2026-11-19 — Integration of open branches; shared status file

- PR #19 merged all open Claude work into `main`: editor freeze fix (#10), C02 waves 1–4, C03, Creator 0.1/0.2 (#6, #11–#13, #17, #18), C06 Blackbook Archive (#8) and the Academy A study, A–Z reference sheets and gallery (#14–#16). Tests: 184 passing plus all browser checks.
- New `docs/STATUS.md` as the single current project state for ChatGPT, Claude and the owner.
- `AGENTS.md`: shared Git workflow (branch + pull request for code, data, contracts and assets; ChatGPT may commit research/spec documents in `research/` and `docs/` directly to `main`; at most one stacking level, status update per PR, `Agent:` commit trailer); codebase constraints updated to the actual module stack. `CLAUDE.md`, `docs/AI_HANDOFF.md` and `docs/ROADMAP.md` point to the status file.

## 2026-11-19 — Style Library Phase A: neutral proof plates

- New proof run `docs/reports/proof/style-library/phase-a-01/` (brief: `docs/lettering/style-library/CLAUDE_TASK_PHASE_A_PROOF_PLATES_01.md`): monochrome, effect-free comparison of Neutral, Straight, Bubble and Blockbuster (= Straight + Block-fit) for A/B/G/R/S, the A/B/G/R/S pair fixtures and the word fixtures (ABRA first), plus thumbnails, an operation/validation report, manifest, checksums and a blank review template. Wildstyle is recorded as skipped (C04) and not drawn.
- Builder `src/proof/style-run.js`, runner `tools/proof-style-plates.mjs` (`npm run proof:styles`, `--check` in CI), tests `tests/style-proof-run.test.js` (9).
- Measured, not gated: Bubble keeps 16–20 % of the counter area of A/B/R, Blockbuster 44–47 %. Human review pending; nothing promoted.
- Review decisions now include `unsure` and `cannot-assess` (`src/proof/review.js`, owner request on #22); only `pass` can support a maturity proposal.
- Owner review (19 Nov): technical proof accepted, no visual or stylistic acceptance. Straight and Blockbuster need a new letterform concept; Bubble defects stay open (`CLAUDE_TASK_C03_BUBBLE_BOUNCE_GATES_01.md`). Maturity stays `rendered` for the base operations; all 38 templates remain `documented-draft`.

## 2026-11-19 — C03 Bubble counter safety and Bounce collision safety (Issue #24)

- Resolver 1.1.0, contract `nightshift.style-resolver@1.2.0`: Bubble tries its inflation candidates strongest first and logs each with stable reason codes; new operation `letterform.bubble.counter-safety` rejects candidates whose counters keep less than 40 % of their neutral area or 60 % of their neutral opening (largest inscribed circle). Provisional, reject-only, uncalibrated. A/B/P/R now inflate by 5, D/O/Q by 7, glyphs without counters by 9.
- `src/style/negative-space.js`: counter area, opening and wall clearance (from the validator) per counter; apertures report connectivity, throat `not-evaluable`.
- `src/style/render.js` word layout 1.1.0: Bounce tests transformed contours of every earlier glyph (intersection / tangency / too-close / safe / authorised overlap), steps right until safe, and returns a placement report (`layoutWordWithReport`). Overlap only through a declared relationship (instance IDs, region, layer). Neutral layout unchanged.
- Proof run `docs/reports/proof/style-library/phase-a-02/` (before/after plates, negative-space and placement reports). Phase A-01 is frozen and checked by checksum.
- Tests: `tests/style-safety.test.js` (9), `tests/style-proof-run-a02.test.js` (4); the old Bounce test that required overlapping letters was replaced. Total 207.
- Known limitation: mixed inflation distances make words uneven in mass. Owner review required; nothing calibrated.

## 2026-11-19 — Letterform Comparison Library: Gate 0 architecture decision

- `docs/lettering/style-library/ADR_LETTERFORM_COMPARISON_LIBRARY_GATE0_01.md` (proposal): typed sidecar under `research/archive/comparison/` read by the existing archive builder (no Markdown entries, no second app), separate output `data/archive/comparison.v1.de.json`, routes under `#/vergleich` hanging off „Stile & Buchstaben“ and „Bildarchiv“, validation and pilot gate, deterministic migration of the PR #25 manifest (8 review-status and 9 rights spellings mapped to enums; free-text glyphs not migrated), German display fields, test plan. No code, UI or data migration.

## 2026-11-19 — Letterform Comparison Library: Gate 1 (data contract) and Gate 2 (object browser)

- Contract `contracts/letterform-comparison.v1.json`; typed sidecar `research/archive/comparison/` (sources, specimens, observations, findings) migrated once and deterministically from the PR #25 manifest (`legacy/` snapshot, `MIGRATION_REPORT_01.json`): 18 sources, 39 specimens, review status (8 spellings) and rights (9 spellings) mapped to enums, credits/dates/places/identifiers structured, every original value kept in `raw`.
- `src/archive/comparison.js` validates IDs, references, enums, glyph eligibility, source independence, rights (no image URLs, no embedding without clearance), German display text and capability links; `tools/archive-build.mjs` writes and checks `data/archive/comparison.v1.de.json` (display fields only).
- Archive UI: `#/vergleich` (overview, counts, pilot-gate status), `#/vergleich/fundstuecke` (search and filters by review state, archive, decade, place, rights), `#/vergleich/fundstueck/<id>` (provenance, status, „Originalquelle öffnen“; no third-party image). Entry points from „Stile & Buchstaben“ and „Bildarchiv“; offline cache v3.
- Tests: `tests/archive-comparison.test.js` (13); archive smoke covers the new routes (phone/desktop, filters, search, no images, original-source link). Proof screenshots `docs/reports/proof/comparison/`; C06 proof re-captured.
- Glyph comparison (Gate 3) stays closed: 0 eligible glyph observations. Nothing was inferred from free-text notes.

## 2026-11-19 — Comparison pilot gate counts archives/platforms

- Owner decision: the glyph-comparison pilot gate requires 20 eligible glyph observations from at least 3 different archives/platforms (`contracts/letterform-comparison.v1.json` 1.1.0, `minIndependentInstitutions`). Several source records of one platform (e.g. two forum threads) count once. Current state: 12 observations from 3 source records / 2 platforms; gate closed.
- Fixed CI after PR #31: missing `visualState` on `ALT-WOSHE-M-MAMMOUTH-01`; count test recomputes from source files.
- Research for the comparison library is done by ChatGPT only (owner decision); Claude reviews and integrates.

## 2026-11-19 — INGRID observations reviewed (PR #34 follow-up)

- Built and checked PR #34: 48 specimens, 20 eligible glyph observations from 3 platforms before review.
- Independent check of the six INGRID glyphs against the German original of the INGRID manual (printed p. 62; the English p. 64 link returns HTTP 404 and was replaced): K, R (DERK) and R, M (ReMS) hold; DERK D (no vertical stem, description does not match the form) and ReMS S (only readable through the manual's transcription) are set to `draft` with a review note, and so is the dependent finding `FND-D-COUNTER-CONNECTIVITY-01`. Queue entries downgraded to candidate.
- Result: 18 eligible glyph observations from 3 platforms; pilot gate closed; Gate 3 not unlocked.

## 2026-11-19 — INGRID manual reproductions no longer count (owner decision); PR #38 integrated

- PR #38 (ChatGPT) adds Rali C and X (Bombing Science); accepted on ChatGPT's inspection (owner decision; the forum blocks automated access).
- Owner decision: the INGRID manual examples (DERK, ReMS; 699×290 / 523×150 px) are previews, not high-resolution inspections. Both specimens set to `image_preview_seen`; their four glyph observations parked as `draft` with a review note; queue entries back to candidate.
- Build: draft glyph observations may now stay on specimens that are not (or no longer) eligible; eligibility is enforced for published records only. New test.
- Result: 16 eligible glyph observations from 2 platforms; pilot gate closed; Gate 3 not started.
