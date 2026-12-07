import * as THREE from "three";
import { describe, expect, it } from "vitest";
import {
  BACKGROUND_GALAXY_SPECS,
  createBackgroundGalaxiesGroup,
} from "../src/galaxy/backgroundGalaxies";
import {
  computeEarthOrbitPosition,
  createCosmicPlanetsGroup,
  SOLAR_PLANET_NAMES,
} from "../src/galaxy/cosmicPlanets";
import { createForegroundAccentStars } from "../src/galaxy/foregroundStars";
import {
  createDeepStarfieldPoints,
  generateSpiralGalaxyAttributes,
} from "../src/galaxy/galaxyField";
import {
  disposeObjectTree,
  isBinaryGlbBuffer,
  normalizeCenteredObject,
} from "../src/galaxy/galaxyGlbAssets";
import { createHydroGlobeRig } from "../src/galaxy/hydroGlobe";
import { createNebulaDiskGroup } from "../src/galaxy/nebulaDisk";
import {
  EARTH_ORBIT_SPEC,
  getOrderedSolarSystemMetrics,
  type SolarOrbitClearanceEntry,
  SUN_CORONA_RADIUS,
} from "../src/galaxy/solarCatalog";

function countDistinctHueBuckets(arr: Float32Array, count: number): number {
  const hueBuckets = new Set<number>();
  for (let i = 0; i < count; i += 1) {
    const red = arr[i * 3] ?? 0;
    const green = arr[i * 3 + 1] ?? 0;
    const blue = arr[i * 3 + 2] ?? 0;
    hueBuckets.add((red > 0.6 ? 4 : 0) + (green > 0.6 ? 2 : 0) + (blue > 0.6 ? 1 : 0));
  }
  return hueBuckets.size;
}

function computeClearance(
  inner: SolarOrbitClearanceEntry | undefined,
  outer: SolarOrbitClearanceEntry | undefined
): number {
  if (inner === undefined || outer === undefined) {
    return -1;
  }
  return outer.orbitRadius - outer.envelopeRadius - (inner.orbitRadius + inner.envelopeRadius);
}

function expectPairOrdered(
  prev: SolarOrbitClearanceEntry | undefined,
  curr: SolarOrbitClearanceEntry | undefined
): void {
  expect(prev).toBeDefined();
  expect(curr).toBeDefined();
  if (prev === undefined || curr === undefined) {
    return;
  }
  expect(curr.orbitRadius).toBeGreaterThan(prev.orbitRadius);
  expect(curr.orbitSpeed).toBeLessThan(prev.orbitSpeed);
  expect(computeClearance(prev, curr)).toBeGreaterThanOrEqual(3.0);
}

describe("galaxyField and luminous host galaxy", () => {
  it("generates dense multi-color spiral galaxy attributes within radius bounds", () => {
    const opts = { count: 300, arms: 4, maxRadius: 21.0, coreRadius: 0.45, seed: 42 };
    const attrsA = generateSpiralGalaxyAttributes(opts);
    const attrsB = generateSpiralGalaxyAttributes(opts);

    expect(attrsA.positions).toHaveLength(300 * 3);
    expect(attrsA.colors[0]).toBe(attrsB.colors[0]);

    let hasColorVariance = false;
    const firstRed = attrsA.colors[0] ?? 0;
    const firstBlue = attrsA.colors[2] ?? 0;

    for (let i = 0; i < 300; i += 1) {
      const radius = attrsA.radii[i] ?? 0;
      expect(radius).toBeGreaterThanOrEqual(opts.coreRadius);
      expect(radius).toBeLessThanOrEqual(opts.maxRadius);

      const red = attrsA.colors[i * 3] ?? -1;
      const blue = attrsA.colors[i * 3 + 2] ?? -1;
      if (Math.abs(red - firstRed) > 0.1 || Math.abs(blue - firstBlue) > 0.1) {
        hasColorVariance = true;
      }
    }
    expect(hasColorVariance).toBe(true);
  });

  it("embeds 1 dense bright spiral galaxy inside the Solar System and keeps multi-color outer stars", () => {
    const background = createBackgroundGalaxiesGroup();
    expect(background.galaxyCount).toBe(1);
    expect(background.group.children).toHaveLength(1);
    expect(background.starCount).toBe(42000);

    expect(background.group.children[0]?.position.y ?? 1).toBe(0);
    expect(BACKGROUND_GALAXY_SPECS[0]?.nebulaOpacityScale ?? 0).toBeGreaterThanOrEqual(0.7);
    expect(BACKGROUND_GALAXY_SPECS[0]?.starOpacityScale ?? 0).toBeGreaterThanOrEqual(1.5);

    background.setPixelRatio(2);
    background.update(1.5, 0.6, 0.86, 0.92);
    background.setVisible(false);
    background.dispose();

    const cosmos = createDeepStarfieldPoints(400);
    const colorAttr = cosmos.points.geometry.getAttribute("aColor") as THREE.BufferAttribute;
    expect(countDistinctHueBuckets(colorAttr.array as Float32Array, 400)).toBeGreaterThanOrEqual(4);
    cosmos.update(1.5, 0.6, 0.72);
    cosmos.dispose();

    const foreground = createForegroundAccentStars(140);
    expect(foreground.count).toBe(140);
    expect(foreground.points.renderOrder).toBe(10);
    expect(foreground.points.frustumCulled).toBe(false);
    foreground.setPixelRatio(2);
    foreground.update(1.5, 0.55, 0.88);
    foreground.dispose();
  });
});

describe("solarCatalog, cosmicPlanets, and hydroGlobe", () => {
  it("keeps strictly ordered Keplerian orbits with safe envelope clearances", () => {
    expect(SOLAR_PLANET_NAMES).toEqual([
      "Mercury",
      "Venus",
      "Earth",
      "Mars",
      "Jupiter",
      "Saturn",
      "Uranus",
      "Neptune",
    ]);

    const metrics = getOrderedSolarSystemMetrics();
    expect(metrics).toHaveLength(8);
    const sunEdge: SolarOrbitClearanceEntry = {
      name: "Mercury",
      bodyRadius: SUN_CORONA_RADIUS,
      envelopeRadius: SUN_CORONA_RADIUS,
      orbitRadius: 0,
      orbitSpeed: 1,
    };
    expect(computeClearance(sunEdge, metrics[0])).toBeGreaterThanOrEqual(3.0);

    for (let i = 1; i < metrics.length; i += 1) {
      expectPairOrdered(metrics[i - 1], metrics[i]);
    }
    expect(computeClearance(metrics[3], metrics[4])).toBeGreaterThanOrEqual(8.0);

    const posA = computeEarthOrbitPosition(0, 1, 0, new THREE.Vector3());
    const posB = computeEarthOrbitPosition(2.0, 1, 0, new THREE.Vector3());
    expect(posA.length()).toBeCloseTo(EARTH_ORBIT_SPEC.orbitRadius, 4);
    expect(posA.distanceTo(posB)).toBeGreaterThan(1.0);
  });

  it("updates Solar System, luminous NebulaDisk, HydroGlobe, and custom GLB Earth swapping", () => {
    const globe = createHydroGlobeRig();
    globe.setSunAngleDeg(90);
    globe.setSunDirection(new THREE.Vector3(-1, 0, 0));
    globe.update(1.5, 0.6, 0.7);

    const customEarth = new THREE.Group();
    customEarth.add(new THREE.Mesh(new THREE.SphereGeometry(2.35, 8, 8), new THREE.MeshBasicMaterial()));
    globe.setCustomEarthModel(customEarth);
    globe.setCustomEarthModel(null);

    const nebula = createNebulaDiskGroup({ diameter: 30, armTintHex: 0x38bdf8 });
    expect(nebula.group.children).toHaveLength(2);
    nebula.update(1.5, 0.6, 0.86);

    const planets = createCosmicPlanetsGroup();
    expect(planets.count).toBe(8);
    expect(planets.earthMoonPivot.name).toBe("EarthMoonPivot");
    planets.update(1.5, 0.6);
    planets.setVisible(false);

    const validGlb = new ArrayBuffer(12);
    new DataView(validGlb).setUint32(0, 0x46546c67, true);
    expect(isBinaryGlbBuffer(validGlb)).toBe(true);
    expect(isBinaryGlbBuffer(new TextEncoder().encode("<!doctype html>").buffer)).toBe(false);

    const rawGroup = new THREE.Group();
    const boxMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4, 2, 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    boxMesh.position.set(10, -4, 6);
    rawGroup.add(boxMesh);
    const centered = normalizeCenteredObject(rawGroup, 2.0);
    const bounds = new THREE.Box3().setFromObject(centered);
    const size = new THREE.Vector3();
    bounds.getSize(size);
    expect(Math.max(size.x, size.y, size.z)).toBeCloseTo(2.0, 4);
    disposeObjectTree(centered);

    nebula.dispose();
    planets.dispose();
    globe.dispose();
  });
});
