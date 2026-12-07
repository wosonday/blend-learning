import type * as THREE from "three";

export type GalaxyViewMode = "solar-galaxy" | "inner-orbit";

export interface GalaxyViewState {
  readonly viewMode: GalaxyViewMode;
  readonly bloomStrength: number;
  readonly galaxyOpacity: number;
  readonly spinSpeed: number;
  readonly cloudDensity: number;
  readonly isShowPlanets: boolean;
  readonly isShowHeroOverlay: boolean;
  readonly assetStatus: string;
  readonly particleCount: number;
}

export interface GalaxySceneController {
  setViewMode: (mode: GalaxyViewMode) => void;
  setBloomStrength: (strength: number) => void;
  setGalaxyOpacity: (opacity: number) => void;
  setSpinSpeed: (speed: number) => void;
  setCloudDensity: (density: number) => void;
  setShowPlanets: (isVisible: boolean) => void;
  setCustomEarthModel: (model: THREE.Group | null) => void;
  getParticleCount: () => number;
  dispose: () => void;
}
