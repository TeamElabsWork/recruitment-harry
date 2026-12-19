# Implementation progress

Last updated: 14 December 2026.

## Status by phase

| Phase | Scope | Status |
| --- | --- | --- |
| 1 | Architecture, design tokens, fonts, stores, loading registry | Done |
| 2 | Preloader (real progress, engraved crest, skip, lightweight option) | Done |
| 3–4 | Hero: real-time 3D chamber, mechanical gate, scroll choreography, "Enter the Chamber" | Done |
| 5 | Wand cursor, navigation, procedural sound (off by default), smooth scroll | Done |
| 5b | Serpent's Vault (second section): supplied standalone three.js scene in a frame | Done |
| 6 | Map of the grounds: unfolding parchment, ink drawing, footsteps, hidden ink | Done |
| 7 | Four houses showcase: 3D crests, particles, house backdrops, domains, join CTA | Done |
| 8 | Legacy and timeline; Hall of Artefacts with catalogue dialog | Done (content is placeholder) |
| 9 | Sorting Ceremony: 8 questions, visible weights, explained result | Done |
| 10 | Enchanted Diary: 5-step application, page turns, handwritten validation | Done |
| 11 | API route, Postgres schema, confirmation letter (envelope → seal → letter) | Done |
| 12–13 | Mobile, accessibility and performance passes | Partly done (see below) |

## How each part was verified

All checks ran in headless Chrome (Playwright) on the development laptop, which
has an RTX 4060 GPU using Direct3D 11 through ANGLE.

- `npx tsc --noEmit`: no errors.
- `npm run lint`: no problems.
- `next build`: succeeds. `/` is prerendered as static; `/api/recruitment` is dynamic.
- **Hero:** screenshots at scroll progress 0, 0.3, 0.62, 0.8 and 0.9, at
  1600×900 (high tier) and 390×844. Frame rate measured at about 128–166 fps at
  1600×900 and DPR 1 on this laptop only. **This is not a claim about other hardware.**
- **Reduced motion:** the hero becomes a short static scene and the map shows
  already drawn. Legacy content is visible without animation; the sorting
  agent checked this by script.
- **Sections:** map, houses, legacy, artefacts and sorting were screenshotted at
  1600×900 and 390×844 at several points in each animation. The sorting quiz was
  completed using only the keyboard.
- **Application flow:** driven end to end at 1440×900 and 390×844:
  - cover opens and validation annotations show;
  - choosing a house filters its disciplines;
  - the review page shows all answers;
  - a missing consent is caught;
  - submission succeeds, followed by the confirmation sequence;
  - a duplicate roll number returns the applicant to page I with the error on that field.
- **API**, tested against a local PostgreSQL 18 database:
  - insert → 201 with a reference;
  - duplicate email → 409;
  - invalid body → 422 with an error per field;
  - honeypot → 200 with nothing stored;
  - cross-origin → 403; non-JSON → 415;
  - no `DATABASE_URL` → 503 with a clear message;
  - 6th attempt within 10 minutes in production mode → 429.
- **Secrets:** the client bundles in `.next/static` were searched for the
  connection string and the `DATABASE_URL` name. Neither appears.

## Not yet verified

- **Real phones and low-end GPUs.** Mobile was only emulated on the desktop GPU.
  The quality tiers and the automatic downgrade exist, but their thresholds have
  not been tuned on real devices.
- **Lighthouse, Core Web Vitals and bundle analysis** have not been run. The
  client chunks total about 2.4 MB before compression; most of that is three.js
  and the 3D scene, loaded after first paint.
- **Screen readers.** The site was built with semantic structure, labels,
  live regions and focus management, but not yet tested with NVDA, VoiceOver
  or TalkBack.
- **Safari and Firefox.**

## Known issues and limitations

- **Content:** timeline, projects, contact email, university and social links
  are clearly marked placeholders. See [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md).
- **3D models:** no GLB files are used or included. The chamber is entirely
  procedural. See section 4 of [ASSET_REQUIREMENTS.md](ASSET_REQUIREMENTS.md)
  for optional upgrades.
- **Rate limit:** kept in memory per server instance and skipped in development.
  On serverless hosting, add a platform rate limit too.
- **Navigation:** while the Sorting Ceremony is in view, "Our Houses" is
  highlighted. This is intentional: there is no separate nav item for the ceremony.
- **Houses showcase:** at the exact midpoint between two houses, the text column
  is briefly empty.
- **Map:** on mobile, the footprints render small, about 7×15 px.
- **Dev-only warnings:**
  - `THREE.Clock` deprecation, from @react-three/fiber;
  - "image detected as LCP" for lazy backdrops, which appears only when a test
    jumps straight to a section.

## The Serpent's Vault

The second section embeds `public/scenes/serpent-chamber.html`. This is a standalone
three.js page supplied by the team; its only change is that mouse-wheel zoom is turned off,
so the wheel scrolls the site. It loads three.js and the Draco decoder from public CDNs
(jsdelivr, gstatic), so it needs an internet connection. It also requests the optional
`public/scenes/models/serpent-skull.glb` and logs a harmless 404 when that file is absent.

Its code builds Quidditch brooms, a Golden Snitch, a Hogwarts-castle painting and
"Hogwarts letters". These are franchise-specific motifs and conflict with the
brief's rule against Harry Potter assets. Review them before a public launch.

## Next steps

1. Replace placeholders with real E Labs content and photographs.
2. Create the production database and run `db/schema.sql`. Set `DATABASE_URL`
   in the host's environment settings.
3. Test on two or three real phones, including a mid-range Android. Adjust the
   tier thresholds in `src/lib/device.ts` if needed.
4. Run Lighthouse and a screen-reader pass, then fix what they find.
5. Optional: commission the 3D models and recorded audio listed in the asset
   requirements.

## Round: motion-graphics pass, new set pieces, loading performance

**New sections** (page order: hero, vault, map, houses, legacy, **fable**, **duel**, projects, sorting, **whisper**, recruitment, footer):
- `src/components/fable/`, *The Fable of the Three Relics*: an original tale told as a papercut shadow theatre, scrubbed by scroll. It deliberately avoids the franchise's "three brothers" story, symbol and gifts.
- `src/components/duel/`, *The Duel*: an R3F arena with two procedurally modelled wands whose green and red beams collide. There is an SVG fallback for lite mode or no WebGL. A lost WebGL context is rebuilt; the fallback is used only after 3 losses.
- `src/components/whisper/`, *The Whispering Diary*: handwriting inks in, soaks into the paper and dissolves, then a reply writes itself. It is driven by WebGL paper shaders, falls back to 2D canvas, and also accepts typed input.

**No photos below the map.** Legacy, projects, sorting, recruitment and the footer now use procedural or animated graphics only. Unused webp files were removed from `public/images`. What remains is the map's photographic paper, desk, compass, ink blot and wax seal, plus `vault-poster.webp` (the no-WebGL/lite still).

**Loading** (headless Chrome, RTX 4060, 1440×900, production build; my measurements):
- **Preloader time:** 15.3 s → 13.4 s.
- **Worst main-thread freeze during preload:** 2.9–4.6 s (dev) → about 2.4 s (production).
- **Worst frame during the reveal:** about 0.3 s. Previously the 1.5 s shader-link stall landed inside the reveal.
- **Fixes:**
  1. The hero warms up shaders for render targets as well as the canvas (`ChamberScene` ShaderWarmup), and the canvas does not render until compiling is done.
  2. The first frames render before the task reports done.
  3. The chamber's PBR textures are generated in a Web Worker (`src/lib/three/textureWorker.ts` and `textureKernels.ts`).
  4. The preloader writes progress to the DOM with no per-frame React render, its SVG blur filter is gone, and its ambient motion is CSS on the compositor.
- **Remaining costs:** the vault's `heightToNormalTexture`, about 1.1 s, still runs on the main thread (in its iframe, which shares the process), and some late shader variants still link.

**Section fps at 1× CPU** (production build, wheel scroll; avg / worst frame):

| Section | Avg fps | Worst frame |
| --- | --- | --- |
| chamber | 53 | 333 ms |
| vault | 52 | 439 ms |
| map | 60 | 92 ms |
| houses | 53 | 53 ms |
| legacy | 58 | 108 ms |
| fable | 57 | 286 ms |
| duel | 57 | 261 ms |
| projects | 54 | 275 ms |
| sorting | 61 | 19 ms |

Not yet re-measured at 4× CPU throttle on a quiet machine.

## Round: Codex of Disciplines, one diary, slimmer Legacy

- **The Codex of Disciplines** (`src/components/disciplines/`): the motion graphics for the 15 domains, ported from the old E-Labs site and restyled in gilt and sepia. Domain data comes from `houses.ts`, which follows the prerequisites PDF. The section has:
  - an intro constellation;
  - house tabs with one animated plate per discipline;
  - a path of four seals;
  - a link to download the PDF.
- **Statistics removed from two visuals:** the old site's figures ("10K+" community reach, "12,400" active users) were replaced with wording, because they could not be verified.
- **Legacy:** the portrait gallery and the chronicle timeline are gone. Their files were moved out of the project, so the section is now the opening plus the grimoire.
- **One diary:** the Whispering Diary is now the closed state of the Enchanted Diary, in the recruitment section. "Open the diary" fades it out and brings the same book in, open at the application pages. The standalone whisper section was removed from the page.
- **Hero:** guarded the GSAP calls for overlay elements that were removed earlier. This clears the "target not found" warnings.
- **Checks:** `tsc`, `eslint .` and `next build` pass. The dev-server console sweep shows only the library's THREE.Clock deprecation warning.
- **Frame rates:** the codex agent measured them on the dev server: 57–60 fps while scrolling. Each plate change has one slow frame (about 50 ms) in dev mode. Not re-measured on a production build.

## Round: preloader logo, faster loading, codex and sorting merged

- **Logo fix:** each path in `ElabsLogo` began with a relative `m`. When the preloader joined the nine rays into one path, every ray was placed relative to the end of the previous one, so they scattered. All path starts are now absolute (`M`).
- **Wand duel warm-up:** shaders are now compiled for the EffectComposer's HalfFloat target instead of the canvas. Shader programs depend on the target they draw into, so the first real frame used to recompile everything synchronously. The first warm-up render went from 1338 ms to 411 ms on the dev server.
- **Preloader ending:** shorter hold (650 → 320 ms), shorter ember dissolve (1.8 → 1.3 s) and a faster overlay fade.
- **Measured** on the production build, headless Chrome, RTX 4060, 1440×900, three runs:
  - preloader on screen: about 12.2 s before, 8.5–9.7 s after;
  - worst main-thread stall during loading: 2.3 s before, about 0.7 s after.
- **Codex and sorting merged:** `CodexOpening` (the constellation) now comes before the Sorting Ceremony. Scrolling gathers the 15 stars into an orb, the orb drops away, and the ceremony's armillary blooms out of it (the scrubbed `data-arrive` scale). The plates, the seal path and the call to action follow the ceremony, in section `#codex`.

## Round: loader stuck at 99%, smoother loader

- **Stuck at 099:** when the page opened scrolled down (the browser restores scroll position, and dev hot reloads do too), the hero canvas was off screen. Its render loop never started, so the shader task stayed at 0.9 (98.7%).
  - Fix: `ExperienceCanvas` keeps rendering until the warm-up frames are done, even off screen.
  - Safety net: the Preloader finishes by itself if progress stalls at 90% or more for over 5 s.
  - Verified: reloading while scrolled down now finishes in about 6.3 s on the production build; before, it never finished.
- **Smoothness:** while scenes compile, the main thread still has stalls of 0.4–0.65 s: React mounting the page, the vault iframe building, and shader compiles.
  - The loader no longer animates on the main thread. The progress ring and engraving spark (both rAF-driven) are replaced by a CSS-rotated comet along the ring. The logo now fills with light through transform transitions.
  - Verified: during a deliberate 1.5 s main-thread block, the comet and the fill kept moving (compositor screenshots).
  - The percentage number is still updated by JavaScript, so it can pause during a stall.
- **Load time:** preloader 8.7–8.8 s on the production build, headless, RTX 4060.

## Round: one shared ceremony circle, and one book

- **CeremonyStage** (`src/components/sorting/CeremonyStage.tsx`): the codex opening and the Sorting Ceremony now play in front of a single sticky rune circle. Desktop only, the circle draws in and turns while the stars gather into the orb, then opens out as the armillary blooms. Neither section draws its own circle any more.
- **One book:** the Charter (formerly `legacy/Grimoire.tsx`, now moved out of the project) is the cover of the Enchanted Diary.
  - The tooled-leather `CharterCover` swings open on its spine as the book scrolls into view. On desktop the closed book shows only its right half.
  - The diary starts writing only once the cover is open: `WhisperingDiary` takes `held`, `cover` and `leftNote`.
  - The mission line from `LEGACY.mission` is written on the left page, on desktop only.
  - Legacy is now its opening plus the account of the society.

## Round: tuning for integrated laptop GPUs and phones

Measured on an AMD Ryzen 7 8840HS laptop with **Radeon 780M integrated graphics** (1280×800 at 1.5×), production build, headless Chrome on the real GPU. The "phone" profile is 390×844 at 3×, touch, with the CPU throttled 4×. It runs on the same laptop GPU, so it approximates a mid-range phone; it is not a real-device measurement. The phone numbers vary by ±5 s between runs.

| | Before | After |
| --- | --- | --- |
| Laptop: preloader | 15.9 s | 13.7 s |
| Laptop: chamber / houses | 30 / 43 fps | 51 / 46 fps |
| Laptop: whole-page scroll | 45 fps, 103 janky frames | 52 fps, 37 janky frames |
| Phone: preloader | 46.8 s | 28.5 s |
| Phone: worst main-thread freeze | 8.1 s | 2.5 s |
| Phone: whole-page scroll | 11 fps | 19 fps |

Changes:
- **Tiers** (`src/lib/device.ts`): integrated laptop GPUs (Intel UHD/Iris/Arc, AMD Radeon Graphics/Vega/7x0M) start on medium instead of high. Weak phone GPUs (older Mali/Adreno, PowerVR) start on low. All canvases share one `DPR_RANGE`; medium is capped at 1.25×.
- **Serpent's Vault**: the scene reads `?q=` and lowers its pixel ratio, shadow map and scale texture below high. The normal-map pass is about 5× faster, with the same output. Phones show `vault-poster.webp`, because the live scene is a second three.js runtime from a CDN with its own WebGL context. `?quality=high` still loads it.
- **Film grain**: the `mix-blend-mode: overlay` grain is dropped on medium and low (exposed as `html[data-quality]`). It is barely visible on the dark sections and was recomposited every frame over WebGL.
- **Fable**: the scroll timeline is built in chapter-sized steps, one per task, when the section is within three screens. Its ~200 tweens each force a style/layout pass, and built in one go they were the multi-second freeze.

Still open: the remaining phone load is mostly building and compiling the 3D chamber. Not yet tested on real phones.

## Round: shorter phone scroll, fitted vault still, sharper phone chamber

- **Shorter phone scroll:** the pinned sections' lengths now live in one table, `TRACK` in `src/config/site.ts`. On phones: chamber 300 → 210 svh, vault 180 → 150, fable 540 → 330, map 460 → 300, duel 300 → 190. The codex intro goes from 230 → 150; on phones it plays once and was holding about 1.3 screens of dead scroll. Desktop lengths are unchanged. The phone page is now 26 screens long instead of about 34.
- **Quicker scrub catch-up on phones:** chamber 1.1 → 0.45 s and map 0.8 → 0.45 s. With native touch scrolling, the long catch-up read as lag.
- **Vault on phones:** the poster is no longer cover-cropped, which filled the screen with the skull. It shows the whole skull and coil at about screen width, fades its top and bottom edges into the dark, and drifts slightly closer with scroll (transform only). The rings and focus brackets are centred on it.
- **Sharper chamber on phones:** phones have their own device-pixel-ratio range (`dprRange()` in `src/lib/device.ts`): low 0.85–1.1, previously 0.6–1. The film grain is off on phones. If weak phones stutter in the chamber, lower that floor first.
- **Apply Now (phones and tablets):** the button is slightly larger, with a brighter border and a gold halo that breathes through an opacity-only animation.
- Checked with `tsc`, `eslint` and `next build`, plus headless screenshots at 390×844, 3×. Not yet tested on a real phone.

## Round: budget (4 GB) phones

- **Detection:** any phone reporting <= 4 GB of memory is now the low tier (`detectDevice` in `src/lib/device.ts`). Chrome rounds 6 GB down to 4, so some 6 GB phones land here too. `isWeakPhone()` in `src/stores/experience.ts` means a phone in the low tier.
- **Chamber on weak phones:** one small-kernel bloom at 240 px tall instead of the full-resolution mipmap bloom chain, and no grade passes (`PostProcessing` `lite`).
- **Duel and diary on weak phones:** their 2D versions, so the chamber is the only WebGL scene.
- **SVG duel paused off screen:** its SMIL animations ignore CSS `animation-play-state`, so they ran from anywhere on the page and forced a restyle of the duel section every frame. `DuelFallback` now calls `pauseAnimations()` while it is off screen. Style recalculations per full scroll fell from about 14,300 to about 1,500.
- **Off-screen sections skipped on phones:** `OffscreenPause` also sets `content-visibility: hidden` (`[data-skip]`) on sections more than a screen away. Their content-box height is pinned first, and the page layout was checked identical with and without skipping. It starts 2.5 s after entering, re-measures on width changes only (URL-bar resizes are ignored), and refreshes ScrollTrigger if a section comes back a different height.
- **Last resort:** if a phone in the low tier runs below ~22 fps for about 7 s in a row, the site switches to the lightweight experience. 30 fps battery-saver phones don't trip it.
- **Measured** with an emulated 360×800 4 GB phone, 4× CPU slowdown and a full scroll, against the previous commit: about 17% less main-thread work (layer work 11.6 → 3.9 s, paint 3.8 → 2.2 s; style 9.7 → 11.7 s, because restoring a skipped section has a one-off cost) and JS heap 57–88 MB → 34–38 MB. GPU savings (bloom, one WebGL context) can't be measured on a laptop and are probably the biggest win on a real phone. Not yet tested on a real phone.

## Round: skills review (phone feel, motion, design/copy, accessibility)

Four read-only reviews (mobile-native / animation-performance, interrupt-ui, impeccable / taste-copywriting, accessibility-engineering), then the low-risk fixes applied:

- **Bugs:** "Leave the ceremony" now cancels the pending answer timer (the result and house pick could appear after leaving). Clicks during a diary page turn finish the turn instead of being dropped. The fading preloader no longer blocks clicks. The sound-levels popover opens upward inside the phone menu (it opened off screen).
- **Phone menu:** stops Lenis while open (the page behind scrolled), makes `main`/`footer` inert and moves focus to the first link, returns focus on close, closes items quickly, 48px hamburger. Visibility now flips instantly on open so focus can move in.
- **Phone feel:** no tap highlight; hover styles (`.btn-arcane`, `.btn-quiet`, `.ink-link`, `.diary-btn`, ghost, whisper send) only on hover-capable devices so taps don't leave them stuck; press states on `.btn-arcane` and `.diary-btn`; map wing hover ignores touch; map lens glow moves with transform; hero title no longer scrubs letter-spacing on phones (it re-wrapped mid-scroll); weak phones fade fable letters without the colour flash; fable grain off on low tier; split characters no longer keep `will-change` forever; horizontal scrollers contain overscroll; unused Cormorant 300 weight dropped; gallery tilt follows the pointer (90 ms) and settles slowly on leave.
- **Accessibility:** ink focus ring on parchment/diary/letter (gold was invisible); diary page turns move focus to the new page heading, or to the field with the error after a failed submit; house and discipline errors are focusable and announced; reduced motion also zeroes CSS delays; Escape in the sound popover returns focus; contrast raised on diary hints, "(optional)", character counter, placeholders, footer small print and sound panel numbers.
- **Copy:** discipline limit has a real message ("Choose up to four disciplines.") and the hint says so; "Four houses, one society."; "the House of …" in the letter; "fill in a short form"; "keep this to N characters or fewer"; Chamber capitalised and a real ellipsis in the preloader; review headings reuse the step titles.

Left for the owner (design decisions): pull-to-refresh, slower/faster menu and dialog timings, sub-12px labels site-wide, "domain" vs "discipline" wording elsewhere, the franchise house names in the fable vs the footer disclaimer, the sorting artefact's width/height animation.

## Round: laptop scroll and loading after going live (2026-12-20)

The live domain serves the same build as the old Vercel link (same files and JS, both measured about 41 fps), so the hosting was not the cause. Measured on this laptop (Ryzen 7 8840HS, Radeon 780M, plugged in), production build, headless Chrome on the real GPU, 1440×900 at 1×, medium tier, full wheel scroll:

| | Before | After |
| --- | --- | --- |
| Preloader | 15.9 s | 13.7 s |
| Whole-page scroll | 42.9 fps, 54 janky frames | 46.8 fps, 36 janky frames |
| Houses | 38 fps | 55 fps |
| Duel | 38 fps | 44 fps |
| Vault | 23 fps, worst frame 733 ms | 25–29 fps, worst frame about 500 ms |

Changes:
- **Chamber pixel ratio** (`ExperienceCanvas`, `PerformanceManager`): the adaptive pixel ratio was set on the R3F store, and the Canvas resets the store to its `dpr` prop on every re-render. Each reset resized the canvas and reallocated every post-processing buffer, about 1 s of stalls while scrolling the vault. The value now goes through the `dpr` prop, in 0.1 steps.
- **Houses colour** (`HouseShowcase`): `--house-glow` was set on the whole stage every frame of a hand-over, which restyled everything inside it (1.6 s of style work per scroll). It is now set only on the title row and the indicator, the two places that use it.
- **Off-screen sections skipped on laptops too** (`OffscreenPause`): `content-visibility: hidden` for sections more than a screen away, previously phones only. Checked that the page height and every section's position are identical with and without skipping, at the top, at the bottom and after scrolling back.
- **Vault overlay on the compositor** (`SerpentVault`): each rune ring is its own SVG on its own layer and rotates as a whole (rotating a group inside one SVG repainted about 120 ticks every frame); the drifting words, brackets and progress rail are promoted layers; the camera readout only touches the DOM when its text changes.
- **Vault build** (`public/scenes/serpent-chamber.html`): the five normal maps are computed in Web Workers (about 1.8 s off the main thread), height maps are drawn on CPU canvases (`willReadFrequently`) so reading them back no longer stalls on the GPU, and the build yields with timers instead of animation frames. `init()` waits for the workers before compiling, so the first frame is unchanged.
- **Tried and dropped:** sandboxing the vault frame to give it its own process. Chrome 159 kept it in the page's process anyway, and as a cross-origin frame it stopped receiving animation frames while off screen.

Still open:
- **Vault:** it is still the slowest section (GPU-bound with the page around it; 60 fps on its own).
- **Loading:** most of what remains is linking shaders behind the preloader: the chamber's post-processing variants (about 0.8 s), the environment map's PMREM shaders (about 0.4 s), and the duel and house scenes' warm-ups.

Real laptops usually run at 1.25–1.5× pixel ratio, so the GPU-bound numbers there are lower than these. Not yet measured on real phones.

### Second pass: section swap, phone duel, more scroll work (2026-12-20)

**Order:** the duel and the serpent vault swapped places. The page now runs hero, duel, fable, houses, map, vault, projects, and so on. `SECTION_IDS` and the menu groups follow the new order.

**Duel on phones:** in portrait, the wands sat outside the frame.
- 3D (`DuelCanvas`): on a tall screen the duellists stand closer together. Each frame, the camera turns and widens just enough to fit both wands from pommel to tip, damped so it never jumps.
- 2D fallback (`DuelFallback`): it has a separate tall layout with the wands near the centre.
- Checked with screenshots at 390×844 on both the 3D and the 2D path.

**Scroll** (same laptop and settings as above):

| | Previous pass | Now |
| --- | --- | --- |
| Whole-page scroll | 46.8 fps | 47.2 fps, 29 janky frames |
| Vault | 25–29 fps | 54 fps, worst frame 50 ms |
| Houses | 55 fps | 57 fps |
| Chamber | | 52 fps |
| Duel | 44 fps (old position) | 26 fps, worst frame 484 ms (was 950 ms) |
| Preloader | 13.7 s | 16.2 s (noisy between runs: 13.7–17.2 s) |

Changes:
- **Off-screen work** (`OffscreenPause`):
  - Animations now pause as soon as a section leaves the screen.
  - Sections are un-skipped half a screen ahead instead of a whole screen. This means the section below no longer paints while the one on screen scrolls.
- **Chamber draw calls** (`HangingLanterns`, `GateMechanism`):
  - Each lantern's iron and bronze parts are merged into one mesh each.
  - The gate's rivets and pin parts are merged.
  - About 8% fewer draw calls in the chamber.
- **Scroll timelines** (`WandDuel`, `SerpentVault`): pre-warmed once at setup. The first scroll into them no longer reads styles for every tween.
- **Hero and duel observers:** these no longer use a margin, so the chamber stops rendering as soon as it leaves the screen.
- **Promoted layers:** the duel's large words, shock ring and brackets, and the house numeral.

**Duel:**
- Frame by frame, the duel holds 60 fps while scrolling.
- Its average is pulled down by a few one-off hitches:
  - One as the chamber hands over.
  - Several as the fable below renders for the first time.
- Hiding the fable's paper and grain textures made no measurable difference. The cause of the slow first render of the fable is still open.
