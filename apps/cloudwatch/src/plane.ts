import * as T from 'three';

type V3 = [number, number, number];

const paint = (color: number, roughness = 0.45, metalness = 0) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });

const film = (color: number, opacity: number) =>
  new T.MeshStandardMaterial({
    color,
    opacity,
    roughness: 0.15,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });

/** 紅色復古雙翼機：機頭朝 +X、上方 +Y、翼展沿 Z；長 2.65、翼展 3.3，共 38 個 mesh。 */
export function makePlane(): { root: T.Group; tick: (t: number) => void } {
  const root = new T.Group();
  const prop = new T.Group();
  prop.position.x = 1.16;
  root.add(prop);

  const red = paint(0xf0302b, 0.35);
  const cream = paint(0xfff0cf);
  const gold = paint(0xffc23d, 0.3, 0.25);
  const dark = paint(0x35282c, 0.7);
  const fur = paint(0xff8a2a, 0.8);
  const cloth = paint(0xc4122f, 0.8);

  const add = (
    geo: T.BufferGeometry,
    mat: T.Material,
    p: V3 = [0, 0, 0],
    r: V3 = [0, 0, 0],
    s: V3 = [1, 1, 1],
    parent: T.Object3D = root,
  ): T.Mesh => {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(...p);
    mesh.rotation.set(...r);
    mesh.scale.set(...s);
    mesh.castShadow = !mat.transparent;
    parent.add(mesh);
    return mesh;
  };

  // 共用幾何
  const H = Math.PI / 2;
  const ball = new T.SphereGeometry(1, 16, 12);
  const wing = new T.CapsuleGeometry(0.31, 2.68, 6, 16).rotateX(H);
  const band = new T.CylinderGeometry(0.316, 0.316, 0.24, 16, 1, true).rotateX(H);
  const strut = new T.CylinderGeometry(0.026, 0.026, 0.85, 8);
  const ring = new T.TorusGeometry(0.2, 0.032, 8, 20).rotateX(H);
  const ear = new T.ConeGeometry(0.075, 0.18, 8);
  const wheel = new T.CylinderGeometry(0.17, 0.17, 0.11, 16).rotateX(H);

  // 機身、整流罩與星形引擎
  const hull = new T.SplineCurve(
    [
      [0, -1.22],
      [0.07, -1.17],
      [0.17, -0.8],
      [0.29, -0.3],
      [0.35, 0.15],
      [0.36, 0.75],
    ].map(([r, x]) => new T.Vector2(r, x)),
  ).getPoints(15);
  const stripe = hull.map((p) => new T.Vector2(p.x + 0.008, p.y));
  add(new T.LatheGeometry(hull, 20).rotateZ(-H), red);
  add(new T.CylinderGeometry(0.37, 0.41, 0.38, 20).rotateZ(-H), cream, [0.87, 0, 0]);
  add(new T.TorusGeometry(0.335, 0.045, 8, 24).rotateY(H), gold, [1.06, 0, 0]);
  add(new T.CylinderGeometry(0.31, 0.31, 0.06, 20).rotateZ(-H), dark, [1.055, 0, 0]);
  for (const a of [-1, 0, 1])
    add(ball, dark, [0.87, Math.cos(a) * 0.4, Math.sin(a) * 0.4], [0, 0, 0], [0.11, 0.065, 0.065]);

  // 機翼與尾翼
  add(wing, red, [0.36, 0.66, 0], [0, 0, 0], [1, 0.16, 1]);
  add(wing, red, [0.14, -0.16, 0], [0, 0, 0], [1, 0.16, 0.88]);
  add(wing, red, [-1.06, 0.04, 0], [0, 0, 0], [0.7, 0.13, 0.36]);
  add(ball, cream, [-1.085, 0.24, 0], [0, 0, 0], [0.24, 0.32, 0.05]);

  // 左右對稱零件
  for (const s of [-1, 1]) {
    add(new T.LatheGeometry(stripe, 3, 3 * H + s * 0.32 - 0.17, 0.34).rotateZ(-H), cream);
    add(band, cream, [0.36, 0.66, s * 1.1], [0, 0, 0], [1, 0.175, 1]);
    add(band, cream, [0.14, -0.16, s], [0, 0, 0], [1, 0.175, 1]);
    add(strut, gold, [0.25, 0.25, s * 0.98], [0, 0, -0.262], [4.5, 1, 1.2]);
    add(strut, gold, [0.36, 0.47, s * 0.2], [s * 0.25, 0, 0], [1, 0.5, 1]);
    add(ear, fur, [-0.41, 0.74, s * 0.11], [s * 0.3, 0, 0]);
    add(strut, gold, [0.5, -0.415, s * 0.285], [s * -0.686, 0, 0], [1.4, 0.5, 1]);
    add(wheel, dark, [0.5, -0.58, s * 0.44]);
  }

  // 座艙、擋風玻璃與狐狸飛行員
  add(new T.CylinderGeometry(0.2, 0.2, 0.2, 16), dark, [-0.38, 0.22, 0]);
  add(ring, gold, [-0.38, 0.32, 0]);
  add(
    new T.CylinderGeometry(0.2, 0.24, 0.26, 12, 1, true, 0.3 * H, 1.4 * H),
    film(0xa8e6ff, 0.5),
    [-0.22, 0.38, 0],
  );
  add(ball, fur, [-0.38, 0.55, 0], [0, 0, 0], [0.19, 0.175, 0.19]);
  add(ball, cream, [-0.23, 0.51, 0], [0, 0, 0], [0.13, 0.07, 0.085]);
  add(ball, dark, [-0.11, 0.53, 0], [0, 0, 0], [0.03, 0.03, 0.03]);
  add(ring, cloth, [-0.38, 0.38, 0], [0, 0, 0], [0.62, 1.6, 0.62]);
  const wave = new T.CatmullRomCurve3(
    [
      [0, 0, 0],
      [-0.2, 0.05, -0.14],
      [-0.4, 0.02, -0.12],
      [-0.6, 0.08, -0.28],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  const scarf = add(
    new T.TubeGeometry(wave, 14, 0.055, 6),
    cloth,
    [-0.48, 0.41, 0],
    [0, 0, 0],
    [1, 0.4, 1],
  );

  // 螺旋槳：槳葉、金色槳帽與殘影圓盤
  add(new T.CapsuleGeometry(0.075, 1, 4, 8), dark, [0, 0, 0], [0, 0, 0], [0.25, 1, 1], prop);
  add(ball, gold, [0.02, 0, 0], [0, 0, 0], [0.145, 0.12, 0.12], prop);
  add(
    new T.CircleGeometry(0.58, 28).rotateY(H),
    film(0xfff6dd, 0.18),
    [0, 0, 0],
    [0, 0, 0],
    [1, 1, 1],
    prop,
  );

  const tick = (t: number): void => {
    prop.rotation.x = t * 28;
    scarf.rotation.y = Math.sin(t * 7) * 0.12;
  };
  return { root, tick };
}
