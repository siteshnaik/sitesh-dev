import * as THREE from 'three';
import { NOISE_GLSL } from './light';
import { plaster, room, stone, tarmac, wood } from './surfaces';

/** Shared switches the shaders read. `wet` goes from 0 (dry) to 1 (monsoon), `lamp` from 0 (day) to 1 (night) */
export const world = {
  wet: { value: 0 },
  lamp: { value: 0 },
  t: { value: 0 },
  mirror: { value: null as THREE.Texture | null },
  mirrorMatrix: { value: new THREE.Matrix4() },
  hasMirror: { value: 0 },
  touch: { value: new THREE.Vector4(0, -9, 0, 0) },
  splash: { value: new THREE.Vector4(0, 0, 9, 0) },
};
/** The shops you can look into, as [far end, near end] along the street. Sky light does not reach their back walls, so this dims it with depth, and again in the corners */
const ROOMS = [
    [-33, -26.6],
    [-43.2, -36.7],
    [-61.2, -53.1],
    [-69.85, -63.55],
    [-77.3, -72.2],
  ],
  f = (n: number) => n.toFixed(2);
const INDOORS = `float deep = -4.62 - vWp.x; if (deep > 0. && vWp.y < 3.7) { vec2 room = vec2(1.); ${ROOMS.map(([a, b]) => `if (vWp.z > ${f(a)} && vWp.z < ${f(b)}) room = vec2(${f(a)}, ${f(b)});`).join(' ')} if (room.x < 0.) { float corner = min(min(vWp.z - room.x - .02, room.y - .02 - vWp.z), min(vWp.x + 10.2, vWp.y - .1)); float shade = mix(1., .16, smoothstep(0., 3.4, deep)) * mix(.5, 1., smoothstep(0., .5, corner)); reflectedLight.indirectDiffuse *= shade; reflectedLight.indirectSpecular *= mix(vec3(1.), vec3(.8, .68, .54), smoothstep(0., 1.4, deep)); } }`;
const WORLD_POS = {
  vertex: [
    '#include <begin_vertex>',
    '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.)).xyz;',
  ] as const,
};
type Shader = Parameters<THREE.Material['onBeforeCompile']>[0];
const patch = (m: THREE.MeshStandardMaterial, key: string, edit: (s: Shader) => void) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, world);
    s.vertexShader = `varying vec3 vWp;\n${s.vertexShader.replace(...WORLD_POS.vertex)}`;
    edit(s);
    s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${INDOORS}`);
    s.fragmentShader = `varying vec3 vWp; uniform float wet, lamp, t; uniform vec4 touch, splash;\n${s.fragmentShader}`;
  };
  m.customProgramCacheKey = () => key;
  return m;
};

export async function materials(pause: () => Promise<unknown>) {
  const plain = (o: THREE.MeshStandardMaterialParameters) =>
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, ...o }),
    std = (o: THREE.MeshStandardMaterialParameters) => patch(plain(o), 'std', () => {});
  const lime = plaster();
  await pause();
  const road = tarmac();
  await pause();
  const cut = stone();
  await pause();
  const grain = wood();
  await pause();
  for (const t of [lime.normalMap, cut.normalMap]) t.needsUpdate = true;

  // Walls: splashback grime near the ground, and a soft shadow up under the eaves, stored per building in `cap`
  const wall = patch(plain({ ...lime, roughness: 0.92, normalScale: new THREE.Vector2(0.26, 0.26) }), 'wall', (s) => {
    s.vertexShader = `attribute float cap; varying float vCap;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCap = cap;')}`;
    s.fragmentShader = `varying float vCap;\n${s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float up = vWp.y - .14; float ground = 1. - smoothstep(0., 1.1, up); vec3 grime = mix(vec3(1.), vec3(.66, .62, .55), ground * ground * (.55 + .45 * diffuseColor.r));
      float eave = vCap > .1 ? smoothstep(vCap - 1.1, vCap - .1, up) : 0.; diffuseColor.rgb *= grime * mix(1., .7, eave * eave) * mix(1., .8, wet * .7);`,
    )}`;
  });
  const damp = (o: THREE.MeshStandardMaterialParameters, key: string) =>
    patch(plain(o), key, (s) => {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n float topside = smoothstep(.4, .9, abs(vNormal.y)); roughnessFactor = mix(roughnessFactor, .28, wet * .8); diffuseColor.rgb *= mix(1., .62, wet);',
        )
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n float foot = 1. - smoothstep(0., .9, vWp.x + 4.6); if (vWp.x > -4.7 && vWp.z < -8.) diffuseColor.rgb *= 1. - foot * foot * .42; if (vWp.x < -4.6) diffuseColor.rgb *= 1. - .4 * exp(-abs(vWp.z + 8.) * 2.4);',
        );
    });

  // Glass: reflects the sky by day, shows a lit room by night
  const inside = room();
  const glass = patch(
    plain({
      color: '#8fa3b0',
      metalness: 0.7,
      roughness: 0.08,
      envMapIntensity: 1.15,
      emissive: '#ffc47a',
      emissiveMap: inside,
    }),
    'glass',
    (s) => {
      s.fragmentShader = s.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n vec3 reach = vWp - touch.xyz; float met = touch.w * smoothstep(2.4, .3, length(reach)); totalEmissiveRadiance *= vColor.rgb * (.2 + lamp * 1.5) + met * (1.1 - lamp * .3);',
        );
    },
  );

  // The road: puddles appear in the low spots, drops ring in them, and they mirror the street
  const tar = patch(
    new THREE.MeshStandardMaterial({
      ...road,
      roughness: 0.93,
      normalScale: new THREE.Vector2(0.8, 0.8),
      color: '#a3a7a9',
    }),
    'road',
    (s) => {
      s.uniforms.mirror = world.mirror;
      s.uniforms.mirrorMatrix = world.mirrorMatrix;
      s.uniforms.hasMirror = world.hasMirror;
      s.vertexShader = `uniform mat4 mirrorMatrix; varying vec4 vMirror;\n${s.vertexShader.replace('vWp = (modelMatrix * vec4(position, 1.)).xyz;', 'vWp = (modelMatrix * vec4(position, 1.)).xyz; vMirror = mirrorMatrix * vec4(vWp, 1.);')}`;
      s.fragmentShader = `uniform sampler2D mirror; uniform float hasMirror; varying vec4 vMirror; float pool; vec2 ring;\n${NOISE_GLSL}
      vec2 rings(vec2 p){ vec2 o = vec2(0.); for(int k=0;k<2;k++){ vec2 q = p*(2.2+float(k)*1.1) + float(k)*7.3, id = floor(q); float h = hash(id + float(k)*3.1), a = fract(t*(.9+h*.5)+h*7.); vec2 c = fract(q)-.5-(vec2(hash(id+1.7),hash(id+4.3))-.5)*.5; float d = length(c), w = sin((d-a*.45)*48.)*smoothstep(.09,0.,abs(d-a*.45))*(1.-a); o += normalize(c+1e-4)*w; } return o; }
      ${s.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n float low = fbm(vWp.xz*vec2(.55,.3)); pool = wet * smoothstep(.47, .56, low + smoothstep(1.6, 2.9, abs(vWp.x))*.09); ring = rings(vWp.xz) * wet; { vec2 q = vWp.xz - splash.xy; float d = length(q), a = splash.z; ring += normalize(q + 1e-4) * sin((d - a * 1.5) * 26.) * smoothstep(.42, 0., abs(d - a * 1.5)) * exp(-a * 1.7) * 2.4 * wet; } float wear = 1. - .16*exp(-pow(abs(abs(vWp.x)-1.35)*2.2, 2.)); diffuseColor.rgb *= wear * mix(1., .5, wet) * mix(1., .72, pool);',
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .34, wet); roughnessFactor = mix(roughnessFactor, .05, pool);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n normal = normalize(mix(normal, normalize((viewMatrix * vec4(ring.x*.16, 1., ring.y*.16, 0.)).xyz), pool));',
        )
        .replace(
          '#include <opaque_fragment>',
          `if (hasMirror > .5 && wet > .01) { vec3 nw = inverseTransformDirection(normal, viewMatrix), eye = normalize(cameraPosition - vWp); vec2 shift = nw.xz * mix(.11, .05, pool); vec3 seen = texture2D(mirror, clamp(vMirror.xy / vMirror.w + shift * vec2(1., 1.4), .002, .998)).rgb; float f = .04 + .96 * pow(1. - max(eye.y, 0.), 4.); outgoingLight = mix(outgoingLight, seen, wet * mix(.32, .92, pool) * clamp(f * 1.35 + .1, 0., 1.)); }
          #include <opaque_fragment>`,
        )}`;
    },
  );

  const mats: Record<string, THREE.Material> = {
    plaster: wall,
    stone: damp({ ...cut, roughness: 0.88 }, 'stone'),
    wood: std({ ...grain, roughness: 0.62, normalScale: new THREE.Vector2(0.4, 0.4) }),
    clay: std({ roughness: 0.86 }),
    cloth: patch(plain({ roughness: 0.95, side: THREE.DoubleSide }), 'cloth', (s) => {
      s.vertexShader = `uniform vec4 touch; uniform float t;\n${s.vertexShader.replace('#include <project_vertex>', 'vec3 off = vWp - touch.xyz; float stir = touch.w * exp(-dot(off, off) * .9); transformed.x += stir * (.05 + .035 * sin(t * 7. + vWp.z * 9.)); transformed.z += stir * .03 * sin(t * 5. + vWp.y * 6.);\n#include <project_vertex>')}`;
    }),
    leaf: std({ roughness: 0.72, side: THREE.DoubleSide }),
    hull: std({ roughness: 0.6, side: THREE.DoubleSide }),
    sand: damp({ roughness: 1 }, 'sand'),
    flat: std({ roughness: 0.9 }),
    iron: std({ roughness: 0.5, metalness: 0.55 }),
    metal: std({ roughness: 0.3, metalness: 0.92, envMapIntensity: 1.25 }),
    enamel: std({ roughness: 0.32, envMapIntensity: 1.1 }),
    rubber: std({ roughness: 0.82 }),
    clear: std({
      roughness: 0.05,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide,
      depthWrite: false,
      envMapIntensity: 2,
    }),
    paint: std({ roughness: 0.17, metalness: 0.3, envMapIntensity: 1.5 }),
    dark: std({ roughness: 0.06, metalness: 0.6, envMapIntensity: 1.4 }),
    belt: new THREE.MeshStandardMaterial({ color: '#262b2f', roughness: 0.7 }),
    bulb: new THREE.MeshStandardMaterial({
      color: '#fff6e4',
      emissive: '#ffd08a',
      emissiveIntensity: 0,
      roughness: 0.3,
    }),
    glass,
  };
  return { mats, tar };
}
