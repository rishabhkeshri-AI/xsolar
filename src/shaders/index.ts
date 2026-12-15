// GLSL shaders for X SOLAR

export const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

// ---------- SUN ----------
export const SUN_VERT = /* glsl */ `
varying vec3 vNormal; varying vec3 vPos; varying vec2 vUv; varying vec3 vViewDir;
void main() {
  vUv = uv; vPos = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

export const SUN_FRAG = /* glsl */ `
uniform float uTime; uniform sampler2D uMap; uniform float uIntensity;
varying vec3 vNormal; varying vec3 vPos; varying vec2 vUv; varying vec3 vViewDir;
${NOISE_GLSL}
void main() {
  vec3 p = normalize(vPos);
  float t = uTime * 0.035;
  float n = 0.0; float amp = 0.55; float freq = 4.0;
  for (int i = 0; i < 5; i++) {
    n += amp * abs(snoise(p * freq + vec3(t, -t * 0.6, t * 0.3)));
    freq *= 2.05; amp *= 0.5;
  }
  float cells = snoise(p * 1.6 + vec3(0.0, t * 0.5, 0.0)) * 0.5 + 0.5;
  float spotN = snoise(p * 2.3 + vec3(t * 0.08, 0.0, -t * 0.05)) * 0.6 + 0.4 * snoise(p * 7.0 + vec3(0.0, t * 0.2, 0.0));
  float spot = smoothstep(0.62, 0.8, spotN);
  float penumbra = smoothstep(0.5, 0.62, spotN) * (1.0 - spot);
  vec3 tex = texture2D(uMap, vUv).rgb;
  float b = 0.55 + 0.7 * n + 0.25 * cells;
  vec3 hot = vec3(1.0, 0.92, 0.70);
  vec3 warm = vec3(1.0, 0.50, 0.10);
  vec3 col = mix(warm, hot, clamp(b - 0.35, 0.0, 1.0));
  col = mix(col, col * (tex * 1.6 + 0.2), 0.35);
  col *= mix(1.0, 0.18, spot);
  col *= mix(1.0, 0.55, penumbra);
  float ndv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
  float limb = pow(ndv, 0.55);
  col *= mix(0.35, 1.0, limb);
  col += vec3(1.0, 0.6, 0.25) * pow(1.0 - ndv, 6.0) * 0.8;
  gl_FragColor = vec4(col * uIntensity, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const CORONA_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const CORONA_FRAG = /* glsl */ `
uniform float uTime; uniform vec3 uColor; uniform float uIntensity; uniform float uInner;
varying vec2 vUv;
${NOISE_GLSL}
void main() {
  vec2 c = vUv - 0.5;
  float d = length(c) * 2.0;
  float ang = atan(c.y, c.x);
  float streams = snoise(vec3(cos(ang) * 3.0, sin(ang) * 3.0, uTime * 0.05)) * 0.5 + 0.5;
  float streams2 = snoise(vec3(cos(ang) * 9.0, sin(ang) * 9.0, uTime * 0.08 + 7.0)) * 0.5 + 0.5;
  float ray = mix(0.5, 1.0, streams) * mix(0.75, 1.0, streams2);
  float falloff = pow(clamp(1.0 - (d - uInner) / (1.0 - uInner), 0.0, 1.0), 2.6);
  float core = smoothstep(uInner + 0.02, uInner - 0.05, d);
  float a = falloff * ray * (1.0 - core * 0.0);
  a *= smoothstep(1.0, 0.9, d);
  vec3 col = uColor * (a * uIntensity);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- ATMOSPHERE ----------
export const ATMO_VERT = /* glsl */ `
varying vec3 vNormal; varying vec3 vViewDir; varying vec3 vWorldNormal;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vViewDir = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

// Outer halo rendered on BackSide of an enlarged sphere.
export const ATMO_HALO_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uIntensity; uniform float uInner; uniform vec3 uSunDir; uniform float uFalloff;
varying vec3 vNormal; varying vec3 vViewDir; varying vec3 vWorldNormal;
void main() {
  float d = dot(normalize(vNormal), normalize(vViewDir));
  float xr = d / uInner;
  float x = clamp(xr, 0.0, 1.0);
  float glow = pow(x, uFalloff) * (1.0 - smoothstep(1.0, 1.2, xr));
  float light = smoothstep(-0.35, 0.45, dot(normalize(vWorldNormal), uSunDir));
  float a = glow * uIntensity * light;
  gl_FragColor = vec4(uColor * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// Inner rim scattering on FrontSide just above the surface.
export const ATMO_RIM_FRAG = /* glsl */ `
uniform vec3 uColor; uniform float uIntensity; uniform vec3 uSunDir;
varying vec3 vNormal; varying vec3 vViewDir; varying vec3 vWorldNormal;
void main() {
  float rim = 1.0 - max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
  float glow = pow(rim, 3.5);
  float ndl = dot(normalize(vWorldNormal), uSunDir);
  float light = smoothstep(-0.25, 0.3, ndl);
  // warm sunset tint along the terminator
  vec3 col = mix(uColor, vec3(1.0, 0.55, 0.3), smoothstep(0.25, -0.05, ndl) * 0.6);
  float a = glow * uIntensity * light;
  gl_FragColor = vec4(col * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- PLANET / MOON BODY ----------
export const BODY_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vWorldPos; varying vec3 vWorldNormal; varying vec3 vLocalPos;
void main() {
  vUv = uv; vLocalPos = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const SHADOW_GLSL = /* glsl */ `
float diskOverlap(float rs, float ro, float d) {
  if (d >= rs + ro) return 0.0;
  if (d <= abs(rs - ro)) return ro >= rs ? 1.0 : (ro * ro) / (rs * rs);
  float rs2 = rs * rs, ro2 = ro * ro, d2 = d * d;
  float a1 = acos(clamp((d2 + rs2 - ro2) / (2.0 * d * rs), -1.0, 1.0));
  float a2 = acos(clamp((d2 + ro2 - rs2) / (2.0 * d * ro), -1.0, 1.0));
  float area = rs2 * a1 + ro2 * a2 - 0.5 * sqrt(max(0.0, (-d + rs + ro) * (d + rs - ro) * (d - rs + ro) * (d + rs + ro)));
  return clamp(area / (3.14159265 * rs2), 0.0, 1.0);
}
// Fraction of the solar disk hidden by a spherical occluder, seen from point p.
float occlusion(vec3 p, vec3 sunPos, float sunR, vec3 occPos, float occR) {
  if (occR <= 0.0) return 0.0;
  vec3 toSun = sunPos - p; float ds = length(toSun); vec3 S = toSun / ds;
  vec3 toOcc = occPos - p; float t = dot(toOcc, S);
  if (t <= 0.0) return 0.0;
  float perp = length(toOcc - S * t);
  float angS = asin(clamp(sunR / ds, 0.0, 1.0));
  float angO = asin(clamp(occR / max(t, occR * 1.001), 0.0, 1.0));
  float sep = atan(perp, t);
  return diskOverlap(angS, angO, sep);
}`;

export const BODY_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uColor;
uniform sampler2D uNightMap; uniform float uHasNight;
uniform float uSpecular; uniform float uAmbient; uniform float uRoughMix;
uniform vec3 uSunPos; uniform float uSunRadius;
uniform vec3 uOccPos; uniform float uOccRadius; uniform float uOccAtmo;
uniform vec3 uOcc2Pos; uniform float uOcc2Radius;
uniform float uHasRing; uniform sampler2D uRingMap; uniform vec3 uRingCenter; uniform vec3 uRingNormal; uniform float uRingInner; uniform float uRingOuter;
uniform float uHasClip;
varying vec2 vUv; varying vec3 vWorldPos; varying vec3 vWorldNormal; varying vec3 vLocalPos;
${SHADOW_GLSL}
void main() {
  if (uHasClip > 0.5 && vLocalPos.x > 0.0 && vLocalPos.z > 0.0) discard;
  vec3 N = normalize(vWorldNormal);
  vec3 toSun = uSunPos - vWorldPos; float ds = length(toSun); vec3 S = toSun / ds;
  float ndl = dot(N, S);
  float shadow = max(occlusion(vWorldPos, uSunPos, uSunRadius, uOccPos, uOccRadius), occlusion(vWorldPos, uSunPos, uSunRadius, uOcc2Pos, uOcc2Radius));
  float ringShadow = 0.0;
  if (uHasRing > 0.5) {
    float denom = dot(uRingNormal, S);
    if (abs(denom) > 1e-4) {
      float t = dot(uRingCenter - vWorldPos, uRingNormal) / denom;
      if (t > 0.0) {
        vec3 hit = vWorldPos + S * t; float r = length(hit - uRingCenter);
        if (r > uRingInner && r < uRingOuter) {
          float u = (r - uRingInner) / (uRingOuter - uRingInner);
          ringShadow = min(1.0, texture2D(uRingMap, vec2(u, 0.5)).a * 2.0) * 0.9;
        }
      }
    }
  }
  vec3 base = uHasMap > 0.5 ? texture2D(uMap, vUv).rgb : vec3(1.0);
  base *= uColor;
  float diffuse = max(ndl, 0.0);
  // slight soft terminator for atmosphere-bearing worlds
  diffuse = mix(diffuse, smoothstep(-0.05, 0.35, ndl) * 0.9 + diffuse * 0.1, uRoughMix);
  float light = diffuse * (1.0 - shadow) * (1.0 - ringShadow);
  vec3 col = base * (light * 1.15 + uAmbient);
  if (uHasNight > 0.5) {
    vec3 night = texture2D(uNightMap, vUv).rgb;
    float nightMix = 1.0 - smoothstep(-0.18, 0.08, ndl);
    col += night * nightMix * 1.4 * vec3(1.0, 0.9, 0.75);
  }
  if (uSpecular > 0.0) {
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 H = normalize(S + V);
    float mask = clamp((base.b - base.r) * 3.0 + 0.1, 0.0, 1.0);
    float spec = pow(max(dot(N, H), 0.0), 48.0) * uSpecular * mask * light;
    col += spec * vec3(1.0, 0.95, 0.85);
  }
  if (uOccAtmo > 0.5 && shadow > 0.0) {
    float umbra = smoothstep(0.78, 1.0, shadow);
    col += base * umbra * vec3(0.75, 0.16, 0.04) * max(ndl, 0.0) * 0.55;
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const CLOUD_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform vec3 uSunPos; uniform float uSunRadius; uniform vec3 uOccPos; uniform float uOccRadius; uniform float uOpacity;
varying vec2 vUv; varying vec3 vWorldPos; varying vec3 vWorldNormal; varying vec3 vLocalPos;
${SHADOW_GLSL}
void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 S = normalize(uSunPos - vWorldPos);
  float ndl = dot(N, S);
  float shadow = occlusion(vWorldPos, uSunPos, uSunRadius, uOccPos, uOccRadius);
  float c = texture2D(uMap, vUv).r;
  float light = smoothstep(-0.1, 0.3, ndl) * (1.0 - shadow);
  vec3 col = vec3(1.0) * (light * 1.1 + 0.02);
  gl_FragColor = vec4(col, c * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const RING_FRAG = /* glsl */ `
uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uColor; uniform float uOpacity;
uniform vec3 uSunPos; uniform float uSunRadius; uniform vec3 uPlanetPos; uniform float uPlanetRadius;
varying vec2 vUv; varying vec3 vWorldPos; varying vec3 vWorldNormal; varying vec3 vLocalPos;
${SHADOW_GLSL}
void main() {
  vec4 tex = uHasMap > 0.5 ? texture2D(uMap, vec2(vUv.x, 0.5)) : vec4(uColor, 0.6);
  vec3 N = normalize(vWorldNormal);
  vec3 S = normalize(uSunPos - vWorldPos);
  float facing = abs(dot(N, S));
  float shadow = occlusion(vWorldPos, uSunPos, uSunRadius, uPlanetPos, uPlanetRadius);
  float light = (0.15 + 0.95 * facing) * (1.0 - shadow * 0.95);
  vec3 col = tex.rgb * uColor * light;
  float alpha = uHasMap > 0.5 ? min(1.0, tex.a * 2.0) : tex.a;
  gl_FragColor = vec4(col, alpha * uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- AURORA ----------
export const AURORA_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vPos;
void main() { vUv = uv; vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export const AURORA_FRAG = /* glsl */ `
uniform float uTime; uniform float uIntensity;
varying vec2 vUv; varying vec3 vPos;
${NOISE_GLSL}
void main() {
  float ang = vUv.x * 6.28318;
  // Clamp before pow(): snoise can return slightly outside [-1,1] on some
  // GPUs, and pow(negative, 1.5) is NaN. One NaN pixel poisons the whole
  // Bloom mipmap chain, turning the entire canvas black (flickering in/out
  // as the noise values changed) — this was the Solar Wind black-screen bug.
  float n = clamp(snoise(vec3(cos(ang) * 2.0, sin(ang) * 2.0, uTime * 0.25)) * 0.5 + 0.5, 0.0, 1.0);
  float n2 = clamp(snoise(vec3(cos(ang) * 7.0, sin(ang) * 7.0, uTime * 0.5 + 3.0)) * 0.5 + 0.5, 0.0, 1.0);
  float curtain = pow(n, 1.5) * (0.6 + 0.6 * n2);
  float v = clamp(vUv.y, 0.0, 1.0);
  float vert = smoothstep(0.0, 0.15, v) * pow(1.0 - v, 1.6);
  vec3 green = vec3(0.25, 1.0, 0.45);
  vec3 purple = vec3(0.7, 0.3, 1.0);
  vec3 col = mix(green, purple, smoothstep(0.35, 0.95, v));
  float a = clamp(curtain * vert * uIntensity, 0.0, 4.0);
  gl_FragColor = vec4(max(col * a * 2.2, vec3(0.0)), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- INTERIOR CROSS-SECTION ----------
export const SECTION_VERT = /* glsl */ `
varying vec3 vPos; varying vec3 vNormalV;
void main() { vPos = position; vNormalV = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const SECTION_FRAG = /* glsl */ `
uniform float uFr[6]; uniform vec3 uCol[6]; uniform int uCount; uniform float uRadius; uniform float uTime;
varying vec3 vPos; varying vec3 vNormalV;
${NOISE_GLSL}
void main() {
  float r = length(vPos) / uRadius;
  vec3 col = uCol[0]; float prev = 0.0; float edge = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= uCount) break;
    if (r <= uFr[i]) { col = uCol[i]; edge = smoothstep(0.0, 0.012, uFr[i] - r) * smoothstep(0.0, 0.012, r - prev); break; }
    prev = uFr[i];
  }
  float n = snoise(vec3(vPos * 6.0 / uRadius + uTime * 0.05)) * 0.5 + 0.5;
  col *= 0.8 + 0.3 * n;
  col *= 0.75 + 0.25 * edge;
  col *= 0.85 + 0.3 * (1.0 - r);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- STAR SPRITES ----------
export const STAR_VERT = /* glsl */ `
attribute float aSize; attribute vec3 aColor; varying vec3 vColor;
void main() { vColor = aColor; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize; gl_Position = projectionMatrix * mv; }`;
export const STAR_FRAG = /* glsl */ `
varying vec3 vColor;
void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.2, d); gl_FragColor = vec4(vColor * a, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// ---------- SOLAR WIND ----------
// Fully GPU-driven plasma stream. Each particle follows a closed-form path so
// there is no per-frame CPU respawn and therefore no popping / strobing.
// The stream wraps over a fixed span and fades in/out at the wrap edges, so
// particles never pop into or out of existence and the flow stays constant.
export const WIND_VERT = /* glsl */ `
uniform float uTime;
uniform float uStorm;
uniform float uSizeScale;
uniform float uOpacity;

attribute float aSeed;
attribute float aSpeed;
attribute float aSize;
attribute float aType;

varying vec3 vColor;
varying float vAlpha;

const float RE = 2.0;
const float PI = 3.14159265;

void main() {
  float storm = uStorm;
  float nose = mix(10.5, 7.5, storm) * RE;      // subsolar magnetopause stand-off
  float bsNose = nose * 1.33;                    // bow shock stand-off
  float speed = mix(15.0, 38.0, storm) * aSpeed; // scene units / second
  float rho0 = length(position.yz);
  vec3 p;

  if (aType > 0.5) {
    // ---- plasma precipitating along the cusps into the auroral ovals ----
    float rate = 0.085 + 0.05 * aSpeed;
    float prog = fract(uTime * rate + aSeed);    // 0..1 loop, smooth in/out
    float side = aSeed < 0.5 ? 1.0 : -1.0;
    float s1 = fract(aSeed * 13.7);
    float s2 = fract(aSeed * 7.31);

    vec3 start = vec3(nose + 9.0, side * (2.5 + 4.5 * s1), (s2 - 0.5) * 13.0);
    vec3 mid   = vec3(nose * 0.5, side * (4.5 + 2.5 * s1), (s2 - 0.5) * 5.0);
    vec3 cusp  = vec3(RE * 0.55, side * RE * 0.88, (s2 - 0.5) * 1.2);

    float e = prog * prog * (3.0 - 2.0 * prog);
    p = mix(mix(start, mid, e), mix(mid, cusp, e), e);

    // helical descent into the oval
    float sp = smoothstep(0.5, 1.0, prog);
    float ang = sp * 11.0 + aSeed * 47.0;
    float rad = RE * 0.55 * sp;
    p.x += cos(ang) * rad;
    p.z += sin(ang) * rad;

    vColor = mix(vec3(0.32, 1.0, 0.62), vec3(0.55, 0.85, 1.0), s1);
    vColor *= 0.85 + 0.9 * storm;
    vAlpha = sin(prog * PI) * uOpacity * 0.95;
  } else {
    // ---- continuous solar wind stream ----
    float travel = mod(position.x + 85.0 + uTime * speed, 170.0);
    float x = 85.0 - travel;                     // +85 -> -85, never jumps

    float tt = uTime * 0.55 + aSeed * 61.0;
    float turb = sin(tt * 1.7 + position.z * 0.21) * 0.6
               + sin(tt * 2.9 + position.y * 0.17 + 1.7) * 0.4;

    vec2 dir = rho0 > 0.001 ? normalize(position.yz) : vec2(0.0, 1.0);
    vec2 tang = vec2(-dir.y, dir.x);

    float tail = smoothstep(-4.0, -70.0, x);

    // Flow is excluded from the magnetosphere cavity and compressed into a
    // bright sheath that drapes over the magnetopause and flares down-tail.
    float gate = 1.0 - smoothstep(nose - 3.0, nose + 3.0, x);
    float rObs = min(sqrt(max(nose - x, 0.0) * 14.0 * RE), 28.0);
    float inside = (1.0 - smoothstep(rObs - 2.5, rObs + 2.5, rho0)) * gate;
    float rho = rho0 + max(inside * (rObs + 1.4 - rho0), 0.0);

    vec2 yz = dir * rho + tang * turb * (0.55 + 1.15 * storm) * (1.0 + 0.3 * tail);
    yz *= 1.0 + tail * 0.18;

    p = vec3(x, yz);

    float dd = (rho - rObs) / 6.0;
    float sheath = exp(-dd * dd) * gate;

    vec3 cWind   = vec3(1.0, 0.9, 0.62);
    vec3 cSheath = vec3(1.0, 0.62, 0.34);
    vec3 cTail   = vec3(0.45, 0.65, 1.0);
    vec3 col = mix(cWind, cSheath, clamp(sheath * 0.55 + inside * 0.35, 0.0, 1.0));
    col = mix(col, cTail, tail * 0.7);
    col *= 0.85 + 0.45 * storm;
    vColor = col;

    // fade at the wrap edges so particles never pop in or out
    float edge = (1.0 - smoothstep(73.0, 85.0, x)) * smoothstep(-85.0, -73.0, x);
    float gust = 0.7 + 0.3 * (0.5 + 0.5 * sin(uTime * 0.8 + aSeed * 6.283 + position.y * 0.06));
    // particles compressed into the sheath pile up, so dim them to keep the
    // boundary glowing instead of blowing out
    vAlpha = edge * gust * uOpacity * mix(1.0, 0.4, inside);
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float dist = max(-mv.z, 0.001);
  float ps = aSize * uSizeScale * (260.0 / dist);
  if (aType > 0.5) ps *= 1.5;
  // clamp to at least ~2px: sub-pixel additive points alias into a strobe
  gl_PointSize = clamp(ps, 2.0, 32.0);
}`;

export const WIND_FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float r2 = dot(uv, uv);
  if (r2 > 0.25) discard;

  float core = smoothstep(0.25, 0.0, r2);
  float halo = smoothstep(0.25, 0.05, r2);
  float a = (core * 0.7 + halo * 0.5) * vAlpha;
  vec3 col = vColor * (0.85 + 1.5 * core);

  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
