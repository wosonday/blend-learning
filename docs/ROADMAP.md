# Hydro-Meteorology 3D Learning Roadmap (Three.js + Blender)

Curriculum approved on 2026-12-06 for learning 3D modeling and computer graphics in [blend-learning](../AGENTS.md) with a Three.js-first interactive web app workflow, starting from **rainfall and meteorological datasets** (station CSV + gridded NetCDF/GeoTIFF) and integrating **Blender (`.glb`)** models in Lab 4.

## 1. Four-Lab Progression

### Lab 1 (Current): 3D Meteorological Station Pillar Viewer

- **Goal:** Learn core Three.js scene setup, local coordinate projection, instanced rendering, raycasting, and GPU lifecycle management using real-world style station CSV time series.
- **Features:**
  - Interactive 3D basin viewport (`PerspectiveCamera`, `OrbitControls`, hemisphere + directional lighting, ground grid).
  - `THREE.InstancedMesh` rainfall pillars positioned in local meter-tangent space (`+X` East, `-Z` North, `+Y` Up) with meteorological mm/h color ramp.
  - Time slider + Play/Pause loop, vertical exaggeration slider, station click inspector, and drag-free CSV file upload.
- **3D Concepts:** Y-up coordinate frames, lat/lon tangent projection, `InstancedMesh` matrices & per-instance colors, pointer raycasting, `SRGBColorSpace` + `ACESFilmicToneMapping`, and explicit `dispose()`.

### Lab 2: Gridded Rainfall Surface & Isohyets

- **Goal:** Visualize gridded rainfall fields from **NetCDF / GeoTIFF** (ERA5, CHIRPS, weather radar, IMERG) or IDW-interpolated CSV station networks.
- **Pipeline:** Lightweight Python preprocessing (`xarray` / `rasterio` / `numpy`) converting NetCDF/GeoTIFF slices into compact JSON/binary height grids, loaded into Three.js `BufferGeometry`.
- **3D Concepts:** Custom indexed `BufferGeometry` (vertices, indices, normals, UVs), vertical exaggeration uniforms, and custom **GLSL Vertex/Fragment Shaders** for smooth rainfall ramps and contour/isohyet bands.

### Lab 3: 3D Wind Vector Field & Rainfall Particle System

- **Goal:** Add atmospheric motion and precipitation intensity feedback directly coupled to meteorological variables.
- **Features:**
  - `InstancedMesh` 3D wind vector arrows oriented by `wind_dir_deg` and scaled by `wind_speed_ms`.
  - GPU `THREE.Points` rainfall particle system whose density, fall velocity, and wind-drift slant respond to live rainfall and wind fields.
- **3D Concepts:** Vector-to-quaternion orientation, frame-rate independent animation (`delta`), additive/alpha particle shaders, and draw-call budgeting.

### Lab 4: Blender to glTF 2.0 (`.glb`) to Three.js Integration

- **Goal:** Author clean 3D hydro-meteorological assets in Blender (GUI or `bpy`) and integrate them into the interactive Three.js web app.
- **Features:**
  - Stylized rain gauge, automatic weather station tower, Doppler radar dome, and watershed base terrain.
  - Apply Rotation & Scale, verify PBR/ORM materials, export `.glb` (`+Y Up`), and replace primitive Lab 1–3 meshes via `GLTFLoader`.
- **3D Concepts:** Hard-surface topology, UV unwrapping, Principled BSDF → glTF 2.0 PBR mapping, and Blender AgX vs Three.js `ACESFilmicToneMapping` visual matching (checked with `gemini-api analyze`).

## 2. Canonical Data Schema Contract

### Point Station CSV (Lab 1+)

Required columns (flexible case-insensitive aliases supported by the parser):

| Column | Accepted Aliases | Unit / Format | Required |
|---|---|---|---|
| `station_id` | `stationid`, `id`, `code` | String identifier | Yes |
| `station_name` | `stationname`, `name`, `station` | Human-readable label | Yes |
| `lat` | `latitude` | Decimal degrees (`-90..90`) | Yes |
| `lon` | `lng`, `longitude` | Decimal degrees (`-180..180`) | Yes |
| `timestamp` | `time`, `datetime`, `date` | ISO-8601 or sortable date string | Yes |
| `rainfall_mm` | `rainfall`, `rain_mm`, `rain`, `precip_mm`, `precipitation` | Millimeters per step (`>= 0`) | Yes |
| `temperature_c` | `temp_c`, `temperature`, `temp` | Degrees Celsius | Optional |
| `wind_speed_ms` | `wind_speed` | Meters per second | Optional |
| `wind_dir_deg` | `wind_dir` | Meteorological degrees (`0..360`) | Optional |

### Gridded NetCDF / GeoTIFF Handoff (Lab 2)

NetCDF (`.nc`) and GeoTIFF (`.tif`) files will be preprocessed offline via Python into normalized regular grids (`width`, `height`, `bounds`, `timestamps`, `values[]`) so the browser client stays fast and dependency-light.
