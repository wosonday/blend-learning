# `gemini-api` CLI Workflow for 3D Learning (Blender + Three.js)

Adapted from `D:\.harnessing\agent-tutorial\docs\GEMINI-API-CLI.md` for direct **User + Antigravity (`agy`) + `gemini-api`** 3D graphics workflows.

`gemini-api` is a stateless, zero-dependency Go binary for the Gemini Interactions API. It authenticates via `GEMINI_API_KEY` (Google AI Studio) or Google Cloud/OAuth on a **completely separate quota and billing pool** from Antigravity (`agy`).

> **Core boundaries:**
> - **Separate quota pool:** Using `gemini-api` does not consume `agy` session limits.
> - **Advisory only:** `gemini-api` does not replace ESLint, `tsc`, `ruff`, unit tests, or User visual sign-off. Always verify API names, Three.js versions, and `bpy` operators locally before trusting generated claims.
> - **Secret & Free-Tier hygiene:** Never commit `GEMINI_API_KEY` to Git or logs, and never send `.env*`, proprietary keys, or private data through a **free-tier** `GEMINI_API_KEY` (AI Studio free tier may permit human review).

## 1. Setup and Verification (Windows)

Verified locally on this machine: `gemini-api 0.5.0` is installed on PATH.

```powershell
# Persist GEMINI_API_KEY for the current Windows user (run once, then reopen terminal)
[System.Environment]::SetEnvironmentVariable("GEMINI_API_KEY", "<YOUR_GEMINI_API_KEY>", "User")

# Verify credential source and CLI health without spending quota
gemini-api whoami
gemini-api --version
gemini-api generate "ping" --dry-run
```

Always pass `--no-interactive` in scripts or agent-invoked commands so `gemini-api` never stalls waiting on TTY prompts.

## 2. High-Value 3D Graphics Workflows

### 2.1. Visual Render and Viewport Critique (`analyze`)

Offload screenshot inspection so raw `.png`/`.jpg` frames do not bloat or invalidate `agy`'s prompt cache during long coding sessions:

```powershell
# Critique a single Blender render or wireframe screenshot
gemini-api analyze -i .\scratch\chair-wireframe.png `
  "Critique edge flow, quad topology, shading artifacts, and silhouette proportions." `
  --no-interactive

# Compare Blender ground-truth render vs Three.js WebGL viewport side by side
gemini-api analyze -i .\scratch\blender-cycles.png -i .\scratch\threejs-viewport.png `
  "List differences in orientation, scale, PBR roughness/metallic response, color space, and lighting." `
  --no-interactive
```

### 2.2. Reference Sheets, Moodboards and Texture Concepts (`image`)

Generate modeling references or seamless texture concepts for study exercises:

```powershell
# Orthographic turnaround concept for a modeling exercise
gemini-api image "Orthographic front and side blueprint of a stylized retro sci-fi lantern on neutral gray background, clean proportions" `
  --out .\scratch\lantern-ref.png --no-interactive

# Base procedural/surface inspiration (verify tileability before production use)
gemini-api image "Seamless brushed anodized aluminum texture map, top-down flat lighting, subtle micro-scratches" `
  --out .\assets\textures\brushed-metal-concept.png --no-interactive
```

### 2.3. Graphics Specs, Shader Papers, Changelogs and Logs (`analyze`)

Digest long glTF 2.0 specs, PBR papers, Three.js/Blender migration notes, or verbose compiler/Blender logs without loading tens of thousands of tokens into `agy`:

```powershell
# Extract equations and uniform requirements from a graphics PDF
gemini-api analyze -i .\docs\pbr-notes.pdf `
  "Summarize the BRDF terms, required uniforms, and GLSL implementation pitfalls." `
  --no-interactive

# Fetch public release notes locally, then extract breaking changes as JSON
Invoke-WebRequest "https://example.com/threejs-migration" -OutFile .\scratch\migration.html
gemini-api analyze -i .\scratch\migration.html `
  "Ignore navigation/chrome. Extract breaking API changes affecting MeshStandardMaterial, GLTFLoader, and ColorManagement as JSON." `
  --no-interactive --output-format json

# Group noisy Vite/TypeScript or Blender background build logs
Get-Content .\scratch\blender-export.log -Raw | `
  gemini-api analyze --stdin "Group errors and warnings by root cause with counts." --no-interactive
```

### 2.4. Tutorial Transcription (`transcribe`)

Convert recorded Blender modeling or Three.js shader walkthrough clips into searchable Markdown notes:

```powershell
gemini-api transcribe -i .\scratch\uv-unwrap-lesson.mp4 --format md --out .\scratch\uv-notes.md --no-interactive
```

### 2.5. Background Deep Graphics Research (`agent run`)

Run multi-source external research asynchronously while continuing modeling or coding:

```powershell
# Launch background deep research (save the returned interaction ID)
gemini-api agent run "Compare Blender AgX vs Three.js ACESFilmicToneMapping and glTF PBR calibration workflows, citing official docs" `
  --agent deep-research-preview-04-2026 --background --stream=false --no-interactive

# Poll status/output later
gemini-api agent status <interaction-id> --output-format json
```

Remember the **verification rule**: cross-check cited Three.js classes, `bpy` attributes, and glTF extensions against installed package types or official source docs before committing code.

## 3. Flags, Payload Limits and Guardrails

- **Payload limit:** Inline `-i` inputs must stay under **20 MB** (including base64 encoding, roughly ~14 MB raw image/PDF/video). For larger files, upload first with `gemini-api files upload <path>` (48-hour retention) and reference `-i files/<id>`.
- **Default model:** `gemini-4-hydrogen` (override with `-m`, e.g., `gemini-3.8-flash` or `gemini-flash-lite-latest`; inspect available models via `gemini-api models`).

| Flag | Purpose |
|---|---|
| `--no-interactive` | Disable all interactive prompts/TUI forms (mandatory in scripts/agent calls) |
| `--agent-mode` | Structured errors and compact TOON output optimized for AI agents |
| `--output-format json` + `--jq <expr>` | Machine-readable JSON output filtered via `jq` syntax |
| `--dry-run` | Preview resolved HTTP request without network calls or quota spend |
| `--usage` | Print CLI usage schema in KDL format |
| `--schema` | Print exact JSON Schema of request payloads (`generate`, `agent run`, `image`) |
