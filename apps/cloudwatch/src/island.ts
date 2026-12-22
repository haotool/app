import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = [number, number];
interface Theme {
  sky: number;
  sun: number;
  grass: number[];
  cliff: number[];
  sand: number;
  roadEdge: number;
  leaves: number[];
  shrub: number[];
  bloom: number[];
  ice: boolean;
}

const THEMES: Theme[] = [
  {
    sky: 0x82c9ed,
    sun: 0xffedb2,
    grass: [0x70ad50, 0x7cbb55, 0x65a44a, 0x91c462, 0x78b65a],
    cliff: [0x716052, 0x92775d, 0x65554d, 0xad8964, 0x5b5653],
    sand: 0xd5ae73,
    roadEdge: 0x8b7156,
    leaves: [0x477450, 0x598657, 0x75995c, 0x38664c],
    shrub: [0x60935d, 0x82a866, 0x527e57],
    bloom: [0xf0c95e, 0xe98775, 0xf2e5ce, 0x9eb5dc],
    ice: false,
  },
  {
    sky: 0xeab8a9,
    sun: 0xffd48c,
    grass: [0xb99762, 0xcda970, 0x9c895f, 0xd2b779, 0xa7a077],
    cliff: [0x79605b, 0xa37061, 0x63575a, 0xb98268, 0x595761],
    sand: 0xe0bd83,
    roadEdge: 0x927366,
    leaves: [0xb75f51, 0xd17d55, 0xe2a34f, 0x876455],
    shrub: [0xc77c5b, 0xd8a45a, 0x98745e],
    bloom: [0xf0a77c, 0xe78875, 0xf6d68e, 0xb97388],
    ice: false,
  },
  {
    sky: 0xc2c9ec,
    sun: 0xe5e8ff,
    grass: [0x9eafd0, 0xb6c4de, 0x8397bd, 0xc7cbe6, 0x99a7cb],
    cliff: [0x535d7a, 0x737998, 0x404c68, 0x8886a4, 0x3e4c65],
    sand: 0xc3badc,
    roadEdge: 0x68718f,
    leaves: [0x667eac, 0x8398c0, 0x9badd0, 0x566991],
    shrub: [0x8299bd, 0xa1afd0, 0x687da5],
    bloom: [0xd8e4ff, 0xa8c5ee, 0xe3cafa, 0x98d5dc],
    ice: true,
  },
];

const mat = (color: number, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.88, ...extra });

function seeded(seed: number) {
  let state = seed | 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function color(hex: number, light = 1) {
  return new THREE.Color(hex).multiplyScalar(light);
}

function pushTri(
  positions: number[],
  colors: number[],
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  tint: THREE.Color,
) {
  for (const point of [a, b, c]) {
    positions.push(point.x, point.y, point.z);
    colors.push(tint.r, tint.g, tint.b);
  }
}

function vertexGeometry(positions: number[], colors: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function clusteredGrass(theme: Theme, x: number, z: number, variation: number) {
  const cellX = Math.floor((x + 10) / 1.9);
  const cellZ = Math.floor((z + 6) / 1.35);
  const hash = Math.abs((cellX * 73856093) ^ (cellZ * 19349663));
  return color(theme.grass[hash % theme.grass.length], 0.98 + variation * 0.08);
}

function outline(theta: number, scale = 1, phase = 0) {
  const n = 12;
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const wobble =
    1 + 0.018 * Math.sin(theta * 5 + phase) + 0.014 * Math.cos(theta * 9 - phase * 0.7);
  const x = 9.28 * Math.sign(c) * Math.pow(Math.abs(c), 2 / n) * wobble * scale;
  const z = 5.16 * Math.sign(s) * Math.pow(Math.abs(s), 2 / n) * wobble * scale;
  return [x, z] as const;
}

function makeTop(theme: Theme, phase: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const sectors = 56;
  const rings = [0.22, 0.46, 0.72, 1];
  const random = seeded(124 + phase * 83);
  const center = new THREE.Vector3(0, 0, 0);
  const ringPoints = rings.map((radius) =>
    Array.from({ length: sectors }, (_, i) => {
      const angle = (i / sectors) * Math.PI * 2;
      const [x, z] = outline(angle, radius, phase);
      return new THREE.Vector3(x, 0, z);
    }),
  );

  for (let i = 0; i < sectors; i++) {
    const current = ringPoints[0][i];
    const next = ringPoints[0][(i + 1) % sectors];
    const tint = clusteredGrass(
      theme,
      (current.x + next.x) / 3,
      (current.z + next.z) / 3,
      random(),
    );
    pushTri(positions, colors, center, next, current, tint);
  }
  for (let ring = 1; ring < ringPoints.length; ring++) {
    const inner = ringPoints[ring - 1];
    const outer = ringPoints[ring];
    for (let i = 0; i < sectors; i++) {
      const j = (i + 1) % sectors;
      const tint = clusteredGrass(
        theme,
        (inner[i].x + inner[j].x + outer[i].x) / 3,
        (inner[i].z + inner[j].z + outer[i].z) / 3,
        random(),
      );
      const tint2 = clusteredGrass(
        theme,
        (inner[j].x + outer[j].x + outer[i].x) / 3,
        (inner[j].z + outer[j].z + outer[i].z) / 3,
        random(),
      );
      pushTri(positions, colors, inner[i], inner[j], outer[i], tint);
      pushTri(positions, colors, inner[j], outer[j], outer[i], tint2);
    }
  }
  const geometry = vertexGeometry(positions, colors);
  geometry.computeBoundingSphere();
  return geometry;
}

function makeCliffs(theme: Theme, phase: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const random = seeded(552 + phase * 41);
  const sectors = 56;
  const layers = [
    [1, 0],
    [1.022, -0.34],
    [0.97, -0.66],
    [0.945, -1.02],
    [0.86, -1.39],
    [0.68, -1.83],
    [0.46, -2.25],
    [0.25, -2.56],
  ] as const;
  const points = layers.map(([scale, y], layer) =>
    Array.from({ length: sectors }, (_, i) => {
      const angle = (i / sectors) * Math.PI * 2;
      const [x, z] = outline(angle, scale, phase + (layer === 0 ? 0 : layer * 0.17));
      return new THREE.Vector3(x, y, z);
    }),
  );
  for (let layer = 0; layer < points.length - 1; layer++) {
    const top = points[layer];
    const bottom = points[layer + 1];
    const band = theme.cliff[(layer + Math.floor(layer / 2)) % theme.cliff.length];
    for (let i = 0; i < sectors; i++) {
      const j = (i + 1) % sectors;
      const tintA = color(band, 0.85 + random() * 0.3);
      const tintB = color(band, 0.85 + random() * 0.3);
      pushTri(positions, colors, top[i], bottom[i], top[j], tintA);
      pushTri(positions, colors, top[j], bottom[i], bottom[j], tintB);
    }
  }
  const geometry = vertexGeometry(positions, colors);
  geometry.computeBoundingSphere();
  return geometry;
}

function pointSegmentDistance(x: number, z: number, a: Point, b: Point) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const lengthSq = dx * dx + dz * dz;
  const t =
    lengthSq === 0
      ? 0
      : THREE.MathUtils.clamp(((x - a[0]) * dx + (z - a[1]) * dz) / lengthSq, 0, 1);
  return Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t));
}

function makeRibbon(points: THREE.Vector3[], halfWidth: number, y: number, tint: number) {
  const positions: number[] = [];
  const colors: number[] = [];
  const colorValue = color(tint);
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 1)];
    const dx = after.x - before.x;
    const dz = after.z - before.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = dz / len;
    const nz = -dx / len;
    const left = new THREE.Vector3(points[i].x + nx * halfWidth, y, points[i].z + nz * halfWidth);
    const right = new THREE.Vector3(points[i].x - nx * halfWidth, y, points[i].z - nz * halfWidth);
    positions.push(left.x, left.y, left.z, right.x, right.y, right.z);
    colors.push(colorValue.r, colorValue.g, colorValue.b, colorValue.r, colorValue.g, colorValue.b);
  }
  const indices: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = i * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mergeParts(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error('Unable to merge static island geometry');
  return merged;
}

function createTreeCanopyGeometry() {
  const low = new THREE.ConeGeometry(0.45, 0.85, 6);
  low.translate(0, 0.78, 0);
  const high = new THREE.ConeGeometry(0.31, 0.7, 6);
  high.translate(0, 1.3, 0);
  return mergeParts([low, high]);
}

function addInstanced(
  scene: THREE.Scene,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  entries: { x: number; y: number; z: number; scale: number; yaw: number; tint?: number }[],
) {
  if (entries.length === 0) return undefined;
  const mesh = new THREE.InstancedMesh(geometry, material, entries.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  entries.forEach((entry, i) => {
    position.set(entry.x, entry.y, entry.z);
    scale.set(entry.scale, entry.scale, entry.scale);
    quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), entry.yaw);
    matrix.compose(position, quaternion, scale);
    mesh.setMatrixAt(i, matrix);
    if (entry.tint !== undefined && mesh.instanceColor) mesh.setColorAt(i, color(entry.tint));
    else if (entry.tint !== undefined) mesh.setColorAt(i, color(entry.tint));
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  scene.add(mesh);
  return mesh;
}

function buildPathCurve(path: Point[]) {
  const clean: Point[] =
    path.length > 1
      ? path
      : path.length === 1
        ? [path[0], [path[0][0] + 1, path[0][1]]]
        : [
            [-8, 0],
            [8, 0],
          ];
  const result = [new THREE.Vector3(clean[0][0], 0, clean[0][1])];
  const appendLine = (target: Point) => {
    const last = result[result.length - 1];
    const distance = Math.hypot(target[0] - last.x, target[1] - last.z);
    const steps = Math.max(1, Math.ceil(distance / 0.34));
    for (let step = 1; step <= steps; step++) {
      const t = step / steps;
      result.push(
        new THREE.Vector3(last.x + (target[0] - last.x) * t, 0, last.z + (target[1] - last.z) * t),
      );
    }
  };

  for (let i = 1; i < clean.length - 1; i++) {
    const previous = clean[i - 1];
    const corner = clean[i];
    const next = clean[i + 1];
    const incomingLength = Math.hypot(corner[0] - previous[0], corner[1] - previous[1]);
    const outgoingLength = Math.hypot(next[0] - corner[0], next[1] - corner[1]);
    if (incomingLength < 0.001 || outgoingLength < 0.001) continue;
    const ux = (corner[0] - previous[0]) / incomingLength;
    const uz = (corner[1] - previous[1]) / incomingLength;
    const vx = (next[0] - corner[0]) / outgoingLength;
    const vz = (next[1] - corner[1]) / outgoingLength;
    const turn = Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz);
    const absoluteTurn = Math.abs(turn);
    if (absoluteTurn < 0.16 || absoluteTurn > 2.8) {
      appendLine(corner);
      continue;
    }

    const tangent = Math.tan(absoluteTurn / 2);
    const radius = Math.min(
      0.72,
      (incomingLength * 0.24) / tangent,
      (outgoingLength * 0.24) / tangent,
    );
    if (radius < 0.57) {
      appendLine(corner);
      continue;
    }
    const trim = radius * tangent;
    const entry: Point = [corner[0] - ux * trim, corner[1] - uz * trim];
    const exit: Point = [corner[0] + vx * trim, corner[1] + vz * trim];
    appendLine(entry);
    const side = Math.sign(turn);
    const centerX = entry[0] - uz * side * radius;
    const centerZ = entry[1] + ux * side * radius;
    const startAngle = Math.atan2(entry[1] - centerZ, entry[0] - centerX);
    let delta = Math.atan2(exit[1] - centerZ, exit[0] - centerX) - startAngle;
    if (side > 0) while (delta < 0) delta += Math.PI * 2;
    else while (delta > 0) delta -= Math.PI * 2;
    const arcSteps = Math.max(3, Math.ceil((Math.abs(delta) * radius) / 0.22));
    for (let step = 1; step <= arcSteps; step++) {
      const angle = startAngle + (delta * step) / arcSteps;
      result.push(
        new THREE.Vector3(
          centerX + Math.cos(angle) * radius,
          0,
          centerZ + Math.sin(angle) * radius,
        ),
      );
    }
  }
  appendLine(clean[clean.length - 1]);
  return result;
}

export function createIsland(
  scene: THREE.Scene,
  map: number,
  path: Point[],
  pads: Point[],
): (time: number) => void {
  const theme = THEMES[THREE.MathUtils.clamp(Math.trunc(map), 0, 2)];
  const random = seeded(7431 + Math.trunc(map) * 131);
  scene.background = new THREE.Color(theme.sky);

  const hemisphere = new THREE.HemisphereLight(theme.sky, theme.cliff[0], 1.9);
  scene.add(hemisphere);
  const keyLight = new THREE.DirectionalLight(theme.ice ? 0xe4e9ff : 0xfff0cf, 2.5);
  keyLight.position.set(-7, 14, 8);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(theme.ice ? 0xabbcff : 0xd3edff, 0.85);
  fillLight.position.set(8, 7, -9);
  scene.add(fillLight);

  const top = new THREE.Mesh(
    makeTop(theme, map),
    mat(0xffffff, { vertexColors: true, flatShading: true }),
  );
  top.receiveShadow = true;
  scene.add(top);
  const cliffs = new THREE.Mesh(
    makeCliffs(theme, map),
    mat(0xffffff, { vertexColors: true, flatShading: true, side: THREE.DoubleSide }),
  );
  scene.add(cliffs);

  const roadPoints = buildPathCurve(path);
  const start = path[0] ?? [-8, 0];
  const end = path[path.length - 1] ?? [8, 0];
  const border = new THREE.Mesh(
    makeRibbon(roadPoints, 0.69, 0.017, theme.roadEdge),
    mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide }),
  );
  border.renderOrder = 1;
  scene.add(border);
  const road = new THREE.Mesh(
    makeRibbon(roadPoints, 0.55, 0.024, theme.sand),
    mat(0xffffff, { vertexColors: true, side: THREE.DoubleSide }),
  );
  road.renderOrder = 2;
  scene.add(road);
  const trackPebbles = Array.from({ length: 62 }, (_, i) => {
    const index = Math.floor(((i + random() * 0.7) / 62) * (roadPoints.length - 1));
    const point = roadPoints[index];
    const before = roadPoints[Math.max(0, index - 1)];
    const after = roadPoints[Math.min(roadPoints.length - 1, index + 1)];
    const dx = after.x - before.x;
    const dz = after.z - before.z;
    const length = Math.hypot(dx, dz) || 1;
    const side = random() < 0.5 ? -1 : 1;
    const offset = side * (0.37 + random() * 0.1);
    return {
      x: point.x + (dz / length) * offset,
      y: 0.051,
      z: point.z - (dx / length) * offset,
      scale: 0.42 + random() * 0.48,
      yaw: random() * Math.PI,
      tint: random() < 0.55 ? theme.sand : theme.roadEdge,
    };
  });
  const pebbleGeometry = new THREE.DodecahedronGeometry(0.085, 0);
  pebbleGeometry.scale(1, 0.42, 0.72);
  addInstanced(scene, pebbleGeometry, mat(0xffffff, { flatShading: true }), trackPebbles);

  const vegetation: { x: number; z: number; scale: number; yaw: number; tint: number }[] = [];
  const shrubs: { x: number; z: number; scale: number; yaw: number; tint: number }[] = [];
  const flowers: { x: number; z: number; scale: number; yaw: number; tint: number }[] = [];
  const rocks: { x: number; z: number; scale: number; yaw: number; tint: number }[] = [];
  const candidates: Point[] = [];
  for (let attempt = 0; attempt < 900; attempt++) {
    const x = (random() * 2 - 1) * 8.7;
    const z = (random() * 2 - 1) * 4.45;
    const normalized = Math.pow(Math.abs(x / 9.15), 12) + Math.pow(Math.abs(z / 5.05), 12);
    if (normalized > 0.92) continue;
    let clearance = true;
    for (let i = 0; i < path.length - 1; i++) {
      if (pointSegmentDistance(x, z, path[i], path[i + 1]) < 1.02) {
        clearance = false;
        break;
      }
    }
    if (!clearance) continue;
    if (pads.some(([px, pz]) => Math.hypot(x - px, z - pz) < 1.05)) continue;
    candidates.push([x, z]);
  }

  const treeCount = theme.ice ? 22 : 29;
  for (let i = 0; i < Math.min(treeCount, candidates.length); i++) {
    const [x, z] = candidates[i];
    vegetation.push({
      x,
      z,
      scale: 0.68 + random() * 0.42,
      yaw: random() * Math.PI * 2,
      tint: theme.leaves[Math.floor(random() * theme.leaves.length)],
    });
  }
  for (let i = treeCount; i < Math.min(treeCount + 56, candidates.length); i++) {
    const [x, z] = candidates[i];
    shrubs.push({
      x,
      z,
      scale: 0.45 + random() * 0.55,
      yaw: random() * Math.PI * 2,
      tint: theme.shrub[Math.floor(random() * theme.shrub.length)],
    });
  }
  for (let i = treeCount + 56; i < Math.min(treeCount + 125, candidates.length); i++) {
    const [x, z] = candidates[i];
    flowers.push({
      x,
      z,
      scale: 0.5 + random() * 0.75,
      yaw: random() * Math.PI * 2,
      tint: theme.bloom[Math.floor(random() * theme.bloom.length)],
    });
  }
  for (let i = treeCount + 125; i < Math.min(treeCount + 169, candidates.length); i++) {
    const [x, z] = candidates[i];
    rocks.push({
      x,
      z,
      scale: 0.32 + random() * 0.7,
      yaw: random() * Math.PI * 2,
      tint: theme.cliff[Math.floor(random() * theme.cliff.length)],
    });
  }

  const treeEntries = vegetation.map((e) => ({ ...e, y: 0.02 }));
  const treeMesh = addInstanced(scene, createTreeCanopyGeometry(), mat(0xffffff), treeEntries);
  const trunkGeometry = new THREE.CylinderGeometry(0.085, 0.125, 0.54, 6);
  trunkGeometry.translate(0, 0.27, 0);
  const bark = theme.ice ? 0x64718e : theme.sun === 0xffd48c ? 0x865c4c : 0x72573e;
  const trunkMesh = addInstanced(
    scene,
    trunkGeometry,
    mat(bark, { flatShading: true }),
    treeEntries,
  );
  const shrubGeometry = new THREE.DodecahedronGeometry(0.34, 0);
  addInstanced(
    scene,
    shrubGeometry,
    mat(0xffffff, { flatShading: true }),
    shrubs.map((e) => ({ ...e, y: 0.18 })),
  );
  const bloomGeometry = new THREE.IcosahedronGeometry(0.14, 0);
  addInstanced(
    scene,
    bloomGeometry,
    mat(0xffffff, {
      flatShading: true,
      emissive: theme.ice ? 0x283b65 : 0x332015,
      emissiveIntensity: 0.12,
    }),
    flowers.map((e) => ({ ...e, y: 0.1 })),
  );
  addInstanced(
    scene,
    new THREE.DodecahedronGeometry(0.45, 0),
    mat(0xffffff, { flatShading: true }),
    rocks.map((e) => ({ ...e, y: 0.13 })),
  );

  const shadows = vegetation.map((e) => ({
    x: e.x + 0.16,
    y: 0.012,
    z: e.z - 0.12,
    scale: e.scale * 0.9,
    yaw: 0,
  }));
  shadows.push({ x: end[0] + 0.22, y: 0.013, z: end[1] - 0.15, scale: 1.45, yaw: 0 });
  const shadowGeometry = new THREE.CircleGeometry(1, 10);
  const shadowMaterial = new THREE.MeshBasicMaterial({
    color: theme.ice ? 0x3f4e73 : 0x4b514b,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shadowMesh = addInstanced(scene, shadowGeometry, shadowMaterial, shadows);
  if (shadowMesh) {
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.01;
    // Keep each shadow as a broad, soft-looking ellipse under its prop.
    const ellipseMatrix = new THREE.Matrix4();
    const ellipsePos = new THREE.Vector3();
    const ellipseScale = new THREE.Vector3();
    const ellipseQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    shadows.forEach((entry, i) => {
      ellipsePos.set(entry.x, entry.y, entry.z);
      ellipseScale.set(entry.scale * 1.12, entry.scale * 0.66, 1);
      ellipseMatrix.compose(ellipsePos, ellipseQuat, ellipseScale);
      shadowMesh.setMatrixAt(i, ellipseMatrix);
    });
    shadowMesh.instanceMatrix.needsUpdate = true;
    shadowMesh.rotation.set(0, 0, 0);
  }

  const shardEntries = Array.from({ length: 32 }, (_, i) => {
    const angle = (i / 32) * Math.PI * 2 + random() * 0.16;
    const [x, z] = outline(angle, 0.48 + random() * 0.48, map * 0.3);
    return {
      x,
      y: -2.47 - random() * 0.55,
      z,
      scale: 0.48 + random() * 0.75,
      yaw: random() * Math.PI * 2,
      tint: theme.cliff[i % theme.cliff.length],
    };
  });
  const shardGeometry = new THREE.ConeGeometry(0.48, 1.45, 5);
  shardGeometry.rotateX(Math.PI);
  addInstanced(scene, shardGeometry, mat(0xffffff, { flatShading: true }), shardEntries);

  const tangentFrom = path[1] ?? [start[0] + 1, start[1]];
  const gate = new THREE.Group();
  gate.position.set(start[0], 0.03, start[1]);
  gate.rotation.y = 0;
  const gateRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.095, 7, 16),
    mat(theme.ice ? 0x91caff : theme.sun, {
      emissive: theme.ice ? 0x426eb9 : 0x7d4d17,
      emissiveIntensity: 0.62,
      metalness: 0.12,
    }),
  );
  gateRing.position.y = 0.83;
  gateRing.scale.y = 1.34;
  gate.add(gateRing);
  const gatePostMaterial = mat(theme.ice ? 0x798eb7 : 0x80634d, { flatShading: true });
  for (const side of [-0.56, 0.56]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 0.8, 6), gatePostMaterial);
    post.position.set(side, 0.4, 0);
    gate.add(post);
  }
  const gateOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.17, 0),
    mat(theme.sun, { emissive: theme.sun, emissiveIntensity: 0.9, flatShading: true }),
  );
  gateOrb.position.set(0, 1.59, 0);
  gate.add(gateOrb);
  scene.add(gate);

  const forward = new THREE.Vector2(
    tangentFrom[0] - start[0],
    tangentFrom[1] - start[1],
  ).normalize();
  const perpendicular = new THREE.Vector2(forward.y, -forward.x);
  const arrowCenter = new THREE.Vector2(start[0], start[1]).addScaledVector(forward, 0.78);
  const arrowCoords = [
    [-0.25, -0.2],
    [0.25, -0.2],
    [0.25, 0.16],
    [0.43, 0.16],
    [0, 0.66],
    [-0.43, 0.16],
    [-0.25, 0.16],
  ];
  const arrowPositions: number[] = [];
  for (const [side, along] of arrowCoords) {
    const px = arrowCenter.x + perpendicular.x * side + forward.x * along;
    const pz = arrowCenter.y + perpendicular.y * side + forward.y * along;
    arrowPositions.push(px, 0.055, pz);
  }
  const arrowGeometry = new THREE.BufferGeometry();
  arrowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(arrowPositions, 3));
  arrowGeometry.setIndex([0, 1, 2, 0, 2, 6, 6, 2, 3, 6, 3, 4, 6, 4, 5]);
  arrowGeometry.computeVertexNormals();
  scene.add(
    new THREE.Mesh(
      arrowGeometry,
      mat(theme.ice ? 0xbfe8ff : 0xffe299, {
        emissive: theme.ice ? 0x4f7eab : 0x7b571e,
        emissiveIntensity: 0.25,
        side: THREE.DoubleSide,
      }),
    ),
  );

  const castle = new THREE.Group();
  castle.position.set(end[0], 0.03, end[1]);
  const stone = mat(theme.ice ? 0x8696bc : theme.sun === 0xffd48c ? 0xead5b7 : 0xf0e2c4, {
    flatShading: true,
  });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.48, 1.72, 8), stone);
  tower.position.y = 0.92;
  castle.add(tower);
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.66, 0.78, 0.24, 8),
    mat(theme.ice ? 0x65749a : 0x75604d, { flatShading: true }),
  );
  plinth.position.y = 0.12;
  castle.add(plinth);
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(0.59, 0.63, 7),
    mat(theme.ice ? 0x819fe0 : 0x9c534c, { flatShading: true }),
  );
  roof.position.y = 2.08;
  castle.add(roof);
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.23, 0.42, 7),
    mat(theme.ice ? 0xb0d5f4 : 0xf0ca81, {
      emissive: theme.ice ? 0x9bc9ff : 0xf1ae56,
      emissiveIntensity: 0.72,
      metalness: 0.15,
    }),
  );
  lantern.position.y = 2.59;
  castle.add(lantern);
  const beacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.2, 0),
    mat(theme.ice ? 0xc6dcff : 0xffe8a6, {
      emissive: theme.ice ? 0x86b5ff : 0xffbe66,
      emissiveIntensity: 1.2,
    }),
  );
  beacon.position.y = 2.94;
  castle.add(beacon);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.25, 0.47, 0.055),
    mat(theme.ice ? 0x455476 : 0x4b3d3b),
  );
  door.position.set(0, 0.48, 0.445);
  castle.add(door);
  for (const wx of [-0.2, 0.2]) {
    const window = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.18, 0.04),
      mat(theme.ice ? 0xc5e8ff : 0xffdfa0, {
        emissive: theme.ice ? 0x7abaff : 0xffbd63,
        emissiveIntensity: 0.75,
      }),
    );
    window.position.set(wx, 1.12, 0.37);
    castle.add(window);
  }
  for (let i = 0; i < 7; i++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), stone);
    const angle = (i / 7) * Math.PI * 2;
    merlon.position.set(Math.cos(angle) * 0.49, 0.27, Math.sin(angle) * 0.49);
    castle.add(merlon);
  }
  const rotor = new THREE.Group();
  rotor.position.set(0.48, 1.65, 0.4);
  const hub = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 7, 5),
    mat(theme.sun, { emissive: theme.sun, emissiveIntensity: 0.28 }),
  );
  rotor.add(hub);
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 2;
    const sail = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 1.02, 0.075),
      mat(i % 2 === 0 ? 0xf4e4c5 : 0xfff5df, { flatShading: true }),
    );
    sail.position.y = 0.51;
    arm.add(sail);
    rotor.add(arm);
  }
  castle.add(rotor);
  const beaconLight = new THREE.PointLight(theme.sun, 1.9, 6.5, 2);
  beaconLight.position.copy(beacon.position);
  castle.add(beaconLight);
  scene.add(castle);

  const sun = new THREE.Group();
  sun.position.set(theme.ice ? 8.4 : -8.8, 4.7, -5.4);
  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(theme.ice ? 0.47 : 0.6, 12, 8),
    mat(theme.sun, { emissive: theme.sun, emissiveIntensity: 0.45, flatShading: true }),
  );
  sun.add(sunDisc);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(theme.ice ? 0.68 : 0.85, 0.035, 5, 24),
    mat(theme.sun, { emissive: theme.sun, emissiveIntensity: 0.35 }),
  );
  halo.rotation.x = Math.PI / 2;
  sun.add(halo);
  scene.add(sun);

  const cloudGroups: THREE.Group[] = [];
  const cloudPositions: [number, number][] = [
    [-10.1, -4.9],
    [-7.3, 5.7],
    [-1.6, 6.1],
    [5.1, 5.8],
    [10.0, 3.7],
    [10.2, -2.8],
    [6.4, -5.9],
    [-3.2, -5.8],
    [-9.9, 1.5],
  ];
  const cloudMat = mat(theme.ice ? 0xe5e8fb : theme.sun === 0xffd48c ? 0xffd5bb : 0xeaf6f4, {
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  });
  for (const [x, z] of cloudPositions) {
    const cloud = new THREE.Group();
    cloud.position.set(x, -0.75 - random() * 0.35, z);
    const width = 0.72 + random() * 0.45;
    const puffs: THREE.BufferGeometry[] = [];
    for (let p = 0; p < 5; p++) {
      const puff = new THREE.SphereGeometry(0.52, 7, 5);
      puff.scale(1.2, 0.48 + random() * 0.18, 0.78);
      puff.translate((p - 2) * 0.48 * width, (p % 2) * 0.1, Math.sin(p * 1.7) * 0.17);
      puffs.push(puff);
    }
    cloud.add(new THREE.Mesh(mergeParts(puffs), cloudMat));
    scene.add(cloud);
    cloudGroups.push(cloud);
  }

  const ambientFloat = new THREE.Group();
  const moteGeometry = new THREE.OctahedronGeometry(0.075, 0);
  const moteMaterial = mat(theme.ice ? 0xa9dcff : 0xffe7a5, {
    emissive: theme.ice ? 0x679be8 : 0xe8a84e,
    emissiveIntensity: 0.8,
    flatShading: true,
  });
  for (let i = 0; i < 12; i++) {
    const mote = new THREE.Mesh(moteGeometry, moteMaterial);
    const angle = (i / 12) * Math.PI * 2;
    mote.position.set(
      end[0] + Math.cos(angle) * (1 + (i % 3) * 0.22),
      0.7 + (i % 4) * 0.24,
      end[1] + Math.sin(angle) * 0.85,
    );
    ambientFloat.add(mote);
  }
  scene.add(ambientFloat);

  return (time: number) => {
    const phase = Number.isFinite(time) ? time : 0;
    rotor.rotation.z = phase * 1.3;
    if (beacon.material instanceof THREE.MeshStandardMaterial) {
      beacon.material.emissiveIntensity = 0.75 + (Math.sin(phase * 2.1) + 1) * 0.42;
    }
    beaconLight.intensity = 1.25 + (Math.sin(phase * 2.1) + 1) * 0.65;
    gateOrb.position.y = 1.58 + Math.sin(phase * 2.5) * 0.08;
    gate.rotation.z = Math.sin(phase * 0.7) * 0.025;
    cloudGroups.forEach((cloud, i) => {
      cloud.position.x = cloudPositions[i][0] + Math.sin(phase * 0.18 + i * 1.7) * 0.28;
      cloud.position.y = -0.82 + Math.sin(phase * 0.7 + i) * 0.12;
    });
    ambientFloat.rotation.y = phase * 0.12;
    for (const [i, mote] of ambientFloat.children.entries()) {
      mote.position.y = 0.72 + (i % 4) * 0.24 + Math.sin(phase * 1.8 + i * 2.1) * 0.13;
      mote.rotation.y = phase * 1.4 + i;
    }
    if (treeMesh) {
      const matrix = new THREE.Matrix4();
      const position = new THREE.Vector3();
      const scale = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      vegetation.forEach((tree, i) => {
        const sway = Math.sin(phase * 0.85 + i * 1.91) * 0.025;
        const baseYaw = tree.yaw;
        const lean = new THREE.Quaternion().setFromEuler(
          new THREE.Euler(sway, baseYaw, Math.cos(phase * 0.7 + i) * 0.012),
        );
        quaternion.copy(lean);
        position.set(tree.x, 0.02, tree.z);
        scale.set(tree.scale, tree.scale, tree.scale);
        matrix.compose(position, quaternion, scale);
        treeMesh.setMatrixAt(i, matrix);
        trunkMesh?.setMatrixAt(i, matrix);
      });
      treeMesh.instanceMatrix.needsUpdate = true;
      if (trunkMesh) trunkMesh.instanceMatrix.needsUpdate = true;
    }
  };
}
