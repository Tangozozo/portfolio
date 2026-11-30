"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { playImpulse } from "@/lib/sound";

const MORPH_SOURCES = [
  "/images/hero-chrome-hardware.jpg",
  "/images/ghoul-dex-thorns.jpg",
  "/images/vinted-xray-lily.jpg",
] as const;

const PARTICLE_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uShock;
  uniform float uPixelRatio;
  uniform vec3 uWeights;
  uniform float uMorphEnergy;

  attribute vec3 aPos1;
  attribute vec3 aPos2;
  attribute float aLuma0;
  attribute float aLuma1;
  attribute float aLuma2;
  attribute float aSeed;

  varying float vLuma;
  varying float vEnergy;

  void main() {
    // 100% GPU morph across 3 pre-sampled moodboard artworks in 1 single draw call
    vec3 pos = position * uWeights.x + aPos1 * uWeights.y + aPos2 * uWeights.z;
    float luma = aLuma0 * uWeights.x + aLuma1 * uWeights.y + aLuma2 * uWeights.z;

    // 3D spiral dispersion during artwork morphing
    float swirl = uMorphEnergy * (0.45 + aSeed * 0.65);
    float angle = aSeed * 6.28318 + uTime * 1.6;
    pos.x += cos(angle) * swirl * 0.24;
    pos.y += sin(angle) * swirl * 0.24;
    pos.z += sin(aSeed * 12.566 + uTime) * swirl * 0.72;

    // Subtle breathing on Z axis
    pos.z += sin(uTime * 1.3 + aSeed * 6.2831) * 0.016;

    // Pointer repulsion + swirl + 3D Z-lift
    vec2 toPoint = pos.xy - uPointer;
    float dist = length(toPoint);
    float radius = 0.44;
    float influence = smoothstep(radius, 0.0, dist) * uPointerActive;

    vec2 dir = dist > 0.0001 ? toPoint / dist : vec2(cos(angle), sin(angle));
    vec2 tangent = vec2(-dir.y, dir.x);
    float push = influence * influence * 0.34;
    pos.xy += dir * push + tangent * influence * 0.14 * sin(aSeed * 10.0 + uTime * 2.0);
    pos.z += influence * (0.46 + luma * 0.35);

    // Click shockwave impulse
    float shockWave = sin(uShock * 3.14159);
    vec3 burstDir = normalize(vec3(cos(angle), sin(angle), (aSeed - 0.5) * 1.8));
    pos += burstDir * shockWave * (0.55 + luma * 0.42);

    vLuma = luma;
    vEnergy = clamp(influence * 1.3 + shockWave * 1.15 + uMorphEnergy * 0.9, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Cull near-black void pixels cleanly by scaling them to 0
    float visibility = smoothstep(0.035, 0.12, luma);
    float baseSize = mix(1.25, 3.6, luma) + vEnergy * 1.35;
    gl_PointSize = visibility * baseSize * uPixelRatio * (2.6 / max(-mvPosition.z, 0.8));
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  varying float vLuma;
  varying float vEnergy;

  void main() {
    if (vLuma < 0.035) discard;

    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float alpha = smoothstep(0.5, 0.14, r);

    vec3 darkSilver = vec3(0.26, 0.26, 0.29);
    vec3 sterling = vec3(0.93, 0.925, 0.90);
    vec3 bone = vec3(0.80, 0.75, 0.66);
    vec3 driedBlood = vec3(0.72, 0.10, 0.15);

    vec3 baseColor = mix(darkSilver, sterling, smoothstep(0.08, 0.85, vLuma));
    baseColor = mix(baseColor, bone, 0.22);

    // High-energy displaced / morphing particles catch a dried-crimson & silver glint
    vec3 color = mix(baseColor, mix(sterling, driedBlood, 0.55), vEnergy * 0.78);

    float finalAlpha = alpha * (0.3 + vLuma * 0.7 + vEnergy * 0.25);
    gl_FragColor = vec4(color, clamp(finalAlpha, 0.0, 1.0));
  }
`;

export interface ParticleTelemetry {
  fps: number;
  frameMs: string;
  particles: number;
}

interface HeroCanvasProps {
  activeShape: 0 | 1 | 2;
  shockTrigger: number;
  onTelemetry?: (data: ParticleTelemetry) => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function sampleImageToBuffers(
  img: HTMLImageElement,
  cols: number,
  rows: number,
  planeW: number
): { positions: Float32Array; lumas: Float32Array } {
  const offscreen = document.createElement("canvas");
  offscreen.width = cols;
  offscreen.height = rows;
  const ctx = offscreen.getContext("2d", { willReadFrequently: true });

  const total = cols * rows;
  const positions = new Float32Array(total * 3);
  const lumas = new Float32Array(total);
  if (!ctx) return { positions, lumas };

  const targetAspect = cols / rows;
  const imgAspect = img.naturalWidth / Math.max(img.naturalHeight, 1);
  let sx = 0,
    sy = 0,
    sw = img.naturalWidth,
    sh = img.naturalHeight;

  if (imgAspect > targetAspect) {
    sw = img.naturalHeight * targetAspect;
    sx = (img.naturalWidth - sw) * 0.5;
  } else {
    sh = img.naturalWidth / targetAspect;
    sy = (img.naturalHeight - sh) * 0.5;
  }

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
  const pixels = ctx.getImageData(0, 0, cols, rows).data;

  const planeH = planeW / targetAspect;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const idx = y * cols + x;
      const p = idx * 4;
      const lum =
        (pixels[p] * 0.299 + pixels[p + 1] * 0.587 + pixels[p + 2] * 0.114) /
        255;

      positions[idx * 3] = (x / (cols - 1) - 0.5) * planeW;
      positions[idx * 3 + 1] = -(y / (rows - 1) - 0.5) * planeH;
      positions[idx * 3 + 2] = (lum - 0.5) * 0.2;
      lumas[idx] = lum;
    }
  }

  return { positions, lumas };
}

export function HeroCanvas({
  activeShape,
  shockTrigger,
  onTelemetry,
}: HeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;

  const targetShapeRef = useRef<0 | 1 | 2>(activeShape);
  targetShapeRef.current = activeShape;

  const triggerShockRef = useRef(false);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    if (shockTrigger > 0) {
      triggerShockRef.current = true;
    }
  }, [shockTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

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
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x020203, 1);
    renderer.domElement.className = "h-full w-full block cursor-crosshair";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      20
    );
    camera.position.set(0, 0, 2.75);

    const weights = new THREE.Vector3(1, 0, 0);
    const targetWeights = new THREE.Vector3(1, 0, 0);

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerActive: { value: 0 },
      uShock: { value: 0 },
      uPixelRatio: { value: dpr },
      uWeights: { value: weights },
      uMorphEnergy: { value: 0 },
    };

    let points: THREE.Points | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let particleCount = 0;
    let disposed = false;

    const cols = 144;
    const rows = 108;
    const total = cols * rows;

    Promise.all(MORPH_SOURCES.map(loadImage))
      .then((images) => {
        if (disposed) return;

        const b0 = sampleImageToBuffers(images[0], cols, rows, 2.55);
        const b1 = sampleImageToBuffers(images[1], cols, rows, 2.55);
        const b2 = sampleImageToBuffers(images[2], cols, rows, 2.55);

        const seeds = new Float32Array(total);
        for (let i = 0; i < total; i++) {
          seeds[i] = Math.random();
        }

        particleCount = total;

        geometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position",
          new THREE.BufferAttribute(b0.positions, 3)
        );
        geometry.setAttribute(
          "aPos1",
          new THREE.BufferAttribute(b1.positions, 3)
        );
        geometry.setAttribute(
          "aPos2",
          new THREE.BufferAttribute(b2.positions, 3)
        );
        geometry.setAttribute("aLuma0", new THREE.BufferAttribute(b0.lumas, 1));
        geometry.setAttribute("aLuma1", new THREE.BufferAttribute(b1.lumas, 1));
        geometry.setAttribute("aLuma2", new THREE.BufferAttribute(b2.lumas, 1));
        geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

        material = new THREE.ShaderMaterial({
          vertexShader: PARTICLE_VERT,
          fragmentShader: PARTICLE_FRAG,
          uniforms,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });

        points = new THREE.Points(geometry, material);
        scene.add(points);
        setWebglReady(true);
      })
      .catch(() => {
        // Fallback static image remains visible
      });

    const targetPointer = new THREE.Vector2(0, 0);
    let targetActive = 0;
    let shockProgress = 0;
    let shockRunning = false;
    let isVisible = true;
    let isContextLost = false;
    let rafId = 0;
    let lastTime = performance.now();
    let fpsFrames = 0;
    let fpsLastSample = performance.now();

    const handleResize = () => {
      if (!container || isContextLost) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!inside) {
        targetActive = 0;
        return;
      }

      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const halfH =
        Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) *
        camera.position.z;
      const halfW = halfH * camera.aspect;
      targetPointer.set(nx * halfW, ny * halfH);
      targetActive = 1;
    };

    const handlePointerLeave = () => {
      targetActive = 0;
    };

    const handleClick = () => {
      shockRunning = true;
      shockProgress = 0;
      playImpulse();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      setWebglReady(false);
    };

    const handleVisibilityChange = () => {
      lastTime = performance.now();
      fpsLastSample = lastTime;
      fpsFrames = 0;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) lastTime = performance.now();
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    container.addEventListener("pointerleave", handlePointerLeave);
    renderer.domElement.addEventListener("click", handleClick);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || document.hidden || isContextLost) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(targetPointer, 0.14);
      uniforms.uPointerActive.value +=
        (targetActive - uniforms.uPointerActive.value) * 0.1;

      // Smooth 3-state GPU morph weights
      const s = targetShapeRef.current;
      targetWeights.set(s === 0 ? 1 : 0, s === 1 ? 1 : 0, s === 2 ? 1 : 0);
      weights.lerp(targetWeights, 0.075);
      const morphDist = weights.distanceTo(targetWeights);
      uniforms.uMorphEnergy.value = Math.min(morphDist * 1.4, 1.0);

      if (triggerShockRef.current) {
        triggerShockRef.current = false;
        shockRunning = true;
        shockProgress = 0;
      }

      if (shockRunning) {
        shockProgress += dt * 1.15;
        if (shockProgress >= 1.0) {
          shockProgress = 0;
          shockRunning = false;
        }
        uniforms.uShock.value = shockProgress;
      } else {
        uniforms.uShock.value = 0;
      }

      if (points) {
        const tx =
          -uniforms.uPointer.value.y * 0.08 * uniforms.uPointerActive.value;
        const ty =
          uniforms.uPointer.value.x * 0.08 * uniforms.uPointerActive.value;
        points.rotation.x += (tx - points.rotation.x) * 0.06;
        points.rotation.y += (ty - points.rotation.y) * 0.06;
      }

      renderer.render(scene, camera);

      fpsFrames++;
      if (now - fpsLastSample >= 400) {
        const elapsed = now - fpsLastSample;
        const fps = Math.min(144, Math.round((fpsFrames * 1000) / elapsed));
        const frameMs = (elapsed / Math.max(fpsFrames, 1)).toFixed(1);
        fpsFrames = 0;
        fpsLastSample = now;
        telemetryRef.current?.({
          fps,
          frameMs,
          particles: particleCount,
        });
      }
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      renderer.domElement.removeEventListener("click", handleClick);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLost
      );
      geometry?.dispose();
      material?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-[var(--bg)]"
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${
          webglReady ? "opacity-0" : "opacity-85"
        }`}
        style={{ backgroundImage: `url('${MORPH_SOURCES[activeShape]}')` }}
      />
    </div>
  );
}
