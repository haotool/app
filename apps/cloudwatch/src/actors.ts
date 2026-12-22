import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

export type EnemyKind = 'bat' | 'dash' | 'tank' | 'boss';
export type TowerKind = 'bolt' | 'bomb' | 'ice';

export interface ActorInstance {
  root: THREE.Group;
  tick: (time: number, heading: number, pulse: number) => void;
  /** Removes this instance and releases materials owned only by it. */
  dispose: () => void;
}

type V3 = [number, number, number];
type PartBuilder = (parts: THREE.BufferGeometry[]) => void;

const geometryCache = new Map<string, THREE.BufferGeometry>();
const perActorMaterials = new Set<THREE.Material>();
const vertexMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.73,
  metalness: 0.08,
  flatShading: true,
});
const shadowMaterial = new THREE.MeshBasicMaterial({
  color: 0x20172b,
  transparent: true,
  opacity: 0.25,
  depthWrite: false,
  toneMapped: false,
});
let assetsDisposed = false;

function assertAssetsReady(): void {
  if (assetsDisposed) throw new Error('disposeActorAssets() has already been called.');
}

function addPart(
  parts: THREE.BufferGeometry[],
  geometry: THREE.BufferGeometry,
  color: THREE.ColorRepresentation,
  position: V3 = [0, 0, 0],
  scale: V3 = [1, 1, 1],
  rotation: V3 = [0, 0, 0],
): void {
  const matrix = new THREE.Matrix4().compose(
    new THREE.Vector3(...position),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)),
    new THREE.Vector3(...scale),
  );
  geometry.applyMatrix4(matrix);
  const tint = new THREE.Color(color);
  const count = geometry.getAttribute('position').count;
  if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i));
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) tint.toArray(values, i * 3);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(values, 3));
  parts.push(geometry);
}

function box(
  parts: THREE.BufferGeometry[],
  color: THREE.ColorRepresentation,
  position: V3,
  scale: V3,
  rotation: V3 = [0, 0, 0],
): void {
  addPart(parts, new THREE.BoxGeometry(1, 1, 1), color, position, scale, rotation);
}

function sphere(
  parts: THREE.BufferGeometry[],
  color: THREE.ColorRepresentation,
  position: V3,
  scale: V3,
  widthSegments = 10,
  heightSegments = 8,
): void {
  addPart(
    parts,
    new THREE.SphereGeometry(1, widthSegments, heightSegments),
    color,
    position,
    scale,
  );
}

function cone(
  parts: THREE.BufferGeometry[],
  color: THREE.ColorRepresentation,
  position: V3,
  radius: number,
  height: number,
  rotation: V3 = [0, 0, 0],
  radialSegments = 8,
): void {
  addPart(
    parts,
    new THREE.ConeGeometry(radius, height, radialSegments),
    color,
    position,
    [1, 1, 1],
    rotation,
  );
}

function cylinder(
  parts: THREE.BufferGeometry[],
  color: THREE.ColorRepresentation,
  position: V3,
  topRadius: number,
  bottomRadius: number,
  height: number,
  rotation: V3 = [0, 0, 0],
  radialSegments = 10,
): void {
  addPart(
    parts,
    new THREE.CylinderGeometry(topRadius, bottomRadius, height, radialSegments),
    color,
    position,
    [1, 1, 1],
    rotation,
  );
}

function torus(
  parts: THREE.BufferGeometry[],
  color: THREE.ColorRepresentation,
  position: V3,
  radius: number,
  tube: number,
  rotation: V3 = [Math.PI / 2, 0, 0],
): void {
  addPart(
    parts,
    new THREE.TorusGeometry(radius, tube, 6, 12),
    color,
    position,
    [1, 1, 1],
    rotation,
  );
}

function tube(
  parts: THREE.BufferGeometry[],
  color: THREE.ColorRepresentation,
  points: V3[],
  radius: number,
): void {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  addPart(
    parts,
    new THREE.TubeGeometry(curve, Math.max(6, points.length * 3), radius, 5, false),
    color,
  );
}

function merged(key: string, build: PartBuilder): THREE.BufferGeometry {
  assertAssetsReady();
  const cached = geometryCache.get(key);
  if (cached) return cached;
  const parts: THREE.BufferGeometry[] = [];
  build(parts);
  const result = BufferGeometryUtils.mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (!result) throw new Error(`Could not merge geometry for ${key}`);
  result.computeBoundingSphere();
  geometryCache.set(key, result);
  return result;
}

function mesh(geometry: THREE.BufferGeometry, material = vertexMaterial): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

function addShadow(root: THREE.Group, width: number, depth: number): void {
  assertAssetsReady();
  let geometry = geometryCache.get('contact-shadow');
  if (!geometry) {
    geometry = new THREE.CircleGeometry(1, 20);
    geometryCache.set('contact-shadow', geometry);
  }
  const shadow = new THREE.Mesh(geometry, shadowMaterial);
  shadow.name = 'contact-shadow';
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  shadow.scale.set(width, depth, 1);
  shadow.renderOrder = 1;
  shadow.castShadow = false;
  shadow.receiveShadow = false;
  root.add(shadow);
}

function wingGeometry(
  key: string,
  membraneColor: number,
  boneColor: number,
  width: number,
): THREE.BufferGeometry {
  return merged(key, (parts) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(width * 0.33, width * 0.18);
    shape.lineTo(width * 0.38, width * 0.63);
    shape.lineTo(width * 0.61, width * 0.39);
    shape.lineTo(width * 0.8, width * 0.58);
    shape.lineTo(width * 0.76, width * 0.18);
    shape.lineTo(width, width * 0.04);
    shape.lineTo(width * 0.79, -width * 0.05);
    shape.lineTo(width * 0.68, -width * 0.27);
    shape.lineTo(width * 0.48, -width * 0.06);
    shape.lineTo(width * 0.29, -width * 0.3);
    shape.lineTo(width * 0.2, -width * 0.07);
    shape.closePath();
    addPart(
      parts,
      new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, curveSegments: 1 }),
      membraneColor,
      [0, 0, -0.018],
    );
    tube(
      parts,
      boneColor,
      [
        [0.02, 0.02, 0.025],
        [width * 0.34, width * 0.17, 0.025],
        [width * 0.76, width * 0.18, 0.025],
        [width * 0.96, width * 0.04, 0.025],
      ],
      0.025,
    );
    tube(
      parts,
      boneColor,
      [
        [width * 0.03, 0.01, 0.03],
        [width * 0.28, -width * 0.09, 0.03],
        [width * 0.68, -width * 0.25, 0.03],
      ],
      0.018,
    );
  });
}

function addWing(
  root: THREE.Group,
  geometry: THREE.BufferGeometry,
  side: -1 | 1,
  y: number,
  z: number,
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(side * 0.18, y, z);
  pivot.scale.x = side;
  pivot.add(mesh(geometry));
  root.add(pivot);
  return pivot;
}

function createEnemyBody(kind: EnemyKind): THREE.BufferGeometry {
  return merged(`enemy-${kind}-body`, (parts) => {
    if (kind === 'bat') {
      sphere(parts, 0x592db0, [0, 0.54, 0], [0.25, 0.34, 0.21], 12, 9);
      sphere(parts, 0xb88be8, [0, 0.49, 0.16], [0.16, 0.24, 0.09], 10, 8);
      sphere(parts, 0x713dc4, [0, 0.78, 0.035], [0.215, 0.19, 0.18], 12, 9);
      cone(parts, 0x9d63df, [-0.14, 0.96, 0.02], 0.105, 0.28, [0.12, 0, -0.36]);
      cone(parts, 0x9d63df, [0.14, 0.96, 0.02], 0.105, 0.28, [0.12, 0, 0.36]);
      sphere(parts, 0xffdf69, [-0.078, 0.79, 0.198], [0.045, 0.055, 0.026], 8, 6);
      sphere(parts, 0xffdf69, [0.078, 0.79, 0.198], [0.045, 0.055, 0.026], 8, 6);
      sphere(parts, 0x351b45, [-0.073, 0.79, 0.222], [0.017, 0.033, 0.012], 6, 5);
      sphere(parts, 0x351b45, [0.083, 0.79, 0.222], [0.017, 0.033, 0.012], 6, 5);
      sphere(parts, 0xd6a3fa, [0, 0.69, 0.21], [0.075, 0.06, 0.055], 8, 6);
      cone(parts, 0xfff3d5, [-0.065, 0.47, 0.245], 0.035, 0.12, [Math.PI, 0, -0.12], 6);
      cone(parts, 0xfff3d5, [0.065, 0.47, 0.245], 0.035, 0.12, [Math.PI, 0, 0.12], 6);
      sphere(parts, 0x421d83, [-0.13, 0.12, 0.04], [0.1, 0.11, 0.12], 8, 6);
      sphere(parts, 0x421d83, [0.13, 0.12, 0.04], [0.1, 0.11, 0.12], 8, 6);
    } else if (kind === 'dash') {
      sphere(parts, 0xf45c52, [0, 0.55, -0.015], [0.29, 0.3, 0.27], 12, 9);
      sphere(parts, 0xff8a62, [0, 0.72, 0.13], [0.23, 0.22, 0.21], 12, 9);
      sphere(parts, 0xffd191, [0, 0.62, 0.295], [0.13, 0.085, 0.055], 9, 7);
      cone(parts, 0xffb247, [-0.145, 0.94, 0.055], 0.105, 0.31, [-0.14, 0, -0.26]);
      cone(parts, 0xffb247, [0.145, 0.94, 0.055], 0.105, 0.31, [-0.14, 0, 0.26]);
      sphere(parts, 0x38243d, [-0.085, 0.74, 0.3], [0.04, 0.055, 0.026], 8, 6);
      sphere(parts, 0x38243d, [0.085, 0.74, 0.3], [0.04, 0.055, 0.026], 8, 6);
      sphere(parts, 0xffefc9, [-0.13, 0.69, 0.27], [0.055, 0.027, 0.025], 7, 5);
      sphere(parts, 0xffefc9, [0.13, 0.69, 0.27], [0.055, 0.027, 0.025], 7, 5);
      cone(parts, 0xfff2dc, [0.02, 0.535, 0.34], 0.035, 0.09, [0, 0, Math.PI]);
      tube(
        parts,
        0x9e354f,
        [
          [0.16, 0.48, -0.15],
          [0.33, 0.42, -0.2],
          [0.36, 0.55, -0.32],
          [0.22, 0.6, -0.34],
        ],
        0.038,
      );
      sphere(parts, 0xffce63, [0, 0.37, 0.0], [0.24, 0.06, 0.2], 8, 6);
      // A bright back stripe makes the running silhouette read even from above.
      box(parts, 0xffc34d, [0, 0.69, -0.22], [0.065, 0.16, 0.1], [0.28, 0, 0]);
    } else if (kind === 'tank') {
      sphere(parts, 0x397f59, [0, 0.4, 0], [0.34, 0.25, 0.35], 12, 8);
      sphere(parts, 0x16593e, [0, 0.62, -0.02], [0.47, 0.31, 0.45], 12, 9);
      sphere(parts, 0x45a56a, [0, 0.79, -0.02], [0.35, 0.17, 0.34], 10, 7);
      // Raised, individually colored shell plates give the tank its plated turtle back.
      sphere(parts, 0xb89c53, [0, 0.9, -0.03], [0.145, 0.055, 0.16], 8, 6);
      sphere(parts, 0xa78340, [-0.22, 0.84, -0.03], [0.12, 0.045, 0.15], 8, 6);
      sphere(parts, 0xa78340, [0.22, 0.84, -0.03], [0.12, 0.045, 0.15], 8, 6);
      sphere(parts, 0xa78340, [-0.12, 0.82, 0.22], [0.12, 0.045, 0.12], 8, 6);
      sphere(parts, 0xa78340, [0.12, 0.82, 0.22], [0.12, 0.045, 0.12], 8, 6);
      torus(parts, 0xe0bd68, [0, 0.7, -0.02], 0.37, 0.035);
      sphere(parts, 0x62bd7d, [0, 0.48, 0.38], [0.21, 0.19, 0.22], 10, 8);
      sphere(parts, 0xf3df92, [-0.085, 0.55, 0.55], [0.052, 0.06, 0.035], 8, 6);
      sphere(parts, 0xf3df92, [0.085, 0.55, 0.55], [0.052, 0.06, 0.035], 8, 6);
      sphere(parts, 0x183c39, [-0.08, 0.55, 0.58], [0.022, 0.034, 0.015], 6, 5);
      sphere(parts, 0x183c39, [0.09, 0.55, 0.58], [0.022, 0.034, 0.015], 6, 5);
      sphere(parts, 0x2a5949, [0, 0.44, 0.59], [0.035, 0.02, 0.012], 6, 5);
    } else {
      sphere(parts, 0x662b72, [0, 0.8, 0], [0.3, 0.44, 0.24], 12, 10);
      sphere(parts, 0xa64a61, [0, 0.61, 0.15], [0.2, 0.25, 0.13], 10, 8);
      sphere(parts, 0x813986, [0, 1.13, 0.04], [0.25, 0.22, 0.22], 12, 9);
      // Crown band and four jewel-tipped points.
      torus(parts, 0xf2b84a, [0, 1.25, 0.025], 0.205, 0.035);
      cone(parts, 0xf3bf58, [-0.16, 1.38, 0.0], 0.085, 0.27, [0, 0, -0.42]);
      cone(parts, 0xffd36b, [0, 1.43, 0.0], 0.09, 0.32);
      cone(parts, 0xf3bf58, [0.16, 1.38, 0.0], 0.085, 0.27, [0, 0, 0.42]);
      sphere(parts, 0xff5e75, [0, 1.32, 0.19], [0.07, 0.075, 0.04], 8, 6);
      sphere(parts, 0xffca61, [-0.09, 1.15, 0.225], [0.055, 0.065, 0.03], 8, 6);
      sphere(parts, 0xffca61, [0.09, 1.15, 0.225], [0.055, 0.065, 0.03], 8, 6);
      sphere(parts, 0x391840, [-0.088, 1.15, 0.25], [0.02, 0.035, 0.014], 6, 5);
      sphere(parts, 0x391840, [0.092, 1.15, 0.25], [0.02, 0.035, 0.014], 6, 5);
      cone(parts, 0xffe4dc, [-0.075, 0.95, 0.225], 0.04, 0.14, [Math.PI, 0, -0.1], 6);
      cone(parts, 0xffe4dc, [0.075, 0.95, 0.225], 0.04, 0.14, [Math.PI, 0, 0.1], 6);
      sphere(parts, 0x4d1f5a, [-0.12, 0.16, 0.02], [0.11, 0.16, 0.13], 8, 6);
      sphere(parts, 0x4d1f5a, [0.12, 0.16, 0.02], [0.11, 0.16, 0.13], 8, 6);
      // Gold shoulder clasps and a curling tail complete the royal silhouette.
      sphere(parts, 0xf3bf58, [-0.26, 0.83, -0.02], [0.075, 0.11, 0.09], 7, 6);
      sphere(parts, 0xf3bf58, [0.26, 0.83, -0.02], [0.075, 0.11, 0.09], 7, 6);
      tube(
        parts,
        0x94445e,
        [
          [0.17, 0.48, -0.14],
          [0.31, 0.35, -0.22],
          [0.36, 0.22, -0.32],
          [0.28, 0.2, -0.38],
        ],
        0.04,
      );
    }
  });
}

function legGeometry(kind: 'dash' | 'tank'): THREE.BufferGeometry {
  return merged(`enemy-${kind}-leg`, (parts) => {
    const color = kind === 'dash' ? 0xe94c4c : 0x34754e;
    const foot = kind === 'dash' ? 0xff7857 : 0x4ca267;
    cylinder(parts, color, [0, -0.075, 0], 0.065, 0.075, 0.15, [0, 0, 0], 8);
    sphere(parts, foot, [0, -0.16, 0.045], [0.085, 0.07, 0.12], 8, 6);
    if (kind === 'tank') {
      // Three blunt claws are included in each foot mesh, so they move with it.
      for (const x of [-0.04, 0, 0.04])
        cone(parts, 0xd7d0a5, [x, -0.19, 0.13], 0.018, 0.06, [Math.PI / 2, 0, 0], 5);
    }
  });
}

export function makeEnemy(kind: EnemyKind): ActorInstance {
  assertAssetsReady();
  const root = new THREE.Group();
  root.name = `enemy-${kind}`;
  const bob = new THREE.Group();
  root.add(bob);
  const hitMaterial = vertexMaterial.clone();
  perActorMaterials.add(hitMaterial);
  const body = mesh(createEnemyBody(kind), hitMaterial);
  body.name = 'enemy-body';
  bob.add(body);
  let wings: THREE.Group[] = [];
  const legs: THREE.Group[] = [];
  let wingAmplitude = 0;

  if (kind === 'bat' || kind === 'boss') {
    const isBoss = kind === 'boss';
    const geometry = wingGeometry(
      isBoss ? 'boss-wing' : 'bat-wing',
      isBoss ? 0x633078 : 0x6a39b5,
      isBoss ? 0xd04c78 : 0xb485ec,
      isBoss ? 0.93 : 0.68,
    );
    const anchor = isBoss ? 0.98 : 0.67;
    wings = [addWing(bob, geometry, -1, anchor, -0.08), addWing(bob, geometry, 1, anchor, -0.08)];
    wingAmplitude = isBoss ? 0.4 : 0.62;
  }

  if (kind === 'dash' || kind === 'tank') {
    const geometry = legGeometry(kind);
    const x = kind === 'tank' ? 0.25 : 0.16;
    const z = kind === 'tank' ? 0.25 : 0.17;
    for (const side of [-1, 1] as const) {
      for (const end of [-1, 1] as const) {
        const pivot = new THREE.Group();
        pivot.position.set(side * x, kind === 'tank' ? 0.22 : 0.24, end * z);
        pivot.add(mesh(geometry));
        bob.add(pivot);
        legs.push(pivot);
      }
    }
  }

  addShadow(
    root,
    kind === 'tank' ? 0.62 : kind === 'boss' ? 0.73 : 0.49,
    kind === 'tank' ? 0.5 : kind === 'boss' ? 0.58 : 0.4,
  );
  const dispose = (): void => {
    if (!perActorMaterials.has(hitMaterial)) return;
    root.removeFromParent();
    hitMaterial.dispose();
    perActorMaterials.delete(hitMaterial);
  };

  return {
    root,
    tick(time, heading, pulse) {
      const hit = THREE.MathUtils.clamp(pulse, 0, 1);
      root.rotation.y = heading * (kind === 'boss' ? 0.8 : 0.84);
      bob.position.y =
        Math.sin(time * (kind === 'dash' ? 11 : 4.5)) * (kind === 'boss' ? 0.025 : 0.035);
      bob.scale.setScalar(1 + hit * 0.055);
      hitMaterial.emissive.setHex(kind === 'tank' ? 0xffefae : 0xffd7e2);
      hitMaterial.emissiveIntensity = hit * 1.25;
      wings.forEach((wing, index) => {
        const flap = Math.sin(time * (kind === 'boss' ? 3.7 : 8.5));
        // The left wing is mirrored, so equal local rotation produces opposing world-space flaps.
        wing.rotation.z = flap * wingAmplitude;
        wing.rotation.x = Math.sin(time * 2.2 + index) * 0.08;
      });
      legs.forEach((leg, index) => {
        leg.rotation.x =
          Math.sin(time * (kind === 'dash' ? 12 : 4.2) + (index * Math.PI) / 2) *
          (kind === 'dash' ? 0.72 : 0.18);
      });
    },
    dispose,
  };
}

function towerBase(kind: TowerKind): THREE.BufferGeometry {
  return merged(`tower-${kind}-base`, (parts) => {
    cylinder(parts, 0x606476, [0, 0.12, 0], 0.5, 0.56, 0.24, [0, 0, 0], 12);
    cylinder(parts, 0x82775f, [0, 0.29, 0], 0.43, 0.47, 0.14, [0, 0, 0], 10);
    torus(parts, 0xd89e3e, [0, 0.39, 0], 0.405, 0.045);
    cylinder(parts, 0x27313c, [0, 0.53, 0], 0.32, 0.37, 0.22, [0, 0, 0], 10);
    cylinder(parts, 0xba8733, [0, 0.66, 0], 0.25, 0.33, 0.08, [0, 0, 0], 10);
    for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const x = Math.sin(angle) * 0.44;
      const z = Math.cos(angle) * 0.44;
      box(parts, 0xb5ac99, [x, 0.22, z], [0.18, 0.24, 0.18], [0, angle, 0]);
      sphere(parts, 0xe7bc68, [x, 0.37, z], [0.045, 0.045, 0.045], 7, 5);
    }
    if (kind === 'bolt') {
      torus(parts, 0x368e61, [0, 0.62, 0], 0.285, 0.035);
    } else if (kind === 'bomb') {
      torus(parts, 0xd77029, [0, 0.62, 0], 0.29, 0.04);
      for (const side of [-1, 1])
        cylinder(
          parts,
          0x3b414b,
          [side * 0.27, 0.49, 0],
          0.055,
          0.055,
          0.3,
          [0, 0, Math.PI / 2],
          8,
        );
    } else {
      torus(parts, 0x4fc9df, [0, 0.63, 0], 0.29, 0.035);
      for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const x = Math.sin(angle) * 0.28;
        const z = Math.cos(angle) * 0.28;
        cone(parts, 0x65d9e8, [x, 0.78, z], 0.075, 0.22, [0, angle, 0], 6);
      }
    }
  });
}

function boltTurret(level: number): THREE.BufferGeometry {
  return merged(`tower-bolt-top-${level}`, (parts) => {
    // Fox body, swept ears, ivory muzzle, and amber goggle lenses.
    sphere(parts, 0xe56a2d, [0, 0.31, -0.04], [0.2, 0.23, 0.17], 10, 8);
    sphere(parts, 0xf18137, [0, 0.58, 0], [0.22, 0.21, 0.19], 11, 8);
    cone(parts, 0xf18b3c, [-0.14, 0.82, 0.01], 0.095, 0.3, [-0.13, 0, -0.18]);
    cone(parts, 0xf18b3c, [0.14, 0.82, 0.01], 0.095, 0.3, [-0.13, 0, 0.18]);
    sphere(parts, 0xffe2b1, [0, 0.52, 0.17], [0.12, 0.08, 0.07], 8, 6);
    sphere(parts, 0x3d312c, [-0.075, 0.61, 0.163], [0.024, 0.034, 0.018], 6, 5);
    sphere(parts, 0x3d312c, [0.075, 0.61, 0.163], [0.024, 0.034, 0.018], 6, 5);
    torus(parts, 0xf0c35e, [-0.072, 0.64, 0.178], 0.055, 0.014, [0, 0, 0]);
    torus(parts, 0xf0c35e, [0.072, 0.64, 0.178], 0.055, 0.014, [0, 0, 0]);
    cylinder(parts, 0x8e573c, [0, 0.64, 0.18], 0.018, 0.018, 0.15, [Math.PI / 2, 0, 0], 6);
    box(parts, 0xd54543, [0, 0.4, 0.03], [0.32, 0.075, 0.24]);
    box(parts, 0xe34b45, [0.23, 0.4, -0.16], [0.19, 0.045, 0.28], [0, 0, -0.3]);
    // Emerald bow limbs, taut string, and one oversized bolt point toward +Z.
    box(parts, 0x187f66, [0, 0.35, 0.36], [0.78, 0.1, 0.13], [0, 0, 0.06]);
    box(parts, 0x45cb9a, [0, 0.36, 0.435], [0.61, 0.035, 0.045]);
    box(parts, 0xf2c15c, [0, 0.42, 0.56], [0.075, 0.075, 0.52]);
    cone(parts, 0xd6f5bf, [0, 0.42, 0.84], 0.08, 0.2, [Math.PI / 2, 0, 0], 6);
    cylinder(parts, 0x28313c, [0, 0.28, 0.46], 0.14, 0.14, 0.09, [Math.PI / 2, 0, 0], 8);
    if (level >= 2) {
      // Paired brass gear hubs and stronger emerald limbs clearly mark level two.
      for (const side of [-1, 1]) {
        cylinder(
          parts,
          0xe1ad4d,
          [side * 0.34, 0.36, 0.36],
          0.085,
          0.085,
          0.055,
          [0, 0, Math.PI / 2],
          8,
        );
        sphere(parts, 0x4be0a7, [side * 0.34, 0.36, 0.39], [0.045, 0.045, 0.045], 7, 5);
      }
      box(parts, 0x238e6d, [0, 0.24, -0.24], [0.55, 0.08, 0.11]);
    }
    if (level >= 3) {
      // A brass crown sight and twin bolt rails are the level-three signature.
      torus(parts, 0xf5ca68, [0, 0.93, 0.02], 0.12, 0.025, [0, 0, 0]);
      for (const side of [-1, 1]) {
        box(parts, 0x37b88e, [side * 0.09, 0.43, 0.56], [0.035, 0.035, 0.52]);
        sphere(parts, 0xf4d478, [side * 0.22, 0.6, -0.1], [0.055, 0.055, 0.055], 7, 5);
      }
    }
  });
}

function bombTurret(level: number): THREE.BufferGeometry {
  return merged(`tower-bomb-top-${level}`, (parts) => {
    // Broad orange breech, raised bronze barrel, dark bore and a live fuse ember.
    sphere(parts, 0x8a4c36, [0, 0.32, -0.02], [0.29, 0.24, 0.25], 10, 8);
    cylinder(parts, 0xe5782c, [0, 0.4, 0.24], 0.19, 0.25, 0.76, [Math.PI / 2 - 0.1, 0, 0], 10);
    torus(parts, 0xf6bf54, [0, 0.44, 0.63], 0.205, 0.045, [Math.PI / 2 - 0.1, 0, 0]);
    cylinder(parts, 0x322a32, [0, 0.44, 0.655], 0.145, 0.145, 0.035, [Math.PI / 2 - 0.1, 0, 0], 10);
    torus(parts, 0x70443a, [0, 0.31, 0.03], 0.25, 0.035);
    cylinder(parts, 0x4b5259, [0, 0.62, -0.05], 0.065, 0.065, 0.34, [Math.PI / 2, 0, 0], 8);
    sphere(parts, 0xf6a832, [0.12, 0.64, -0.19], [0.075, 0.075, 0.075], 8, 6);
    tube(
      parts,
      0x332e34,
      [
        [0.12, 0.69, -0.19],
        [0.17, 0.79, -0.2],
        [0.22, 0.82, -0.16],
      ],
      0.018,
    );
    sphere(parts, 0xffdf58, [0.22, 0.83, -0.15], [0.045, 0.045, 0.045], 8, 6);
    for (const side of [-1, 1]) {
      sphere(parts, 0xe5a544, [side * 0.22, 0.25, -0.08], [0.075, 0.075, 0.075], 8, 6);
      torus(parts, 0xd9a247, [side * 0.18, 0.47, 0.02], 0.105, 0.025, [0, 0, 0]);
    }
    if (level >= 2) {
      // Paired shell ornaments and gold barrel bands add mass and detail.
      torus(parts, 0xf2bd50, [0, 0.4, 0.35], 0.2, 0.028, [Math.PI / 2 - 0.1, 0, 0]);
      for (const side of [-1, 1]) {
        sphere(parts, 0xf2a13b, [side * 0.31, 0.38, -0.1], [0.1, 0.1, 0.13], 8, 6);
        sphere(parts, 0xffd76a, [side * 0.31, 0.4, -0.22], [0.045, 0.045, 0.045], 7, 5);
      }
    }
    if (level >= 3) {
      // A larger muzzle ring and a second fuse crest make the final upgrade unmistakable.
      torus(parts, 0xffdc76, [0, 0.43, 0.64], 0.25, 0.032, [Math.PI / 2 - 0.1, 0, 0]);
      for (const side of [-1, 1]) {
        cone(parts, 0xf7c55e, [side * 0.19, 0.72, -0.16], 0.075, 0.18, [0, 0, side * 0.35], 6);
      }
    }
  });
}

function iceTurret(level: number): THREE.BufferGeometry {
  return merged(`tower-ice-top-${level}`, (parts) => {
    sphere(parts, 0x345e83, [0, 0.31, 0], [0.22, 0.22, 0.19], 10, 8);
    sphere(parts, 0x76d8df, [0, 0.49, 0.04], [0.16, 0.16, 0.15], 10, 8);
    sphere(parts, 0xe9ffff, [-0.05, 0.52, 0.16], [0.026, 0.035, 0.018], 6, 5);
    sphere(parts, 0xe9ffff, [0.05, 0.52, 0.16], [0.026, 0.035, 0.018], 6, 5);
    cone(parts, 0x56bdd5, [0, 0.72, -0.01], 0.2, 0.38, [0.12, 0, 0], 8);
    cone(parts, 0x9bf6ed, [0, 0.94, 0.04], 0.09, 0.2, [0.1, 0, 0], 6);
    // A faceted floating crystal and a long silver staff establish the mage silhouette.
    addPart(
      parts,
      new THREE.OctahedronGeometry(0.23, 0),
      0x8ff7ff,
      [0, 1.15, 0.03],
      [0.78, 1.32, 0.78],
    );
    cylinder(parts, 0xc2edf1, [0.31, 0.47, 0.03], 0.028, 0.036, 0.74, [0, 0, -0.08], 7);
    addPart(parts, new THREE.OctahedronGeometry(0.105, 0), 0x57d7ef, [0.28, 0.84, 0.04]);
    torus(parts, 0xc4ffff, [0, 1.02, 0.03], 0.3, 0.025, [0, 0, 0]);
    if (level >= 2) {
      // Four satellite crystals orbit the mage and show the first upgrade at a glance.
      for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        addPart(
          parts,
          new THREE.OctahedronGeometry(0.085, 0),
          0x5ee5f3,
          [Math.sin(angle) * 0.34, 0.85, Math.cos(angle) * 0.25],
          [0.8, 1.2, 0.8],
        );
      }
      torus(parts, 0x4cd4e5, [0, 1.14, 0.03], 0.38, 0.025, [0, 0, 0]);
    }
    if (level >= 3) {
      // A crown of tall prongs and an outer halo mark the final tier.
      torus(parts, 0xe4ffff, [0, 1.24, 0.03], 0.45, 0.03, [0, 0, 0]);
      for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
        const x = Math.sin(angle) * 0.32;
        const z = Math.cos(angle) * 0.24;
        cone(parts, 0xc5ffff, [x, 1.32, z], 0.07, 0.25, [0, angle, 0], 6);
      }
    }
  });
}

export function makeTower(kind: TowerKind, level: number): ActorInstance {
  assertAssetsReady();
  const tier = THREE.MathUtils.clamp(Math.floor(level), 1, 3);
  const root = new THREE.Group();
  root.name = `tower-${kind}-level-${tier}`;
  root.add(mesh(towerBase(kind)));
  const mount = new THREE.Group();
  mount.position.y = 0.7;
  if (kind === 'ice') mount.scale.y = 0.9;
  mount.add(
    mesh(kind === 'bolt' ? boltTurret(tier) : kind === 'bomb' ? bombTurret(tier) : iceTurret(tier)),
  );
  root.add(mount);
  addShadow(root, 0.65, 0.53);

  return {
    root,
    tick(time, heading, pulse) {
      const shot = THREE.MathUtils.clamp(pulse, 0, 1);
      root.rotation.y = heading;
      const idle = kind === 'ice' ? Math.sin(time * 2.6) * 0.025 : Math.sin(time * 1.8) * 0.008;
      mount.position.y = 0.7 + idle + (kind === 'ice' ? shot * 0.035 : 0);
      mount.position.z = -shot * (kind === 'bomb' ? 0.16 : 0.105);
      mount.rotation.x = -shot * (kind === 'bomb' ? 0.12 : 0.075);
      mount.rotation.z = kind === 'ice' ? Math.sin(time * 1.4) * 0.025 : 0;
    },
    dispose() {
      root.removeFromParent();
    },
  };
}

/**
 * Call after all actor instances are removed and disposed. Instances share cached
 * geometries and shared materials, so individual roots must not dispose their meshes.
 * This is a terminal module cleanup; factories cannot be used after this call.
 */
export function disposeActorAssets(): void {
  if (assetsDisposed) return;
  for (const material of perActorMaterials) material.dispose();
  perActorMaterials.clear();
  for (const geometry of geometryCache.values()) geometry.dispose();
  geometryCache.clear();
  vertexMaterial.dispose();
  shadowMaterial.dispose();
  assetsDisposed = true;
}
