import * as T from 'three';
// Pair of ribbons in world space, projected to the road.
export function tyreMarks(scene) {
  const count = 220,
    coords = new Float32Array(count * 36);
  const geometry = new T.BufferGeometry(),
    attribute = new T.BufferAttribute(coords, 3);
  geometry.setAttribute('position', attribute.setUsage(T.DynamicDrawUsage));
  const ink = new T.MeshBasicMaterial({
    color: 0x160f0e,
    transparent: true,
    opacity: 0.48,
    side: T.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new T.Mesh(geometry, ink);
  mesh.frustumCulled = false;
  scene.add(mesh);
  let last,
    car,
    index = 0;
  return function update(s, live) {
    mesh.visible = live;
    if (!live || car !== s) {
      last = null;
      car = s;
      index = 0;
      geometry.setDrawRange(0, 0);
    }
    if (!live || s.drift < 0.13 || s.speed < 25) {
      last = null;
      return;
    }
    if (last && Math.hypot(s.x - last.x, s.z - last.z) < 0.32) return;
    const next = { x: s.x, z: s.z, wheels: [] };
    for (const side of [-1, 1])
      for (const width of [-0.126, 0.126]) {
        const offset = side * 0.852 + width;
        const x = s.x - Math.sin(s.a) * 1.45 + Math.cos(s.a) * offset;
        const z = s.z + Math.cos(s.a) * 1.45 + Math.sin(s.a) * offset;
        next.wheels.push([x, s.road.project(x, z, s.index).y + 0.025, z]);
      }
    if (last && Math.hypot(s.x - last.x, s.z - last.z) < 8) {
      let at = (index++ % count) * 36;
      for (const i of [0, 2]) {
        const [a, b] = last.wheels.slice(i),
          [d, c] = next.wheels.slice(i);
        for (const v of [a, b, c, a, c, d]) {
          coords.set(v, at);
          at += 3;
        }
      }
      attribute.needsUpdate = true;
      geometry.setDrawRange(0, Math.min(index, count) * 12);
    }
    last = next;
  };
}
