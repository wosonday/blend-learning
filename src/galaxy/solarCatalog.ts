export const SOLAR_PLANET_NAMES = [
  "Mercury",
  "Venus",
  "Earth",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
] as const;

export const SUN_RADIUS = 4.2;
export const SUN_CORONA_RADIUS = 5.6;
export const EARTH_ENVELOPE_RADIUS = 5.3;

export const EARTH_ORBIT_SPEC = {
  orbitRadius: 24.5,
  orbitSpeed: 0.2,
  anglePhase: 0.65,
} as const;

export interface SolarPlanetSpec {
  readonly name: (typeof SOLAR_PLANET_NAMES)[number];
  readonly radius: number;
  readonly orbitRadius: number;
  readonly orbitSpeed: number;
  readonly anglePhase: number;
  readonly axialTilt: number;
  readonly bandFreq: number;
  readonly colorA: number;
  readonly colorB: number;
  readonly colorC: number;
  readonly atmosColor: number;
  readonly ringKind: "none" | "saturn" | "uranus";
}

export interface SolarOrbitClearanceEntry {
  readonly name: (typeof SOLAR_PLANET_NAMES)[number];
  readonly bodyRadius: number;
  readonly envelopeRadius: number;
  readonly orbitRadius: number;
  readonly orbitSpeed: number;
}

/** Seven Solar System companions orbiting the Sun alongside Hydro-Globe (Earth at r = 24.5). */
export const COMPANION_PLANET_SPECS: readonly SolarPlanetSpec[] = [
  {
    name: "Mercury",
    radius: 0.52,
    orbitRadius: 9.2,
    orbitSpeed: 0.46,
    anglePhase: 0.4,
    axialTilt: 0.03,
    bandFreq: 3,
    colorA: 0x8c857b,
    colorB: 0xb8b0a4,
    colorC: 0x524c46,
    atmosColor: 0xa8a29e,
    ringKind: "none",
  },
  {
    name: "Venus",
    radius: 1.15,
    orbitRadius: 14.2,
    orbitSpeed: 0.31,
    anglePhase: 2.1,
    axialTilt: 3.09,
    bandFreq: 9,
    colorA: 0xd9a05b,
    colorB: 0xf6d8a6,
    colorC: 0x9c6632,
    atmosColor: 0xfcd34d,
    ringKind: "none",
  },
  {
    name: "Mars",
    radius: 0.95,
    orbitRadius: 34.2,
    orbitSpeed: 0.145,
    anglePhase: 1.45,
    axialTilt: 0.44,
    bandFreq: 5,
    colorA: 0xb45309,
    colorB: 0xea580c,
    colorC: 0x7c2d12,
    atmosColor: 0xfb923c,
    ringKind: "none",
  },
  {
    name: "Jupiter",
    radius: 3.2,
    orbitRadius: 48.5,
    orbitSpeed: 0.082,
    anglePhase: 2.75,
    axialTilt: 0.05,
    bandFreq: 18,
    colorA: 0xc28b5a,
    colorB: 0xf3dfc1,
    colorC: 0x8c4a27,
    atmosColor: 0xfbbf24,
    ringKind: "none",
  },
  {
    name: "Saturn",
    radius: 2.65,
    orbitRadius: 65.5,
    orbitSpeed: 0.056,
    anglePhase: 4.5,
    axialTilt: 0.47,
    bandFreq: 15,
    colorA: 0xd4b27a,
    colorB: 0xf6e6c2,
    colorC: 0x9e7b47,
    atmosColor: 0xfde68a,
    ringKind: "saturn",
  },
  {
    name: "Uranus",
    radius: 1.75,
    orbitRadius: 82.0,
    orbitSpeed: 0.038,
    anglePhase: 5.5,
    axialTilt: 1.7,
    bandFreq: 8,
    colorA: 0x67e8f9,
    colorB: 0xa5f3fc,
    colorC: 0x0e7490,
    atmosColor: 0x22d3ee,
    ringKind: "uranus",
  },
  {
    name: "Neptune",
    radius: 1.7,
    orbitRadius: 95.5,
    orbitSpeed: 0.028,
    anglePhase: 3.85,
    axialTilt: 0.49,
    bandFreq: 10,
    colorA: 0x1d4ed8,
    colorB: 0x38bdf8,
    colorC: 0x1e3a8a,
    atmosColor: 0x60a5fa,
    ringKind: "none",
  },
];

function getPlanetEnvelopeRadius(spec: SolarPlanetSpec): number {
  if (spec.ringKind === "saturn") {
    return spec.radius * 2.42;
  }
  if (spec.ringKind === "uranus") {
    return spec.radius * 1.65;
  }
  return spec.radius;
}

/** Return all 8 Solar System planets in orbital order with full ring/satellite envelopes. */
export function getOrderedSolarSystemMetrics(): readonly SolarOrbitClearanceEntry[] {
  const entries: SolarOrbitClearanceEntry[] = COMPANION_PLANET_SPECS.map((spec) => ({
    name: spec.name,
    bodyRadius: spec.radius,
    envelopeRadius: getPlanetEnvelopeRadius(spec),
    orbitRadius: spec.orbitRadius,
    orbitSpeed: spec.orbitSpeed,
  }));
  entries.splice(2, 0, {
    name: "Earth",
    bodyRadius: 2.35,
    envelopeRadius: EARTH_ENVELOPE_RADIUS,
    orbitRadius: EARTH_ORBIT_SPEC.orbitRadius,
    orbitSpeed: EARTH_ORBIT_SPEC.orbitSpeed,
  });
  return entries;
}
