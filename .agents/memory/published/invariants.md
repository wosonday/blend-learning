# Project Invariants

## 1. 3D Pipeline Invariants

1. **Coordinate System & Units:** Blender uses Z-up; glTF 2.0 (`+Y Up`) and Three.js use Y-up. Always keep **1 unit = 1 meter** across Blender and Three.js.
2. **Clean Transforms Before Export:** Apply Rotation and Scale (`Ctrl+A` / `bpy.ops.object.transform_apply`) before exporting `.glb` so non-uniform scales do not distort normals, bounding boxes, or Three.js child transforms.
3. **Color Space Discipline:** In Three.js, renderer output and color/albedo/emissive textures use `THREE.SRGBColorSpace`; non-color data maps (normal, roughness, metallic, ambient occlusion, height) remain linear (`THREE.NoColorSpace`).
4. **Explicit GPU Resource Disposal:** Every Three.js lab/component that allocates `BufferGeometry`, `Material`, `Texture`, `WebGLRenderTarget`, `OrbitControls`, or `WebGLRenderer` must explicitly call `.dispose()` on unmount/scene switch to prevent WebGL memory leaks.

## 2. Engineering and Harness Invariants

1. **Code Hygiene (`harness:code-hygiene`):** `try/catch` and `try/except` belong only at the 4 documented core boundaries (I/O & parsing, orchestrator per-item fault isolation, OS/process/resource cleanup, UI/WebGL error boundaries) — never in pure math/geometry functions or tests. Zero dead code, speculative wrappers, or new lint bypasses (`eslint-disable`, `@ts-ignore`, `# noqa`, `# type: ignore`).
2. **Naming Discipline:** Standard English, verb-first function names (`camelCase` TS/JS, `snake_case` Python `bpy`, `is`/`has`/`can`/`should` for booleans).
3. **`gemini-api` CLI Safety:** Always pass `--no-interactive`, never send `.env*` or secrets on free-tier keys, and treat outputs as advisory until verified locally.
4. **Memory Governance:** Update `HANDOFF.md` (<= 30 lines) at session checkpoints; confirm with the User before modifying `published/decisions.md` or `published/invariants.md`.
