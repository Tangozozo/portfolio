"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { modulateAmbient, playImpulse } from "@/lib/sound";

export type ImageEffect = "relight" | "bleed" | "dither" | "mercury";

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
  uniform float uBleed;
  varying vec2 vUv;

  vec2 aspectV() { return vec2(uRes.x / max(uRes.y, 1.0), 1.0); }

  vec2 cover(vec2 uv) {
    float s = uRes.x / max(uRes.y, 1.0);
    float i = uImg.x / max(uImg.y, 1.0);
    vec2 sc = vec2(1.0);
    if (s > i) sc.y = i / s; else sc.x = s / i;
    return (uv - 0.5) * sc + 0.5;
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

// 02 — Forged thorns: dried blood seeps along the metal edges and drips down from the cursor
const BLEED = /* glsl */ `
  void main() {
    vec2 uv = cover(vUv);
    vec2 px = 1.4 / uImg;
    vec3 base = texture2D(uTex, uv).rgb;
    float h = luma(base);
    float gx = luma(texture2D(uTex, uv + vec2(px.x, 0.0)).rgb) - luma(texture2D(uTex, uv - vec2(px.x, 0.0)).rgb);
    float gy = luma(texture2D(uTex, uv + vec2(0.0, px.y)).rgb) - luma(texture2D(uTex, uv - vec2(0.0, px.y)).rgb);
    float edge = clamp(length(vec2(gx, gy)) * 3.0, 0.0, 1.0);

    vec2 d = (vUv - uPointer) * aspectV();
    float colN = noise(vec2(vUv.x * 55.0, 0.0)) * 0.65 + noise(vec2(vUv.x * 160.0, 7.0)) * 0.35;
    float below = max(-d.y, 0.0);
    float dripLen = colN * 0.6 * uBleed;
    float drip = smoothstep(dripLen, dripLen - 0.06, below)
               * smoothstep(0.05 + colN * 0.06, 0.0, abs(d.x)) * step(d.y, 0.02);
    float pool = smoothstep(0.24 * uBleed + 0.03, 0.0, length(d) + (noise(vUv * 30.0) - 0.5) * 0.05);
    float blood = clamp(max(pool * (0.35 + edge * 1.8), drip * (0.55 + h)) * uActive * 1.15, 0.0, 1.0);

    // Click: spatter that dries and fades
    vec2 cd = (vUv - uClickPos) * aspectV();
    float spat = step(0.8, noise(vUv * 95.0 + uClickPos * 40.0))
               * smoothstep(0.38, 0.0, length(cd)) * smoothstep(0.0, 0.08, uClick) * exp(-uClick * 0.55);
    blood = max(blood, spat);

    vec3 gray = vec3(h) * 0.85;
    vec3 col = mix(base, gray, 0.25 * uActive);
    vec3 stain = base * vec3(1.15, 0.12, 0.16) + BLOOD * 0.6;
    col = mix(col, stain, blood);
    col += vec3(1.0, 0.7, 0.7) * pow(h, 6.0) * blood * 0.5; // wet gloss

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

const EFFECTS: Record<ImageEffect, string> = {
  relight: RELIGHT,
  bleed: BLEED,
  dither: DITHER,
  mercury: MERCURY,
};

// Seconds of animation each click/burst keeps alive before going idle
const CLICK_LIFE: Record<ImageEffect, number> = {
  relight: 0.8,
  bleed: 5,
  dither: 4,
  mercury: 3,
};

interface ReactiveImageProps {
  src: string;
  effect: ImageEffect;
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
      uBleed: { value: 0 },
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
    let bleed = 0;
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
        needsFrame || targetActive > 0 || active > 0.003 || clickT < life || bleed > 0.003;
      if (!animating) return;
      needsFrame = false;

      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(target, 0.16);
      uniforms.uActive.value += (targetActive - active) * 0.09;
      if (clickT < life) clickT += dt;
      uniforms.uClick.value = clickT < life ? clickT : 99;
      bleed = Math.min(Math.max(bleed + (targetActive ? dt * 0.38 : -dt * 0.5), 0), 1);
      uniforms.uBleed.value = bleed;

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
  }, [src, effect, burstOnEnter]);

  return (
    <div
      ref={ref}
      className="absolute inset-0 cursor-crosshair transition-opacity duration-500"
      style={{ opacity: ready ? 1 : 0 }}
    />
  );
}
