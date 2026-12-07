import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import type { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import type { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import {
  createBackgroundGalaxiesGroup,
  type BackgroundGalaxiesHandle,
} from "./backgroundGalaxies";
import {
  computeEarthOrbitPosition,
  createCosmicPlanetsGroup,
  type CosmicPlanetsHandle,
} from "./cosmicPlanets";
import { createForegroundAccentStars } from "./foregroundStars";
import { createDeepStarfieldPoints, type PointsLayerHandle } from "./galaxyField";
import {
  createBloomComposer,
  getBackgroundGalaxyNebulaOpacity,
  getBackgroundGalaxyStarOpacity,
  getTargetCameraDistance,
} from "./galaxyPresets";
import { createHydroGlobeRig, type HydroGlobeHandle } from "./hydroGlobe";
import type { GalaxySceneController, GalaxyViewMode } from "./types";

export interface GalaxySceneOptions {
  readonly container: HTMLElement;
}

interface GalaxyRuntimeState {
  readonly container: HTMLElement;
  readonly renderer: THREE.WebGLRenderer;
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  readonly composer: EffectComposer;
  readonly bloomPass: UnrealBloomPass;
  readonly outputPass: OutputPass;
  readonly backgroundGalaxies: BackgroundGalaxiesHandle;
  readonly deepStarfield: PointsLayerHandle;
  readonly foregroundStars: PointsLayerHandle;
  readonly cosmicPlanets: CosmicPlanetsHandle;
  readonly hydroGlobe: HydroGlobeHandle;
  readonly earthSystemGroup: THREE.Group;
  viewMode: GalaxyViewMode;
  galaxyOpacity: number;
  spinSpeed: number;
  cloudDensity: number;
  targetDistance: number;
  isTransitioningCamera: boolean;
  isDisposed: boolean;
  animationFrameId: number;
  cleanupEvents: () => void;
}

function stepEarthOrbit(
  state: GalaxyRuntimeState,
  elapsedSec: number,
  toSunDir: THREE.Vector3
): void {
  computeEarthOrbitPosition(
    elapsedSec,
    state.spinSpeed,
    0,
    state.earthSystemGroup.position
  );
  toSunDir.copy(state.earthSystemGroup.position).negate().normalize();
  state.hydroGlobe.setSunDirection(toSunDir);
}

function stepCameraDistanceTransition(state: GalaxyRuntimeState): void {
  if (!state.isTransitioningCamera) {
    return;
  }
  const currentDist = Math.max(state.camera.position.length(), 0.1);
  const nextDist = THREE.MathUtils.lerp(currentDist, state.targetDistance, 0.07);
  state.camera.position.setLength(nextDist);
  if (Math.abs(nextDist - state.targetDistance) < 0.08) {
    state.isTransitioningCamera = false;
  }
}

function createWebGlRenderer(
  container: HTMLElement,
  width: number,
  height: number,
  pixelRatio: number
): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);
  return renderer;
}

function createEarthOrbitGroup(
  hydroGlobe: HydroGlobeHandle,
  earthMoonPivot: THREE.Group
): THREE.Group {
  const earthSystemGroup = new THREE.Group();
  earthSystemGroup.name = "OrbitingHydroEarthSystem";
  earthSystemGroup.add(hydroGlobe.group, earthMoonPivot);
  computeEarthOrbitPosition(0, 0.55, 0, earthSystemGroup.position);
  hydroGlobe.setSunDirection(earthSystemGroup.position.clone().negate().normalize());
  return earthSystemGroup;
}

function initGalaxyRuntime(container: HTMLElement): GalaxyRuntimeState {
  const width = Math.max(container.clientWidth, 1);
  const height = Math.max(container.clientHeight, 1);
  const pixelRatio = Math.min(window.devicePixelRatio, 2);
  const renderer = createWebGlRenderer(container, width, height, pixelRatio);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040814);
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 900);
  camera.position.set(0, 24.5, 52.5);

  const backgroundGalaxies = createBackgroundGalaxiesGroup();
  const deepStarfield = createDeepStarfieldPoints(4000);
  const foregroundStars = createForegroundAccentStars(140);
  const cosmicPlanets = createCosmicPlanetsGroup();
  const hydroGlobe = createHydroGlobeRig();
  camera.add(foregroundStars.points);

  const earthSystemGroup = createEarthOrbitGroup(hydroGlobe, cosmicPlanets.earthMoonPivot);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.55);
  const sunPointLight = new THREE.PointLight(0xfffbeb, 2.8, 0, 0);
  sunPointLight.position.set(0, 0, 0);
  scene.add(
    camera,
    hemiLight,
    sunPointLight,
    deepStarfield.points,
    backgroundGalaxies.group,
    cosmicPlanets.group,
    earthSystemGroup
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 10;
  controls.maxDistance = 200;
  controls.target.set(0, 0, 0);

  const { composer, bloomPass, outputPass } = createBloomComposer({
    renderer,
    scene,
    camera,
    width,
    height,
    pixelRatio,
  });
  return {
    container,
    renderer,
    camera,
    controls,
    composer,
    bloomPass,
    outputPass,
    backgroundGalaxies,
    deepStarfield,
    foregroundStars,
    cosmicPlanets,
    hydroGlobe,
    earthSystemGroup,
    viewMode: "inner-orbit",
    galaxyOpacity: 1.0,
    spinSpeed: 0.55,
    cloudDensity: 0.65,
    targetDistance: 58.0,
    isTransitioningCamera: false,
    isDisposed: false,
    animationFrameId: 0,
    cleanupEvents: () => {},
  };
}

function attachViewportListeners(state: GalaxyRuntimeState): () => void {
  function handleResize(): void {
    const width = Math.max(state.container.clientWidth, 1);
    const height = Math.max(state.container.clientHeight, 1);
    const pixelRatio = Math.min(window.devicePixelRatio, 2);

    state.camera.aspect = width / height;
    state.camera.updateProjectionMatrix();
    state.renderer.setPixelRatio(pixelRatio);
    state.renderer.setSize(width, height);
    state.composer.setPixelRatio(pixelRatio);
    state.composer.setSize(width, height);
    state.bloomPass.resolution.set(width, height);
    state.deepStarfield.setPixelRatio(pixelRatio);
    state.foregroundStars.setPixelRatio(pixelRatio);
    state.backgroundGalaxies.setPixelRatio(pixelRatio);
  }

  function handleControlStart(): void {
    state.isTransitioningCamera = false;
  }

  window.addEventListener("resize", handleResize);
  state.controls.addEventListener("start", handleControlStart);
  return () => {
    window.removeEventListener("resize", handleResize);
    state.controls.removeEventListener("start", handleControlStart);
  };
}

function disposeGalaxyRuntime(state: GalaxyRuntimeState): void {
  if (state.isDisposed) {
    return;
  }
  state.isDisposed = true;
  window.cancelAnimationFrame(state.animationFrameId);
  state.cleanupEvents();
  state.controls.dispose();
  state.backgroundGalaxies.dispose();
  state.deepStarfield.dispose();
  state.foregroundStars.dispose();
  state.cosmicPlanets.dispose();
  state.hydroGlobe.dispose();
  state.bloomPass.dispose();
  state.outputPass.dispose();
  state.composer.dispose();
  state.renderer.dispose();
  state.renderer.domElement.remove();
}

function createGalaxyController(state: GalaxyRuntimeState): GalaxySceneController {
  return {
    setViewMode(mode: GalaxyViewMode): void {
      state.viewMode = mode;
      state.targetDistance = getTargetCameraDistance(mode);
      state.isTransitioningCamera = true;
    },
    setBloomStrength(strength: number): void {
      state.bloomPass.strength = Math.max(0, Math.min(1.6, strength));
    },
    setGalaxyOpacity(opacity: number): void {
      state.galaxyOpacity = Math.max(0, Math.min(1.5, opacity));
    },
    setSpinSpeed(speed: number): void {
      state.spinSpeed = Math.max(0, Math.min(3, speed));
    },
    setCloudDensity(density: number): void {
      state.cloudDensity = Math.max(0, Math.min(1, density));
    },
    setShowPlanets(isVisible: boolean): void {
      state.cosmicPlanets.setVisible(isVisible);
    },
    setCustomEarthModel(model: THREE.Group | null): void {
      state.hydroGlobe.setCustomEarthModel(model);
    },
    getParticleCount(): number {
      return state.backgroundGalaxies.starCount + state.deepStarfield.count + state.foregroundStars.count;
    },
    dispose(): void {
      disposeGalaxyRuntime(state);
    },
  };
}

/** Create the Sun-centered Solar System embedded inside a luminous, dense spiral galaxy. */
export function createGalaxyScene(options: GalaxySceneOptions): GalaxySceneController {
  const state = initGalaxyRuntime(options.container);
  const startTimeMs = performance.now();
  let lastFrameMs = startTimeMs;
  let galaxySpinAngle = 0;
  const toSunDir = new THREE.Vector3();
  state.cleanupEvents = attachViewportListeners(state);

  function renderLoop(nowMs: number): void {
    if (state.isDisposed) {
      return;
    }
    state.animationFrameId = window.requestAnimationFrame(renderLoop);
    const dtSec = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) * 0.001));
    lastFrameMs = nowMs;
    galaxySpinAngle += dtSec * state.spinSpeed * 0.04;
    const elapsedSec = (nowMs - startTimeMs) * 0.001;

    stepEarthOrbit(state, elapsedSec, toSunDir);
    stepCameraDistanceTransition(state);

    state.controls.update();
    state.backgroundGalaxies.update(
      elapsedSec,
      galaxySpinAngle,
      getBackgroundGalaxyNebulaOpacity(state.viewMode) * state.galaxyOpacity,
      getBackgroundGalaxyStarOpacity(state.viewMode) * state.galaxyOpacity
    );
    state.deepStarfield.update(elapsedSec, state.spinSpeed, 0.72);
    state.foregroundStars.update(elapsedSec, state.spinSpeed, 0.88);
    state.cosmicPlanets.update(elapsedSec, state.spinSpeed);
    state.hydroGlobe.update(elapsedSec, state.spinSpeed, state.cloudDensity);
    state.composer.render();
  }

  state.animationFrameId = window.requestAnimationFrame(renderLoop);
  return createGalaxyController(state);
}
