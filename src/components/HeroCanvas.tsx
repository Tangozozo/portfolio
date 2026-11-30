"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const PARTICLE_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uShock;
  uniform float uPixelRatio;

  attribute float aLuma;
  attribute float aSeed;

  varying float vLuma;
  varying float vEnergy;

  void main() {
    vec3 pos = position;

    // Subtle organic breathing on Z axis
    pos.z += sin(uTime * 1.4 + aSeed * 6.2831) * 0.018;

    // Pointer repulsion in normalized plane coordinates
    vec2 toPoint = pos.xy - uPointer;
    float dist = length(toPoint);
    float radius = 0.42;
    float influence = smoothstep(radius, 0.0, dist) * uPointerActive;

    vec2 dir = dist > 0.0001 ? toPoint / dist : vec2(cos(aSeed * 6.28), sin(aSeed * 6.28));

    // Tangential swirl + radial push + 3D Z-lift
    vec2 tangent = vec2(-dir.y, dir.x);
    float push = influence * influence * 0.34;
    pos.xy += dir * push + tangent * influence * 0.14 * sin(aSeed * 12.0 + uTime * 2.0);
    pos.z += influence * (0.48 + aLuma * 0.35);

    // Click shockwave impulse: explosive 3D radial burst that reforms cleanly
    float shockWave = sin(uShock * 3.14159);
    float shockAngle = aSeed * 6.28318;
    vec3 burstDir = normalize(vec3(cos(shockAngle), sin(shockAngle), (aSeed - 0.5) * 1.8));
    pos += burstDir * shockWave * (0.55 + aLuma * 0.45);

    vLuma = aLuma;
    vEnergy = clamp(influence * 1.35 + shockWave * 1.15, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Crisp DPR-aware point size scaled by image luminance + displacement energy
    float baseSize = mix(1.35, 3.6, aLuma) + vEnergy * 1.4;
    gl_PointSize = baseSize * uPixelRatio * (2.6 / max(-mvPosition.z, 0.8));
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  varying float vLuma;
  varying float vEnergy;

  void main() {
    // Soft circular particle sprite with crisp core
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float alpha = smoothstep(0.5, 0.14, r);

    vec3 darkSilver = vec3(0.28, 0.28, 0.30);
    vec3 sterling = vec3(0.93, 0.925, 0.90);
    vec3 bone = vec3(0.80, 0.75, 0.66);
    vec3 driedBlood = vec3(0.72, 0.10, 0.15);

    vec3 baseColor = mix(darkSilver, sterling, smoothstep(0.08, 0.85, vLuma));
    baseColor = mix(baseColor, bone, 0.22);

    // Displaced high-energy particles catch a subtle dried-crimson & silver glint
    vec3 color = mix(baseColor, mix(sterling, driedBlood, 0.58), vEnergy * 0.78);

    float finalAlpha = alpha * (0.35 + vLuma * 0.65 + vEnergy * 0.25);
    gl_FragColor = vec4(color, clamp(finalAlpha, 0.0, 1.0));
  }
`;

export interface ParticleTelemetry {
  fps: number;
  particles: number;
  x: string;
  y: string;
}

interface HeroCanvasProps {
  shockTrigger: number;
  onTelemetry?: (data: ParticleTelemetry) => void;
}

export function HeroCanvas({ shockTrigger, onTelemetry }: HeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;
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

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerActive: { value: 0 },
      uShock: { value: 0 },
      uPixelRatio: { value: dpr },
    };

    let points: THREE.Points | null = null;
    let geometry: THREE.BufferGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let particleCount = 0;
    let disposed = false;

    // Sample the validated Chrome Hardware / Safety Pins image ONCE into a single GPU BufferGeometry
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.src = "/images/hero-chrome-hardware.jpg";
    img.onload = () => {
      if (disposed) return;

      const cols = 148;
      const rows = 112;
      const offscreen = document.createElement("canvas");
      offscreen.width = cols;
      offscreen.height = rows;
      const ctx = offscreen.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      // Center-crop image into offscreen sampler
      const imgAspect = img.naturalWidth / Math.max(img.naturalHeight, 1);
      const targetAspect = cols / rows;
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

      const posList: number[] = [];
      const lumaList: number[] = [];
      const seedList: number[] = [];

      const planeW = 2.55;
      const planeH = planeW / targetAspect;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = (y * cols + x) * 4;
          const lum =
            (pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114) /
            255;

          // Keep visible silver/leather structure, skip pure pitch-black void for max GPU efficiency
          if (lum < 0.045) continue;

          const px = (x / (cols - 1) - 0.5) * planeW;
          const py = -(y / (rows - 1) - 0.5) * planeH;
          const pz = (lum - 0.5) * 0.18;

          posList.push(px, py, pz);
          lumaList.push(lum);
          seedList.push(Math.random());
        }
      }

      particleCount = lumaList.length;

      geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(posList, 3)
      );
      geometry.setAttribute(
        "aLuma",
        new THREE.Float32BufferAttribute(lumaList, 1)
      );
      geometry.setAttribute(
        "aSeed",
        new THREE.Float32BufferAttribute(seedList, 1)
      );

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
    };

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
    let currentFps = 60;
    let lastCoords = { x: "0.00", y: "0.00" };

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
      // Map NDC to world plane coordinates at z=0
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const halfW = halfH * camera.aspect;
      targetPointer.set(nx * halfW, ny * halfH);
      targetActive = 1;
      lastCoords = {
        x: ((nx + 1) * 0.5).toFixed(2),
        y: ((ny + 1) * 0.5).toFixed(2),
      };
    };

    const handlePointerLeave = () => {
      targetActive = 0;
    };

    const handleClick = () => {
      shockRunning = true;
      shockProgress = 0;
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

      // Subtle 3D tilt of the particle cloud toward cursor
      if (points) {
        const tx = -uniforms.uPointer.value.y * 0.08 * uniforms.uPointerActive.value;
        const ty = uniforms.uPointer.value.x * 0.08 * uniforms.uPointerActive.value;
        points.rotation.x += (tx - points.rotation.x) * 0.06;
        points.rotation.y += (ty - points.rotation.y) * 0.06;
      }

      renderer.render(scene, camera);

      // Live FPS telemetry sampled every 400ms (zero overhead)
      fpsFrames++;
      if (now - fpsLastSample >= 400) {
        currentFps = Math.min(
          144,
          Math.round((fpsFrames * 1000) / (now - fpsLastSample))
        );
        fpsFrames = 0;
        fpsLastSample = now;
        telemetryRef.current?.({
          fps: currentFps,
          particles: particleCount,
          x: lastCoords.x,
          y: lastCoords.y,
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
      {/* Static fallback for reduced motion, SSR, or WebGL unavailable */}
      <div
        className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${
          webglReady ? "opacity-0" : "opacity-85"
        }`}
        style={{ backgroundImage: "url('/images/hero-chrome-hardware.jpg')" }}
      />
    </div>
  );
}
