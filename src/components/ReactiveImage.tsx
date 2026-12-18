"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { modulateAmbient, playImpulse } from "@/lib/sound";

export type ImageEffect =
  | "relight"
  | "scan"
  | "dither"
  | "mercury"
  | "hexgrid"
  | "etching"
  | "contour"
  | "prism"
  | "grid";

export interface RenderTelemetry {
  fps: number;
  frameMs: string;
  idle: boolean;
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const COMMON = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uRes;
  uniform vec2 uImg;
  uniform vec2 uPointer;
  uniform float uActive;
  uniform float uTime;
  uniform float uClick;
  uniform vec2 uClickPos;
  uniform float uFocusX;
  uniform float uZoom;
  varying vec2 vUv;

  vec2 aspectV() { return vec2(uRes.x / max(uRes.y, 1.0), 1.0); }

  vec2 cover(vec2 uv) {
    float s = uRes.x / max(uRes.y, 1.0);
    float i = uImg.x / max(uImg.y, 1.0);
    vec2 sc = vec2(1.0);
    if (s > i) sc.y = i / s; else sc.x = s / i;
    sc /= uZoom;
    float cx = mix(sc.x * 0.5, 1.0 - sc.x * 0.5, uFocusX);
    float cy = uZoom < 1.0 ? sc.y * 0.5 : 0.5;
    return vec2((uv.x - 0.5) * sc.x + cx, (uv.y - 0.5) * sc.y + cy);
  }

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float grain() { return (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.03; }

  const vec3 SILVER = vec3(0.93, 0.925, 0.90);
  const vec3 BONE = vec3(0.80, 0.75, 0.66);
  const vec3 BLOOD = vec3(0.42, 0.02, 0.05);
`;

// 01 — Chrome hardware: the cursor becomes a studio light; normals rebuilt from the photo
const RELIGHT = /* glsl */ `
  void main() {
    vec2 uv = cover(vUv);
    vec2 px = 1.6 / uImg;
    vec3 base = texture2D(uTex, uv).rgb;
    float h = luma(base);
    float hx = luma(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb);
    float hy = luma(texture2D(uTex, uv + vec2(0.0, px.y)).rgb);
    vec3 N = normalize(vec3((h - hx) * 7.0, (h - hy) * 7.0, 1.0));

    vec2 d = (uPointer - vUv) * aspectV();
    vec3 L = normalize(vec3(d, 0.32));
    float fall = exp(-length(d) * 2.4);
    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 56.0);

    vec3 col = base * mix(1.0, 0.22, uActive);
    col += base * diff * fall * 1.35 * uActive;
    col += mix(SILVER, vec3(1.0, 0.55, 0.55), 0.12) * spec * fall * (0.4 + h * 2.4) * uActive;

    // Click: dry 35mm flash burn
    float flash = exp(-uClick * 7.0);
    col = mix(col, vec3(luma(base) * 1.6), flash * 0.75);

    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 02 — Laser scan: crisp silver edge-highlight band tracking the cursor + click sweep
const SCAN = /* glsl */ `
  void main() {
    vec2 uv = cover(vUv);
    vec2 px = 1.5 / uImg;
    vec3 base = texture2D(uTex, uv).rgb;
    float gx = luma(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uv - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture2D(uTex, uv + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uv - vec2(0.0, px.y)).rgb);
    float edge = clamp(length(vec2(gx, gy)) * 3.4, 0.0, 1.0);

    float dy = abs(vUv.y - uPointer.y);
    float band = exp(-dy * 14.0) * uActive;
    float beam = exp(-dy * 90.0) * uActive;

    // Click: horizontal sonar sweep from click position
    float sweepD = abs(length((vUv - uClickPos) * aspectV()) - uClick * 0.55);
    float sweep = exp(-sweepD * 32.0) * exp(-uClick * 1.1) * step(0.0, uClick);

    float shift = (band * 0.004 + sweep * 0.008);
    vec3 split = vec3(
      texture2D(uTex, uv + vec2(shift, 0.0)).r,
      base.g,
      texture2D(uTex, uv - vec2(shift, 0.0)).b
    );

    float energy = clamp(band + sweep, 0.0, 1.0);
    vec3 col = mix(base, split * 0.72 + SILVER * edge * 1.15, energy * 0.85);
    col += SILVER * (beam * 0.45 + sweep * 0.65);
    col += BONE * edge * sweep * 0.5;

    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 03 — X-ray lily: xerox photocopy, 1-bit ordered dither spreading under the cursor
const DITHER = /* glsl */ `
  float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
  float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

  void main() {
    vec2 d = (vUv - uPointer) * aspectV();
    float n = noise(vUv * 16.0 + uTime * 0.25);
    float r = 0.2 + 0.06 * sin(uTime * 1.3);
    float reveal = smoothstep(r, r - 0.09, length(d) + (n - 0.5) * 0.12) * uActive;
    reveal = max(reveal, exp(-uClick * 1.1) * step(0.0, uClick));

    vec2 uvw = vUv;
    uvw.x += (noise(vec2(vUv.y * 220.0, floor(uTime * 12.0))) - 0.5) * 0.006 * reveal; // toner streak
    vec2 uv = cover(uvw);
    vec3 base = texture2D(uTex, uv).rgb;
    float l = luma(base);

    float threshold = bayer8(gl_FragCoord.xy / 2.0);
    float bit = step(threshold, pow(l, 0.85) * 1.2);
    vec3 dith = mix(vec3(0.02), BONE * 1.08, bit);
    // misregistered toner ghost
    float ghost = step(threshold, luma(texture2D(uTex, cover(uvw + vec2(0.004, -0.002))).rgb) * 1.2);
    dith = mix(dith, BLOOD * 1.6, (1.0 - bit) * ghost * 0.35);

    vec3 col = mix(base, dith, reveal);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 04 — Mercury wave: liquid ripples with chromatic chrome refraction
const MERCURY = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float w = sin(r * 40.0 - uTime * 6.0) * exp(-r * 6.5) * 0.014 * uActive;

    vec2 cd = (vUv - uClickPos) * a;
    float cr = length(cd);
    float front = cr - uClick * 0.42;
    float wave = sin(front * 46.0) * exp(-abs(front) * 13.0) * exp(-uClick * 1.1) * 0.024;

    vec2 dir = r > 0.0001 ? d / r : vec2(0.0);
    vec2 cdir = cr > 0.0001 ? cd / cr : vec2(0.0);
    vec2 off = (dir * w + cdir * wave) / a;

    vec2 uv = cover(vUv + off);
    float cR = texture2D(uTex, uv + off * 0.7).r;
    float cG = texture2D(uTex, uv).g;
    float cB = texture2D(uTex, uv - off * 0.7).b;
    vec3 col = vec3(cR, cG, cB);
    col = mix(col, vec3(luma(col)) * SILVER, 0.35);
    col += SILVER * pow(abs(w + wave) * 55.0, 2.0) * 0.35;

    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 05 — Hexgrid silicon die: hexagonal micro-cells, bit-plane quantization & CPU clock sweep
const HEXGRID = /* glsl */ `
  vec4 hexCoords(vec2 p) {
    vec2 r = vec2(1.0, 1.7320508);
    vec2 h = r * 0.5;
    vec2 a = mod(p, r) - h;
    vec2 b = mod(p - h, r) - h;
    vec2 gv = dot(a, a) < dot(b, b) ? a : b;
    float edgeDist = 0.5 - max(dot(abs(gv), vec2(0.5, 0.8660254)), abs(gv.x));
    vec2 id = p - gv;
    return vec4(gv.x, gv.y, edgeDist, hash(floor(id * 10.0)));
  }

  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float dist = length(d);
    float mask = smoothstep(0.42, 0.06, dist) * uActive;

    // Click: horizontal CPU clock-pulse sweep
    float sweepPos = uClick * 0.72;
    float sweep = exp(-abs(vUv.x - sweepPos) * 14.0) * exp(-uClick * 0.9) * step(0.0, uClick);
    float energy = clamp(mask + sweep * 1.15, 0.0, 1.0);

    vec4 hx = hexCoords(vUv * a * 26.0);
    vec2 cellCenterUv = vUv - (hx.xy / (a * 26.0));
    float jitter = (hx.w - 0.5) * 0.008 * energy;
    vec2 uvBase = cover(vUv);
    vec2 uvCell = cover(cellCenterUv + vec2(jitter, 0.0));

    vec3 base = texture2D(uTex, uvBase).rgb;
    vec3 sampled = texture2D(uTex, uvCell).rgb;
    float cellLuma = luma(sampled);

    // 4-level bit-plane quantization inside the silicon lattice
    float quant = floor(cellLuma * 4.5 + 0.25) / 4.0;
    vec3 dieCol = mix(vec3(0.015), SILVER, quant * 0.92);

    // Sobel circuit trace highlight
    vec2 px = 1.6 / uImg;
    float gx = luma(texture2D(uTex, uvBase + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uvBase - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture2D(uTex, uvBase + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uvBase - vec2(0.0, px.y)).rgb);
    float trace = clamp(length(vec2(gx, gy)) * 3.6, 0.0, 1.0);

    float wire = smoothstep(0.055, 0.012, hx.z);
    float pulse = 0.5 + 0.5 * sin(uTime * 5.0 + hx.w * 28.0);

    vec3 fx = dieCol * 0.78;
    fx += SILVER * wire * (0.18 + cellLuma * 0.55) * (0.7 + 0.3 * pulse);
    fx += SILVER * trace * 0.9;
    fx += mix(BONE, BLOOD * 2.2, step(0.84, hx.w)) * wire * sweep * 0.85;

    vec3 col = mix(base, fx, energy * 0.92);
    col += SILVER * exp(-abs(vUv.x - sweepPos) * 75.0) * exp(-uClick * 1.1) * 0.55;
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 06 — Copperplate / silverpoint etching: multi-angle cross-hatching & razor thorn highlights
const ETCHING = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float mask = smoothstep(0.46, 0.07, r) * uActive;

    // Click: radial burin engraving ring
    float ringD = abs(length((vUv - uClickPos) * a) - uClick * 0.48);
    float ring = exp(-ringD * 22.0) * exp(-uClick * 1.0) * step(0.0, uClick);
    float energy = clamp(mask + ring * 1.1, 0.0, 1.0);

    vec2 uv = cover(vUv);
    vec3 base = texture2D(uTex, uv).rgb;
    float l = luma(base);

    // Three-layer diagonal & horizontal intaglio hatching
    vec2 fc = gl_FragCoord.xy;
    float h1 = smoothstep(-0.15, 0.35, sin((fc.x + fc.y) * 1.05));
    float h2 = smoothstep(-0.15, 0.35, sin((fc.x - fc.y) * 1.05));
    float h3 = smoothstep(-0.1, 0.45, sin(fc.y * 1.6 + sin(fc.x * 0.04) * 2.0));

    float ink = 1.0;
    ink *= mix(h1, 1.0, smoothstep(0.55, 0.82, l));
    ink *= mix(h2, 1.0, smoothstep(0.28, 0.56, l));
    ink *= mix(h3, 1.0, smoothstep(0.10, 0.32, l));

    // Sharp silhouette edges for thorns / metalwork
    vec2 px = 1.4 / uImg;
    float gx = luma(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uv - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture2D(uTex, uv + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uv - vec2(0.0, px.y)).rgb);
    float edge = clamp(length(vec2(gx, gy)) * 4.2, 0.0, 1.0);

    vec3 plate = mix(vec3(0.015), mix(BONE, SILVER, 0.65), ink * (0.28 + l * 0.85));
    plate += SILVER * edge * 0.95;
    plate += BLOOD * 2.0 * edge * (0.35 + 0.65 * smoothstep(0.35, 0.0, r));

    // Brief negative silver flash on the expanding burin ring
    vec3 inverted = SILVER * (1.0 - ink * 0.85) + BLOOD * edge;
    plate = mix(plate, inverted, clamp(ring * 0.85, 0.0, 1.0));

    vec3 col = mix(base, plate, energy * 0.94);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 07 — Topographic contour + botanical micro-pixel stipple field
const CONTOUR = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float mask = smoothstep(0.45, 0.06, r) * uActive;

    float waveD = abs(length((vUv - uClickPos) * a) - uClick * 0.44);
    float wave = exp(-waveD * 18.0) * exp(-uClick * 0.85) * step(0.0, uClick);
    float energy = clamp(mask + wave * 1.15, 0.0, 1.0);

    vec2 uv = cover(vUv);
    vec3 base = texture2D(uTex, uv).rgb;

    // 5-tap smoothed luminance so elevation isolines stay crisp and organic
    vec2 px = 2.6 / uImg;
    float l = luma(base) * 0.40;
    l += luma(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb) * 0.15;
    l += luma(texture2D(uTex, uv - vec2(px.x, 0.0)).rgb) * 0.15;
    l += luma(texture2D(uTex, uv + vec2(0.0, px.y)).rgb) * 0.15;
    l += luma(texture2D(uTex, uv - vec2(0.0, px.y)).rgb) * 0.15;

    float levels = 12.0;
    float phase = l * levels - uTime * 0.35 + wave * 1.8;
    float iso = abs(fract(phase) - 0.5);
    float line = smoothstep(0.085, 0.018, iso);
    float major = smoothstep(0.09, 0.02, abs(fract(phase * 0.25) - 0.5));

    // Drifting micro-pixel stipple points
    vec2 ptGrid = floor((gl_FragCoord.xy + vec2(sin(uTime * 1.4 + vUv.y * 8.0), cos(uTime * 1.2 + vUv.x * 8.0)) * 2.5) / 3.0);
    float dotMask = step(0.62, hash(ptGrid)) * step(0.16, l);

    vec3 topo = vec3(0.018) + base * 0.24;
    topo += mix(BONE, SILVER, major) * line * (0.45 + l * 0.9);
    topo += SILVER * dotMask * l * 0.72;
    topo += BONE * wave * line * 0.65;

    vec3 col = mix(base, topo, energy * 0.95);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 08 — Faceted obsidian prism: Voronoi crystal shards with specular bevels & chromatic refraction
const PRISM = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float mask = smoothstep(0.46, 0.05, r) * uActive;

    float shockD = abs(length((vUv - uClickPos) * a) - uClick * 0.52);
    float shock = exp(-shockD * 20.0) * exp(-uClick * 0.95) * step(0.0, uClick);
    float energy = clamp(mask + shock * 1.2, 0.0, 1.0);

    vec2 p = vUv * a * 7.5;
    vec2 n = floor(p);
    vec2 f = fract(p);

    float d1 = 8.0;
    float d2 = 8.0;
    vec2 bestVec = vec2(0.0);
    float bestId = 0.0;

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 cell = n + g;
        vec2 rnd = vec2(hash(cell), hash(cell + vec2(37.2, 17.9)));
        vec2 o = 0.5 + 0.42 * sin(uTime * 0.55 + 6.2831 * rnd);
        vec2 diff = g + o - f;
        float distSq = dot(diff, diff);
        if (distSq < d1) {
          d2 = d1;
          d1 = distSq;
          bestVec = diff;
          bestId = rnd.x;
        } else if (distSq < d2) {
          d2 = distSq;
        }
      }
    }

    float border = sqrt(d2) - sqrt(d1);
    float bevel = smoothstep(0.085, 0.012, border);

    vec2 refractOff = bestVec * 0.022 * energy;
    vec2 uvR = cover(vUv + refractOff * 1.35);
    vec2 uvG = cover(vUv + refractOff);
    vec2 uvB = cover(vUv + refractOff * 0.65);

    vec3 base = texture2D(uTex, cover(vUv)).rgb;
    vec3 shards = vec3(
      texture2D(uTex, uvR).r,
      texture2D(uTex, uvG).g,
      texture2D(uTex, uvB).b
    );

    // Subtle facet tilt shading + sharp silver crystal edge
    float facetShade = 0.78 + 0.36 * bestId;
    shards = mix(shards, vec3(luma(shards)) * SILVER, 0.32) * facetShade;
    shards += SILVER * bevel * (0.55 + shock * 0.9);
    shards += mix(BONE, BLOOD * 1.8, step(0.75, bestId)) * bevel * 0.28;

    vec3 col = mix(base, shards, energy * 0.94);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 09 — Tactical matrix & depth-probe reticle (7x6 evaluation grid)
const GRID = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 colsRows = vec2(7.0, 6.0);
    vec2 gUv = vUv * colsRows;
    vec2 cell = floor(gUv);
    vec2 f = fract(gUv);
    vec2 ptrCell = floor(uPointer * colsRows);

    vec2 uv = cover(vUv);
    vec3 base = texture2D(uTex, uv).rgb;
    vec2 cellCenterUv = cover((cell + 0.5) / colsRows);
    float cellLuma = luma(texture2D(uTex, cellCenterUv).rgb);

    // Grid lines + precision corner ticks
    float lineX = smoothstep(0.032, 0.008, min(f.x, 1.0 - f.x));
    float lineY = smoothstep(0.032, 0.008, min(f.y, 1.0 - f.y));
    float gridLine = max(lineX, lineY);

    float sameCol = 1.0 - step(0.5, abs(cell.x - ptrCell.x));
    float sameCell = sameCol * (1.0 - step(0.5, abs(cell.y - ptrCell.y)));

    // Crosshair reticle centered on cursor
    vec2 d = abs(vUv - uPointer) * a;
    float crossHair = (exp(-d.x * 260.0) + exp(-d.y * 260.0)) * exp(-length(d) * 5.0) * uActive;
    float reticleRing = exp(-abs(length(d) - 0.065) * 90.0) * uActive;

    // Click: vertical column drop scan from click X
    float dropY = 1.0 - fract(uClick * 0.75);
    float dropBeam = exp(-abs(vUv.y - dropY) * 32.0) * exp(-abs(vUv.x - uClickPos.x) * 18.0) * exp(-uClick * 0.9) * step(0.0, uClick);
    float lockFlash = exp(-uClick * 3.5) * step(0.0, uClick);

    float energy = clamp(uActive * 0.92 + lockFlash, 0.0, 1.0);
    vec3 tactical = base * mix(1.0, 0.62, energy);
    tactical += SILVER * gridLine * (0.14 + sameCol * 0.28 + sameCell * 0.45) * energy;
    tactical += BONE * sameCol * (0.06 + cellLuma * 0.14) * uActive;
    tactical += SILVER * sameCell * step(0.45, cellLuma) * 0.12 * uActive;
    tactical += SILVER * (crossHair * 0.65 + reticleRing * 0.75);
    tactical += mix(SILVER, BLOOD * 2.5, 0.35) * (dropBeam * 1.1 + sameCell * lockFlash * 0.45);

    gl_FragColor = vec4(tactical + grain(), 1.0);
  }
`;

const EFFECTS: Record<ImageEffect, string> = {
  relight: RELIGHT,
  scan: SCAN,
  dither: DITHER,
  mercury: MERCURY,
  hexgrid: HEXGRID,
  etching: ETCHING,
  contour: CONTOUR,
  prism: PRISM,
  grid: GRID,
};

// Seconds of animation each click/burst keeps alive before going idle
const CLICK_LIFE: Record<ImageEffect, number> = {
  relight: 0.8,
  scan: 2.6,
  dither: 4,
  mercury: 3,
  hexgrid: 2.4,
  etching: 2.2,
  contour: 2.8,
  prism: 2.6,
  grid: 2.2,
};

interface ReactiveImageProps {
  src: string;
  effect: ImageEffect;
  focusX?: number;
  zoom?: number;
  trigger?: number;
  burstOnEnter?: boolean;
  onTelemetry?: (data: RenderTelemetry) => void;
}

/**
 * One full-quad WebGL shader per image. Render-on-demand: the GPU only draws while the
 * element is hovered or an effect is still animating, then drops to 0 draws when idle.
 */
export function ReactiveImage({
  src,
  effect,
  focusX = 0.5,
  zoom = 1,
  trigger = 0,
  burstOnEnter = false,
  onTelemetry,
}: ReactiveImageProps) {
  const ref = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;
  const fireRef = useRef<(() => void) | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (trigger > 0) fireRef.current?.();
  }, [trigger]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setClearColor(0x020203, 1);
    renderer.domElement.className = "absolute inset-0 block h-full w-full";
    renderer.domElement.setAttribute("aria-hidden", "true");
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTex: { value: null as THREE.Texture | null },
      uRes: { value: new THREE.Vector2(el.clientWidth * dpr, el.clientHeight * dpr) },
      uImg: { value: new THREE.Vector2(1, 1) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uActive: { value: 0 },
      uTime: { value: 0 },
      uClick: { value: 99 },
      uClickPos: { value: new THREE.Vector2(0.5, 0.5) },
      uFocusX: { value: focusX },
      uZoom: { value: zoom },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: COMMON + EFFECTS[effect],
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
    scene.add(new THREE.Mesh(geometry, material));

    let needsFrame = false;
    const texture = new THREE.TextureLoader().load(src, (t) => {
      const img = t.image as HTMLImageElement;
      uniforms.uImg.value.set(img.naturalWidth || img.width, img.naturalHeight || img.height);
      needsFrame = true;
      setReady(true);
    });
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    uniforms.uTex.value = texture;

    const life = CLICK_LIFE[effect];
    const target = new THREE.Vector2(0.5, 0.5);
    let targetActive = 0;
    let clickT = 99;
    let visible = true;
    let lost = false;
    let raf = 0;
    let last = performance.now();
    let frames = 0;
    let sampleStart = performance.now();

    const toUv = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return {
        x: Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1),
        y: Math.min(Math.max(1 - (e.clientY - r.top) / r.height, 0), 1),
      };
    };

    const fire = (x: number, y: number) => {
      clickT = 0;
      uniforms.uClickPos.value.set(x, y);
      playImpulse();
    };
    fireRef.current = () => fire(target.x, target.y);

    const onMove = (e: PointerEvent) => {
      const p = toUv(e);
      target.set(p.x, p.y);
      targetActive = 1;
      modulateAmbient(p.y, 1);
    };
    const onEnter = (e: PointerEvent) => {
      const p = toUv(e);
      target.set(p.x, p.y);
      uniforms.uPointer.value.set(p.x, p.y);
      if (burstOnEnter) fire(p.x, p.y);
    };
    const onLeave = () => {
      targetActive = 0;
    };
    const onDown = (e: PointerEvent) => {
      if (burstOnEnter) return;
      const p = toUv(e);
      fire(p.x, p.y);
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      lost = true;
      setReady(false);
    };

    const resizeObserver = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h || lost) return;
      renderer.setSize(w, h);
      uniforms.uRes.value.set(w * dpr, h * dpr);
      needsFrame = true;
    });
    resizeObserver.observe(el);

    const intersection = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    intersection.observe(el);

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerenter", onEnter);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    const animate = (now: number) => {
      raf = window.requestAnimationFrame(animate);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (now - sampleStart >= 500) {
        const elapsed = now - sampleStart;
        telemetryRef.current?.({
          fps: Math.round((frames * 1000) / elapsed),
          frameMs: frames ? (elapsed / frames).toFixed(1) : "0.0",
          idle: frames === 0,
        });
        frames = 0;
        sampleStart = now;
      }

      if (!visible || document.hidden || lost) return;

      const active = uniforms.uActive.value;
      const animating =
        needsFrame || targetActive > 0 || active > 0.003 || clickT < life;
      if (!animating) return;
      needsFrame = false;

      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(target, 0.16);
      uniforms.uActive.value += (targetActive - active) * 0.09;
      if (clickT < life) clickT += dt;
      uniforms.uClick.value = clickT < life ? clickT : 99;

      renderer.render(scene, camera);
      frames++;
    };
    raf = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(raf);
      fireRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerenter", onEnter);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      texture.dispose();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [src, effect, focusX, zoom, burstOnEnter]);

  return (
    <div
      ref={ref}
      className="absolute inset-0 cursor-crosshair transition-opacity duration-500"
      style={{ opacity: ready ? 1 : 0 }}
    />
  );
}
