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
  uniform vec2 uVelocity;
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
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
  vec2 hash2(vec2 p) {
    return vec2(
      fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453),
      fract(sin(dot(p, vec2(269.5, 183.3))) * 43758.5453)
    );
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }
  float grain() { return (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * 0.028; }

  // Physically-inspired muted thin-film interference (obsidian / silver / bone / surgical crimson)
  vec3 thinFilm(float cosTheta, float thickness) {
    float opd = 2.0 * thickness * cosTheta;
    vec3 phase = 6.28318 * opd / vec3(0.65, 0.54, 0.45);
    vec3 irid = 0.5 + 0.5 * cos(phase);
    // Desaturate heavily into the portfolio's oxidized silver / bone / faint crimson gamut
    float m = luma(irid);
    return mix(vec3(m) * vec3(0.93, 0.92, 0.89), irid * vec3(1.05, 0.90, 0.86), 0.28);
  }

  const vec3 SILVER = vec3(0.93, 0.925, 0.90);
  const vec3 BONE = vec3(0.80, 0.75, 0.66);
  const vec3 BLOOD = vec3(0.46, 0.025, 0.055);
`;

// 01 — Chrome hardware (Hero 02): studio point-light relighting from reconstructed photo normals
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
    float spec = pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0001), 56.0);

    vec3 col = base * mix(1.0, 0.22, uActive);
    col += base * diff * fall * 1.35 * uActive;
    col += mix(SILVER, vec3(1.0, 0.55, 0.55), 0.12) * spec * fall * (0.4 + h * 2.4) * uActive;

    float flash = exp(-uClick * 7.0);
    col = mix(col, vec3(luma(base) * 1.6), flash * 0.75);

    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 02 — Volumetric 3D Lidar Terrain & SAR Phase Interferometry (Vinted Live Monitor)
const SCAN = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 uvBase = cover(vUv);
    vec3 base = texture2D(uTex, uvBase).rgb;

    float dy = abs(vUv.y - uPointer.y);
    float velBoost = clamp(length(uVelocity) * 0.35, 0.0, 0.5);
    float band = exp(-dy * (10.0 - velBoost * 3.0)) * uActive;

    // 360-degree rotating SAR radar sweep + radial shockwave on click
    vec2 cd = (vUv - uClickPos) * a;
    float cr = length(cd);
    float sweepRing = exp(-abs(cr - uClick * 0.52) * 26.0) * exp(-uClick * 0.85) * step(0.0, uClick);
    float angle = atan(cd.y, cd.x);
    float radarAng = mod(angle - uClick * 5.2, 6.28318);
    float radarTrail = exp(-radarAng * 2.6) * exp(-cr * 1.4) * exp(-uClick * 0.9) * step(0.0, uClick);

    float energy = clamp(band + sweepRing * 1.15 + radarTrail * 0.65, 0.0, 1.0);

    // 3D Lidar elevation slice: project horizontal scanlines displaced vertically by heightfield
    float rows = 42.0;
    float rowId = floor(vUv.y * rows);
    float rowF = fract(vUv.y * rows);
    float sampleY = (rowId + 0.5) / rows;
    vec2 rowUv = cover(vec2(vUv.x, sampleY));
    float elev = luma(texture2D(uTex, rowUv).rgb);

    // Next lower row occludes behind peaks (true 2.5D Joy-Division / Lidar horizon occlusion)
    float prevElev = luma(texture2D(uTex, cover(vec2(vUv.x, (rowId - 0.5) / rows))).rgb);
    float crest = smoothstep(0.16, 0.03, abs(rowF - clamp(elev * 0.85, 0.08, 0.92)));
    float occluded = step(rowF, prevElev * 0.75);

    // Sobel target-lock peaks
    vec2 px = 1.6 / uImg;
    float gx = luma(texture2D(uTex, uvBase + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uvBase - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture2D(uTex, uvBase + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uvBase - vec2(0.0, px.y)).rgb);
    float edge = clamp(length(vec2(gx, gy)) * 3.8, 0.0, 1.0);

    // Phase-coherent acoustic interferometry fringes
    float fringe = 0.5 + 0.5 * sin(cr * 95.0 - uTime * 9.0 + elev * 10.0);
    float doppler = (band * 0.005 + sweepRing * 0.011 + length(uVelocity) * 0.002);
    vec3 split = vec3(
      texture2D(uTex, uvBase + vec2(doppler, 0.0)).r,
      base.g,
      texture2D(uTex, uvBase - vec2(doppler, 0.0)).b
    );

    vec3 lidar = mix(vec3(0.014), split * 0.35, 1.0 - occluded * 0.65);
    lidar += SILVER * crest * (0.45 + elev * 0.95);
    lidar += BONE * edge * (0.55 + fringe * 0.45);
    lidar += BLOOD * 2.4 * smoothstep(0.72, 0.95, edge) * (band + sweepRing);

    float beam = exp(-dy * 110.0) * uActive;
    vec3 col = mix(base, lidar, energy * 0.94);
    col += SILVER * (beam * 0.65 + sweepRing * 0.55);
    col += BONE * radarTrail * edge * 0.7;

    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 03 — X-ray lily (Hero 01): xerox photocopy, 1-bit ordered dither spreading under the cursor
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
    uvw.x += (noise(vec2(vUv.y * 220.0, floor(uTime * 12.0))) - 0.5) * 0.006 * reveal;
    vec2 uv = cover(uvw);
    vec3 base = texture2D(uTex, uv).rgb;
    float l = luma(base);

    float threshold = bayer8(gl_FragCoord.xy / 2.0);
    float bit = step(threshold, pow(max(l, 0.0001), 0.85) * 1.2);
    vec3 dith = mix(vec3(0.02), BONE * 1.08, bit);
    float ghost = step(threshold, luma(texture2D(uTex, cover(uvw + vec2(0.004, -0.002))).rgb) * 1.2);
    dith = mix(dith, BLOOD * 1.6, (1.0 - bit) * ghost * 0.35);

    vec3 col = mix(base, dith, reveal);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 04 — Ferrofluid Steep Parallax Relief & Thin-Film Interference (Portfolio v1)
const MERCURY = /* glsl */ `
  float ferroHeight(vec2 p, vec2 a) {
    vec2 d = (p - uPointer) * a;
    float r = length(d);
    float ang = atan(d.y, d.x);
    // Rosensweig magnetic ferrofluid lobes pulled toward cursor + velocity shear
    float velPull = dot(d, uVelocity) * 2.2;
    float spikes = (0.5 + 0.5 * sin(r * 46.0 - uTime * 5.5 + velPull))
                 * (0.65 + 0.35 * cos(ang * 7.0 + uTime * 1.4));
    float env = exp(-r * 5.2) * uActive;

    vec2 cd = (p - uClickPos) * a;
    float cr = length(cd);
    float front = cr - uClick * 0.44;
    float ring = sin(front * 52.0) * exp(-abs(front) * 12.0) * exp(-uClick * 0.95) * step(0.0, uClick);

    float imgH = luma(texture2D(uTex, cover(p)).rgb) * 0.35;
    return imgH + spikes * env * 0.85 + ring * 0.75;
  }

  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float energy = clamp(exp(-r * 3.0) * uActive + exp(-uClick * 0.95) * step(0.0, uClick), 0.0, 1.0);

    // 7-step Steep Parallax Occlusion raymarch into the ferrofluid heightfield
    vec2 viewDir = normalize(vec3((vUv - uPointer) * a + uVelocity * 0.15, 0.85)).xy / a;
    vec2 marchUv = vUv;
    float layerDepth = 1.0 / 7.0;
    float currDepth = 0.0;
    float h = ferroHeight(marchUv, a);
    for (int i = 0; i < 7; i++) {
      if (currDepth < (1.0 - h) * 0.55) {
        marchUv -= viewDir * 0.0085 * energy;
        currDepth += layerDepth;
        h = ferroHeight(marchUv, a);
      }
    }

    // Reconstruct 3D surface normal from displaced heightfield
    vec2 eps = vec2(0.0025, 0.0);
    float hx = ferroHeight(marchUv + eps.xy, a) - ferroHeight(marchUv - eps.xy, a);
    float hy = ferroHeight(marchUv + eps.yx, a) - ferroHeight(marchUv - eps.yx, a);
    vec3 N = normalize(vec3(-hx * 5.5, -hy * 5.5, 1.0));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 L = normalize(vec3((uPointer - vUv) * a, 0.48));
    vec3 H = normalize(L + V);

    // Schlick Fresnel + physical dark-chrome thin-film interference
    float ndv = max(dot(N, V), 0.0);
    float fresnel = 0.08 + 0.92 * pow(1.0 - ndv, 4.0);
    float spec = pow(max(dot(N, H), 0.0001), 72.0);
    vec3 irid = thinFilm(ndv, 1.35 + h * 1.8);

    vec2 refrUv = cover(marchUv + N.xy * 0.026 * energy);
    vec3 base = texture2D(uTex, cover(vUv)).rgb;
    vec3 liquid = vec3(
      texture2D(uTex, refrUv + N.xy * 0.008 * energy).r,
      texture2D(uTex, refrUv).g,
      texture2D(uTex, refrUv - N.xy * 0.008 * energy).b
    );

    vec3 chrome = mix(liquid * 0.72, irid * (0.28 + luma(liquid) * 1.1), 0.48);
    chrome += SILVER * fresnel * 0.55;
    chrome += mix(SILVER, BONE, 0.35) * spec * 1.65;

    vec3 col = mix(base, chrome, clamp(energy * 1.15, 0.0, 1.0));
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 05 — 3D Raycasted Extruded Hexagonal Silicon Micro-Pillars (ShinyForge)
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

  float pillarHeight(vec2 cellUv, float cellRand, vec2 a, float clockPos, float clockEnv) {
    float l = luma(texture2D(uTex, cover(cellUv)).rgb);
    float dPtr = length((cellUv - uPointer) * a);
    float magLift = exp(-dPtr * 4.5) * uActive * 0.55;
    float wave = exp(-abs(cellUv.x - clockPos) * 16.0) * clockEnv * 0.75;
    float bitPulse = step(0.76, fract(cellRand * 13.7 + floor(uTime * 4.0) * 0.13)) * 0.18 * uActive;
    return clamp(l * 0.65 + magLift + wave + bitPulse, 0.0, 1.2);
  }

  void main() {
    vec2 a = aspectV();
    float scale = 22.0;
    vec2 dPtr = (vUv - uPointer) * a;
    float mask = smoothstep(0.52, 0.06, length(dPtr)) * uActive;

    float clockPos = uClick * 0.78;
    float clockEnv = exp(-uClick * 0.85) * step(0.0, uClick);
    float sweep = exp(-abs(vUv.x - clockPos) * 14.0) * clockEnv;
    float energy = clamp(mask + sweep * 1.25, 0.0, 1.0);

    vec3 base = texture2D(uTex, cover(vUv)).rgb;

    // 6-step 3D parallax extrusion raymarch across hexagonal silicon columns
    vec2 viewRay = ((vUv - uPointer) * a * 0.9 + uVelocity * 0.18) / a;
    vec2 hitUv = vUv;
    vec4 hitHx = hexCoords(vUv * a * scale);
    float hitH = 0.0;
    float isSideWall = 0.0;

    for (int i = 0; i < 6; i++) {
      float t = float(i) / 6.0;
      float rayZ = 1.05 - t * 1.05;
      vec2 testUv = vUv - viewRay * t * 0.038 * energy;
      vec4 hx = hexCoords(testUv * a * scale);
      vec2 cUv = testUv - hx.xy / (a * scale);
      float h = pillarHeight(cUv, hx.w, a, clockPos, clockEnv);
      if (h >= rayZ) {
        hitUv = cUv;
        hitHx = hx;
        hitH = h;
        isSideWall = step(0.01, t) * smoothstep(0.14, 0.02, hx.z);
        break;
      }
      hitUv = cUv;
      hitHx = hx;
      hitH = h;
    }

    vec3 cellSample = texture2D(uTex, cover(hitUv)).rgb;
    float cellLuma = luma(cellSample);

    // 4-bit ROM-dump luminance quantization on pillar top face
    float quant = floor(cellLuma * 4.5 + 0.2) / 4.0;
    float bevel = smoothstep(0.075, 0.012, hitHx.z);
    float creviceAO = smoothstep(0.0, 0.14, hitHx.z) * (0.45 + 0.55 * hitH);

    // 3-axis 60-degree bus data packets propagating across the hex lattice
    vec2 hp = hitUv * a * scale;
    float bus1 = abs(fract((hp.x * 0.5 + hp.y * 0.866) * 0.25 - uTime * 0.9) - 0.5);
    float bus2 = abs(fract((hp.x * 0.5 - hp.y * 0.866) * 0.25 + uTime * 0.7) - 0.5);
    float busSignal = smoothstep(0.06, 0.01, min(bus1, bus2)) * bevel;

    // Top face vs dark machined side-wall shading
    vec3 topCol = mix(vec3(0.015), SILVER, quant * 0.85) * creviceAO;
    vec3 sideCol = vec3(0.03, 0.03, 0.035) + SILVER * (0.18 + hitH * 0.25) * max(dot(normalize(hitHx.xy + 0.0001), normalize(uPointer - vUv + 0.0001)), 0.0);
    vec3 pillar = mix(topCol, sideCol, isSideWall * 0.85);

    // Razor silver top bevel + propagating bus traces + crimson CPU interrupt cells
    pillar += SILVER * bevel * (0.24 + hitH * 0.65);
    pillar += BONE * busSignal * 0.85;
    float interruptCell = step(0.87, hitHx.w) * (sweep + smoothstep(0.22, 0.02, length(dPtr)) * uActive);
    pillar += BLOOD * 2.8 * interruptCell * (0.35 + bevel * 0.9);

    vec3 col = mix(base, pillar, energy * 0.95);
    col += SILVER * exp(-abs(vUv.x - clockPos) * 90.0) * clockEnv * 0.6;
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 06 — Structure-Tensor Flow-Aligned Intaglio Engraving & LIC (Ghoul Dex)
const ETCHING = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float mask = smoothstep(0.50, 0.06, r) * uActive;

    float ringD = abs(length((vUv - uClickPos) * a) - uClick * 0.46);
    float ring = exp(-ringD * 20.0) * exp(-uClick * 0.9) * step(0.0, uClick);
    float energy = clamp(mask + ring * 1.15, 0.0, 1.0);

    vec2 uv = cover(vUv);
    vec3 base = texture2D(uTex, uv).rgb;
    float l = luma(base);

    // Compute 2x2 Structure Tensor J = [E F; F G] over a 3-tap neighborhood
    vec2 px = 2.0 / uImg;
    float E = 0.0, F = 0.0, G = 0.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j)) * px * 1.4;
        float gx = luma(texture2D(uTex, uv + o + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uv + o - vec2(px.x, 0.0)).rgb);
        float gy = luma(texture2D(uTex, uv + o + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uv + o - vec2(0.0, px.y)).rgb);
        E += gx * gx;
        F += gx * gy;
        G += gy * gy;
      }
    }

    // Eigenvector of minimum eigenvalue = true dominant tangent flow along the thorns
    float disc = sqrt(max((E - G) * (E - G) + 4.0 * F * F, 0.000001));
    float lambda1 = 0.5 * (E + G + disc);
    float lambda2 = 0.5 * (E + G - disc);
    float coherence = clamp((lambda1 - lambda2) / max(lambda1 + lambda2, 0.0001), 0.0, 1.0);
    vec2 eigGrad = normalize(vec2(lambda1 - G, F) + vec2(0.0001, 0.0));
    vec2 tangent = vec2(-eigGrad.y, eigGrad.x);

    // Flow-aligned Line Integral Convolution (LIC) along the extracted tangent field
    vec2 flowUv = vUv * a;
    float lic = 0.0;
    for (int k = -3; k <= 3; k++) {
      vec2 sp = flowUv + tangent * float(k) * 0.0032;
      lic += noise(sp * 140.0 + uVelocity * 0.4);
    }
    lic /= 7.0;

    // Curvature-following copperplate burin lines (perpendicular to tangent) + cross-hatch
    float coord1 = dot(gl_FragCoord.xy, eigGrad) * 0.95;
    float coord2 = dot(gl_FragCoord.xy, tangent) * 0.95;
    float hatchPrimary = smoothstep(-0.1, 0.35, sin(coord1 + lic * 2.8));
    float hatchCross = smoothstep(-0.1, 0.35, sin(coord2 - lic * 2.2));

    float ink = 1.0;
    ink *= mix(hatchPrimary, 1.0, smoothstep(0.42, 0.80, l));
    ink *= mix(hatchCross, 1.0, smoothstep(0.14, 0.44, l));

    // Anisotropic metallic sheen along thorn ridges
    vec2 lDir = normalize(uPointer - vUv + 0.0001);
    float aniso = pow(1.0 - abs(dot(tangent, lDir)), 6.0) * coherence;
    float ridge = clamp(sqrt(lambda1) * 2.6, 0.0, 1.0);

    vec3 paper = mix(vec3(0.014), mix(BONE, SILVER, 0.62), ink * (0.24 + l * 0.88));
    paper += SILVER * (ridge * 0.72 + aniso * 0.55);
    paper += BLOOD * 2.4 * ridge * coherence * (0.35 + 0.65 * smoothstep(0.38, 0.0, r));

    // Silver-halide Sabattier solarization wave on click
    vec3 sabattier = SILVER * (1.0 - abs(l * 2.0 - 1.0)) * (0.4 + 0.6 * ink) + BLOOD * 1.8 * ridge;
    paper = mix(paper, sabattier, clamp(ring * 0.9, 0.0, 1.0));

    vec3 col = mix(base, paper, energy * 0.95);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 07 — Divergence-Free Curl-Noise Advection & fwidth Cartographic Isolines (Herbarium)
const CONTOUR = /* glsl */ `
  vec2 curlVelocity(vec2 p) {
    float e = 0.025;
    float n1 = fbm(p + vec2(0.0, e));
    float n2 = fbm(p - vec2(0.0, e));
    float n3 = fbm(p + vec2(e, 0.0));
    float n4 = fbm(p - vec2(e, 0.0));
    return vec2((n1 - n2) / (2.0 * e), -(n3 - n4) / (2.0 * e));
  }

  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float mask = smoothstep(0.50, 0.05, r) * uActive;

    float waveD = abs(length((vUv - uClickPos) * a) - uClick * 0.45);
    float wave = exp(-waveD * 16.0) * exp(-uClick * 0.8) * step(0.0, uClick);
    float energy = clamp(mask + wave * 1.2, 0.0, 1.0);

    // Divergence-free curl advection field deflected by pointer velocity
    vec2 curl = curlVelocity(vUv * a * 3.4 + vec2(uTime * 0.14, -uTime * 0.11));
    vec2 advect = (curl * 0.014 + uVelocity * 0.012) * energy;

    vec2 uvBase = cover(vUv);
    vec2 uvFlow = cover(vUv + advect);
    vec3 base = texture2D(uTex, uvBase).rgb;

    // Smooth elevation field from advected botanical silhouette
    vec2 px = 2.8 / uImg;
    float h = luma(texture2D(uTex, uvFlow).rgb) * 0.40;
    h += luma(texture2D(uTex, uvFlow + vec2(px.x, 0.0)).rgb) * 0.15;
    h += luma(texture2D(uTex, uvFlow - vec2(px.x, 0.0)).rgb) * 0.15;
    h += luma(texture2D(uTex, uvFlow + vec2(0.0, px.y)).rgb) * 0.15;
    h += luma(texture2D(uTex, uvFlow - vec2(0.0, px.y)).rgb) * 0.15;

    // Analytic fwidth-normalized topographic isolines (1px crisp everywhere regardless of slope)
    float freq = 14.0;
    float field = h * freq - uTime * 0.32 + wave * 2.2;
    float fw = max(fwidth(field), 0.002);
    float minorLine = 1.0 - smoothstep(0.0, fw * 1.45, abs(fract(field) - 0.5));
    float majorField = field * 0.25;
    float majorLine = 1.0 - smoothstep(0.0, max(fwidth(majorField), 0.002) * 1.8, abs(fract(majorField) - 0.5));

    // Dual-depth parallax micro-bokeh botanical spores
    vec2 pNear = (vUv + advect * 2.2) * a * 44.0;
    vec2 cNear = floor(pNear);
    vec2 fNear = fract(pNear) - 0.5;
    vec2 rNear = hash2(cNear);
    float sporeNear = smoothstep(0.24, 0.04, length(fNear - (rNear - 0.5) * 0.55)) * step(0.68, rNear.x) * step(0.14, h);

    vec2 pFar = (vUv + advect * 0.8 + vec2(0.13, 0.27)) * a * 78.0;
    vec2 cFar = floor(pFar);
    vec2 fFar = fract(pFar) - 0.5;
    vec2 rFar = hash2(cFar);
    float sporeFar = smoothstep(0.28, 0.06, length(fFar - (rFar - 0.5) * 0.5)) * step(0.62, rFar.y) * step(0.10, h);

    vec3 topo = vec3(0.015) + texture2D(uTex, uvFlow).rgb * 0.20;
    topo += BONE * minorLine * (0.32 + h * 0.68);
    topo += SILVER * majorLine * (0.55 + h * 0.75);
    topo += SILVER * sporeNear * (0.65 + wave * 0.9);
    topo += BONE * sporeFar * 0.45;
    topo += BLOOD * 1.5 * majorLine * wave * 0.5;

    vec3 col = mix(base, topo, energy * 0.96);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 08 — Dual-Layer 3D Faceted Obsidian Crystal, Snell Dispersion & Caustics (OSSUARY)
const PRISM = /* glsl */ `
  // Returns vec4(d1, d2 - d1, facetNormal.x, facetNormal.y)
  vec4 voronoiFacet(vec2 p, float drift) {
    vec2 n = floor(p);
    vec2 f = fract(p);
    float d1 = 8.0, d2 = 8.0;
    vec2 bestVec = vec2(0.0);
    vec2 secondVec = vec2(0.0);
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 rnd = hash2(n + g);
        vec2 o = 0.5 + 0.42 * sin(uTime * drift + 6.28318 * rnd);
        vec2 diff = g + o - f;
        float distSq = dot(diff, diff);
        if (distSq < d1) {
          d2 = d1; secondVec = bestVec;
          d1 = distSq; bestVec = diff;
        } else if (distSq < d2) {
          d2 = distSq; secondVec = diff;
        }
      }
    }
    // Exact perpendicular distance to Voronoi cell bisector (Inigo Quilez)
    float edgeDist = dot(0.5 * (bestVec + secondVec), normalize(secondVec - bestVec + vec2(0.0001, 0.0)));
    return vec4(sqrt(d1), edgeDist, bestVec.x, bestVec.y);
  }

  void main() {
    vec2 a = aspectV();
    vec2 d = (vUv - uPointer) * a;
    float r = length(d);
    float mask = smoothstep(0.50, 0.04, r) * uActive;

    float shockD = abs(length((vUv - uClickPos) * a) - uClick * 0.50);
    float shock = exp(-shockD * 18.0) * exp(-uClick * 0.85) * step(0.0, uClick);
    float energy = clamp(mask + shock * 1.25, 0.0, 1.0);

    // Macro obsidian shards + micro internal fracture planes
    vec4 vMacro = voronoiFacet(vUv * a * 6.2, 0.42);
    vec4 vMicro = voronoiFacet(vUv * a * 16.5 + vMacro.zw * 0.6, 0.25);

    // Reconstruct 3D crystal facet normal + Snell's Law 3-wavelength refraction
    vec3 N = normalize(vec3(vMacro.zw * 1.85 + vMicro.zw * 0.45 + uVelocity * 0.35, 1.0));
    vec3 I = normalize(vec3((vUv - uPointer) * a * 0.6, -1.0));
    vec3 refrR = refract(I, N, 1.0 / 1.46);
    vec3 refrG = refract(I, N, 1.0 / 1.52);
    vec3 refrB = refract(I, N, 1.0 / 1.58);

    float dispScale = 0.055 * energy;
    vec3 base = texture2D(uTex, cover(vUv)).rgb;
    vec3 crystal = vec3(
      texture2D(uTex, cover(vUv + refrR.xy * dispScale)).r,
      texture2D(uTex, cover(vUv + refrG.xy * dispScale)).g,
      texture2D(uTex, cover(vUv + refrB.xy * dispScale)).b
    );

    // Beer-Lambert obsidian thickness absorption
    float thickness = clamp(1.0 - vMacro.y * 1.6, 0.0, 1.0);
    vec3 absorb = exp(-vec3(0.45, 0.48, 0.52) * thickness * 1.25);
    crystal *= absorb;

    // Specular diamond bevels + internal caustic light focusing
    vec3 L = normalize(vec3((uPointer - vUv) * a, 0.55));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(N, H), 0.0001), 64.0);
    float fresnel = pow(1.0 - max(dot(N, vec3(0.0, 0.0, 1.0)), 0.0), 3.0);

    float macroEdge = 1.0 - smoothstep(0.008, 0.042, vMacro.y);
    float microEdge = (1.0 - smoothstep(0.006, 0.032, vMicro.y)) * 0.45;
    float caustic = pow(max(1.0 - vMacro.y * 2.2, 0.0001), 6.0) * (0.4 + shock * 1.4);

    // Desaturate into smoked obsidian + razor silver/bone/blood optical highlights
    crystal = mix(crystal, vec3(luma(crystal)) * SILVER, 0.42);
    crystal += thinFilm(max(dot(N, vec3(0.0, 0.0, 1.0)), 0.0), 1.6 + vMacro.x) * fresnel * 0.55;
    crystal += SILVER * (macroEdge * (0.72 + shock * 0.9) + microEdge * 0.4 + spec * 1.4);
    crystal += mix(BONE, BLOOD * 2.2, step(0.55, vMacro.x)) * caustic * 0.55;

    vec3 col = mix(base, crystal, energy * 0.96);
    gl_FragColor = vec4(col + grain(), 1.0);
  }
`;

// 09 — Hierarchical 4-Level Adaptive Quadtree (Alpha-Beta Pruning Visualized, Puissance 4 IA)
const GRID = /* glsl */ `
  void main() {
    vec2 a = aspectV();
    vec2 baseGrid = vec2(7.0, 6.0);
    vec2 uv = cover(vUv);
    vec3 base = texture2D(uTex, uv).rgb;

    float lockFlash = exp(-uClick * 2.4) * step(0.0, uClick);
    float energy = clamp(uActive * 0.95 + lockFlash, 0.0, 1.0);

    // 4-level hierarchical adaptive quadtree subdivision driven by cursor depth + local contrast
    vec2 curGrid = baseGrid;
    vec2 cell = floor(vUv * curGrid);
    vec2 f = fract(vUv * curGrid);
    float depthLevel = 0.0;

    for (int lvl = 0; lvl < 3; lvl++) {
      vec2 cCenter = (cell + 0.5) / curGrid;
      float dCursor = length((cCenter - uPointer) * a);
      float dClick = length((cCenter - uClickPos) * a);

      // Estimate local luminance contrast inside this node (variance heuristic)
      vec2 stepUv = 0.25 / curGrid;
      float l0 = luma(texture2D(uTex, cover(cCenter + vec2(stepUv.x, stepUv.y))).rgb);
      float l1 = luma(texture2D(uTex, cover(cCenter - vec2(stepUv.x, stepUv.y))).rgb);
      float l2 = luma(texture2D(uTex, cover(cCenter + vec2(stepUv.x, -stepUv.y))).rgb);
      float l3 = luma(texture2D(uTex, cover(cCenter - vec2(stepUv.x, -stepUv.y))).rgb);
      float variance = max(max(l0, l1), max(l2, l3)) - min(min(l0, l1), min(l2, l3));

      float radius = 0.44 / pow(1.75, float(lvl));
      float clickWave = exp(-abs(dClick - uClick * 0.48) * 14.0) * lockFlash;
      bool shouldSplit = (dCursor < radius && uActive > 0.05) || (variance > 0.24 - float(lvl) * 0.02 && dCursor < radius * 1.65) || (clickWave > 0.35);

      if (shouldSplit) {
        curGrid *= 2.0;
        cell = floor(vUv * curGrid);
        f = fract(vUv * curGrid);
        depthLevel += 1.0;
      } else {
        break;
      }
    }

    vec2 leafCenter = (cell + 0.5) / curGrid;
    float leafLuma = luma(texture2D(uTex, cover(leafCenter)).rgb);

    // Crisp adaptive cell borders scaled by subdivision depth
    float bw = 0.028 * (1.0 + depthLevel * 0.35);
    float border = max(
      smoothstep(bw, bw * 0.25, min(f.x, 1.0 - f.x)),
      smoothstep(bw, bw * 0.25, min(f.y, 1.0 - f.y))
    );

    // Registration corner ticks inside deeper leaf nodes
    float corner = step(0.84, max(abs(f.x - 0.5) * 2.0, abs(f.y - 0.5) * 2.0)) * border;

    // Active top-level 7x6 column highlight (Connect Four evaluation column)
    vec2 rootCell = floor(vUv * baseGrid);
    vec2 ptrRoot = floor(uPointer * baseGrid);
    float activeCol = 1.0 - step(0.5, abs(rootCell.x - ptrRoot.x));

    // Procedural heuristic score bar at the bottom of leaf cells
    float barMask = step(f.y, 0.11) * step(0.12, f.x) * step(f.x, 0.12 + leafLuma * 0.76) * step(1.5, depthLevel);

    // Precision crosshair + click depth-first search drop
    vec2 dc = abs(vUv - uPointer) * a;
    float crossHair = (exp(-dc.x * 280.0) + exp(-dc.y * 280.0)) * exp(-length(dc) * 4.5) * uActive;
    float dropY = 1.0 - fract(uClick * 0.85);
    float dropBeam = exp(-abs(vUv.y - dropY) * 28.0) * exp(-abs(vUv.x - uClickPos.x) * 16.0) * lockFlash;

    vec3 tac = base * mix(1.0, 0.58, energy);
    tac += SILVER * border * (0.15 + depthLevel * 0.16 + activeCol * 0.18) * energy;
    tac += BONE * (corner * 0.55 + barMask * 0.75) * energy;
    tac += BONE * activeCol * 0.07 * uActive;
    tac += SILVER * crossHair * 0.75;
    // Critical pruned / leaf-lock highlight in surgical crimson
    float leafLock = step(2.5, depthLevel) * step(0.52, leafLuma);
    tac += BLOOD * 2.4 * (leafLock * 0.35 + dropBeam * 0.95) * energy;
    tac += SILVER * dropBeam * 0.85;

    vec3 col = mix(base, tac, energy);
    gl_FragColor = vec4(col + grain(), 1.0);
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
  scan: 2.8,
  dither: 4,
  mercury: 3.2,
  hexgrid: 2.6,
  etching: 2.5,
  contour: 3.0,
  prism: 2.8,
  grid: 2.4,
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
      uVelocity: { value: new THREE.Vector2(0, 0) },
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
    const prevPointer = new THREE.Vector2(0.5, 0.5);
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
      prevPointer.set(p.x, p.y);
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
      const velMag = uniforms.uVelocity.value.lengthSq();
      const animating =
        needsFrame || targetActive > 0 || active > 0.003 || velMag > 0.0004 || clickT < life;
      if (!animating) return;
      needsFrame = false;

      uniforms.uTime.value += dt;
      prevPointer.copy(uniforms.uPointer.value);
      uniforms.uPointer.value.lerp(target, 0.16);
      const invDt = dt > 0.001 ? 1 / dt : 60;
      const vx = Math.max(-2.5, Math.min(2.5, (uniforms.uPointer.value.x - prevPointer.x) * invDt * 0.12));
      const vy = Math.max(-2.5, Math.min(2.5, (uniforms.uPointer.value.y - prevPointer.y) * invDt * 0.12));
      uniforms.uVelocity.value.x += (vx - uniforms.uVelocity.value.x) * 0.22;
      uniforms.uVelocity.value.y += (vy - uniforms.uVelocity.value.y) * 0.22;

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
