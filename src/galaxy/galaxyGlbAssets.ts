import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const GLB_MAGIC_LITTLE_ENDIAN = 0x46546c67;

const TEXTURE_SLOTS = [
  "map",
  "normalMap",
  "bumpMap",
  "roughnessMap",
  "metalnessMap",
  "aoMap",
  "emissiveMap",
] as const;

/** Dispose all PBR textures attached to a material before disposing the material itself. */
export function disposeMaterialTextures(material: THREE.Material): void {
  const record = material as unknown as Readonly<Record<string, unknown>>;
  for (const slot of TEXTURE_SLOTS) {
    const candidate = record[slot];
    if (candidate instanceof THREE.Texture) {
      candidate.dispose();
    }
  }
}

/** Dispose all geometries, textures, and materials inside a 3D object tree. */
export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }
    const geometry = node.geometry as THREE.BufferGeometry;
    geometry.dispose();
    const material = node.material as THREE.Material | THREE.Material[];
    if (Array.isArray(material)) {
      for (const entry of material) {
        disposeMaterialTextures(entry);
        entry.dispose();
      }
      return;
    }
    disposeMaterialTextures(material);
    material.dispose();
  });
}

/** Check whether an ArrayBuffer starts with the 4-byte binary glTF ("glTF") header. */
export function isBinaryGlbBuffer(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 12) {
    return false;
  }
  const view = new DataView(buffer);
  return view.getUint32(0, true) === GLB_MAGIC_LITTLE_ENDIAN;
}

/** Center an imported 3D object around (0, 0, 0) and uniformly scale its max span to targetDiameter. */
export function normalizeCenteredObject(
  sceneRoot: THREE.Group,
  targetDiameter: number
): THREE.Group {
  sceneRoot.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(sceneRoot);
  if (bounds.isEmpty()) {
    return sceneRoot;
  }

  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  bounds.getSize(size);
  bounds.getCenter(center);

  const maxSpan = Math.max(size.x, size.y, size.z);
  const scaleFactor = maxSpan > 1e-6 ? targetDiameter / maxSpan : 1;

  const wrapper = new THREE.Group();
  wrapper.name = sceneRoot.name.length > 0 ? sceneRoot.name : "CenteredGlbAsset";

  sceneRoot.position.set(
    -center.x * scaleFactor,
    -center.y * scaleFactor,
    -center.z * scaleFactor
  );
  sceneRoot.scale.multiplyScalar(scaleFactor);

  sceneRoot.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });

  wrapper.add(sceneRoot);
  wrapper.updateMatrixWorld(true);
  return wrapper;
}

/** Parse a binary .glb or embedded .gltf buffer and center/scale it for planetary or orbital use. */
export async function parseCenteredGlbBuffer(
  buffer: ArrayBuffer,
  targetDiameter: number
): Promise<THREE.Group> {
  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(buffer, "");
  return normalizeCenteredObject(gltf.scene, targetDiameter);
}

/** Fetch an optional public .glb asset, returning null silently when absent or HTML fallback. */
export async function tryFetchPublicGlb(
  url: string,
  targetDiameter: number
): Promise<THREE.Group | null> {
  try {
    const response = await fetch(url);
    const contentType = response.headers.get("content-type") ?? "";
    if (!response.ok || contentType.includes("text/html")) {
      return null;
    }
    const buffer = await response.arrayBuffer();
    if (!isBinaryGlbBuffer(buffer)) {
      return null;
    }
    return await parseCenteredGlbBuffer(buffer, targetDiameter);
  } catch {
    return null;
  }
}
