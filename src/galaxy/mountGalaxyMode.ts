import type * as THREE from "three";
import { createGalaxyScene } from "./createGalaxyScene";
import { disposeObjectTree, parseCenteredGlbBuffer, tryFetchPublicGlb } from "./galaxyGlbAssets";
import { createGalaxyHud, type GalaxyHudCallbacks } from "./galaxyHud";
import type { GalaxySceneController, GalaxyViewState } from "./types";

const EARTH_TARGET_DIAMETER = 4.7;

function createInitialGalaxyState(): GalaxyViewState {
  return {
    viewMode: "inner-orbit",
    bloomStrength: 0.28,
    galaxyOpacity: 1.0,
    spinSpeed: 0.55,
    cloudDensity: 0.65,
    isShowPlanets: true,
    isShowHeroOverlay: false,
    assetStatus: "Earth Model: Procedural Hydro-Globe (optional .glb)",
    particleCount: 0,
  };
}

async function loadUploadedEarthGlb(options: {
  readonly file: File;
  readonly applyModel: (group: THREE.Group) => void;
  readonly commitState: (patch: Partial<GalaxyViewState>) => void;
}): Promise<void> {
  try {
    const buffer = await options.file.arrayBuffer();
    const model = await parseCenteredGlbBuffer(buffer, EARTH_TARGET_DIAMETER);
    options.applyModel(model);
    options.commitState({ assetStatus: `Loaded Earth .glb: ${options.file.name}` });
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : "Invalid glTF/GLB";
    options.commitState({ assetStatus: `Earth .glb failed: ${reason}` });
  }
}

async function autoloadEarthGlb(
  scene: GalaxySceneController,
  isStillMounted: () => boolean,
  commitState: (patch: Partial<GalaxyViewState>) => void
): Promise<void> {
  const earthModel = await tryFetchPublicGlb("/models/earth.glb", EARTH_TARGET_DIAMETER);
  if (earthModel === null) {
    return;
  }
  if (!isStillMounted()) {
    disposeObjectTree(earthModel);
    return;
  }
  scene.setCustomEarthModel(earthModel);
  commitState({ assetStatus: "Earth Model: Custom earth.glb loaded" });
}

function createGalaxyHudCallbacks(
  scene: GalaxySceneController,
  commitState: (patch: Partial<GalaxyViewState>) => void
): GalaxyHudCallbacks {
  return {
    onViewModeChange(mode) {
      scene.setViewMode(mode);
      commitState({ viewMode: mode });
    },
    onBloomChange(strength) {
      scene.setBloomStrength(strength);
      commitState({ bloomStrength: strength });
    },
    onGalaxyOpacityChange(opacity) {
      scene.setGalaxyOpacity(opacity);
      commitState({ galaxyOpacity: opacity });
    },
    onSpinSpeedChange(speed) {
      scene.setSpinSpeed(speed);
      commitState({ spinSpeed: speed });
    },
    onCloudDensityChange(density) {
      scene.setCloudDensity(density);
      commitState({ cloudDensity: density });
    },
    onPlanetsToggle(isVisible) {
      scene.setShowPlanets(isVisible);
      commitState({ isShowPlanets: isVisible });
    },
    onUploadEarthGlb(file) {
      void loadUploadedEarthGlb({
        file,
        applyModel: (group) => scene.setCustomEarthModel(group),
        commitState,
      });
    },
    onHeroOverlayToggle(isVisible) {
      commitState({ isShowHeroOverlay: isVisible });
    },
  };
}

/** Mount the Sun-centered Solar System & Luminous Spiral Galaxy mode and return cleanup. */
export function mountGalaxyMode(
  viewportEl: HTMLElement,
  hudEl: HTMLElement,
  onFatalError: (container: HTMLElement, message: string) => void
): () => void {
  let isMounted = true;
  let viewState = createInitialGalaxyState();
  let galaxyHudRef: ReturnType<typeof createGalaxyHud> | null = null;

  function commitState(patch: Partial<GalaxyViewState>): void {
    viewState = { ...viewState, ...patch };
    galaxyHudRef?.updateView(viewState);
  }

  let galaxyScene: GalaxySceneController;
  try {
    galaxyScene = createGalaxyScene({ container: viewportEl });
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : "WebGL context unavailable";
    onFatalError(viewportEl, `Unable to initialize 3D Galaxy WebGL scene: ${reason}`);
    return () => {};
  }

  viewState = { ...viewState, particleCount: galaxyScene.getParticleCount() };
  const galaxyHud = createGalaxyHud(hudEl, createGalaxyHudCallbacks(galaxyScene, commitState));
  galaxyHudRef = galaxyHud;
  galaxyHud.updateView(viewState);
  void autoloadEarthGlb(galaxyScene, () => isMounted, commitState);

  return () => {
    isMounted = false;
    galaxyScene.dispose();
    galaxyHud.dispose();
  };
}
