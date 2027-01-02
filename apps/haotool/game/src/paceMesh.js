import * as T from 'three';

// Capture the closed body once, while it is in its parked pose. Reuse the
// player's position/normal buffers. No second paint, cabin, lamp rig or tyres.
export function paceMesh(car) {
  const root = new T.Group(),
    inv = new T.Matrix4();
  root.visible = false;
  car.root.updateWorldMatrix(true, true);
  inv.copy(car.root.matrixWorld).invert();
  const fade = { value: 1 },
    brake = { value: 0 };
  const material = (kind) =>
    new T.ShaderMaterial({
      uniforms: { fade, brake, kind: { value: kind } },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      vertexShader: `varying float rim;varying float sky;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec3 n=normalize(normalMatrix*normal);
    rim=pow(1.-clamp(abs(dot(normalize(p.xyz),n)),0.,1.),2.);
    sky=abs(n.y);
    gl_Position=projectionMatrix*p;
   }`,
      fragmentShader: `varying float rim;varying float sky;uniform float kind,fade,brake;
   void main(){
    vec3 base=mix(vec3(.15,.59,.85),vec3(.53,.92,1.),sky);
    if(kind<.5)base=vec3(.065,.24,.41);
    vec3 col=mix(base,vec3(.76,1.,1.),rim);
    float alpha=.16+.38*rim;
    if(kind>1.5){col=mix(vec3(.43,.95,1.),vec3(1.,.24,.22),brake);alpha=.85;}
    gl_FragColor=vec4(col,alpha*fade);
   }`,
    });
  const dark = material(0),
    body = material(1),
    tail = material(2);
  for (const part of car.root.children) {
    if (/Suspension|Badges|Wordmark|V8|B58|VR30|Cockpit|Projector/.test(part.name)) continue;
    part.traverse((o) => {
      if (!o.isMesh || !o.geometry.attributes.normal) return;
      const name = o.material.name;
      const mat =
        o.material === car.paint
          ? body
          : /Lightbar|Tail_Y|Tri-bar|^Brake$/.test(name)
            ? tail
            : /Piano black|Satin charcoal|Smoked glass|Carbon|Turbonite/.test(name)
              ? dark
              : null;
      if (!mat) return;
      const mesh = new T.Mesh(o.geometry, mat);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.multiplyMatrices(inv, o.matrixWorld);
      mesh.renderOrder = mat === tail ? 4 : 3;
      root.add(mesh);
    });
  }
  const tyre = new T.CylinderGeometry(1, 1, 1, 18).rotateZ(Math.PI / 2);
  const wheels = car.wheels.map((w) => {
    const m = new T.Mesh(tyre, dark);
    m.position.copy(w.suspension.position);
    const r = m.position.y;
    m.scale.set(r * 0.8, r, r);
    m.renderOrder = 2;
    root.add(m);
    return { m, front: w.front };
  });
  function update(o, distance) {
    root.position.set(o.x, o.y + 0.009, o.z);
    root.rotation.set(o.h, -o.a, 0, 'YXZ');
    fade.value = Math.min(1, Math.max(0, (distance - 3.2) / 2), Math.max(0, (160 - distance) / 40));
    brake.value = o.brake > 0.06 ? 1 : 0;
    for (const w of wheels) if (w.front) w.m.rotation.y = -o.steer;
  }
  return { root, update };
}
