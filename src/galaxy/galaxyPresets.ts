import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import type { GalaxyViewMode } from "./types";

/** Compute target OrbitControls distance for Solar Galaxy overview vs Inner Orbit framing. */
export function getTargetCameraDistance(mode: GalaxyViewMode): number {
  return mode === "inner-orbit" ? 58.0 : 108.0;
}

/** Compute luminous spiral nebula opacity by camera framing mode. */
export function getBackgroundGalaxyNebulaOpacity(mode: GalaxyViewMode): number {
  return mode === "inner-orbit" ? 0.72 : 0.86;
}

/** Compute dense spiral galaxy star opacity by camera framing mode. */
export function getBackgroundGalaxyStarOpacity(mode: GalaxyViewMode): number {
  return mode === "inner-orbit" ? 0.82 : 0.92;
}

/** Create post-processing composer with luminous UnrealBloom to highlight spiral arms and Sun. */
export function createBloomComposer(options: {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly width: number;
  readonly height: number;
  readonly pixelRatio: number;
}): { composer: EffectComposer; bloomPass: UnrealBloomPass; outputPass: OutputPass } {
  const composer = new EffectComposer(options.renderer);
  composer.setPixelRatio(options.pixelRatio);
  composer.addPass(new RenderPass(options.scene, options.camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(options.width, options.height),
    0.28,
    0.48,
    0.66
  );
  const outputPass = new OutputPass();
  composer.addPass(bloomPass);
  composer.addPass(outputPass);
  return { composer, bloomPass, outputPass };
}
