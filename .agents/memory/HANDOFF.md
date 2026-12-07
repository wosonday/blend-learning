# Session Handoff

- **Status (2026-12-07):** Removed all EO satellites (`eoSatellites.ts`) and Earth click/probe interaction (`galaxyInteraction.ts`, probe logic in `hydroGlobe.ts`), centered the camera and OrbitControls permanently on the **Sun `(0, 0, 0)`** (`Solar Galaxy` 108 units & `Inner Orbit` 44 units in `createGalaxyScene.ts` & `galaxyPresets.ts`), concentrated star density inside the coplanar spiral galaxy (`42,000` spiral stars vs `4,000` outer background stars in `backgroundGalaxies.ts` & `galaxyField.ts`), and boosted galaxy brightness + opacity (`nebulaOpacityScale: 0.78`, `starOpacityScale: 1.65`, `nebulaDisk.ts` color `*1.62` / alpha `0.78`, `galaxyShaders.ts`, `bloomStrength: 0.28`).
- **Verified Commands:** `npm run typecheck`, `npm run lint` (`--max-warnings 0`), `npm test`, and `npm run build` in `D:\Project\blend-learning`.

## Next Steps

1. Run `npm run dev` locally to view the Sun-centered Solar System surrounded by the bright, dense 42,000-star spiral galaxy.
2. Decide next step: add 3D hydrological cycle layers/particles onto Hydro-Globe or port into `wosonday.id.vn`.
