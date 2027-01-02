import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// All competitors race the same model. Bake its closed, road-going pose once.
// Retain moving wheel hubs, model-specific light signatures and brake response.
export function buildRivalKit(car) {
  car.update({
    spin: 0,
    steer: 0,
    brake: 0,
    lights: false,
    parking: true,
    doorL: 0,
    doorR: 0,
    wipers: 0,
    wing: 0,
    cover: 0,
  });
  car.root.updateMatrixWorld(true);
  const batches = new Map();
  const hubs = new Set(car.wheels.map((w) => w.suspension));
  for (const part of car.root.children) {
    if (hubs.has(part) || /Badges|Wordmark|Coyote|B58|VR30/.test(part.name)) continue;
    part.traverseVisible((o) => {
      if (!o.isMesh) return;
      const mat = o.material,
        n = mat.name;
      const key =
        mat === car.paint
          ? 'paint'
          : n === 'Smoked glass'
            ? 'glass'
            : /Lightbar|Tail_Y|Tri-bar|^Brake$/.test(n)
              ? 'tail'
              : /DRL|Dipped|Main beam/.test(n)
                ? 'head'
                : 'body';
      const g = o.geometry.clone();
      for (const attr of Object.keys(g.attributes))
        if (attr !== 'normal' && attr !== 'position') g.deleteAttribute(attr);
      g.applyMatrix4(o.matrixWorld);
      if (key === 'body') {
        const col = /Blink|Reverse/.test(n) ? new T.Color(0x331a16) : mat.color;
        const rgb = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < rgb.length; i += 3) col.toArray(rgb, i);
        g.setAttribute('color', new T.BufferAttribute(rgb, 3));
      }
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(g);
    });
  }
  const shell = Array.from(batches, ([key, parts]) => [key, mergeGeometries(parts)]);
  const trim = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.49,
    metalness: 0.18,
    side: T.DoubleSide,
  });
  const glass = new T.MeshStandardMaterial({
    color: 0x142231,
    roughness: 0.18,
    metalness: 0.58,
    side: T.DoubleSide,
  });
  const wheelParts = [];
  function part(g, hex) {
    const a = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(hex);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    wheelParts.push(g);
  }
  part(new T.CylinderGeometry(1, 1, 1, 24).rotateZ(Math.PI / 2), 0x131417);
  part(new T.CylinderGeometry(0.75, 0.75, 1.03, 24).rotateZ(Math.PI / 2), 0x242730);
  for (let i = 0; i < 5; i++)
    part(new T.BoxGeometry(1.06, 1.48, 0.047).rotateX((i * Math.PI) / 5), 0x9a9997);
  const wheel = mergeGeometries(wheelParts);
  const hubsAt = car.wheels.map((w) => {
    const tyre = w.spin.children.find((m) => m.material?.name === 'Tyre');
    tyre?.geometry.computeBoundingBox();
    const pos = w.suspension.position.clone();
    return {
      pos,
      front: w.front,
      width: tyre?.geometry.boundingBox.getSize(new T.Vector3()).x || pos.y * 0.8,
    };
  });
  const std = (color, roughness, metalness) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide });
  return (color) => {
    const root = new T.Group();
    const materials = {
      paint: std(color, 0.26, 0.38),
      glass,
      body: trim,
      tail: std(0x900606, 0.26, 0.07),
      head: std(0xadbaca, 0.23, 0.26),
    };
    materials.tail.emissive.set(0xff1107);
    materials.head.emissive.set(0xfff6de);
    for (const [key, g] of shell) root.add(new T.Mesh(g, materials[key]));
    const tyres = hubsAt.map(({ pos, width }) => {
      const mesh = new T.Mesh(wheel, trim);
      mesh.position.copy(pos);
      mesh.scale.set(width, pos.y, pos.y);
      root.add(mesh);
      return mesh;
    });
    function update(s, night) {
      materials.tail.emissiveIntensity = s.brake > 0.06 ? 4 : night > 0.3 ? 1 : 0.27;
      materials.head.emissiveIntensity = night > 0.3 ? 3 : 0.6;
      tyres.forEach((t, i) =>
        t.rotation.set(
          -(s.wheels?.[i]?.spin ?? s.spin ?? 0),
          hubsAt[i].front ? -s.steer : 0,
          0,
          'YXZ',
        ),
      );
    }
    return { root, update };
  };
}
