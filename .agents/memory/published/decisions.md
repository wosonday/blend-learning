# Architectural Decisions

## ADR-001: Direct User + Antigravity + `gemini-api` Harness (v4.0 Adapted)

- **Date:** 2026-12-06
- **Status:** Accepted
- **Context:** The upstream harness in `D:\.harnessing\agent-tutorial` (v4.0) is designed for multi-lane orchestration across `agm`, `hc`, Claude CEO, Codex, OpenCode Go workers, and GitHub Copilot. For `blend-learning`, the User wants to work directly with Antigravity (`agy`) and `gemini-api` CLI without multi-bot daemon overhead.
- **Decision:** Adopt a streamlined v4.0 harness consisting of [AGENTS.md](../../../AGENTS.md), [HARNESS.md](../../../docs/HARNESS.md), [GEMINI-API-3D-WORKFLOW.md](../../../docs/GEMINI-API-3D-WORKFLOW.md), [CODE-GUARDRAILS.md](../../../docs/CODE-GUARDRAILS.md), and `.agents/memory/` (`published/` + `HANDOFF.md`), while omitting `agm`/`hc`/Codex/OpenCode/Copilot machinery. Retain Ponytail phase tiers, SNC complexity scoring, `harness:code-hygiene`, and `gemini-api` offloading.
- **Consequences:** Minimal coordination friction and zero daemon setup, while keeping strict code quality, context hygiene, and repeatable session continuity. Can re-enable multi-agent lanes later if project scope grows.

## ADR-002: Dual-Stack 3D Learning Pipeline (Blender `bpy` + Three.js via glTF 2.0)

- **Date:** 2026-12-06
- **Status:** Accepted
- **Context:** The project goal is learning 3D modeling and computer graphics across both offline 3D authoring (Blender) and real-time WebGL/WebGPU rendering (Three.js).
- **Decision:** Use **Blender (Python `bpy` + `.blend` scenes)** for procedural modeling, topology/UV practice, lighting, and baking, and **Three.js + TypeScript + Vite** for real-time interactive rendering, shaders, and web scenes, connected via **glTF 2.0 (`.glb`)** as the canonical interchange format.
- **Consequences:** Clean separation between asset authoring and real-time runtime, deterministic cross-tool verification, and strict TypeScript/Ruff guardrails across both languages.

## ADR-003: Three.js-First Hydro-Meteorology Roadmap (Rainfall & Meteo First)

- **Date:** 2026-12-06
- **Status:** Accepted
- **Context:** The User chose an interactive Web App output (Three.js core + Blender `.glb` later) and selected **rainfall and meteorological datasets** (point station CSV/Excel exports plus gridded NetCDF/GeoTIFF datasets) as the starting domain because real data is already available.
- **Decision:** Follow the 4-Lab progression documented in [ROADMAP.md](../../../docs/ROADMAP.md): (1) Three.js `InstancedMesh` station pillar viewer from CSV, (2) gridded NetCDF/GeoTIFF rainfall surface + GLSL isohyet shader, (3) 3D wind vector field + rainfall particles, and (4) Blender `.glb` weather station/terrain asset integration.
- **Consequences:** Enables immediate browser-based 3D coding and learning without waiting on Blender modeling, while keeping data contracts compatible with future Blender `.glb` scene enrichment.
