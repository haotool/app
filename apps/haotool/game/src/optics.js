import * as T from 'three';
// Two small depth-tested optical halos, aligned to each model's low-beam
// triangle bounds. No full-screen bloom, depth capture or shadow passes.
export function optics(root) {
  const boxes = [new T.Box3(), new T.Box3()],
    p = new T.Vector3();
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'Dipped') return;
    const pos = o.geometry.attributes.position,
      m = inv.clone().multiply(o.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(m);
      boxes[+(p.x > 0)].expandByPoint(p);
    }
  });
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { strength: { value: 0 } },
    vertexShader: `varying vec2 q; varying float facing;
  void main(){
   vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
   facing=smoothstep(.32,.99,dot(normalize(v.xyz),normalize(modelViewMatrix[2].xyz)));
   q=uv*2.-1.;v.xy+=position.xy; gl_Position=projectionMatrix*v;
  }`,
    fragmentShader: `varying vec2 q; varying float facing; uniform float strength;
  void main(){
   float glow=exp(-5.5*dot(q,q))*.42+exp(-42.*dot(q,q))*.55;
   glow+=exp(-abs(q.y)*70.-abs(q.x)*4.)*.2;
   gl_FragColor=vec4(.78,.91,1.,glow*facing*strength);
  }`,
  });
  const lamps = boxes
    .filter((b) => !b.isEmpty())
    .map((b) => {
      const m = new T.Mesh(new T.PlaneGeometry(0.86, 0.68), mat);
      m.name = 'Projector halo';
      b.getCenter(m.position);
      m.position.z = b.min.z - 0.025;
      root.add(m);
      return m;
    });
  return (s) => {
    for (const m of lamps) m.visible = !!s.lights && !s.cockpit;
    mat.uniforms.strength.value = s.high ? 0.98 : 0.43;
  };
}
