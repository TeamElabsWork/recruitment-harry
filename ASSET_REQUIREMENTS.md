# Asset requirements

This file lists every asset the site uses, where it comes from, and what the
society still needs to provide before launch.

## 1. What is real content and what is a placeholder

All editorial content lives in [src/config/site.ts](src/config/site.ts) and
[src/config/houses.ts](src/config/houses.ts). Every value that needs real E Labs
information is wrapped as `{ value, placeholder: true }`. The site renders a
visible pencilled "placeholder" note next to it until the flag is removed.

Replace these before launch:

| Item | Where | Notes |
| --- | --- | --- |
| Recruitment contact email | `SITE.contactEmail` | Currently `recruitment@example.edu` |
| University name | `SITE.university` | Shown in Legacy and the footer |
| Social profiles | `SITE.socials` | An empty `href` hides the link |
| Timeline entries (4) | `TIMELINE` | Real years, titles, descriptions, and an optional photo path |
| Project artefacts (4) | `PROJECTS` | Name, description, technologies, team, links, photos |
| Privacy wording | `RECRUITMENT.privacyNote` | Confirm it matches the society's real data-retention practice |
| Letter signatory | `RECRUITMENT.signatory` | Defaults to "The E Labs Recruitment Team" |

No statistics, dates, member counts or testimonials were invented. If the
society wants any of these, they must be added from real records.

## 2. Photographs the society should supply

| Purpose | Path | Format | Size |
| --- | --- | --- | --- |
| Timeline photos | `public/images/legacy/<name>.webp` | WebP (or JPG) | 1600×1067 (3:2), under 250 KB |
| Project photos | `public/images/projects/<name>.webp` | WebP (or JPG) | 1600×1067 (3:2), under 250 KB |

Set the path (without `/public`) in the matching `TIMELINE[i].image.value` or
`PROJECTS[i].images.value`, and set `placeholder: false`. Until then an empty
archival frame is shown, never a stock photo.

Use only photos the society owns or has permission to publish. Get consent
from the people who appear in them.

## 3. Images included in this build

These are original illustrations generated for this project (OpenAI image
generation through the Codex CLI, December 2026). They were prompted to avoid
franchise characters, crests, logos, text and real places. They are
"wizarding academy" in mood only. Before launch, confirm the image tool's
terms allow your intended use.

| File | Size | Used by |
| --- | --- | --- |
| `images/houses/software.webp` | 1536×1024 | House showcase: Software backdrop |
| `images/houses/hardware.webp` | 1536×1024 | House showcase: Hardware backdrop |
| `images/houses/creativity.webp` | 1536×1024 | House showcase: Creativity backdrop |
| `images/houses/outreach.webp` | 1536×1024 | House showcase: Outreach backdrop |
| `images/scenes/archive.webp` | 1536×1024 | Legacy opening |
| `images/scenes/artefact-hall.webp` | 1536×1024 | Hall of Artefacts backdrop |
| `images/scenes/sorting-chamber.webp` | 1536×1024 | Sorting Ceremony backdrop |
| `images/scenes/diary-desk.webp` | 1536×1024 | Recruitment backdrop |
| `images/props/sorting-artefact.webp` | 900×900, transparent | Sorting artefact (armillary) |
| `images/props/envelope.webp` | 1200×800, transparent | Confirmation sequence |
| `images/props/wax-seal.webp` | 600×600, transparent | Confirmation sequence, letter |
| `images/props/quill.webp` | 1200×800, transparent | Diary left page |
| `images/props/candles.webp` | 1200×800, transparent | Spare; not currently placed |
| `images/textures/map-parchment.webp` | 1536×1024 | Map paper |
| `images/textures/letter-parchment.webp` | 1024×1536, transparent edges | Confirmation letter |
| `images/textures/leather-cover.webp` | 1024×1024 | Diary cover and boards |

The source PNGs were converted to WebP at quality 78–85. Total weight is about 2.3 MB.
Each image is lazy-loaded where it sits below the fold.

## 4. 3D: what exists and what does not

**No 3D model files (GLB/GLTF) are used, and none were created.** Everything in
the hero chamber is built in code:

- architecture, the gate, rings, petals, gears, pins, serpents, candles and
  lanterns: procedural geometry in `src/lib/three/geometry.ts` and
  `src/components/chamber/*`;
- stone, flagstone and metal surfaces: tileable PBR textures generated in the
  browser at load time (`src/lib/three/proceduralTextures.ts`);
- engraving, runes and glow: custom GLSL (`src/lib/three/materials.ts`,
  `src/shaders/*`);
- house crests in the showcase: extruded shapes from `crestGeometry.ts`.

### Optional upgrades (not required)

If a 3D artist is available, these would add the most fidelity. Each would
replace a procedural part one for one.

| Asset | Suggested path | Budget |
| --- | --- | --- |
| Serpent sculpture (one, mirrored) | `public/models/chamber/serpent.glb` | ≤ 25k tris, Draco, 1K PBR |
| Gate insignia (E monogram) | `public/models/chamber/insignia.glb` | ≤ 8k tris |
| Candle with wax drips | `public/models/chamber/candle.glb` | ≤ 600 tris (instanced ×96) |
| Lantern | `public/models/chamber/lantern.glb` | ≤ 3k tris |
| Scanned stone and metal sets | `public/textures/<set>/{albedo,normal,orm}.ktx2` | 1K, KTX2/Basis |

Models must be original or licensed for commercial use. Do not use fan-made
models of film props.

## 5. Audio

All sound is synthesised live with the Web Audio API (`src/lib/audio.ts`):
ambience (drone, air, candle crackle) and effects (wand, gate, unlock, page,
seal and others). No audio files ship, and sound is off until the visitor turns it on.

Optional recorded replacements:

| Sound | Path | Format |
| --- | --- | --- |
| Chamber ambience loop | `public/audio/ambience.ogg` + `.mp3` | 60–90 s seamless loop, -20 LUFS |
| Gate opening | `public/audio/gate.ogg` + `.mp3` | ≤ 4 s |

Use only original or properly licensed recordings. No film soundtracks or
soundalikes.

## 6. Fonts

Cinzel Decorative, Cormorant Garamond, EB Garamond and Inter are loaded with
`next/font/google`. They are self-hosted at build time under the SIL Open Font
License, so nothing else is needed.
