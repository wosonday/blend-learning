# Code Guardrails for Three.js (TypeScript) and Blender (`bpy`)

Adapted from `D:\.harnessing\agent-tutorial\docs\ESLINT-CI-GUARDRAILS.md` for dual-stack 3D graphics development in **TypeScript/Vite (Three.js)** and **Python (Blender `bpy`)**.

## 1. Mandatory Code Hygiene Contract

<!-- harness:code-hygiene:start -->
| Rule | Requirement | Scope |
|---|---|---|
| `try-except-scope` | `core-boundaries-only` | Only external I/O & parsing, orchestrator per-unit fault isolation, OS/process/signal cleanup, or UI error boundaries; forbidden in pure domain/algorithmic logic |
| `try-except-in-tests` | `forbidden-use-framework-asserts` | Use `pytest.raises` / `expect(...).toThrow` / `#[should_panic]`; narrow exceptions only for stdlib-only subprocesses, OS-capability skips, or process-exit races |
| `silent-catch-or-bare-except` | `forbidden` | No empty `catch {}`, bare `except:`, blind `except Exception` outside documented fault-isolation points, or silent fallback swallowing |
| `dead-code-and-unused` | `zero-tolerance` | No unused imports/vars/params, unreachable branches, redundant `else` after `return`/`raise`, debug prints, or commented-out dead code |
| `redundant-abstraction` | `reuse-first-no-speculative-wrappers` | Reuse existing helpers; no single-use pass-through wrappers, duplicate blocks, or speculative flags/defensive guards outside the approved Task Brief |
| `function-naming-intent` | `english-verb-first-no-vague-abbreviations` | Start with a clear action verb (`get`, `fetch`, `create`, `update`, `delete`, `calculate`, `validate`, `format`) or boolean prefix (`is`, `has`, `can`, `should`); standard English only; describe purpose, not internals; ban cryptic abbreviations (`calcPrc`, `btnClk`) and vague names (`handleData`, `doWork`, `process1`) |
| `function-naming-consistency` | `language-case-context-singular-plural` | Follow language case (`camelCase` JS/TS/Java, `snake_case` Python/Ruby/C/C++/Rust, `PascalCase` C#/components); do not repeat class/module names (`User.updateProfile()`); match singular/plural (`getUser` vs `getUsers`); keep one verb family project-wide |
| `lint-bypass-directives` | `forbidden-in-diff` | No newly added `eslint-disable`, `@ts-ignore`, `@ts-nocheck`, unapproved `# noqa`/`# type: ignore`, or `#[allow(...)]` in feature diffs |
<!-- harness:code-hygiene:end -->

## 2. Allowed `try/catch` and `try/except` Boundaries (3D Stack)

Keep exception handling strictly at these four core boundaries:

1. **External I/O & untrusted parsing:** `GLTFLoader` / texture / HDRI network or file reads, JSON/material preset loaders, `bpy` asset file import/export.
2. **Orchestrator per-item fault isolation:** batch Blender export or thumbnail rendering scripts where one malformed `.blend` asset must not abort independent assets.
3. **OS, process, signal & resource cleanup:** spawning `blender --background`, temp-file cleanup (`try/finally` / context managers), and WebGL/GPU `dispose()` teardown.
4. **Edge library translation & UI error boundaries:** WebGL2/WebGPU context creation fallback and user-facing canvas error overlays.

**Forbidden everywhere:**
- Wrapping pure math, vector/matrix transforms, procedural mesh generation, or shader uniform calculations in `try/except` instead of validating preconditions early.
- Writing `try/except` or `try/catch` blocks inside tests; always use `expect(...).toThrow()`, `pytest.raises(...)`, or `assertRaises(...)`.
- Creating speculative pass-through wrappers or unused compatibility shims.

## 3. Function Naming Conventions

- **Start with an action verb (purpose over mechanics):** `createProceduralGrid()`, `loadGltfAsset()`, `calculateSurfaceNormal()`, `export_mesh_to_glb()`. Use `is`/`has`/`can`/`should` for booleans (`isValidTopology()`, `has_uv_layer()`).
- **Match language casing:** `camelCase` for TypeScript/JavaScript functions/methods, `snake_case` for Python `bpy` functions, `PascalCase` for classes and React/UI components.
- **Avoid ambiguity and redundancy:** standard English only; no cryptic abbreviations (`calcNrm`, `mshLoad`) or generic placeholders (`handleData`, `doWork`, `process1`); omit class/module prefixes (`SceneManager.dispose()` instead of `SceneManager.disposeSceneManager()`); align singular/plural (`disposeMesh` vs `disposeMeshes`).

## 4. Reference ESLint v9 Config (Three.js / TypeScript)

Use this strict flat config (`eslint.config.mjs`) when scaffolding a TypeScript/Vite Three.js workspace, executed with `npx eslint . --max-warnings 0 --report-unused-disable-directives`:

```javascript
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: ["dist/**", "build/**", "coverage/**", ".agents/**", "scratch/**"],
  },
  ...tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: "error",
    },
    rules: {
      "max-lines": ["error", { max: 350, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 70, skipBlankLines: true, skipComments: true, IIFEs: true }],
      "complexity": ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 4],

      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-nocheck": true, "ts-check": false, "ts-expect-error": "allow-with-description", minimumDescriptionLength: 12 },
      ],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": ["error", { prefer: "type-imports" }],
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": "error",
      "@typescript-eslint/await-thenable": "error",

      "no-empty": ["error", { allowEmptyCatch: false }],
      "no-console": ["error", { allow: ["warn", "error"] }],
      "no-debugger": "error",
      "no-param-reassign": ["error", { props: false }],
      "eqeqeq": ["error", "always"],
      "prefer-const": "error",
      "no-var": "error",
      "no-duplicate-imports": "error",
      "no-useless-catch": "error",
      "no-else-return": ["error", { allowElseIf: false }],
      "no-useless-return": "error",
      "no-lonely-if": "error",
      "no-unneeded-ternary": ["error", { defaultAssignment: false }],
      "no-extra-boolean-cast": "error",
      "no-unused-expressions": "error",
      "@typescript-eslint/no-unnecessary-condition": "error",
      "@typescript-eslint/no-redundant-type-constituents": "error",

      "@typescript-eslint/naming-convention": [
        "error",
        { selector: "function", format: ["camelCase", "PascalCase"] },
        { selector: "method", format: ["camelCase"] },
        { selector: "variable", types: ["boolean"], format: ["PascalCase"], prefix: ["is", "has", "can", "should", "will", "did"] },
      ],
      "id-length": ["error", { min: 2, exceptions: ["i", "j", "k", "x", "y", "z", "u", "v", "w", "_"] }],
      "id-denylist": ["error", "doWork", "handleData", "processData", "process1", "calcPrc", "btnClk"],
    },
  }
);
```

## 5. Reference Ruff Config (Blender Python `bpy`)

Use this `[tool.ruff.lint]` baseline in `pyproject.toml` for Blender Python scripts:

```toml
[tool.ruff.lint]
select = [
  "F", "E", "W", "I", "N", "UP", "B", "SIM", "RET", "PIE", "C4",
  "BLE", "TRY", "PT", "PLC2401", "PLC2403", "C901",
  "PLR0911", "PLR0912", "PLR0913", "PLR0915",
]

[tool.ruff.lint.mccabe]
max-complexity = 10

[tool.ruff.lint.per-file-ignores]
# Explicitly list only documented core fault-isolation orchestrator scripts
```

Never run `ruff check --fix` blindly across the repo without inspecting changes first, as auto-fix can strip intentional re-exports or test hooks.

## 6. Diff Lint-Bypass Check and 3D Quality Checklist

When Git is initialized, check diffs before committing so no lint suppressions sneak in:

```powershell
$diff = git diff --no-ext-diff --no-color HEAD -- "*.ts" "*.tsx" "*.js" "*.mjs" "*.py"
$hits = $diff | Select-String -Pattern '^\+(?!\+\+).*?(eslint-disable|@ts-ignore|@ts-nocheck|#\s*noqa|#\s*type:\s*ignore)'
if ($hits) { $hits; exit 1 }
```

Always verify 3D-specific hygiene alongside static checks:
- Dispose geometries, materials, textures, render targets, and `OrbitControls` / `WebGLRenderer` on cleanup.
- Ensure albedo/color textures use `THREE.SRGBColorSpace` and data maps (normal, roughness, metalness, AO) stay linear (`THREE.NoColorSpace`).
- Apply transforms in Blender before exporting `.glb` and keep `1 unit = 1 meter`.
