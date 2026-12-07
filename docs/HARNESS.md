# Direct Collaboration Harness (User + Antigravity + gemini-api)

Adapted from `D:\.harnessing\agent-tutorial` (v4.0) for a two-tool workflow: **User + Antigravity (`agy`) + `gemini-api` CLI**, tailored to learning **3D modeling and computer graphics with Blender (`bpy`) and Three.js (TypeScript/Vite)**.

Multi-agent daemon machinery (`agm`, `hc`, Claude CEO, Codex, OpenCode Go workers, Copilot Git) is intentionally omitted to eliminate orchestration overhead while preserving the high-value engineering disciplines: Shared Memory, Ponytail behavior tiers, Skill Routing + SNC complexity scoring, Code Hygiene guardrails, and quota-isolated `gemini-api` offloading.

## 1. Architecture and Direct Roles

```text
                       USER (Learner, Designer, Gatekeeper)
                         ▲                          ▲
                         │ interactive design/code  │ explicit decisions
                         ▼                          │
             Antigravity (`agy`)                    │
       - Teach concepts & co-architect 3D scenes    │
       - Write & test `bpy` + Three.js TS/GLSL      │
       - Maintain `.agents/memory/` & `HANDOFF.md`  │
                         │                          │
                         ▼ (stateless offload: separate `GEMINI_API_KEY` pool)
                  `gemini-api` CLI
       - `analyze`: render/viewport visual QA, PDFs, shader papers, logs
       - `image`: orthographic reference sheets & texture concepts
       - `transcribe`: Blender/Three.js tutorial video notes
       - `agent run --background`: deep external graphics research
```

| Role | Primary Responsibilities | Boundaries |
|---|---|---|
| **User** | Sets learning goals, runs Blender/browser checks, approves major architectural decisions and `published/` invariants | Owns final visual sign-off and Git commits/pushes if/when initialized |
| **Antigravity (`agy`)** | Explains 3D math/graphics concepts, designs scenes, implements `bpy` and Three.js modules, runs lint/typecheck/tests, updates `HANDOFF.md` | Must verify code with real checks; delegates bulk `.png`/`.jpg` inspection in long sessions; asks before altering core `decisions.md` or `invariants.md` |
| **`gemini-api` CLI** | Stateless multimodal offload on separate `GEMINI_API_KEY` quota (`analyze`, `image`, `transcribe`, background `deep-research`) | Advisory output only; never replaces deterministic lint/tests or User visual sign-off; never receives `.env*`/secrets on free-tier keys |

## 2. Ponytail Policy by Phase

Applies [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) levels by phase to balance exploration freedom with tight code hygiene:

| Phase / Activity | Ponytail Level | Rationale |
|---|---|---|
| **Learning & Brainstorming** | `off` / `lite` | Allow exploring multiple 3D modeling approaches, shader ideas, and visual metaphors without premature narrowing |
| **3D Design & Scene Architecture** | `lite` | Compare topology, PBR pipeline, and scene-graph trade-offs before locking files |
| **Implementation (Three.js TS & `bpy`)** | `full` | Strict scope lock, reuse existing helpers, zero dead code or speculative abstractions |
| **Code Review & Audit** | `full` | Focus on correctness, GPU resource disposal, type safety, and minimal `try/except` |
| **Docs & Study Notes** | `off` / `lite` | Keep explanations clear and concise without unnecessary code-style rigidity |
| **System-Wide Rule** | **Never `ultra` by default** | Prevents questioning or silently shrinking requirements approved by the User |

## 3. Skill Routing and SNC Complexity Rubric

Skill routing pairs **Ponytail** (behavior) + **Workflow skill** (phase discipline) + **Domain skill** (stack specifics). Default to one workflow + one domain skill when applicable; always retain `verification-before-completion` before claiming any step is complete.

### 3.1. SNC Scoring (Spread + Novelty + Centrality)

Before writing code for a non-trivial task, score complexity on three axes (`0–6`) to decide whether to code directly or design first:

| Axis | `0` (Low) | `1` (Medium) | `2` (High) |
|---|---|---|---|
| **Spread (`S`)** | 1–2 files in one module | 3–5 files across 1–2 modules | >5 files or cross-boundary (`bpy` export + Three.js loader + UI) |
| **Novelty (`N`)** | Familiar pattern or simple tweak | Clear spec with minor edge cases | New shader/math algorithm, unfamiliar `bpy` API, or 2 prior failures |
| **Centrality (`C`)** | Isolated study demo or docs | Shared scene helper or asset loader | Core renderer loop, disposal lifecycle, or export pipeline |

- **SNC `0–1` (`C = 0`):** Implement directly with targeted verification.
- **SNC `2–3` (`C <= 1`):** Clarify edge cases briefly, follow `test-driven-development` or `systematic-debugging`, then verify.
- **SNC `4–6` or `C = 2`:** Run discovery/design (`brainstorming` + short plan) and confirm boundaries with the User before coding.

### 3.2. Adapted Phase Workflow Matrix

| Phase | Primary Workflow | When to Use |
|---|---|---|
| `discovery` | `brainstorming` | Clarifying a new 3D project, visual goal, or unclear modeling concept |
| `learning-lab` | `teach` / `brainstorming` | Step-by-step Blender or Three.js concept lessons with hands-on exercises |
| `system-design` | `system-design` | Designing Blender-to-Three.js asset pipelines, shader architecture, or scene graphs |
| `planning` | `writing-plans` | Breaking a multi-file 3D lab into ordered implementation and verification steps |
| `feature` | `test-driven-development` | Implementing math helpers, glTF loaders, `bpy` generators, or scene controllers |
| `bugfix` | `systematic-debugging` | Diagnosing broken UVs, inverted normals, shader compile errors, or WebGL leaks |
| `visual-qa` | `gemini-api analyze` / subagent | Comparing Blender vs Three.js renders or checking topology/lighting without bloating main context |
| `audit` | `script/CI` | Running ESLint (`--max-warnings 0`), `tsc --noEmit`, `ruff check`, and unit tests |
| `docs` | `documentation` | Updating study notes, lab READMEs, or [GEMINI-API-3D-WORKFLOW.md](GEMINI-API-3D-WORKFLOW.md) |
| `verification` | `verification-before-completion` | Running real build/lint/script checks and reporting exact observed output before finishing |
| `mechanical` | `none` | Small renames, formatting, or single-line fixes while retaining final checks |

## 4. Shared Memory and Session Handoff

Persistent knowledge lives under `.agents/memory/` to separate **WHAT/WHERE** (source files or an optional `.ua/` graph) from **WHY/MUST-NOT**:

- [decisions.md](../.agents/memory/published/decisions.md): Architectural choices (ADRs) and stack conventions.
- [invariants.md](../.agents/memory/published/invariants.md): Non-negotiable 3D pipeline rules (coordinate systems, scale, color spaces, disposal) and engineering rules.
- [gotchas.md](../.agents/memory/published/gotchas.md): Verified environment limitations, Blender-to-glTF pitfalls, and tooling quirks.
- [HANDOFF.md](../.agents/memory/HANDOFF.md): Concise session state (**<= 30 lines**, <= 300 words) updated at natural checkpoints or before `/compact`. Never dump raw conversation history into memory files.

If the codebase grows large enough to benefit from a structural code graph, [Understand-Anything](https://github.com/Egonex-AI/Understand-Anything) (`.ua/`) can be initialized later as an optional index; `.ua/intermediate/` and `.ua/diff-overlay.json` are already ignored in `.gitignore`.

## 5. Context and Latency Hygiene

- **Batch reads and edits (`agy-fast`):** Prefer parallel ranged `read_file` (`<= 200` lines/call) after `quick_outline` on large files, `batch_search` for multi-query lookups, and `apply_edits` for multi-file edits.
- **Image prompt-cache protection:** In long coding sessions (or bulk render QA), loading `.png`/`.jpg` screenshots directly into the main `agy` session invalidates prompt caching and slows responses. Offload render inspection to `gemini-api analyze` (see [GEMINI-API-3D-WORKFLOW.md](GEMINI-API-3D-WORKFLOW.md)) or a read-only subagent returning text-only findings.
- **Proactive compaction:** Around **150k–250k tokens** (or ~15+ turns), update [HANDOFF.md](../.agents/memory/HANDOFF.md) and recommend `/compact` before starting a new 3D lab or heavy refactor.

## 6. Verification Gate Before Completion

Before claiming any task or learning module is complete:

1. **TypeScript / Three.js (when configured):** run `npx eslint . --max-warnings 0`, `npx tsc --noEmit`, and `npm test`.
2. **Blender Python (`bpy`):** run `ruff check .` (when installed) and verify `bpy` syntax/execution against Blender CLI when available, or clearly report if Blender CLI was not run.
3. **3D Visual & Pipeline Check:** confirm glTF scale/orientation (`+Y Up`, applied transforms), color spaces, and GPU `dispose()` cleanup.
4. **Memory Hygiene:** update [HANDOFF.md](../.agents/memory/HANDOFF.md) at session checkpoints and ask User confirmation before changing `published/decisions.md` or `published/invariants.md`.
