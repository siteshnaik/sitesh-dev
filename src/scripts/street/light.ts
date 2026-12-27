import * as THREE from 'three';

/** The day in Goa as a list of moments. Everything between two moments is blended */
interface Moment {
  h: number;
  sun: string;
  power: number;
  zenith: string;
  horizon: string;
  glow: string;
  sky: number;
  lamp: number;
  stars: number;
  sea: string;
  exposure: number;
  cloud: string;
}
const DAY: Moment[] = [
  {
    h: 0,
    sun: '#8fa9e6',
    power: 0.55,
    zenith: '#050d24',
    horizon: '#1b3158',
    glow: '#26406e',
    sky: 0.8,
    lamp: 1,
    stars: 1,
    sea: '#06162a',
    exposure: 1.2,
    cloud: '#22365c',
  },
  {
    h: 5.2,
    sun: '#8fa9e6',
    power: 0.5,
    zenith: '#0a1735',
    horizon: '#33486f',
    glow: '#5a5f86',
    sky: 0.85,
    lamp: 1,
    stars: 0.8,
    sea: '#0a1f38',
    exposure: 1.2,
    cloud: '#33456b',
  },
  {
    h: 6.5,
    sun: '#ffbd92',
    power: 3.6,
    zenith: '#5b7fb8',
    horizon: '#f0c4a8',
    glow: '#ffb98a',
    sky: 0.85,
    lamp: 0.55,
    stars: 0,
    sea: '#34566c',
    exposure: 1.05,
    cloud: '#f3cdbd',
  },
  {
    h: 8,
    sun: '#ffcf90',
    power: 7,
    zenith: '#2468bd',
    horizon: '#c3dfee',
    glow: '#ffe6c4',
    sky: 0.66,
    lamp: 0,
    stars: 0,
    sea: '#1f6480',
    exposure: 1,
    cloud: '#ffffff',
  },
  {
    h: 12,
    sun: '#ffe2b4',
    power: 7.4,
    zenith: '#1a5cb8',
    horizon: '#b4d8ec',
    glow: '#ffffff',
    sky: 0.68,
    lamp: 0,
    stars: 0,
    sea: '#12688a',
    exposure: 0.94,
    cloud: '#ffffff',
  },
  {
    h: 15.5,
    sun: '#ffd8a0',
    power: 7.2,
    zenith: '#2062b8',
    horizon: '#c0dbe8',
    glow: '#fff0d4',
    sky: 0.67,
    lamp: 0,
    stars: 0,
    sea: '#14657f',
    exposure: 0.97,
    cloud: '#ffffff',
  },
  {
    h: 17.6,
    sun: '#ffc48a',
    power: 5.4,
    zenith: '#3263ac',
    horizon: '#ecd0b4',
    glow: '#ffcf96',
    sky: 0.85,
    lamp: 0.12,
    stars: 0,
    sea: '#2b5a70',
    exposure: 1.02,
    cloud: '#ffe2c2',
  },
  {
    h: 18.4,
    sun: '#ffc6a0',
    power: 3.8,
    zenith: '#2c4a96',
    horizon: '#e6b0a8',
    glow: '#ffbd86',
    sky: 0.85,
    lamp: 0.6,
    stars: 0.02,
    sea: '#3a4a66',
    exposure: 1.1,
    cloud: '#eeb0a6',
  },
  {
    h: 19.1,
    sun: '#8f8fd0',
    power: 0.7,
    zenith: '#132350',
    horizon: '#6d5a86',
    glow: '#b0707a',
    sky: 0.9,
    lamp: 1,
    stars: 0.35,
    sea: '#131f3e',
    exposure: 1.2,
    cloud: '#5d517e',
  },
  {
    h: 20.2,
    sun: '#8fa9e6',
    power: 0.55,
    zenith: '#060f28',
    horizon: '#1f3560',
    glow: '#2b4472',
    sky: 0.8,
    lamp: 1,
    stars: 1,
    sea: '#071830',
    exposure: 1.2,
    cloud: '#263a62',
  },
  {
    h: 24,
    sun: '#8fa9e6',
    power: 0.55,
    zenith: '#050d24',
    horizon: '#1b3158',
    glow: '#26406e',
    sky: 0.8,
    lamp: 1,
    stars: 1,
    sea: '#06162a',
    exposure: 1.2,
    cloud: '#22365c',
  },
];
const colours = ['sun', 'zenith', 'horizon', 'glow', 'sea', 'cloud'] as const,
  numbers = ['power', 'sky', 'lamp', 'stars', 'exposure'] as const;
export type Light = Record<(typeof colours)[number], THREE.Color> &
  Record<(typeof numbers)[number], number> & { dir: THREE.Vector3; disc: THREE.Vector3 };
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function lightAt(h: number, rain: number): Light {
  const i = Math.max(
      1,
      DAY.findIndex((m) => m.h >= h),
    ),
    a = DAY[i - 1],
    b = DAY[i],
    k = (h - a.h) / (b.h - a.h || 1),
    out = {} as Light;
  for (const c of colours) out[c] = new THREE.Color(a[c]).lerp(new THREE.Color(b[c]), k);
  for (const n of numbers) out[n] = a[n] + (b[n] - a[n]) * k;
  // The sun stands behind the visitor and moves out over the sea, so the painted wall and the shopfronts always catch it
  const up = Math.sin(((h - 6.1) / 12.6) * Math.PI),
    day = h > 6.1 && h < 18.75,
    t = smooth(8, 18.4, h);
  out.dir = day
    ? new THREE.Vector3(0.5 + t * 0.42, Math.max(0.16, up * 1.05), 0.8 - t * 0.38).normalize()
    : new THREE.Vector3(0.62, 0.72, 0.6).normalize();
  out.disc = day
    ? new THREE.Vector3(0.62, Math.max(0.02, up * 1.1 + 0.02), -0.78).normalize()
    : new THREE.Vector3(0.5, 0.34, -0.82).normalize();
  if (rain > 0) {
    const night = out.lamp,
      grey = new THREE.Color('#8d9ba3').lerp(new THREE.Color('#131d2c'), night);
    out.power *= 1 - rain * 0.86;
    for (const c of ['zenith', 'horizon', 'glow', 'cloud'] as const)
      out[c].lerp(grey.clone().multiplyScalar(c === 'zenith' ? 0.72 : 1), rain * 0.9);
    out.lamp = Math.max(out.lamp, rain * 0.75);
    out.stars *= 1 - rain;
    out.sea.lerp(new THREE.Color('#3f5560').lerp(new THREE.Color('#0b1626'), night), rain * 0.7);
    out.exposure *= 1 + rain * 0.12;
  }
  return out;
}

const NOISE = /* glsl */ `
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*vnoise(p); p = p*2.03+vec2(17.,9.); a *= .5; } return s; }`;
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export function skyDome() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      zenith: { value: new THREE.Color() },
      horizon: { value: new THREE.Color() },
      glow: { value: new THREE.Color() },
      cloud: { value: new THREE.Color() },
      disc: { value: new THREE.Vector3(0, 1, 0) },
      stars: { value: 0 },
      night: { value: 0 },
      cover: { value: 0 },
      t: { value: 0 },
      sharp: { value: 1 },
    },
    vertexShader:
      'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 zenith, horizon, glow, cloud, disc; uniform float stars, night, cover, t, sharp; varying vec3 d; ${NOISE}
      void main(){ vec3 v = normalize(d); float h = max(v.y, 0.); float s = max(dot(v, disc), 0.);
        vec3 c = mix(horizon, zenith, pow(min(1., h*1.25), .55));
        c = mix(c, glow, clamp(pow(s, 6.)*.55*(1.-h) + pow(s, 48.)*.5, 0., .92) * (1.-cover));
        vec2 p = v.xz/(h+.16)*1.15 + vec2(t*.006, t*.002); float n = fbm(p), n2 = fbm(p*1.7 + 4.);
        float edge = mix(.47, .26, cover), a = smoothstep(edge, edge+.17, n) * smoothstep(.01, .14, h) * mix(.92, .8, cover);
        vec3 lit = mix(mix(zenith, cloud, .55)*mix(.95,.6,night), cloud*1.12 + glow*pow(s,8.)*.35, smoothstep(.2, .75, n2 + (n-.5)));
        c = mix(c, lit, a);
        vec2 q = v.xz/(h+.25)*70.; vec2 id = floor(q); float st = hash(id); float tw = .7+.3*sin(t*2.+st*90.);
        c += stars * (1.-a) * step(.988, st) * smoothstep(.34, 0., length(fract(q)-.5)) * tw * smoothstep(.02,.25,h) * 1.5;
        float moon = smoothstep(.99955, .9997, dot(v, disc)); c = mix(c, mix(vec3(6.,5.2,4.), vec3(1.5,1.6,1.75), night), mix(smoothstep(.9994,.9997,s), moon, night) * sharp * (1.-cover) * (1.-a*.8));
        gl_FragColor = vec4(c, 1.); ${END} }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, u: m.uniforms };
}

export function sea() {
  const m = new THREE.ShaderMaterial({
    uniforms: {
      t: { value: 0 },
      deep: { value: new THREE.Color() },
      zenith: { value: new THREE.Color() },
      horizon: { value: new THREE.Color() },
      glow: { value: new THREE.Color() },
      disc: { value: new THREE.Vector3() },
      spark: { value: 1 },
      shore: { value: 15.5 },
    },
    vertexShader:
      'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float t, spark, shore; uniform vec3 deep, zenith, horizon, glow, disc; varying vec3 w; ${NOISE}
      float swell(vec2 p){ return fbm(vec2(p.x*.34 + t*.32, p.y*.16)) + .45*fbm(p*.9 + vec2(t*.6, t*.12)); }
      void main(){ vec3 view = normalize(cameraPosition - w); float dist = length(cameraPosition - w), e = .22 + dist*.012;
        float a = swell(w.xz); vec3 n = normalize(vec3((a - swell(w.xz+vec2(e,0)))*1.1, e*1.6 + dist*.004, (a - swell(w.xz+vec2(0,e)))*1.1));
        float f = .03 + .97*pow(1. - max(dot(n, view), 0.), 5.); vec3 r = reflect(-view, n); vec3 sky = mix(horizon, zenith, pow(clamp(r.y,0.,1.), .5));
        float out_ = w.x - shore, shallow = exp(-max(out_, 0.)*.09); vec3 body = mix(deep, deep*1.5 + vec3(.05,.17,.16)*spark, shallow);
        vec3 c = mix(body, sky, clamp(f, 0., .8)); float s = max(dot(r, disc), 0.); c += glow * (pow(s, 220.)*5. + pow(s, 24.)*.3) * spark;
        float a2 = max(dot(normalize(-view.xz), normalize(disc.xz)), 0.); c += glow * smoothstep(.66, .84, vnoise(w.xz*vec2(1.5,.55) + vec2(t*.8, -t*.5))) * smoothstep(.62, .8, vnoise(w.xz*vec2(.7,.3) - t*.35)) * pow(a2, 7.) * 1.8 * spark * smoothstep(1., 8., w.x - shore);
        float line = shore + 1.4*sin(t*.35 + w.z*.05) + fbm(vec2(w.z*.22, t*.09))*3.4; float foam = smoothstep(1.5, 0., abs(w.x-line)) * smoothstep(.34,.6, fbm(w.xz*1.7 + t*.15)); foam += smoothstep(.8,0.,abs(w.x-line-5.2-sin(t*.3+w.z*.08))) * smoothstep(.45,.62,fbm(w.xz*vec2(1.2,.5)-t*.12))*.7;
        c = mix(c, mix(horizon, vec3(1.), .55), clamp(foam,0.,.9)); c = mix(c, horizon, smoothstep(90., 420., dist)*.85);
        gl_FragColor = vec4(c, smoothstep(line-1.6, line-.2, w.x)); ${END} }`,
    transparent: true,
  });
  const g = new THREE.PlaneGeometry(600, 700).rotateX(-Math.PI / 2).translate(312, -1.72, -180);
  return { mesh: new THREE.Mesh(g, m), u: m.uniforms };
}
export const NOISE_GLSL = NOISE;
