import type { GalaxyViewMode, GalaxyViewState } from "./types";

export interface GalaxyHudCallbacks {
  readonly onViewModeChange: (mode: GalaxyViewMode) => void;
  readonly onBloomChange: (strength: number) => void;
  readonly onGalaxyOpacityChange: (opacity: number) => void;
  readonly onSpinSpeedChange: (speed: number) => void;
  readonly onCloudDensityChange: (density: number) => void;
  readonly onPlanetsToggle: (isVisible: boolean) => void;
  readonly onUploadEarthGlb: (file: File) => void;
  readonly onHeroOverlayToggle: (isVisible: boolean) => void;
}

export interface GalaxyHudController {
  updateView: (state: GalaxyViewState) => void;
  dispose: () => void;
}

function createEl<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text = ""
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.className = className;
  if (text.length > 0) {
    element.textContent = text;
  }
  return element;
}

function buildHeroOverlay(): HTMLElement {
  const overlay = createEl("section", "galaxy-hero-overlay");
  overlay.hidden = true;

  const badge = createEl("div", "hero-identity-badge");
  const dot = createEl("span", "hero-badge-dot");
  const nameText = document.createTextNode(" Nguyen Ba Thanh Son ");
  const divider = createEl("span", "hero-badge-divider");
  const roleText = document.createTextNode(" Research & Engineering");
  badge.append(dot, nameText, divider, roleText);

  const heading = createEl("h1", "hero-pixel-heading");
  heading.appendChild(document.createTextNode("Understanding water"));
  heading.appendChild(document.createElement("br"));
  heading.appendChild(document.createTextNode("Engineering insight"));

  const subtitle = createEl(
    "p",
    "hero-pixel-subtitle",
    "At the intersection of hydrology and artificial intelligence. Building models and tools for a changing planet."
  );

  const cta = createEl("div", "hero-pixel-cta", "Explore my work ↗");
  overlay.append(badge, heading, subtitle, cta);
  return overlay;
}

function createSliderControl(options: {
  readonly label: string;
  readonly min: string;
  readonly max: string;
  readonly step: string;
  readonly initial: string;
}): { row: HTMLElement; slider: HTMLInputElement; valueEl: HTMLElement } {
  const row = createEl("label", "studio-slider-row");
  const labelEl = createEl("span", "", options.label);
  const valueEl = createEl("span", "studio-metric", options.initial);
  const slider = document.createElement("input");
  slider.type = "range";
  slider.min = options.min;
  slider.max = options.max;
  slider.step = options.step;
  slider.value = options.initial;
  row.append(labelEl, valueEl, slider);
  return { row, slider, valueEl };
}

function buildCustomEarthSection(callbacks: GalaxyHudCallbacks): {
  assetSection: HTMLElement;
  planetsBtn: HTMLButtonElement;
  heroBtn: HTMLButtonElement;
  statsEl: HTMLElement;
  assetStatusEl: HTMLElement;
} {
  const assetSection = createEl("div", "studio-section");
  assetSection.appendChild(createEl("h2", "card-title", "Solar System & Earth"));

  const toggleRow = createEl("div", "studio-btn-row");
  const planetsBtn = createEl("button", "studio-btn", "Solar System");
  const heroBtn = createEl("button", "studio-btn studio-btn-primary", "wosonday Hero");
  const earthBtn = createEl("button", "studio-btn", "Earth .glb");
  for (const btn of [planetsBtn, heroBtn, earthBtn]) {
    btn.type = "button";
  }

  const earthInput = document.createElement("input");
  earthInput.type = "file";
  earthInput.accept = ".glb,.gltf";
  earthInput.hidden = true;
  earthBtn.addEventListener("click", () => earthInput.click());
  earthInput.addEventListener("change", () => {
    const file = earthInput.files?.[0];
    if (file !== undefined) {
      callbacks.onUploadEarthGlb(file);
    }
    earthInput.value = "";
  });

  toggleRow.append(planetsBtn, heroBtn, earthBtn, earthInput);
  const statsEl = createEl("p", "studio-stats", "46,000 Stars · 8 Planets · 1 Galaxy");
  const assetStatusEl = createEl("p", "studio-stats", "Earth Model: Procedural Hydro-Globe");
  assetSection.append(toggleRow, statsEl, assetStatusEl);
  return { assetSection, planetsBtn, heroBtn, statsEl, assetStatusEl };
}

function buildGalaxyPanel(callbacks: GalaxyHudCallbacks): {
  panel: HTMLElement;
  solarBtn: HTMLButtonElement;
  innerBtn: HTMLButtonElement;
  bloom: ReturnType<typeof createSliderControl>;
  galaxyOpacity: ReturnType<typeof createSliderControl>;
  spin: ReturnType<typeof createSliderControl>;
  clouds: ReturnType<typeof createSliderControl>;
  planetsBtn: HTMLButtonElement;
  heroBtn: HTMLButtonElement;
  statsEl: HTMLElement;
  assetStatusEl: HTMLElement;
} {
  const panel = createEl("aside", "hud-card studio-panel");

  const modeSection = createEl("div", "studio-section");
  modeSection.appendChild(createEl("h2", "card-title", "Sun-Centered View"));
  const modeRow = createEl("div", "studio-btn-row");
  const solarBtn = createEl("button", "studio-btn", "Solar Galaxy");
  const innerBtn = createEl("button", "studio-btn", "Inner Orbit");
  solarBtn.type = "button";
  innerBtn.type = "button";
  modeRow.append(solarBtn, innerBtn);
  modeSection.appendChild(modeRow);

  const shaderSection = createEl("div", "studio-section");
  shaderSection.appendChild(createEl("h2", "card-title", "Galaxy & Orbit Controls"));
  const bloom = createSliderControl({ label: "Bloom Glow", min: "0", max: "1.2", step: "0.04", initial: "0.28" });
  const galaxyOpacity = createSliderControl({ label: "Galaxy Opacity", min: "0", max: "1.5", step: "0.05", initial: "1.00" });
  const spin = createSliderControl({ label: "Orbit Speed", min: "0", max: "2.5", step: "0.05", initial: "0.55" });
  const clouds = createSliderControl({ label: "Storm Moisture", min: "0", max: "1.0", step: "0.05", initial: "0.65" });
  shaderSection.append(bloom.row, galaxyOpacity.row, spin.row, clouds.row);

  const cosmos = buildCustomEarthSection(callbacks);

  solarBtn.addEventListener("click", () => callbacks.onViewModeChange("solar-galaxy"));
  innerBtn.addEventListener("click", () => callbacks.onViewModeChange("inner-orbit"));
  bloom.slider.addEventListener("input", () => callbacks.onBloomChange(Number(bloom.slider.value)));
  galaxyOpacity.slider.addEventListener("input", () =>
    callbacks.onGalaxyOpacityChange(Number(galaxyOpacity.slider.value))
  );
  spin.slider.addEventListener("input", () => callbacks.onSpinSpeedChange(Number(spin.slider.value)));
  clouds.slider.addEventListener("input", () => callbacks.onCloudDensityChange(Number(clouds.slider.value)));

  panel.append(modeSection, shaderSection, cosmos.assetSection);
  return {
    panel,
    solarBtn,
    innerBtn,
    bloom,
    galaxyOpacity,
    spin,
    clouds,
    planetsBtn: cosmos.planetsBtn,
    heroBtn: cosmos.heroBtn,
    statsEl: cosmos.statsEl,
    assetStatusEl: cosmos.assetStatusEl,
  };
}

/** Build and control the sleek Sun-centered Solar System & Luminous Spiral Galaxy HUD. */
export function createGalaxyHud(
  root: HTMLElement,
  callbacks: GalaxyHudCallbacks
): GalaxyHudController {
  root.replaceChildren();
  const heroOverlay = buildHeroOverlay();
  const controls = buildGalaxyPanel(callbacks);
  root.append(heroOverlay, controls.panel);

  let isCurrentPlanets = true;
  let isCurrentHero = false;

  controls.planetsBtn.addEventListener("click", () => callbacks.onPlanetsToggle(!isCurrentPlanets));
  controls.heroBtn.addEventListener("click", () => callbacks.onHeroOverlayToggle(!isCurrentHero));

  return {
    updateView(state: GalaxyViewState): void {
      isCurrentPlanets = state.isShowPlanets;
      isCurrentHero = state.isShowHeroOverlay;

      controls.solarBtn.classList.toggle("is-active", state.viewMode === "solar-galaxy");
      controls.innerBtn.classList.toggle("is-active", state.viewMode === "inner-orbit");
      controls.planetsBtn.classList.toggle("is-active", state.isShowPlanets);
      controls.heroBtn.classList.toggle("is-active", state.isShowHeroOverlay);
      heroOverlay.hidden = !state.isShowHeroOverlay;

      controls.bloom.slider.value = state.bloomStrength.toFixed(2);
      controls.bloom.valueEl.textContent = state.bloomStrength.toFixed(2);
      controls.galaxyOpacity.slider.value = state.galaxyOpacity.toFixed(2);
      controls.galaxyOpacity.valueEl.textContent = state.galaxyOpacity.toFixed(2);
      controls.spin.slider.value = state.spinSpeed.toFixed(2);
      controls.spin.valueEl.textContent = state.spinSpeed.toFixed(2);
      controls.clouds.slider.value = state.cloudDensity.toFixed(2);
      controls.clouds.valueEl.textContent = state.cloudDensity.toFixed(2);
      controls.statsEl.textContent = `${state.particleCount.toLocaleString()} Stars · 8 Planets · 1 Galaxy`;
      controls.assetStatusEl.textContent = state.assetStatus;
    },
    dispose(): void {
      root.replaceChildren();
    },
  };
}
