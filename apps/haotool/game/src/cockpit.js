/* global document */
import { turnArrows, beamIcon, telltales } from './dashLights.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Left-hand drive. Metres. Front -Z, up +Y.
const { PI, sin, cos } = Math;
const V = THREE.Vector3;
const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (n, l, h) => {
  const r = clamp((n - l) / (h - l));
  return r * r * (3 - 2 * r);
};
const ice = '#9ce5ff',
  white = '#f8fafb',
  ember = '#ff671d';

function poly(ctx, pts, fill, line, width = 1, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function word(ctx, str, x, y, size, color = white, weight = 600) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px Arial,sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function surface(w, h, artist) {
  if (typeof document === 'undefined') return { ctx: null, tex: null };
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const ctx = el.getContext('2d');
  if (artist) artist(ctx);
  const tex = new THREE.CanvasTexture(el);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { ctx, tex };
}
function weave(kind) {
  return surface(256, 256, (c) => {
    let seed = 192812;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    if (kind === 'carbon') {
      c.fillStyle = '#141518';
      c.fillRect(0, 0, 256, 256);
      for (let ix = -10; ix < 27; ix++)
        for (let iy = -10; iy < 27; iy++) {
          c.save();
          c.translate(128, 128);
          c.rotate(PI / 4);
          c.translate((ix - 8) * 11.3137, (iy - 8) * 11.3137);
          if (((ix + iy) & 3) > 1) c.rotate(PI / 2);
          for (let l = -5; l <= 5; l++) {
            const v = 31 + Math.floor(8 * rnd() + 23 * cos(l * 0.45));
            c.fillStyle = 'rgb(' + v + ',' + (v + 1) + ',' + (v + 4) + ')';
            c.fillRect(l - 0.5, -5.8, 1, 11.6);
          }
          c.restore();
        }
    } else {
      c.fillStyle = kind === 'seat' ? '#232327' : '#dadada';
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 30000; i++) {
        c.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
        c.fillRect(rnd() * 256, rnd() * 256, 1, 1.5);
      }
      if (kind === 'seat') {
        // Recess the quilting and catch a narrow edge of light beside each stitch.
        c.lineJoin = 'round';
        for (let col = -1; col < 6; col++)
          for (let row = -1; row < 6; row++) {
            const x = col * 64,
              y = row * 64 + (col & 1) * 32;
            const loop = [
              [x - 20, y + 30],
              [x - 41, y],
              [x - 20, y - 30],
              [x + 20, y - 30],
              [x + 41, y],
              [x + 20, y + 30],
            ];
            c.setLineDash([]);
            const pad = c.createRadialGradient(x - 6, y - 9, 2, x, y, 33);
            pad.addColorStop(0, 'rgba(80,79,75,.24)');
            pad.addColorStop(0.65, 'rgba(32,30,32,.12)');
            pad.addColorStop(1, 'rgba(5,6,10,.62)');
            poly(c, loop, pad, '#141417', 4.6);
            c.setLineDash([2.8, 1.5]);
            c.translate(0.25, 0.6);
            poly(c, loop, null, '#ce7844', 1.8);
            c.translate(-0.25, -0.6);
            poly(c, loop, null, '#85451e', 1.45);
          }
      }
    }
  }).tex;
}
function emblem(c, thread) {
  const gold = c.createLinearGradient(0, 0, 197, 257),
    face = thread ? '#191413' : '#080709';
  (thread
    ? ['#ae4816', '#d47936', '#a44918', '#e78347']
    : ['#956132', '#ffe392', '#947136', '#f2c57a']
  ).forEach((v, i) => gold.addColorStop(i / 3, v));
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(9, 23);
  c.quadraticCurveTo(124, -12, 247, 23);
  c.bezierCurveTo(245, 121, 210, 209, 128, 250);
  c.bezierCurveTo(45, 209, 10, 121, 9, 23);
  if (!thread) {
    c.fillStyle = face;
    c.fill();
  }
  c.strokeStyle = gold;
  c.lineWidth = thread ? 4 : 6;
  c.stroke();
  if (!thread) {
    c.strokeStyle = '#ffe6b1';
    c.lineWidth = 1.4;
    c.stroke();
  }
  const name = 'LAMBORGHINI';
  for (let i = 0; i < name.length; i++) {
    c.save();
    const r = (i - 5) * 0.064;
    c.translate(128 + 315 * sin(r), 344 - 315 * cos(r));
    c.rotate(r);
    c.scale(0.85, 1.13);
    word(c, name[i], 0, 5, 25, gold, 700);
    c.restore();
  }
  poly(
    c,
    [
      [54, 145],
      [76, 129],
      [72, 109],
      [89, 84],
      [101, 77],
      [128, 82],
      [151, 96],
      [167, 94],
      [187, 107],
      [183, 115],
      [217, 106],
      [212, 115],
      [191, 125],
      [180, 126],
      [192, 137],
      [202, 152],
      [190, 162],
      [176, 162],
      [166, 148],
      [157, 147],
      [148, 134],
      [143, 143],
      [142, 167],
      [161, 187],
      [157, 195],
      [146, 189],
      [124, 162],
      [117, 141],
      [106, 157],
      [100, 176],
      [83, 188],
      [82, 181],
      [94, 163],
      [91, 132],
      [75, 151],
      [54, 154],
    ],
    gold,
    gold,
    3,
  );
  poly(
    c,
    [
      [80, 110],
      [60, 101],
      [58, 85],
      [68, 70],
      [94, 60],
      [117, 60],
      [137, 65],
      [155, 66],
      [139, 74],
      [124, 70],
    ],
    null,
    gold,
    4,
    false,
  );
  for (const contour of [
    [
      [99, 85],
      [114, 101],
      [112, 121],
      [135, 130],
      [153, 119],
      [158, 110],
    ],
    [
      [86, 91],
      [85, 104],
      [77, 113],
      [85, 130],
    ],
    [
      [178, 116],
      [163, 138],
      [154, 120],
    ],
    [
      [182, 135],
      [188, 137],
    ],
    [
      [114, 141],
      [124, 134],
      [142, 138],
    ],
  ])
    poly(c, contour, null, face, 4, false);
  if (thread) {
    c.globalCompositeOperation = 'source-atop';
    for (let n = 0; n < 370; n += 4)
      poly(
        c,
        [
          [n, 0],
          [n - 115, 256],
        ],
        null,
        '#ed9959',
        0.7,
        false,
      );
    for (let n = 0; n < 390; n += 2.3)
      poly(
        c,
        [
          [n, -5],
          [n - 128, 255],
        ],
        null,
        '#833819',
        0.82,
        false,
      );
  }
}

// Cabin-space approximation to the light coming through the windscreen,
// side windows and soft reflection of the studio strips. No extra shadow
// pass. Keep this in the moving car's frame, including in first person.
function cabinBounce(shader, frame) {
  shader.uniforms.cabinFrame = { value: frame };
  shader.vertexShader =
    'uniform mat4 cabinFrame; varying vec3 vTrim;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    #include <project_vertex>
    vTrim = ((modelMatrix*vec4(transformed,1.)).xyz - cabinFrame[3].xyz) * mat3(cabinFrame);`,
    );
  shader.fragmentShader =
    'uniform mat4 cabinFrame; varying vec3 vTrim;\n' +
    shader.fragmentShader.replace(
      '#include <aomap_fragment>',
      `
    #include <aomap_fragment>
    mat3 cabinView=mat3(viewMatrix)*mat3(cabinFrame);
    vec3 N=normal*cabinView;
    vec3 R=reflect(-normalize(vViewPosition),normal)*cabinView;
    float key=.42;
    #if defined(USE_FOG) && defined(FOG_EXP2)
      key=mix(1.0,.08,smoothstep(.0,.00206,fogDensity));
    #endif
    float top=smoothstep(.33,.62,vTrim.y);
    float tunnelLight=(1.-smoothstep(.09,.13,abs(vTrim.x))) * smoothstep(.38,.425,vTrim.y);
    float openSky=mix(.18,1.,max(top,tunnelLight));
    float edgeLight=max(dot(N,vec3(-.57,.78,.26)),0.);
    float across=max(dot(N,vec3(.63,.52,.57)),0.);
    float pool=max(0.,1.-dot(vTrim.xz,vTrim.xz)*.78);
    float rim=1.-abs(dot(normal,normalize(vViewPosition)));
    float sky=pow(max(0.,dot(R,vec3(-.28,.915,.29))),4.);
    float streak=abs(R.y-.48+.16*R.x);
    float strip=1.-smoothstep(.034,.06+.3*roughness,streak);
    float headrest=smoothstep(.185,.255,vTrim.z);
    float shade=key*openSky*mix(1.,.69,headrest);
    float occlusion=mix(.54,1.,smoothstep(.35,.62,vTrim.y));
    // Dampen light at the shoulder seam, base of the selector and under the dash brow.
    float topLip=(1.-smoothstep(.58,.625,vTrim.y))*smoothstep(.54,.603,vTrim.y);
    float inside=smoothstep(.10,.24,abs(vTrim.x));
    float shadowBand=(1.-smoothstep(.06,.10,abs(vTrim.x)))*smoothstep(.36,.44,vTrim.y);
    shade*=mix(occlusion,1.,tunnelLight)*(1.-.88*topLip*inside)*(1.-.37*shadowBand);
    float rims=smoothstep(.409,.437,vTrim.y);
    float blackTrim=1.-smoothstep(.026,.095,diffuseColor.r);
    float tunnel=(1.-smoothstep(.085,.12,abs(vTrim.x)))*(1.-smoothstep(.45,.51,vTrim.y));
    float gap=1.-smoothstep(.09,.128,abs(vTrim.x));
    float cabinRim=1.-smoothstep(.413,.456,vTrim.y);
    float cabinBase=(1.-.77*gap*cabinRim);
    float indoor=(1.-.4*headrest)*(1.-.43*smoothstep(.55,.71,abs(vTrim.x)))*(1.-.49*blackTrim);
    float apron=smoothstep(.15,.2,vTrim.x)*(1.-smoothstep(.2,.62,vTrim.x))*smoothstep(.628,.644,vTrim.y);
    shade*=indoor*cabinBase*(1.-.74*apron)*(1.-.74*tunnel*(1.-.48*rims));
    shade+=.42*inside*key*smoothstep(.52,.562,vTrim.y)*(1.-smoothstep(.562,.6,vTrim.y));
    shade*=.58+.42*smoothstep(.009,.045,abs(vTrim.y-.516));
    shade*=1.-.37*step(.1,vTrim.z)*smoothstep(.06,.12,abs(abs(vTrim.x)-.36));
    // Dash cowl / lining, with a diffuse highlight facing the glass.
    float cowl=smoothstep(.686,.724,vTrim.y)*(1.-smoothstep(-.6,-.498,vTrim.z));
    float selector=tunnel*smoothstep(.412,.434,vTrim.y);
    float shoulder=headrest*smoothstep(.43,.62,vTrim.y);
    float upper=1.-smoothstep(.04,.083,abs(vTrim.y-.84));
    float velvet=1.-smoothstep(.028,.054,abs(vTrim.x+.36));
    float belt=1.-smoothstep(.005,.058,abs(abs(vTrim.x)-.36)-.077);
    float piping=smoothstep(.637,.692,vTrim.y);
    float arch=1.-smoothstep(.005,.064,abs(vTrim.y-.68+.016*vTrim.x));
    float sweep=1.-smoothstep(.01,.16,abs(vTrim.x*.22+vTrim.y-vTrim.z*.23-.92));
    shade*=1.-.52*shoulder*upper;
    shade*=1.-.43*headrest*(1.-belt);
    float spec=1.-smoothstep(.007,.066,abs(R.y-.67+R.z*.41));
    float glint=smoothstep(.26,.93,metalness);
    float wash=1.-smoothstep(.001,.08,abs(vTrim.y-.54));
    float warmWindow=key*(.9*cowl+.88*arch+.22*wash)*(1.-headrest);
    float seatLight=shoulder*step(.1,diffuseColor.r);
    shade*=1.-.47*seatLight;
    reflectedLight.indirectDiffuse*=.61*openSky;
    reflectedLight.indirectDiffuse+=material.diffuseColor*vec3(1.,.83,.67)*warmWindow*(.2+.65*edgeLight);
    reflectedLight.indirectSpecular+=vec3(1.,.88,.78)*(
        .024*cowl*(.3+.7*N.y)+.009*arch+.05*spec*(.18+.82*glint)
        +.012*shoulder*belt*(.38+.62*rim)+.018*shoulder*velvet*across
        +.082*selector*glint*(.19+spec)+.17*piping*glint*sky
    )*key;
    reflectedLight.directDiffuse*=1.-.56*shoulder;
    reflectedLight.directSpecular*=1.-.36*shoulder;
    // Long light sources pick out the wheel, roll the tunnel edges, and
    // leave the leather on the far side of the headrest in softer shadow.
    float wheelRim=1.-smoothstep(.035,.098,abs(vTrim.z+.32));
    float pipeLight=wheelRim*(1.-smoothstep(.11,.22,abs(vTrim.x+.36)));
    float line=1.-smoothstep(.046,.11+roughness*.11,abs(R.y-.54-.52*R.z));
    float crease=1.-smoothstep(.03,.071+roughness*.08,abs(R.x+.72*R.z-.28));
    float sheen=.11*line*(.18+.82*(1.-roughness))+.043*crease;
    float guard=smoothstep(.433,.469,vTrim.y)*(1.-smoothstep(.017,.043,abs(vTrim.z+.18)))*(1.-smoothstep(.025,.05,abs(vTrim.x)));
    float ebony=smoothstep(.32,.52,vTrim.z)*(1.-smoothstep(.38,.78,vTrim.y));
    float tilt=1.-smoothstep(.0,.12,abs(.74-vTrim.y-.2*vTrim.x));
    reflectedLight.indirectSpecular+=key*vec3(1.,.87,.76)*(
        pipeLight*(.005+.005*N.y+.013*edgeLight+sheen)
        +guard*(line*.22+crease*.08+sky*sky*.4)*glint
        +tunnel*(.46*sheen+.5*glint*sheen)
        +shoulder*.018*tilt
    );
    reflectedLight.indirectDiffuse*=1.-.38*seatLight;
    reflectedLight.indirectSpecular*=1.-.27*seatLight;
    reflectedLight.indirectDiffuse+=key*ebony*vec3(.016,.013,.011)*edgeLight;
    float paper=1.-smoothstep(.025,.11,abs(vTrim.y-.468));
    reflectedLight.indirectSpecular*=1.-.42*paper*glint*(1.-guard);
    float edgeSpec=smoothstep(.152,.201,vTrim.x)*(1.-smoothstep(.53,.62,vTrim.x))*(1.-smoothstep(-.46,-.26,vTrim.z));
    float overhang=1.-smoothstep(.002,.042,abs(vTrim.y-.667));
    float carbonLip=1.-smoothstep(.001,.007,abs(vTrim.y-.671));
    reflectedLight.indirectSpecular*=1.-.7*edgeSpec*overhang;
    reflectedLight.indirectSpecular+=key*edgeSpec*vec3(.052,.039,.034)*carbonLip;
    float door=smoothstep(.56,.7,abs(vTrim.x));
    float recess2=smoothstep(-.34,.035,vTrim.z)*door;
    reflectedLight.indirectDiffuse*=1.-.32*recess2;
    reflectedLight.indirectSpecular*=1.-.39*recess2;
    float under=1.-smoothstep(.393,.458,vTrim.y);
    float baseShadow=1.-under*tunnel*.43;
    reflectedLight.indirectSpecular*=baseShadow;
    reflectedLight.indirectDiffuse*=baseShadow;
    // Dark trim between the raised gear lever and armrest.
    float nearSeat=smoothstep(.245,.342,vTrim.z);
    float pipingShadow=1.-smoothstep(.006,.036,abs(abs(vTrim.x)-.134));
    reflectedLight.indirectDiffuse*=1.-.59*nearSeat*pipingShadow;
    reflectedLight.indirectSpecular*=1.-.67*nearSeat*pipingShadow;
    float knee=smoothstep(.113,.28,vTrim.z)*(1.-smoothstep(.5,.56,vTrim.y));
    reflectedLight.indirectDiffuse*=1.-.64*knee;
    reflectedLight.indirectSpecular*=1.-.63*knee;
    float lipShade=1.-smoothstep(.54,.635,vTrim.y);
    float groove=(1.-smoothstep(.003,.019,abs(vTrim.z+.503)))*lipShade*edgeSpec;
    reflectedLight.indirectDiffuse*=1.-.52*groove;
    // Shadow in the instrument recess and under the selector lip.
    float railTop=(1.-smoothstep(-.12,.035,vTrim.z))*smoothstep(.079,.103,abs(vTrim.x))*(1.-smoothstep(.114,.19,abs(vTrim.x)));
    float tunnelSide=railTop*(1.-smoothstep(.43,.449,vTrim.y));
    float recess3=smoothstep(.59,.629,vTrim.y)*(1.-smoothstep(.65,.672,vTrim.y));
    float shadow=1.-.82*tunnelSide-.5*edgeSpec*recess3;
    // Occlusion in the leather roll under the passenger display.
    float padZone=step(.12,vTrim.x)*step(vTrim.z,-.4);
    float rollShade=padZone*(1.-smoothstep(.514,.57,vTrim.y));
    shadow*=1.-.64*rollShade;
    shade*=1.-.61*rollShade;
    reflectedLight.indirectSpecular*=shadow;
    reflectedLight.indirectDiffuse*=shadow;
    float accent=key*edgeSpec*(1.-smoothstep(.004,.022,abs(vTrim.y-.547)));
    reflectedLight.indirectSpecular+=vec3(.035,.025,.018)*accent;
    reflectedLight.indirectSpecular+=vec3(.062,.022,.001)*accent*smoothstep(.1,.3,diffuseColor.r);
    reflectedLight.indirectSpecular+=vec3(.055,.046,.043)*key*tunnel*glint*line;
    reflectedLight.indirectSpecular *= .61*openSky;
    float recess=tunnel*(1.-smoothstep(.418,.449,vTrim.y));
    reflectedLight.indirectDiffuse*=1.-.78*recess;
    reflectedLight.indirectSpecular*=1.-.69*recess;
    shade*=1.-.67*recess;
    reflectedLight.indirectDiffuse += material.diffuseColor * vec3(1.,.86,.77)
      * (edgeLight*.56 + across*.42 + .05 + .22*pool + .24*sweep) * shade;
    reflectedLight.indirectSpecular += (vec3(.017,.014,.012) + metalness * diffuseColor.rgb * .26)
      * (sky*2.5 + strip*(2.4-roughness*2.3) + rim*rim*1.9 + .15 + .6*sweep) * shade;
  `,
    );
}
function drawSchematic(c, x, y, k) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  poly(
    c,
    [
      [-108, 6],
      [-47, -10],
      [-5, -35],
      [52, -32],
      [85, -17],
      [104, -13],
      [110, 6],
      [98, 19],
      [-89, 22],
      [-113, 16],
    ],
    '#d8dee6',
    '#ffffff',
    2.5,
  );
  poly(
    c,
    [
      [-44, -6],
      [-2, -30],
      [44, -28],
      [69, -12],
      [20, -9],
      [10, 1],
    ],
    '#172336',
  );
  poly(
    c,
    [
      [11, -2],
      [55, -9],
      [32, 9],
      [43, 18],
      [-16, 17],
    ],
    '#3c4859',
  );
  poly(
    c,
    [
      [-100, 9],
      [-47, 0],
      [-83, 14],
    ],
    '#39424f',
  );
  for (const i of [-62, 72]) {
    c.fillStyle = '#020409';
    c.beginPath();
    c.arc(i, 16, 19, 0, 2 * PI);
    c.fill();
    c.strokeStyle = '#a8adb5';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(i, 16, 12, 0, 2 * PI);
    c.stroke();
    for (let j = 0; j < 5; j++)
      poly(
        c,
        [
          [i, 16],
          [i + 11 * sin(1.257 * j), 16 + 11 * cos(1.257 * j)],
        ],
        null,
        '#87949b',
        2,
        false,
      );
  }
  c.restore();
}
// Longitudinal slip is available per wheel. No tyre pressure sensor is simulated.
function axleDisplay(c, wheels) {
  c.save();
  c.translate(599, 64);
  c.scale(1.03, 0.97);
  poly(
    c,
    [
      [-78, -8],
      [-56, -31],
      [21, -41],
      [66, -32],
      [85, -12],
      [81, 25],
      [49, 34],
      [-53, 38],
      [-79, 19],
    ],
    '#dfe3e8',
    white,
    2,
  );
  poly(
    c,
    [
      [-46, -8],
      [-17, -30],
      [35, -31],
      [53, -24],
      [27, -10],
      [-18, -2],
    ],
    '#111922',
  );
  poly(
    c,
    [
      [-24, -15],
      [-9, -31],
      [33, -31],
      [36, -21],
      [23, -15],
    ],
    '#fff',
  );
  poly(
    c,
    [
      [39, -25],
      [67, -25],
      [80, -10],
      [56, -11],
    ],
    '#26313b',
  );
  poly(
    c,
    [
      [-66, 0],
      [-47, -8],
      [-18, -3],
      [-29, 10],
    ],
    '#fff',
  );
  poly(
    c,
    [
      [-35, 8],
      [15, -3],
      [47, -21],
      [58, -10],
      [56, 8],
      [-9, 24],
    ],
    '#2a313c',
  );
  poly(
    c,
    [
      [-26, 14],
      [19, -3],
      [41, 1],
      [16, 9],
      [32, 11],
      [-24, 30],
    ],
    '#fff',
  );
  poly(
    c,
    [
      [-56, -9],
      [-37, 6],
      [-78, 13],
    ],
    '#909da7',
  );
  for (const [i, [x, y]] of [
    [-47, 26],
    [-47, -24],
    [54, 20],
    [54, -30],
  ].entries()) {
    const value = wheels?.[i]?.slip,
      slip = Math.round(Math.abs(value) * 100);
    const color = slip > 8 ? '#ff6b37' : slip > 4 ? '#ffc167' : ice;
    c.fillStyle = '#06090c';
    c.beginPath();
    c.ellipse(x, y, 16, 12, -0.36, 0, 2 * PI);
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(x, y, 9, 8, -0.36, 0, 2 * PI);
    c.stroke();
    for (let j = 0; j < 5; j++)
      poly(
        c,
        [
          [x, y],
          [x + 9 * sin(1.257 * j), y + 7 * cos(1.257 * j)],
        ],
        null,
        '#8297a4',
        1.4,
        false,
      );
    c.fillStyle = slip > 4 ? color : '#bf3126';
    c.fillRect(x - 1.5, y - 1.5, 3, 3);
    const sign = i > 1 ? 1 : -1;
    word(
      c,
      Number.isFinite(value) ? slip + '%' : ['FL', 'FR', 'RL', 'RR'][i],
      108 * sign,
      y,
      18,
      color,
    );
  }
  c.restore();
}
function renderPanels(panels, s, dirty) {
  const { speed = 0, soc = 1, gear = 'P', mode = 'Strada', energy = 'Hybrid', rpm = 0 } = s;
  const dark = '#07090d',
    modeText = String(mode).toUpperCase(),
    eText = String(energy).toUpperCase();
  const accent = { SPORT: '#ff933b', CORSA: '#ff3930', CITTÀ: '#5cf7df' }[modeText] || ice;
  const [c, m, p] = panels.map((t) => t.ctx);
  if (!c) return;
  for (let i = 0; i < 3; i++)
    if (dirty[i]) {
      const a = panels[i];
      a.ctx.fillStyle = '#030507';
      a.ctx.fillRect(0, 0, a.ctx.canvas.width, a.ctx.canvas.height);
      a.tex.needsUpdate = true;
    }
  if (dirty[0]) {
    const arc = (x, y, r, a, b, col, l) => {
      if (!(b > a)) return;
      c.beginPath();
      c.arc(x, y, r, a, b);
      c.lineWidth = l;
      c.strokeStyle = col;
      c.stroke();
    };
    // Speed and gear occupy the centre of the tach so a rotated rim rarely
    // masks both readouts. The two satellite dials show live vehicle data.
    const glow = c.createRadialGradient(448, 166, 51, 448, 166, 405);
    glow.addColorStop(0, '#19212b');
    glow.addColorStop(0.46, '#131922');
    glow.addColorStop(1, '#030405');
    c.fillStyle = glow;
    c.fillRect(0, 0, 896, 384);
    c.save();
    c.globalAlpha = 0.28;
    c.strokeStyle = '#252c32';
    c.lineWidth = 3;
    c.beginPath();
    for (let x = -384; x < 896; x += 16) {
      c.moveTo(x, 384);
      c.lineTo(x + 384, 0);
    }
    c.stroke();
    c.restore();
    for (const i of [-1, 1]) {
      const cx = 448 + i * 263;
      poly(
        c,
        [
          [448 + 333 * i, 21],
          [448 + 212 * i, 21],
          [448 + 145 * i, 93],
          [448 + 145 * i, 259],
          [448 + 233 * i, 341],
          [448 + 341 * i, 341],
        ],
        null,
        '#3f454b',
        4,
        false,
      );
      poly(
        c,
        [
          [448 + 370 * i, 47],
          [448 + 385 * i, 67],
          [448 + 385 * i, 264],
          [448 + 367 * i, 290],
        ],
        null,
        '#efedea',
        5,
        false,
      );
      const a = 0.68 * PI,
        b = 2.31 * PI;
      arc(cx, 167, 91, a, b, '#33393f', 6);
      arc(cx, 167, 113, a, b, '#464e56', 1.7);
      arc(cx, 167, 78, a, b, '#4b5358', 1.5);
      const amount = i > 0 ? soc : s.throttle || 0;
      arc(cx, 167, 91, a, a + (b - a) * clamp(amount), i > 0 ? '#83bfdb' : accent, 6);
      for (let j = 0; j < 26; j++) {
        const u = a + ((b - a) * j) / 25,
          at = (r) => [cx + r * cos(u), 167 + r * sin(u)];
        poly(c, [at(98), at(j % 5 ? 102 : 107)], null, j % 5 ? '#858b8d' : '#e6eff5', 2, false);
      }
    }
    const beg = 0.61 * PI,
      sweep = 1.78 * PI;
    arc(448, 181, 172, beg, beg + sweep, '#82919d', 2.4);
    arc(448, 181, 99, beg, beg + sweep, '#4a525e', 1.8);
    arc(448, 181, 157, beg, beg + sweep, '#535c66', 7);
    arc(448, 181, 157, beg + 0.86 * sweep, beg + 0.95 * sweep, '#ab5b24', 13);
    arc(448, 181, 157, beg + 0.95 * sweep, beg + sweep, '#ff352f', 13);
    const needle = beg + sweep * clamp(rpm / 10000);
    arc(448, 181, 157, beg, needle, rpm > 8600 ? '#ff4130' : accent, 13);
    for (let i = 0; i <= 50; i++) {
      const a = beg + (sweep * i) / 50,
        at = (r) => [448 + r * cos(a), 181 + r * sin(a)];
      poly(
        c,
        [at(148), at(i % 5 ? 142 : 131)],
        null,
        i >= 45 ? '#ff553e' : '#e8ebec',
        i % 5 ? 1.8 : 4,
        false,
      );
      if (i % 5 === 0) word(c, String(i / 5), ...at(115), 22, i >= 45 ? '#ff5333' : white);
    }
    const dialPoint = (a, r) => [448 + r * cos(a), 181 + r * sin(a)];
    poly(
      c,
      [dialPoint(needle, 94), dialPoint(needle - 0.044, 165), dialPoint(needle + 0.044, 165)],
      '#ff5336',
    );
    c.font = '700 94px Arial,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 4;
    c.strokeStyle = s.upshiftCue ? '#ffda3d' : accent;
    c.strokeText(String(gear), 448, 136);
    if (s.ready !== false) word(c, s.manual ? 'M' : 'A', 395, 155, 24, '#a5b2bf');
    word(c, Math.round(speed), 448, 214, 88, white, 700);
    word(c, 'km/h', 448, 263, 19, '#dce2ea');
    word(c, modeText, 185, 150, 35, white, 800);
    word(c, eText, 185, 192, 21, accent);
    word(
      c,
      s.ready === false
        ? 'STANDBY'
        : s.absActive
          ? 'ABS'
          : s.tcsActive
            ? 'TCS'
            : s.escActive
              ? 'ESC'
              : s.launch
                ? 'LAUNCH'
                : s.hold
                  ? 'HOLD'
                  : 'READY',
      185,
      254,
      21,
      s.absActive || s.tcsActive || s.escActive || s.ready === false ? ember : '#67e6b9',
    );
    word(c, Math.round(rpm), 711, 149, 44);
    word(c, 'R P M', 711, 192, 20, '#abc0cf');
    word(c, 'SOC  ' + Math.round(soc * 100) + '%', 711, 254, 22, ice);
    // Illumination, stability, and in-game upshift feedback.
    if (s.ready !== false) {
      if (s.assist === false) word(c, 'ESC OFF', 678, 45, 21, ember);
      if (s.lift) word(c, 'LIFT', 185, 308, 22, ice);
      const count = Math.round(10 * clamp((rpm - 5200) / 3900));
      if (count > 0)
        for (let j = 0; j < 10; j++) {
          const shade =
            j >= count ? '#393b42' : count === 10 ? '#ff392d' : j > 6 ? '#ff8b27' : '#5bdeaf';
          // Outside the top arc, away from the wheel boss.
          const a = PI * (1.22 + (0.56 * j) / 9);
          c.fillStyle = shade;
          c.beginPath();
          c.arc(448 + 181 * cos(a), 187 + 181 * sin(a), 6.8, 0, PI * 2);
          c.fill();
        }
      if ((s.drift || 0) > 0.1) word(c, 'SLIDE', 711, 309, 21, ember);
    }
    beamIcon(c, s, 185, 223);
    turnArrows(c, s, 202, 694, 110);
  }
  if (dirty[1]) {
    m.fillStyle = dark;
    m.fillRect(0, 0, 384, 512);
    word(m, 'R E V U E L T O', 192, 36, 25, white, 700);
    poly(
      m,
      [
        [0, 71],
        [94, 71],
        [127, 84],
        [258, 84],
        [291, 71],
        [384, 71],
      ],
      null,
      '#a3bed7',
      3,
      false,
    );
    drawSchematic(m, 192, 146, 1.07);
    const charge = s.power || 0,
      kW = Math.round(Math.abs(charge));
    if (kW > 0 && s.ready !== false) {
      const col = charge < 0 ? '#7bffc2' : accent;
      word(m, (charge < 0 ? 'CHARGE  ' : 'E-DRIVE  ') + kW + ' kW', 192, 218, 21, col);
      for (let i = 0; i < 2; i++) {
        const x = 113 + 151 * i;
        poly(
          m,
          [
            [x, 160],
            [x, 185],
            [i ? 203 : 179, 185],
          ],
          null,
          col,
          4,
          false,
        );
      }
    } else word(m, 'VEHICLE', 192, 218, 19, accent);
    for (let i = 0; i < 3; i++) {
      const x = i * 123 + 69;
      poly(
        m,
        [
          [x, 246],
          [x + 57, 274],
          [x + 57, 339],
          [x, 368],
          [x - 57, 339],
          [x - 57, 274],
        ],
        '#121922',
        '#8ea4b6',
        2,
      );
      word(
        m,
        [
          Math.round(s.throttle * 100 || 0) + '%',
          String(gear),
          Math.round(s.brake * 100 || 0) + '%',
        ][i],
        x,
        295,
        29,
      );
      word(m, ['DRIVE', 'GEAR', 'BRAKE'][i], x, 332, 15, '#93b2cc');
    }
    word(m, modeText, 192, 406, 27, accent);
    m.fillStyle = '#1d2937';
    m.fillRect(30, 447, 324, 8);
    m.fillStyle = accent;
    m.fillRect(30, 447, 324 * clamp(soc), 8);
    word(m, eText + '    /    ' + Math.round(100 * soc) + '%', 192, 480, 19, '#bdc6d1');
  }
  if (dirty[2]) {
    // Passenger information strip. The slip and speed are simulation outputs.
    p.save();
    p.translate(120, 61);
    p.scale(1.12, 1.08);
    word(p, Math.round(speed), 0, 0, 61);
    p.restore();
    word(p, 'km/h', 131, 100, 17, '#b6c5ce');
    word(p, modeText, 251, 65, 17);
    word(p, eText, 425, 65, 15, white);
    p.font = '600 81px Arial,sans-serif';
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.lineWidth = 1.65;
    p.strokeStyle = white;
    p.strokeText(String(gear), 337, 69);
    p.shadowColor = accent;
    p.shadowBlur = 4;
    for (const i of [-1, 1]) {
      for (const j of [-1, 1])
        poly(
          p,
          [
            [338 + 96 * i, 64 + 19 * j],
            [338 + 84 * i, 64 + 19 * j],
            [338 + 58 * i, 64 + 52 * j],
            [338 + 45 * i, 64 + 52 * j],
          ],
          null,
          accent,
          2,
          false,
        );
      poly(
        p,
        [
          [396 + i * 338, 6],
          [396 + i * 324, 23],
          [396 + i * 324, 105],
          [396 + i * 338, 122],
        ],
        null,
        ice,
        1.6,
        false,
      );
    }
    p.shadowBlur = 0;
    for (let i = 0; i < 2; i++) {
      const x = i ? 742 : 27;
      poly(
        p,
        [
          [x, 51],
          [x + 11, 57],
          [x + 11, 71],
          [x, 77],
          [x - 11, 71],
          [x - 11, 57],
        ],
        null,
        '#c3d8ef',
        1.4,
      );
      poly(
        p,
        [
          [x - 3, 60],
          [x + 3, 64],
          [x - 3, 68],
        ],
        '#c3d8ef',
      );
    }
    axleDisplay(p, s.wheels);
    if (s.wheels?.length === 4) word(p, 'SLIP', 599, 117, 14, ice);
  }
  // Bake a soft, oblique glass reflection into the refreshed displays.
  for (let j = 1; j <= 2; j++)
    if (dirty[j]) {
      const panel = panels[j];
      if (!panel.glare) {
        const grad = panel.ctx.createLinearGradient(
          0,
          0,
          panel.ctx.canvas.width * 0.66,
          panel.ctx.canvas.height * 0.42,
        );
        grad.addColorStop(0, 'rgba(224,234,248,.105)');
        grad.addColorStop(0.43, 'rgba(207,218,234,.028)');
        grad.addColorStop(0.44, 'rgba(215,230,250,.009)');
        grad.addColorStop(1, 'rgba(132,173,192,0)');
        panel.glare = grad;
      }
      panel.ctx.fillStyle = panel.glare;
      panel.ctx.fillRect(0, 0, panel.ctx.canvas.width, panel.ctx.canvas.height);
    }
  if (s.ready === false) {
    for (let i = 0; i < 3; i++)
      if (dirty[i]) {
        const t = panels[i];
        t.ctx.fillStyle = 'rgba(0,0,0,.18)';
        t.ctx.fillRect(0, 0, t.ctx.canvas.width, t.ctx.canvas.height);
      }
  }
}

// Merge decorative submeshes to reduce draw calls. Keep control pivots and displays separate.
function batch(group) {
  group.updateWorldMatrix(true, true);
  const inverse = group.matrixWorld.clone().invert(),
    buckets = new Map();
  const visit = (o) => {
    if (o !== group && (o.userData.active || o.name)) return;
    if (o.isMesh) {
      if (!buckets.has(o.material)) buckets.set(o.material, []);
      buckets.get(o.material).push(o);
    }
    o.children.forEach(visit);
  };
  visit(group);
  for (const [mat, list] of buckets) {
    if (list.length < 2) continue;
    const gs = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
      return g;
    });
    const geo = mergeGeometries(gs);
    if (!geo) continue;
    list.forEach((o) => {
      o.removeFromParent();
      o.geometry.dispose();
    });
    gs.forEach((g) => g.dispose());
    group.add(new THREE.Mesh(geo, mat));
  }
}
export function createCockpit() {
  const root = new THREE.Group();
  root.name = 'Cockpit';
  const eye = new V(-0.36, 0.951, 0.221),
    seatX = 0.36;
  const pbr = (color, roughness = 0.6, metalness = 0, map = null) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      map,
      envMapIntensity: 0.19 + metalness * 0.37,
    });
  const face = (map, alpha = false) =>
    new THREE.MeshBasicMaterial({
      map,
      toneMapped: false,
      fog: false,
      ...(alpha ? { alphaTest: 0.4 } : {}),
    });
  const black = pbr(0x040506, 0.92),
    rubber = pbr(0x101114, 0.72),
    alloy = pbr(0x8d8682, 0.29, 0.72),
    satin = pbr(0x494541, 0.34, 0.54),
    red = pbr(0x930112, 0.18, 0.69),
    stitch = pbr(0xb45227, 0.61),
    leather = weave('leather'),
    lava = pbr(0xda500f, 0.56, 0.025, leather),
    hide = pbr(0x383432, 0.68, 0.045, leather),
    carbon = pbr(0xdddedf, 0.37, 0.29, weave('carbon')),
    inlay = pbr(0xfaf6f0, 0.84, 0, weave('seat')),
    crest = face(surface(256, 256, (c) => emblem(c, false)).tex, true),
    thread = face(surface(256, 256, (c) => emblem(c, true)).tex, true);
  for (const [map, n, m] of [
    [leather, 8, 6],
    [carbon.map, 6, 1.3],
    [inlay.map, 1.75, 2.5],
  ]) {
    if (map) {
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(n, m);
    }
  }
  for (const [m, depth] of [
    [lava, 0.000065],
    [hide, 0.00014],
    [inlay, 0.00066],
    [carbon, 0.00009],
  ]) {
    m.bumpMap = m.map;
    m.bumpScale = depth;
  }
  function put(parent, obj, x, y, z, a = 0, b = 0, c = 0) {
    obj.position.set(x, y, z);
    obj.rotation.set(a, b, c);
    parent.add(obj);
    return obj;
  }
  const box = (g, m, x, y, z, w, h, d, r = 0, ...a) =>
    put(
      g,
      new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new THREE.BoxGeometry(w, h, d), m),
      x,
      y,
      z,
      ...a,
    );
  const plane = (g, m, x, y, z, w, h, ...a) =>
    put(g, new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, ...a);
  const joint = (parent, name, ...args) => {
    const g = put(parent, new THREE.Group(), ...args);
    g.name = name;
    return g;
  };
  const disk = (g, m, x, y, z, r, h) =>
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), m), x, y, z, PI / 2);
  function panel(g, m, x, y, z, pts, d = 0.012, r = 0.002, ...rot) {
    const shape = new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, v)));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 2,
      bevelEnabled: r > 0,
    });
    return put(g, new THREE.Mesh(geo, m), x, y, z, ...rot);
  }
  function bezel(g, m, x, y, z, outline, cutout, d, r) {
    const path = (pts) => pts.map(([u, v]) => new THREE.Vector2(u, v));
    const shape = new THREE.Shape(path(outline));
    shape.holes.push(new THREE.Path(path(cutout)));
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: d,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: 4,
    });
    // Average only coincident bevel normals that meet at a shallow angle.
    // Retain the sharp facets at the corners of the hexagonal openings.
    const { position, normal } = geo.attributes,
      coincident = new Map(),
      initial = [];
    for (let j = 0; j < position.count; j++) {
      const point = new V().fromBufferAttribute(position, j);
      const k = point.multiplyScalar(1e6).round().toArray().join('/');
      if (!coincident.has(k)) coincident.set(k, []);
      coincident.get(k).push(j);
      initial.push(new V().fromBufferAttribute(normal, j));
    }
    for (const group of coincident.values())
      for (const j of group) {
        const sum = new V();
        for (const k of group) if (initial[j].dot(initial[k]) > 0.77) sum.add(initial[k]);
        sum.normalize();
        normal.setXYZ(j, sum.x, sum.y, sum.z);
      }
    return put(g, new THREE.Mesh(geo, m), x, y, z, PI / 2);
  }
  const tube = (g, m, pts, r, loop = false, detail = 28, edges = 7) => {
    const path = new THREE.CatmullRomCurve3(
      pts.map((a) => new V(...a)),
      loop,
    );
    const o = new THREE.Mesh(new THREE.TubeGeometry(path, detail, r, edges, loop), m);
    g.add(o);
    return o;
  };
  // Cross-sections for a continuous shoulder and lumbar bolster. Width and
  // depth vary independently so the side of each cushion can wrap forward.
  function bolster(g, side, sections) {
    const pos = [],
      uv = [],
      front = [],
      rear = [],
      n = 24,
      rows = 34;
    const axis = new THREE.CatmullRomCurve3(sections.map(([x, y, z]) => new V(x, y, z)));
    const size = new THREE.CatmullRomCurve3(sections.map(([, , , r, d]) => new V(r, d, 0)));
    const sq = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.72);
    const piping = [];
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        p = axis.getPoint(t),
        r = size.getPoint(t);
      const locus = (a) => [side * (p.x + sq(cos(a)) * r.x), p.y, p.z + sq(sin(a)) * r.y];
      for (let i = 0; i <= n; i++) {
        pos.push(...locus((i / n) * 2 * PI));
        uv.push(i / n, t);
        const v = j * (n + 1) + i,
          w = v + n + 1;
        const idx = i < 16 || i > 20 ? rear : front;
        if (i < n && j < rows)
          idx.push(...(side > 0 ? [v, w, w + 1, v, w + 1, v + 1] : [v, w + 1, w, v, v + 1, w + 1]));
      }
      piping.push(locus((-2 * PI) / 3));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex([...front, ...rear]);
    geo.computeVertexNormals();
    const shell = geo.clone();
    shell.setIndex(rear);
    geo.setIndex(front);
    g.add(new THREE.Mesh(geo, lava), new THREE.Mesh(shell, hide));
    tube(g, stitch, piping, 0.00125, false, 40, 6);
  }
  // One shared glyph sheet permits batching button labels on each moving assembly.
  const atlas = surface(1024, 512),
    printed = face(atlas.tex, true);
  let label = 0;
  const text = (g, txt, x, y, z, w, h, col = white, a = 0) => {
    const tileX = label % 4,
      tileY = Math.floor(label / 4);
    const px = 256 * tileX,
      py = 96 * tileY;
    if (atlas.ctx)
      word(atlas.ctx, txt, px + 128, py + 51, Math.min(75, 340 / txt.length), col, 700);
    const o = plane(g, printed, x, y, z, w, h, a),
      uv = o.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (px + uv.getX(i) * 256) / 1024, 1 - (py + (1 - uv.getY(i)) * 96) / 512);
    label++;
    return o;
  };
  // Cluster, portrait display and passenger telemetry share the same vehicle snapshot.
  const panels = [surface(896, 384), surface(384, 512), surface(768, 128)];
  for (const p of panels)
    if (p.tex) {
      // Keep a filtered mip chain for oblique views. Unfiltered fine print
      // flickers under steering, even at high pixel density.
      p.tex.anisotropy = 2;
    }
  const screens = panels.map((p) => face(p.tex));
  box(root, black, 0, 0.179, -0.119, 1.484, 0.049, 1.498);
  box(root, black, 0, 0.414, 0.589, 1.32, 0.5, 0.06);
  box(root, black, 0, 0.414, -0.938, 1.42, 0.46, 0.18);
  box(root, black, 0, 0.523, -0.76, 1.445, 0.282, 0.437, 0.046);
  // Headliner follows the centre crown of the roof and seals the header at the windshield.
  const liner = new THREE.PlaneGeometry(1, 1, 20, 14);
  const linerPt = (u, v) => [
    u * (0.635 + 0.013 * sin(v * PI)),
    1.111 + 0.029 * sin(v * PI) - 0.016 * u * u - 0.021 * u ** 8 - 0.039 * v * v,
    -0.35 + 0.993 * v,
  ];
  const lp = liner.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setXYZ(i, ...linerPt(2 * lp.getX(i), 0.5 + lp.getY(i)));
  liner.computeVertexNormals();
  root.add(new THREE.Mesh(liner, hide));
  for (const v of [0.008, 0.969])
    tube(
      root,
      rubber,
      Array.from({ length: 17 }, (_, i) => linerPt((i - 8) / 8, v)),
      0.013,
    );
  for (const i of [-1, 1]) {
    tube(
      root,
      hide,
      Array.from({ length: 9 }, (_, j) => linerPt(0.972 * i, j / 8)),
      0.014,
    );
    tube(
      root,
      black,
      Array.from({ length: 9 }, (_, j) => linerPt(0.81 * i, j / 8)),
      0.002,
    );
  }
  for (const dir of [-1, 1]) {
    box(root, black, 0.715 * dir, 0.314, -0.733, 0.064, 0.22, 0.371, 0.018);
    box(root, carbon, 0.703 * dir, 0.221, -0.045, 0.093, 0.081, 0.97, 0.021);
    box(root, hide, 0.387 * dir, 0.201, -0.368, 0.453, 0.014, 0.682, 0.006);
    box(root, rubber, 0.387 * dir, 0.207, -0.437, 0.391, 0.009, 0.502, 0.004);
  }
  // Dash pad with recessed demister vent and a continuous brow above the
  // screens. Door inner cards follow the same articulated hinges as the skin.
  const doorCards = [];
  for (const i of [-1, 1]) {
    const hinge = joint(root, i < 0 ? 'DoorCard_L' : 'DoorCard_R', 0.824 * i, 0.66, -0.938);
    doorCards.push(hinge);
    const card = joint(hinge, '', -0.107 * i, -0.09, 0.79, 0, (-i * PI) / 2);
    const outline = [
      [-0.535, 0.086],
      [-0.16, 0.119],
      [0.336, 0.149],
      [0.416, 0.093],
      [0.305, -0.188],
      [-0.268, -0.212],
      [-0.484, -0.054],
    ];
    panel(
      card,
      rubber,
      0,
      0,
      -0.016,
      outline.map(([x, y]) => [x * i, y]),
      0.03,
      0.006,
    );
    const rail = [
      [-0.52, 0.103],
      [-0.13, 0.136],
      [0.337, 0.179],
      [0.348, 0.096],
      [0.21, 0.048],
      [-0.137, 0.028],
      [-0.291, -0.021],
      [-0.391, 0.014],
    ];
    panel(
      card,
      hide,
      0,
      0,
      0.007,
      rail.map(([x, y]) => [x * i, y]),
      0.023,
      0.006,
    );
    const trim = [
      [-0.384, 0.039],
      [-0.22, 0.06],
      [0.096, 0.084],
      [0.151, 0.064],
      [-0.077, 0.043],
      [-0.2, 0.013],
      [-0.254, -0.028],
      [-0.373, 0.015],
    ];
    panel(
      card,
      lava,
      0,
      0,
      0.026,
      trim.map(([x, y]) => [x * i, y]),
      0.011,
      0.003,
    );
    tube(
      card,
      stitch,
      [
        [-0.39 * i, 0.069, 0.037],
        [-0.233 * i, 0.082, 0.037],
        [0.095 * i, 0.105, 0.037],
        [0.271 * i, 0.12, 0.037],
      ],
      0.001,
    );
    panel(
      card,
      carbon,
      0,
      0,
      0.032,
      [
        [-0.305, 0.049],
        [-0.119, 0.069],
        [-0.087, 0.046],
        [-0.118, 0.026],
        [-0.241, 0.001],
        [-0.304, 0.016],
      ].map(([x, y]) => [x * i, y]),
      0.012,
      0.003,
    );
    tube(
      card,
      alloy,
      [
        [-0.287 * i, 0.021, 0.049],
        [-0.232 * i, 0.031, 0.053],
        [-0.13 * i, 0.052, 0.049],
      ],
      0.006,
      false,
      8,
      6,
    );
    panel(
      card,
      hide,
      0,
      0,
      0.014,
      [
        [-0.333, -0.072],
        [-0.272, -0.09],
        [0.19, -0.044],
        [0.341, 0.047],
        [0.308, -0.072],
        [0.23, -0.118],
        [-0.241, -0.142],
      ].map(([x, y]) => [x * i, y]),
      0.034,
      0.008,
    );
    tube(
      card,
      stitch,
      [
        [-0.245 * i, -0.094, 0.055],
        [-0.071 * i, -0.081, 0.055],
        [0.194 * i, -0.06, 0.055],
      ],
      0.001,
    );
    for (let j = 0; j < 2; j++)
      box(
        card,
        satin,
        (-0.141 + j * 0.046) * i,
        -0.088,
        0.043,
        0.031,
        0.011,
        0.046,
        0.004,
        0.03,
        0,
        0.08 * i,
      );
    batch(hinge);
  }
  // Interior windshield surface. Restrict the coating to the inward side
  // so exterior reflections still come from the body glazing. No extra pass.
  const glassPoint = (x, t) => [
    x * (0.775 - 0.14 * t),
    0.736 + 0.376 * t + 0.034 * sin(PI * t) - 0.024 * x * x,
    -1.287 + 0.942 * t + 0.184 * x * x * (1 - t),
  ];
  const sheet = new THREE.PlaneGeometry(2, 1, 24, 12),
    gp = sheet.attributes.position;
  for (let n = 0; n < gp.count; n++) gp.setXYZ(n, ...glassPoint(gp.getX(n), gp.getY(n) + 0.5));
  sheet.computeVertexNormals();
  const glazing = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    opacity: 0.055,
    color: 0xa3cfe5,
    map: surface(768, 384, (c) => {
      const tint = c.createLinearGradient(0, 0, 0, 384);
      for (const [v, col] of [
        [0, '#121b24'],
        [0.16, '#436675'],
        [0.43, '#b9d3de'],
        [0.71, '#cce6ec'],
        [1, '#f6dabe'],
      ])
        tint.addColorStop(v, col);
      c.fillStyle = tint;
      c.fillRect(0, 0, 768, 384);
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 192; i++) {
          c.fillStyle = '#0d1013';
          c.beginPath();
          c.arc(2 + i * 4 + (j % 2) * 2, 22 + j * 4, 2.3 - j * 0.42, 0, PI * 2);
          c.fill();
        }
    }).tex,
  });
  glazing.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      #ifdef USE_MAP
        float fringe=1.-smoothstep(.044,.134,1.-vMapUv.y);
        float edge=1.-smoothstep(.008,.059,min(1.-vMapUv.x,vMapUv.x));
        float dash=1.-smoothstep(.004,.039,abs(vMapUv.y-.238+.078*sin(5.1*vMapUv.x)));
        diffuseColor.a=.018+.16*fringe+.1*edge+.031*dash;
        diffuseColor.a+=.38*fringe*(1.-smoothstep(.011,.07,diffuseColor.g));
        #if defined(USE_FOG) && defined(FOG_EXP2)
          if(fogDensity<.0001){
            diffuseColor.rgb=vec3(.034,.014,.009);
            diffuseColor.a=.83;
          }
        #endif
      #endif
    `,
    );
  };
  const pane = new THREE.Mesh(sheet, glazing);
  pane.name = 'Glass_Inside';
  root.add(pane);
  for (const sign of [-1, 1]) {
    const seal = Array.from({ length: 11 }, (_, j) => glassPoint(sign, j / 10));
    tube(
      root,
      hide,
      seal.map(([x, y, z]) => [x - 0.007 * sign, y - 0.012, z + 0.014]),
      0.032,
      false,
      18,
      10,
    );
    tube(
      root,
      black,
      seal.map(([x, y, z]) => [x - 0.036 * sign, y - 0.016, z + 0.015]),
      0.005,
      false,
      18,
      7,
    );
    tube(
      root,
      stitch,
      seal.map(([x, y, z]) => [x - 0.022 * sign, y - 0.031, z + 0.038]),
      0.0007,
      false,
      16,
      5,
    );
    // Leather sill sweeps into the A-pillar, closing the view through the wheel arch.
    tube(
      root,
      hide,
      [
        [0.756 * sign, 0.704, -0.98],
        [0.74 * sign, 0.708, -0.67],
        [0.742 * sign, 0.723, -0.455],
        [0.748 * sign, 0.742, -0.15],
        [0.746 * sign, 0.754, 0.14],
      ],
      0.046,
      false,
      20,
      12,
    );
    tube(
      root,
      black,
      [
        [0.778 * sign, 0.738, -0.99],
        [0.774 * sign, 0.744, -0.625],
        [0.776 * sign, 0.772, -0.21],
        [0.777 * sign, 0.791, 0.16],
      ],
      0.013,
      false,
      16,
      6,
    );
  }
  box(root, hide, 0, 0.676, -0.864, 1.46, 0.094, 0.625, 0.022);
  for (const i of [-1, 1]) {
    const seam = [
      [0.152, 0.728, -0.683],
      [0.267, 0.733, -0.732],
      [0.431, 0.735, -0.739],
      [0.583, 0.736, -0.685],
      [0.707, 0.709, -0.562],
    ];
    tube(
      root,
      rubber,
      seam.map(([x, y, z]) => [i * x, y, z]),
      0.0023,
      false,
      24,
      6,
    );
    tube(
      root,
      stitch,
      seam.map(([x, y, z]) => [i * x, y + 0.001, z - 0.006]),
      0.0009,
      false,
      24,
      5,
    );
    box(root, black, 0.565 * i, 0.724, -0.906, 0.167, 0.006, 0.068, 0.004, 0, 0.61 * i);
    for (let j = -3; j <= 3; j++)
      box(
        root,
        rubber,
        i * (0.565 + 0.004 * j),
        0.728,
        -0.906 + 0.006 * j,
        0.15,
        0.003,
        0.003,
        0,
        0,
        0.61 * i,
      );
  }
  box(root, carbon, 0, 0.656, -0.613, 1.426, 0.082, 0.176, 0.016);
  box(root, black, 0, 0.726, -1.062, 1.149, 0.008, 0.07, 0.003);
  for (let j = 0; j < 4; j++) box(root, satin, 0, 0.731, -1.082 + j * 0.015, 1.119, 0.002, 0.003);
  for (const sign of [-1, 1]) {
    const u = sign;
    panel(
      root,
      lava,
      0,
      0.58,
      -0.565,
      [
        [0.061 * u, 0.074],
        [0.187 * u, 0.06],
        [0.23 * u, 0.014],
        [0.676 * u, 0.006],
        [0.708 * u, -0.017],
        [0.19 * u, -0.043],
        [0.107 * u, -0.106],
      ],
      0.05,
      0.004,
    );
    if (u < 0)
      tube(
        root,
        stitch,
        [
          [0.111 * u, 0.485, -0.505],
          [0.198 * u, 0.545, -0.505],
          [0.681 * u, 0.571, -0.505],
        ],
        0.0008,
      );
    box(root, rubber, 0.655 * u, 0.647, -0.527, 0.146, 0.106, 0.09, 0.022, 0, -u * 0.17);
    panel(
      root,
      alloy,
      0.655 * u,
      0.648,
      -0.506,
      [
        [-0.06, -0.012],
        [-0.03, 0.037],
        [0.04, 0.037],
        [0.059, 0.006],
        [0.053, -0.029],
        [-0.036, -0.029],
      ],
      0.03,
    );
    panel(
      root,
      black,
      0.655 * u,
      0.648,
      -0.477,
      [
        [-0.057, -0.01],
        [-0.028, 0.033],
        [0.038, 0.033],
        [0.056, 0.006],
        [0.05, -0.025],
        [-0.034, -0.025],
      ],
      0.006,
    );
    for (let k = -2; k <= 2; k++)
      box(root, satin, 0.655 * u + k * 0.016, 0.649, -0.466, 0.002, 0.047, 0.006, 0.0008);
    box(root, alloy, 0.655 * u, 0.648, -0.461, 0.032, 0.005, 0.007, 0.001);
  }
  box(root, rubber, -seatX, 0.67, -0.6, 0.358, 0.168, 0.187, 0.035);
  const clusterG = joint(root, '', -seatX, 0.67, -0.49, -0.22);
  box(clusterG, carbon, 0, 0, -0.018, 0.344, 0.167, 0.054, 0.022);
  box(clusterG, black, 0, 0, 0.006, 0.311, 0.144, 0.014, 0.007);
  plane(clusterG, screens[0], 0, 0, 0.014, 0.287, 0.122).name = 'Screen_Cluster';
  tube(
    clusterG,
    stitch,
    [
      [-0.154, 0.036, 0.044],
      [-0.141, 0.074, 0.048],
      [-0.093, 0.084, 0.051],
      [0, 0.085, 0.054],
      [0.093, 0.084, 0.051],
      [0.141, 0.074, 0.048],
      [0.154, 0.036, 0.044],
    ],
    0.0012,
    false,
    28,
    5,
  );
  tube(
    clusterG,
    hide,
    [
      [-0.165, -0.05, 0.011],
      [-0.16, 0.069, 0.031],
      [-0.112, 0.081, 0.04],
      [0, 0.084, 0.043],
      [0.112, 0.081, 0.04],
      [0.16, 0.069, 0.031],
      [0.165, -0.05, 0.011],
    ],
    0.011,
  );
  const brow = [
    [0.127, 0.057],
    [0.173, 0.084],
    [0.451, 0.084],
    [0.608, 0.069],
    [0.571, 0.025],
    [0.226, 0.016],
  ];
  panel(root, hide, 0, 0.626, -0.562, brow, 0.037, 0.008, -0.09);
  tube(
    root,
    stitch,
    [
      [0.159, 0.698, -0.54],
      [0.281, 0.699, -0.54],
      [0.47, 0.699, -0.54],
      [0.584, 0.689, -0.54],
    ],
    0.00078,
  );
  box(root, carbon, 0.378, 0.641, -0.538, 0.436, 0.073, 0.037, 0.008);
  panel(
    root,
    black,
    0.378,
    0.638,
    -0.522,
    [
      [-0.192, 0.026],
      [0.172, 0.026],
      [0.148, -0.039],
      [-0.124, -0.039],
    ],
    0.009,
    0.001,
  );
  panel(
    root,
    lava,
    0.38,
    0.568,
    -0.541,
    [
      [-0.237, 0.029],
      [0.111, 0.029],
      [0.149, 0.05],
      [0.232, 0.05],
      [0.255, -0.018],
      [0.083, -0.023],
      [-0.216, -0.029],
    ],
    0.029,
    0.004,
  );
  // Continuous stitched lip rising to the passenger-side air vent.
  const railProfile = [
    [0.598, -0.521],
    [0.6, -0.506],
    [0.596, -0.498],
    [0.591, -0.494],
    [0.58, -0.492],
    [0.557, -0.497],
    [0.544, -0.507],
    [0.537, -0.521],
  ];
  const ledge = new THREE.PlaneGeometry(1, 1, 40, railProfile.length - 1);
  const top = [],
    threadPath = [];
  for (let j = 0; j < railProfile.length; j++) {
    const [y, z] = railProfile[j];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40,
        x = 0.13 + 0.5 * t,
        dy = 0.025 * smooth(t, 0.708, 0.793) - 0.008 * (1 - smooth(t, 0, 0.19));
      const pt = [
        x,
        y + dy * (1 - j / 9),
        z - 0.014 * (1 - smooth(t, 0, 0.11)) - 0.014 * smooth(t, 0.83, 1),
      ];
      ledge.attributes.position.setXYZ(j * 41 + i, ...pt);
      if (j === 4) top.push([x, pt[1], pt[2] - 0.00036]);
      if (j === 5) threadPath.push([x, pt[1] + 0.018, pt[2] + 0.00398]);
    }
  }
  ledge.computeVertexNormals();
  root.add(new THREE.Mesh(ledge, lava));
  tube(root, stitch, top, 0.00068, false, 40, 5);
  const seamRail = new THREE.CatmullRomCurve3(threadPath.map((pt) => new V(...pt)));
  for (let j = 0; j < 74; j++) {
    const u = j / 74,
      q = seamRail.getPointAt(u),
      v = seamRail.getTangentAt(u);
    box(
      root,
      rubber,
      q.x,
      q.y,
      q.z,
      0.00415,
      0.00072,
      0.00074,
      0,
      0,
      -Math.atan2(v.z, v.x),
      Math.atan2(v.y, v.x),
    );
  }
  box(root, carbon, 0.375, 0.689, -0.54, 0.428, 0.047, 0.052, 0.011);
  box(root, hide, 0.368, 0.71, -0.573, 0.446, 0.037, 0.091, 0.014);

  plane(root, screens[2], 0.365, 0.636, -0.511, 0.269, 0.0448).name = 'Screen_Passenger';
  const mid = joint(root, '', 0, 0.56, -0.477, -0.47);
  panel(
    mid,
    satin,
    0,
    0,
    -0.067,
    [
      [-0.111, 0.12],
      [0.111, 0.12],
      [0.083, -0.111],
      [0.064, -0.127],
      [-0.064, -0.127],
      [-0.083, -0.111],
    ],
    0.06,
    0.006,
  );
  panel(
    mid,
    black,
    0,
    0,
    -0.003,
    [
      [-0.097, 0.102],
      [0.097, 0.102],
      [0.078, -0.103],
      [-0.078, -0.103],
    ],
    0.009,
    0.002,
  );
  plane(mid, screens[1], 0, 0, 0.009, 0.132, 0.168).name = 'Screen_Center';
  const duct = [
    [-0.137, 0.038],
    [-0.094, -0.008],
    [-0.051, -0.038],
    [0, -0.045],
    [0.051, -0.038],
    [0.094, -0.008],
    [0.137, 0.038],
    [0.049, 0.025],
    [0, 0.022],
    [-0.049, 0.025],
  ];
  const wings = [
    [-0.174, 0.046],
    [-0.14, 0.046],
    [-0.087, 0.002],
    [0, -0.04],
    [0.087, 0.002],
    [0.14, 0.046],
    [0.174, 0.046],
    [0.117, -0.035],
    [0.09, -0.15],
    [-0.09, -0.15],
    [-0.117, -0.035],
  ];
  panel(root, satin, 0, 0.688, -0.591, wings, 0.052, 0.006, -0.195);
  tube(
    root,
    hide,
    [
      [-0.187, 0.732, -0.598],
      [-0.134, 0.735, -0.595],
      [0, 0.73, -0.59],
      [0.134, 0.735, -0.595],
      [0.187, 0.732, -0.598],
    ],
    0.004,
  );
  for (const i of [-1, 1]) {
    const cheek = [
      [0.164, 0.031],
      [0.125, -0.04],
      [0.082, -0.25],
      [0.07, -0.261],
      [0.079, -0.087],
      [0.105, -0.017],
    ];
    panel(
      root,
      satin,
      0,
      0.691,
      -0.545,
      cheek.map(([x, y]) => [i * x, y]),
      0.039,
      0.004,
      -0.47,
    );
  }
  for (const [m, k, z] of [
    [satin, 1, -0.574],
    [black, 0.89, -0.552],
  ])
    panel(
      root,
      m,
      0,
      0.69,
      z,
      duct.map(([x, y]) => [k * x, k * y]),
      0.021,
      0.004,
      -0.36,
    );
  panel(
    root,
    black,
    0,
    0.688,
    -0.523,
    [
      [-0.11, 0.022],
      [-0.026, -0.022],
      [0.026, -0.022],
      [0.11, 0.022],
    ],
    0.003,
    0.001,
  );
  for (let i = -5; i <= 5; i++)
    box(
      root,
      satin,
      i * 0.016,
      0.686 + Math.abs(i) * 0.0034,
      -0.516,
      0.002,
      0.039 - Math.abs(i) * 0.006,
      0.007,
      0,
      -0.18,
    );
  for (const u of [-1, 1])
    tube(
      root,
      satin,
      [
        [0.089 * u, 0.7, -0.514],
        [0.047 * u, 0.69, -0.512],
        [0, 0.688, -0.511],
      ],
      0.0022,
      false,
      8,
      5,
    );
  tube(
    root,
    satin,
    [
      [-0.118, 0.72, -0.533],
      [-0.068, 0.704, -0.503],
      [0, 0.695, -0.495],
      [0.068, 0.704, -0.503],
      [0.118, 0.72, -0.533],
    ],
    0.009,
  );
  tube(
    root,
    alloy,
    [
      [-0.118, 0.727, -0.534],
      [-0.06, 0.715, -0.506],
      [0, 0.704, -0.493],
      [0.06, 0.715, -0.506],
      [0.118, 0.727, -0.534],
    ],
    0.0016,
  );
  // Steering column and stationary carbon paddles. The D-rim rotates locally.
  const axle = joint(root, '', -seatX, 0.617, -0.32, -0.25);
  disk(axle, black, 0, 0, -0.12, 0.055, 0.18);
  const paddles = [];
  for (const i of [-1, 1]) {
    const paddle = joint(axle, 'Paddle_' + (i < 0 ? 'L' : 'R'), i * 0.135, 0.001, -0.057);
    panel(
      paddle,
      carbon,
      0,
      0,
      0,
      [
        [-0.041 * i, -0.079],
        [-0.022 * i, -0.069],
        [0.012 * i, 0.002],
        [0.011 * i, 0.081],
        [-0.001 * i, 0.124],
        [-0.016 * i, 0.12],
        [-0.011 * i, 0.023],
        [-0.05 * i, -0.047],
      ],
      0.003,
      0.002,
    );
    text(paddle, i < 0 ? '−' : '+', -0.003 * i, 0.089, 0.006, 0.03, 0.014);
    paddles.push(paddle);
  }
  const wheel = joint(axle, 'SteeringWheel', 0, 0, 0);
  // Thumb rests are section changes, not intersecting cylinders. Slice
  // the continuous grip by arc length to mix carbon and suede at the joins.
  const dials = [];
  const rim = [];
  for (let i = 0; i < 72; i++) {
    const t = (2 * PI * i) / 72;
    rim.push([sin(t) * 0.171, Math.max(-0.142, cos(t) * 0.171), 0.003 * Math.cos(2 * t)]);
  }
  const path = new THREE.CatmullRomCurve3(
    rim.map((pt) => new V(...pt)),
    true,
  );
  const seam = [],
    arcSamples = 156,
    slices = 15,
    skin = [],
    twill = [],
    uvs = [],
    xyz = [];
  for (let k = 0; k <= arcSamples; k++) {
    const f = k / arcSamples,
      t = Math.min(f, 1 - f);
    const p = path.getPointAt(f),
      axis = path.getTangentAt(f),
      radial = new V(-axis.y, axis.x, 0).normalize();
    const grip =
      0.018 +
      0.004 * Math.exp(-((t - 0.173) ** 2) / 0.001) +
      0.003 * Math.exp(-((t - 0.276) ** 2) / 0.0009);
    const groove =
      k === 18 || k === arcSamples - 18 || k === 59 || k === arcSamples - 59 ? 0.0017 : 0;
    const ring = (theta) =>
      p
        .clone()
        .addScaledVector(radial, (grip - groove) * cos(theta))
        .add(new V(0, 0, (0.019 - groove) * sin(theta)));
    seam.push(ring(2.45).toArray());
    for (let q = 0; q <= slices; q++) {
      const theta = (q * PI * 2) / slices;
      xyz.push(...ring(theta).toArray());
      uvs.push(f * 2, q / slices);
      const a = k * (slices + 1) + q,
        b = a + slices + 1,
        idx = k < 18 || k >= arcSamples - 18 || (k >= 59 && k < arcSamples - 59) ? twill : skin;
      if (k < arcSamples && q < slices) idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
  ringGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  ringGeo.setIndex([...skin, ...twill]);
  ringGeo.computeVertexNormals();
  const carbonGeo = ringGeo.clone();
  carbonGeo.setIndex(twill);
  ringGeo.setIndex(skin);
  wheel.add(new THREE.Mesh(ringGeo, hide), new THREE.Mesh(carbonGeo, carbon));
  tube(wheel, stitch, seam.slice(0, -1), 0.00077, true, 134, 5);
  disk(wheel, red, 0, 0.171, 0.003, 0.01955, 0.007).rotation.set(0, 0, PI / 2);
  for (const u of [-1, 1]) {
    // A pair of seams in the carbon, thumb bolsters and sculpted switch surrounds.
    for (const p of [0.114, 0.38]) {
      const t = u === 1 ? p : 1 - p,
        v = path.getPointAt(t),
        axis = path.getTangentAt(t);
      const seamPoints = Array.from({ length: 14 }, (_, j) => {
        const a = (2 * PI * j) / 14;
        return [
          v.x - axis.y * 0.0186 * cos(a),
          v.y + axis.x * 0.0186 * cos(a),
          v.z + 0.019 * sin(a),
        ];
      });
      tube(wheel, rubber, seamPoints, 0.00115, true, 18, 6);
    }
    tube(
      wheel,
      hide,
      [
        [u * 0.157, 0.075, 0.001],
        [u * 0.151, 0.066, 0.005],
        [u * 0.145, 0.041, 0.008],
        [u * 0.158, 0.016, 0.011],
      ],
      0.0112,
      false,
      14,
      9,
    );
    const s = [
      [0.039, 0.041],
      [0.094, 0.051],
      [0.123, 0.044],
      [0.154, 0.016],
      [0.155, -0.023],
      [0.122, -0.026],
      [0.079, -0.036],
      [0.057, -0.054],
    ].map(([x, y]) => [x * u, y]);
    panel(wheel, carbon, 0, 0, -0.015, s, 0.03, 0.003);
    tube(
      wheel,
      satin,
      [
        [u * 0.064, 0.037, 0.017],
        [u * 0.091, 0.047, 0.02],
        [u * 0.124, 0.04, 0.017],
        [u * 0.151, 0.013, 0.014],
      ],
      0.0017,
      false,
      13,
      6,
    );
    panel(
      wheel,
      satin,
      0,
      0,
      0.016,
      [
        [0.071, 0.028],
        [0.114, 0.032],
        [0.136, 0.017],
        [0.149, -0.012],
        [0.092, -0.008],
      ].map(([x, y]) => [x * u, y]),
      0.004,
      0.001,
    );
    for (let k = 0; k < 2; k++) {
      const pad = k
        ? [
            [0.087, 0.026],
            [0.114, 0.026],
            [0.132, 0.014],
            [0.089, 0.014],
          ]
        : [
            [0.088, 0.01],
            [0.134, 0.01],
            [0.144, -0.009],
            [0.091, -0.006],
          ];
      panel(
        wheel,
        rubber,
        0,
        0,
        0.02,
        pad.map(([x, y]) => [x * u, y]),
        0.005,
        0.001,
      );
      text(
        wheel,
        k ? (u < 0 ? 'SET' : 'VIEW') : u < 0 ? '◀       ▶' : '+         −',
        (k ? 0.108 : 0.115) * u,
        k ? 0.019 : 0.002,
        0.0268,
        0.039,
        0.012,
      );
      if (!k) {
        const key = [
          [-0.009, 0.007],
          [0.009, 0.007],
          [0.013, 0],
          [0.009, -0.007],
          [-0.009, -0.007],
          [-0.013, 0],
        ];
        panel(wheel, black, 0.115 * u, 0.002, 0.026, key, 0.001, 0.0005);
        text(wheel, u < 0 ? 'OFF' : 'OK', 0.115 * u, 0.002, 0.028, 0.022, 0.0088);
      }
      box(wheel, black, (k ? 0.13 : 0.11) * u, -0.016, 0.013, 0.02, 0.01, 0.016, 0.003);
      box(wheel, alloy, (k ? 0.13 : 0.11) * u, -0.018, 0.019, 0.011, 0.003, 0.006, 0.001);
    }
    for (const b of [-1, 1]) {
      const x = u * (b < 0 ? 0.081 : 0.089),
        y = b * 0.033;
      const col = u < 0 && b > 0 ? red : satin;
      disk(wheel, black, x, y, 0.018, 0.017, 0.014);
      disk(wheel, col, x, y, 0.027, 0.015, 0.011);
      disk(wheel, rubber, x, y, 0.033, 0.011, 0.005);
      for (let j = 0; j < 12; j++) {
        const r = (j * PI) / 6;
        box(
          wheel,
          j === 0 ? alloy : black,
          x + 0.0135 * sin(r),
          y + 0.0135 * cos(r),
          0.0327,
          0.0016,
          0.0027,
          0.001,
          0,
          0,
          0,
          -r,
        );
      }
      text(wheel, b < 0 ? (u < 0 ? 'S' : 'A') : u < 0 ? 'LC' : 'EV', x, y, 0.036, 0.024, 0.012);
      box(wheel, col, x, y + 0.016 * b, 0.023, 0.008, 0.009, 0.012, 0.001);
      dials.push({ x, y });
      tube(
        wheel,
        alloy,
        Array.from({ length: 20 }, (_, j) => [
          x + 0.0114 * sin(j * PI * 0.1),
          y + 0.0114 * cos(j * PI * 0.1),
          0.034,
        ]),
        0.0006,
        true,
        22,
        5,
      );
    }
    tube(
      wheel,
      alloy,
      [
        [u * 0.054, -0.034, -0.009],
        [u * 0.056, -0.084, -0.01],
        [u * 0.042, -0.13, 0.006],
        [u * 0.023, -0.143, 0.007],
      ],
      0.005,
    );
    tube(
      wheel,
      carbon,
      [
        [u * 0.049, -0.044, 0.002],
        [u * 0.054, -0.09, 0],
        [u * 0.04, -0.13, 0.006],
      ],
      0.006,
    );
  }
  // Four small index stripes share one dynamic buffer. The central caps
  // stay upright while the rotary selectors change detents.
  const indexGeo = new THREE.BufferGeometry();
  const markers = new THREE.BufferAttribute(new Float32Array(4 * 4 * 3), 3).setUsage(
    THREE.DynamicDrawUsage,
  );
  indexGeo.setAttribute('position', markers);
  indexGeo.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      Array.from({ length: 48 }, (_, i) => +(i % 3 === 2)),
      3,
    ),
  );
  indexGeo.setIndex(dials.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + 4 * i)));
  const selectorTicks = new THREE.Mesh(
    indexGeo,
    new THREE.MeshBasicMaterial({ color: 0xffe5b5, toneMapped: false, side: THREE.DoubleSide }),
  );
  selectorTicks.name = 'DialIndex';
  selectorTicks.frustumCulled = false;
  wheel.add(selectorTicks);
  const turnDial = (i, t) => {
    const d = dials[i];
    if (d.angle === t) return false;
    d.angle = t;
    for (let j = 0; j < 4; j++) {
      const a = j === 0 || j === 3 ? -0.0015 : 0.0015,
        b = j < 2 ? 0.0114 : 0.0159;
      markers.setXYZ(
        i * 4 + j,
        d.x + cos(t) * a + sin(t) * b,
        d.y + cos(t) * b - sin(t) * a,
        0.035,
      );
    }
    return true;
  };
  const hub = [
    [-0.058, 0.03],
    [-0.044, 0.048],
    [0.044, 0.048],
    [0.058, 0.03],
    [0.056, -0.004],
    [0.039, -0.055],
    [0.023, -0.061],
    [-0.023, -0.061],
    [-0.039, -0.055],
    [-0.056, -0.004],
  ];
  panel(wheel, satin, 0, 0, -0.021, hub, 0.042, 0.007);
  panel(
    wheel,
    hide,
    0,
    0,
    0.014,
    hub.map(([x, y]) => [x * 0.95, y * 0.95]),
    0.019,
    0.006,
  );
  tube(
    wheel,
    black,
    hub.map(([x, y]) => [x * 0.87, y * 0.9, 0.0395]),
    0.0009,
    true,
    38,
    5,
  );
  for (const u of [-1, 1]) {
    const bridge = [
      [0.032, 0.039],
      [0.06, 0.014],
      [0.061, -0.007],
      [0.035, -0.056],
      [0.049, -0.018],
      [0.05, 0.01],
    ].map(([x, y]) => [x * u, y]);
    panel(wheel, carbon, 0, 0, 0.034, bridge, 0.004, 0.001);
    tube(
      wheel,
      satin,
      [
        [u * 0.04, 0.035, 0.038],
        [u * 0.055, 0.012, 0.04],
        [u * 0.053, -0.012, 0.04],
        [u * 0.035, -0.05, 0.039],
      ],
      0.0018,
      false,
      12,
      6,
    );
  }
  tube(
    wheel,
    satin,
    hub.map(([x, y]) => [x * 0.39, y * 0.37, 0.04]),
    0.0015,
    true,
    40,
    6,
  );
  plane(wheel, crest, 0, 0.002, 0.041, 0.037, 0.041).name = 'Badge_Wheel';
  for (const [i, col] of [0x158947, 0xf5f5f2, 0xd71f1a].entries())
    box(wheel, pbr(col), 0.012 * (i - 1), -0.144, 0.022, 0.012, 0.005, 0.001);
  // Tunnel, articulated starter cover and drive selector.
  box(root, black, 0, 0.297, -0.016, 0.232, 0.203, 0.88, 0.023);
  box(root, carbon, 0, 0.389, -0.022, 0.233, 0.026, 0.81, 0.01);
  for (const i of [-1, 1]) {
    const rail = [
      [0.079, -0.411],
      [0.114, -0.287],
      [0.126, -0.172],
      [0.104, -0.103],
      [0.079, 0.01],
      [0.059, 0.052],
      [0.033, 0.052],
      [0.078, -0.035],
      [0.103, -0.155],
      [0.091, -0.291],
    ];
    panel(
      root,
      lava,
      0,
      0.443,
      0,
      rail.map(([x, z]) => [(x + 0.008) * i, z]),
      0.163,
      0.009,
      PI / 2,
    );
    const lip = [...rail.slice(6), [0.07, -0.407]].map(([x, z]) => [(x + 0.005) * i, z]);
    const lining = lip.concat(
      lip
        .slice()
        .reverse()
        .map(([x, z]) => [x - 0.008 * i, z]),
    );
    panel(root, rubber, 0, 0.441, 0, lining, 0.067, 0.003, PI / 2);
    const curve = new THREE.CatmullRomCurve3(
      [
        [0.093, -0.336],
        [0.107, -0.257],
        [0.116, -0.166],
        [0.099, -0.117],
        [0.08, -0.018],
        [0.054, 0.046],
      ].map(([x, z]) => new V((x + 0.008) * i, 0.452, z)),
    );
    for (let j = 0; j < 60; j++) {
      const u = j / 60,
        q = curve.getPointAt(u),
        v = curve.getTangentAt(u);
      box(root, rubber, q.x, q.y, q.z, 0.00079, 0.00069, 0.0041, 0, 0, Math.atan2(v.x, v.z));
    }
  }
  box(root, lava, 0, 0.414, 0.043, 0.108, 0.063, 0.037, 0.01);
  box(root, hide, 0, 0.407, 0.22, 0.151, 0.053, 0.319, 0.022);
  const plinth = [
    [-0.031, -0.224],
    [0.031, -0.224],
    [0.051, -0.202],
    [0.044, -0.105],
    [0.065, -0.027],
    [0.037, 0.036],
    [-0.037, 0.036],
    [-0.065, -0.027],
    [-0.044, -0.105],
    [-0.051, -0.202],
  ];
  const bevel = (scale) => plinth.map(([x, z]) => [x * scale, (z + 0.09) * scale - 0.09]);
  panel(root, rubber, 0, 0.422, 0, bevel(1.065), 0.026, 0.004, PI / 2);
  panel(root, carbon, 0, 0.423, 0, bevel(0.92), 0.024, 0.002, PI / 2);
  panel(root, black, 0, 0.421, 0, plinth, 0.009, 0.001, PI / 2);
  bezel(root, rubber, 0, 0.44, 0, plinth, bevel(0.856), 0.017, 0.0027);
  bezel(root, satin, 0, 0.442, 0, bevel(0.963), bevel(0.895), 0.002, 0.0018);
  const start = joint(root, 'StartButton', 0, 0.426, -0.16, -0.976);
  panel(
    start,
    black,
    0,
    0,
    -0.027,
    [
      [-0.026, 0.024],
      [0.017, 0.024],
      [0.026, 0.012],
      [0.017, -0.025],
      [-0.021, -0.025],
      [-0.026, -0.01],
    ],
    0.027,
    0.002,
  );
  panel(
    start,
    satin,
    0,
    0,
    -0.01,
    [
      [-0.022, 0.021],
      [0.016, 0.021],
      [0.022, 0.01],
      [0.015, -0.023],
      [-0.017, -0.023],
      [-0.022, -0.012],
    ],
    0.016,
    0.0016,
  );
  for (const [j, txt] of ['START', 'ENGINE', 'STOP'].entries())
    text(
      start,
      txt,
      0,
      0.0082 - j * 0.0077,
      0.008,
      [0.021, 0.02, 0.019][j],
      j === 1 ? 0.007 : 0.009,
      '#d8d8d8',
    );
  const cover = joint(root, 'IgnitionCover', 0, 0.447, -0.193);
  // A recessed, through-cut starter guard, modelled at the hinge rather than as a decal.
  const guard = [
    [-0.01, -0.002],
    [0.01, -0.002],
    [0.01, 0.011],
    [0.023, 0.019],
    [0.024, 0.025],
    [0.016, 0.067],
    [0.011, 0.072],
    [-0.011, 0.072],
    [-0.016, 0.067],
    [-0.024, 0.025],
    [-0.023, 0.019],
    [-0.01, 0.011],
  ];
  const window = [
    [-0.012, 0.026],
    [0.012, 0.026],
    [0.017, 0.033],
    [0.009, 0.06],
    [-0.009, 0.06],
    [-0.017, 0.033],
  ];
  bezel(cover, red, 0, 0.005, 0, guard, window, 0.007, 0.0027);
  box(cover, red, 0, 0.006, 0.066, 0.028, 0.01, 0.011, 0.0045);
  tube(
    cover,
    red,
    [
      [-0.016, 0.008, 0.019],
      [0, 0.012, 0.023],
      [0.016, 0.008, 0.019],
    ],
    0.0031,
    false,
    8,
    9,
  );
  tube(
    cover,
    red,
    [
      [-0.014, 0.005, 0.069],
      [0, 0.008, 0.071],
      [0.014, 0.005, 0.069],
    ],
    0.0032,
    false,
    9,
    10,
  );
  tube(
    cover,
    red,
    [
      [0, 0.003, -0.003],
      [0, 0.005, 0.012],
      [0, 0.005, 0.022],
    ],
    0.0098,
    false,
    7,
    14,
  );
  const hingePin = disk(cover, red, 0, 0, 0.003, 0.0088, 0.025);
  hingePin.rotation.set(0, 0, PI / 2);
  const pin = disk(root, satin, 0, 0.447, -0.193, 0.005, 0.051);
  pin.rotation.set(0, 0, PI / 2);
  for (const i of [-1, 1]) {
    box(root, black, 0.02 * i, 0.44, -0.197, 0.013, 0.024, 0.021, 0.005);
    box(root, black, 0.077 * i, 0.423, -0.199, 0.024, 0.036, 0.037, 0.005);
    tube(
      root,
      rubber,
      [
        [0.065 * i, 0.437, -0.215],
        [0.068 * i, 0.457, -0.2],
        [0.081 * i, 0.459, -0.197],
        [0.089 * i, 0.438, -0.194],
      ],
      0.002,
      false,
      15,
      6,
    );
    tube(
      root,
      carbon,
      [
        [0.066 * i, 0.436, -0.195],
        [0.069 * i, 0.453, -0.18],
        [0.083 * i, 0.452, -0.18],
        [0.089 * i, 0.438, -0.179],
      ],
      0.002,
      false,
      15,
      6,
    );
    box(root, i < 0 ? red : satin, 0.077 * i, 0.441, -0.199, 0.015, 0.012, 0.021, 0.004, 0.32);
  }
  const shifter = joint(root, 'ReverseLever', 0, 0.428, -0.071, -0.16);
  const mount = joint(shifter, '', 0, -0.428, 0.092);
  panel(
    mount,
    rubber,
    0,
    0.433,
    -0.092,
    [
      [-0.033, -0.009],
      [-0.018, -0.019],
      [0.018, -0.019],
      [0.033, -0.009],
      [0.026, 0.013],
      [0.017, 0.019],
      [-0.017, 0.019],
      [-0.026, 0.013],
    ],
    0.011,
    0.003,
    PI / 2,
  );
  for (const i of [-1, 1]) {
    box(mount, satin, 0.022 * i, 0.442, -0.092, 0.008, 0.034, 0.021, 0.004, 0.24, 0, 0.15 * i);
    box(mount, rubber, 0.027 * i, 0.44, -0.09, 0.006, 0.022, 0.016, 0.003, 0.24, 0, 0.15 * i);
    disk(mount, alloy, 0.029 * i, 0.449, -0.093, 0.0048, 0.004).rotation.set(0, 0, PI / 2);
    disk(mount, rubber, 0.031 * i, 0.449, -0.093, 0.0028, 0.001).rotation.set(0, 0, PI / 2);
  }
  box(mount, alloy, 0, 0.457, -0.092, 0.056, 0.013, 0.03, 0.005);
  box(mount, rubber, 0, 0.462, -0.092, 0.048, 0.008, 0.028, 0.004);
  text(mount, 'R', 0, 0.4665, -0.092, 0.021, 0.014, white, -PI / 2);
  batch(shifter);
  for (const [j, key] of ['P', 'M'].entries()) {
    box(root, satin, 0, 0.433, -0.044 + 0.037 * j, 0.054, 0.017, 0.035, 0.004);
    box(root, rubber, 0, 0.437, -0.044 + 0.037 * j, 0.047, 0.011, 0.03, 0.004);
    text(root, key, 0, 0.443, -0.044 + 0.037 * j, 0.026, 0.016, white, -PI / 2);
  }
  const pedals = [];
  for (const [i, p] of ['Brake', 'Throttle'].entries()) {
    const pg = joint(root, 'Pedal_' + p, -0.373 + 0.122 * i, 0.35, -0.76);
    box(pg, alloy, 0, -0.052, 0, i ? 0.045 : 0.081, 0.103, 0.016, 0.005);
    for (let j = 0; j < 5; j++)
      box(pg, black, 0, -0.015 - j * 0.018, 0.009, i ? 0.034 : 0.071, 0.009, 0.003);
    batch(pg);
    pedals.push(pg);
  }
  // Power seats. Seatbacks face -Z, cushions angle upward towards their leading edge.
  for (const side of [-1, 1]) {
    const seat = joint(root, 'Seat_' + (side < 0 ? 'L' : 'R'), seatX * side, 0.285, 0.31);
    box(seat, carbon, 0, -0.022, -0.2, 0.429, 0.089, 0.501, 0.041);
    box(seat, inlay, 0, 0.024, -0.2, 0.288, 0.068, 0.443, 0.033, 0.083);
    const back = joint(seat, '', 0, 0, 0.016, 0.201);
    box(back, carbon, 0, 0.273, 0.029, 0.413, 0.54, 0.081, 0.039);
    box(back, rubber, 0, 0.49, -0.013, 0.316, 0.112, 0.128, 0.035);
    box(back, inlay, 0, 0.283, -0.048, 0.31, 0.478, 0.094, 0.041);
    // Rounded trapezoidal head cushion with piping wrapping into the shoulders.
    const head = [
      [-0.066, 0.492],
      [-0.099, 0.57],
      [-0.108, 0.632],
      [-0.108, 0.675],
      [-0.075, 0.699],
      [0.075, 0.699],
      [0.108, 0.675],
      [0.108, 0.632],
      [0.099, 0.57],
      [0.066, 0.492],
    ];
    panel(back, hide, 0, 0, -0.056, head, 0.11, 0.023);
    tube(
      back,
      stitch,
      head.map(([x, y]) => [x * 1.079, y, -0.078]),
      0.00165,
      true,
      66,
      7,
    );
    tube(
      back,
      rubber,
      head.map(([x, y]) => [x * 1.1, y, -0.076]),
      0.002,
      true,
      65,
      6,
    );
    box(back, black, 0, 0.493, -0.071, 0.231, 0.068, 0.057, 0.013);
    tube(
      back,
      hide,
      [
        [-0.131, 0.371, -0.094],
        [-0.121, 0.444, -0.096],
        [-0.094, 0.46, -0.102],
        [0, 0.463, -0.104],
        [0.094, 0.46, -0.102],
        [0.121, 0.444, -0.096],
        [0.131, 0.371, -0.094],
      ],
      0.004,
      false,
      42,
      8,
    );
    // Shield the shoulder opening from glimpses of the rear wheel well.
    box(back, black, 0, 0.49, 0.049, 0.379, 0.149, 0.058, 0.035);
    for (const i of [-1, 1]) {
      tube(
        back,
        rubber,
        [
          [0.073 * i, 0.496, -0.097],
          [0.089 * i, 0.47, -0.098],
          [0.105 * i, 0.456, -0.096],
        ],
        0.004,
        false,
        9,
        7,
      );
      tube(
        back,
        stitch,
        [
          [0.077 * i, 0.498, -0.094],
          [0.092 * i, 0.471, -0.095],
          [0.106 * i, 0.458, -0.091],
        ],
        0.00078,
        false,
        9,
        5,
      );
    }

    plane(back, thread, 0, 0.598, -0.0796, 0.083, 0.085, 0, PI).name =
      'Badge_Seat_' + (side < 0 ? 'L' : 'R');
    for (const i of [-1, 1]) {
      box(
        seat,
        hide,
        0.175 * i,
        0.046,
        -0.202,
        0.098,
        0.129,
        0.475,
        0.044,
        0.085,
        0.05 * i,
        -0.12 * i,
      );
      bolster(back, i, [
        [0.16, 0.008, -0.021, 0.003, 0.006],
        [0.162, 0.047, -0.031, 0.04, 0.069],
        [0.176, 0.132, -0.045, 0.049, 0.083],
        [0.178, 0.257, -0.036, 0.056, 0.092],
        [0.185, 0.391, -0.04, 0.071, 0.098],
        [0.183, 0.482, -0.041, 0.06, 0.082],
        [0.158, 0.522, -0.036, 0.062, 0.07],
        [0.142, 0.563, -0.026, 0.044, 0.056],
        [0.127, 0.632, -0.011, 0.035, 0.047],
        [0.095, 0.683, -0.004, 0.024, 0.046],
        [0.085, 0.703, 0.001, 0.016, 0.026],
        [0.078, 0.712, 0.003, 0.001, 0.001],
      ]);
      box(
        back,
        hide,
        i * 0.188,
        0.292,
        0.036,
        0.086,
        0.48,
        0.088,
        0.041,
        0.037,
        0.08 * i,
        -0.052 * i,
      );
      box(
        back,
        hide,
        i * 0.141,
        0.51,
        0.029,
        0.088,
        0.212,
        0.094,
        0.04,
        -0.068,
        0.22 * i,
        0.43 * i,
      );
      tube(
        seat,
        stitch,
        [
          [i * 0.177, 0.123, -0.374],
          [i * 0.159, 0.113, -0.236],
          [i * 0.163, 0.099, -0.085],
        ],
        0.0015,
      );
    }
    batch(seat);
  }
  const mirror = joint(root, '', -0.018, 1.024, -0.378, -0.072, -0.29);
  tube(
    mirror,
    black,
    [
      [0, 0, -0.016],
      [0, 0.06, -0.026],
      [0, 0.082, 0.003],
      [0, 0.094, 0.077],
    ],
    0.01,
  );
  box(mirror, rubber, 0, 0, 0, 0.222, 0.061, 0.025, 0.011);
  const innerMirror = new THREE.MeshBasicMaterial({
    color: 0x939ca6,
    toneMapped: false,
    fog: false,
  });
  plane(mirror, innerMirror, 0, 0, 0.013, 0.208, 0.05).name = 'Mirror_Interior';
  // Sample the existing rear camera at the outer edges of its field.
  // The approximated wing mirrors cost two small polygons and no camera passes.
  if (typeof document !== 'undefined') {
    const localEye = new V();
    for (const [i, card] of doorCards.entries()) {
      const sign = i ? 1 : -1;
      const shape = [
        [0.908, 0.864, -0.72],
        [0.955, 0.907, -0.72],
        [1.094, 0.9, -0.732],
        [1.133, 0.865, -0.751],
        [1.096, 0.829, -0.741],
        [0.957, 0.829, -0.721],
      ];
      const plate = new THREE.BufferGeometry(),
        verts = [],
        uv = [];
      for (const [x, y, z] of shape) {
        verts.push(
          sign * (x * 0.89 + 0.11 * 0.997) - card.position.x,
          y * 0.89 + 0.11 * 0.842 - card.position.y,
          z * 0.89 - 0.11 * 0.773 + 0.0075 - card.position.z,
        );
        uv.push(0.5 + sign * (0.28 + 1.87 * (x - 1.021)), 0.46 + (y - 0.865) * 6.2);
      }
      plate.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      plate.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      const indices = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5];
      plate.setIndex(i ? indices.reverse() : indices);
      plate.computeVertexNormals();
      const glass = new THREE.Mesh(plate, innerMirror);
      glass.name = i ? 'RearFeed_R' : 'RearFeed_L';
      // Keep exterior views and garage free of a stale rear frame.
      glass.onBeforeRender = (_r, _s, camera) => {
        localEye.setFromMatrixPosition(camera.matrixWorld);
        root.worldToLocal(localEye);
        plate.setDrawRange(0, innerMirror.map && localEye.distanceToSquared(eye) < 0.04 ? 12 : 0);
      };
      card.add(glass);
    }
  }
  if (atlas.tex) atlas.tex.needsUpdate = true;
  batch(start);
  batch(wheel);
  batch(cover);
  batch(root);
  // Bodywork and pillars already cast the sun shadows in the main renderer.
  const illuminate = (shader) => cabinBounce(shader, root.matrixWorld);
  root.traverse((o) => {
    if (o.isMesh && o.material.isMeshStandardMaterial) {
      o.receiveShadow = true;
      o.material.onBeforeCompile = illuminate;
    }
  });
  let last = -Infinity,
    lastKey = '',
    lastGear = '',
    pulse = -1,
    shifting = 0,
    lastTime = 0;
  const painted = ['', '', ''],
    at = [-Infinity, -Infinity, -Infinity],
    dirty = [false, false, false];
  const panelInterval = [1 / 24, 1 / 9, 1 / 12];
  let prevLights = -1;
  function update(s = {}) {
    const time = s.time || 0;
    wheel.rotation.z = -(s.steer || 0) * 11.7;
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1,
        a = clamp((j ? s.doorR : s.doorL) || 0);
      doorCards[j].rotation.set(-a * 1.295, side * a * 0.217, -side * a * 0.087, 'YXZ');
      doorCards[j].position.x = side * (0.824 + 0.145 * Math.sqrt(a));
    }
    shifter.rotation.x = s.gear === 'R' ? 0.28 : -0.16;
    cover.rotation.x = -(s.cover || 0) * 1.16;
    pedals[0].rotation.x = -0.38 + 0.31 * (s.brake || 0);
    pedals[1].rotation.x = -0.38 + 0.31 * (s.throttle || 0);
    if (s.gear !== lastGear) {
      const canPull = Number(s.gear) > 0 && Number(lastGear) > 0;
      shifting = Number(s.gear) < Number(lastGear) ? 0 : 1;
      pulse = canPull ? time : -1;
      lastGear = s.gear;
    }
    const elapsed = Math.max(0, Math.min(0.16, time - lastTime));
    lastTime = time;
    for (let i = 0; i < 2; i++) {
      const pull = i === shifting && time >= pulse ? sin(PI * clamp((time - pulse) * 6.5)) : 0;
      paddles[i].rotation.x = pull * 0.15;
      paddles[i].position.z = -0.057 + 0.005 * pull;
    }
    const dial0 = s.damp ? 0.58 : -0.42,
      dial1 = ((s.modeIndex ?? 1) - 1.5) * 0.54;
    const dial2 = ((s.aero ?? 1) - 1) * 0.63,
      dial3 = s.energy === 'Recharge' ? -0.59 : s.energy === 'Performance' ? 0.59 : 0;
    let moved = false;
    for (let j = 0; j < 4; j++) {
      let target = j === 0 ? dial0 : j === 1 ? dial1 : j === 2 ? dial2 : dial3;
      const value = dials[j].angle;
      if (elapsed && value !== undefined && Math.abs(target - value) > 0.004)
        target = value + (target - value) * (1 - Math.exp(-23 * elapsed));
      if (turnDial(j, target)) moved = true;
    }
    if (moved) markers.needsUpdate = true;
    if (!panels[0].ctx) return;
    const key = [s.ready, s.gear, s.mode, s.energy, s.manual, s.assist, s.lift].join('|');
    const lamps = telltales(s),
      changedLights = lamps !== prevLights;
    prevLights = lamps;
    if (changedLights || time < last || time - last >= panelInterval[0] || key !== lastKey) {
      const all = time < last || key !== lastKey;
      const speed = Math.round(s.speed || 0),
        throttle = Math.round(s.throttle * 100 || 0),
        soc = Math.round(s.soc * 100);
      let changed = false;
      for (let i = 0; i < 3; i++) {
        dirty[i] = false;
        if (!all && !(i === 0 && changedLights) && time - at[i] < panelInterval[i]) continue;
        const state =
          i === 0
            ? [
                speed,
                Math.round(s.rpm || 0),
                soc,
                throttle,
                s.absActive,
                s.tcsActive,
                s.escActive,
                s.launch,
                s.hold,
                lamps,
                (s.drift || 0) > 0.1,
              ]
            : i === 1
              ? [throttle, Math.round(s.brake * 100), Math.round(s.power || 0), soc]
              : [speed, ...(s.wheels || []).map((w) => Math.round(Math.abs(w.slip) * 100))];
        const signature = state.join('|');
        if (all || painted[i] !== signature) {
          changed = dirty[i] = true;
          painted[i] = signature;
          at[i] = time;
        }
      }
      if (changed) renderPanels(panels, s, dirty);
      last = time;
      lastKey = key;
    }
  }
  update({ ready: false });
  return { root, update, eye, innerMirror };
}
