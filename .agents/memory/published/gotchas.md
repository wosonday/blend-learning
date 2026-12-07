# Known Gotchas

## 1. Local Environment (Verified 2026-12-06)

- **`blender` CLI not found on PATH or `C:\Program Files\Blender Foundation`:** Before running headless `bpy` scripts, ask the User for the installed Blender executable path (or Microsoft Store/Steam/portable path) or install Blender.
- **`ruff` not found on PATH:** Python 3.13.12 is installed, but `ruff` needs to be installed (`pip` / `uv`) before running Python lint checks.
- **Not a Git repository yet:** `D:\Project\blend-learning` has no `.git` directory; initialize with `git init` only when the User wants version control enabled.

## 2. Blender to Three.js Pitfalls

- **Tone Mapping & Lighting Mismatch:** Blender's AgX/Filmic view transform differs from Three.js defaults; enable `THREE.ACESFilmicToneMapping` (and match environment/IBL intensity) when comparing Blender renders to Three.js viewports.
- **glTF ORM Channel Packing:** glTF 2.0 packs Occlusion (`R`), Roughness (`G`), and Metallic (`B`) into one texture; mismatched Blender shader node links will silently produce overly shiny or flat surfaces in Three.js.
- **Unapplied Scale & Inverted Normals:** Exporting unapplied negative/non-uniform scales from Blender flips face winding or skews normal matrices in Three.js.

## 3. Tooling and Context Pitfalls

- **`gemini-api` 20 MB Inline Limit:** Requests with `-i` larger than 20 MB (base64 included, ~14 MB raw) fail; upload heavy videos/bundles first with `gemini-api files upload <path>`.
- **Prompt-Cache Cliff on Raw Images in `agy`:** Loading many `.png`/`.jpg` viewport screenshots directly into a long `agy` session invalidates prompt caching and increases latency; offload visual QA to `gemini-api analyze` or a read-only subagent returning text-only findings.
- **`gemini-api image` Free Tier `0 RPD` (`gemini-nano-banana-2.1`):** Image generation on the Free Tier `GEMINI_API_KEY` may return `429` (`limit: 0 requests per day`); use the built-in `image-generator` subagent or a billing-enabled key instead.
