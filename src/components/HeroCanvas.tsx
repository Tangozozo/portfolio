"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { modulateAmbient, playImpulse } from "@/lib/sound";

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
    vec3 pos = position * uWeights.x + aPos1 * uWeights.y + aPos2 * uWeights.z;
    float luma = aLuma0 * uWeights.x + aLuma1 * uWeights.y + aLuma2 * uWeights.z;

    float swirl = uMorphEnergy * (0.45 + aSeed * 0.65);
    float angle = aSeed * 6.28318 + uTime * 1.6;
    pos.x += cos(angle) * swirl * 0.24;
    pos.y += sin(angle) * swirl * 0.24;
    pos.z += sin(aSeed * 12.566 + uTime) * swirl * 0.72;

    pos.z += sin(uTime * 1.3 + aSeed * 6.2831) * 0.016;

    vec2 toPoint = pos.xy - uPointer;
    float dist = length(toPoint);
    float radius = 0.44;
    float influence = smoothstep(radius, 0.0, dist) * uPointerActive;

    vec2 dir = dist > 0.0001 ? toPoint / dist : vec2(cos(angle), sin(angle));
    vec2 tangent = vec2(-dir.y, dir.x);
    float push = influence * influence * 0.34;
    pos.xy += dir * push + tangent * influence * 0.14 * sin(aSeed * 10.0 + uTime * 2.0);
    pos.z += influence * (0.46 + luma * 0.35);

    float shockWave = sin(uShock * 3.14159);
    vec3 burstDir = normalize(vec3(cos(angle), sin(angle), (aSeed - 0.5) * 1.8));
    pos += burstDir * shockWave * (0.55 + luma * 0.42);

    vLuma = luma;
    vEnergy = clamp(influence * 1.3 + shockWave * 1.15 + uMorphEnergy * 0.9, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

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
    vec3 color = mix(baseColor, mix(sterling, driedBlood, 0.55), vEnergy * 0.78);

    float finalAlpha = alpha * (0.3 + vLuma * 0.7 + vEnergy * 0.25);
    gl_FragColor = vec4(color, clamp(finalAlpha, 0.0, 1.0));
  }
`;

// Real-time draped black leather / silk cloth shader (Rick Owens / Yohji mood)
const CLOTH_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uShock;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vFold;
  varying float vEnergy;

  float clothHeight(vec2 p, float t, vec2 ptr, float active, float shock) {
    // Draped heavy fabric folds
    float fold1 = sin(p.x * 3.1 + t * 0.95 + cos(p.y * 1.8 - t * 0.5) * 0.9) * 0.14;
    float fold2 = cos(p.y * 2.6 - p.x * 1.4 - t * 0.75) * 0.11;
    float fold3 = sin((p.x + p.y) * 5.2 + t * 1.3) * 0.035;

    // Interactive finger press / drape indentation at pointer
    float dist = length(p - ptr);
    float press = -exp(-dist * 3.2) * 0.38 * active;
    float ripple = exp(-dist * 2.2) * sin(dist * 14.0 - t * 5.5) * 0.09 * active;

    // Shockwave whip across the fabric on click
    float wave = sin(shock * 3.14159) * sin(dist * 9.0 - shock * 12.0) * 0.22;

    return fold1 + fold2 + fold3 + press + ripple + wave;
  }

  void main() {
    vec3 pos = position;
    float eps = 0.025;

    float h = clothHeight(pos.xy, uTime, uPointer, uPointerActive, uShock);
    float hx = clothHeight(pos.xy + vec2(eps, 0.0), uTime, uPointer, uPointerActive, uShock);
    float hy = clothHeight(pos.xy + vec2(0.0, eps), uTime, uPointer, uPointerActive, uShock);

    pos.z += h;

    vec3 n = normalize(vec3((h - hx) / eps, (h - hy) / eps, 1.0));
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);

    vNormal = normalize(mat3(modelMatrix) * n);
    vWorldPos = worldPos.xyz;
    vFold = h;
    float dist = length(pos.xy - uPointer);
    vEnergy = clamp(exp(-dist * 2.6) * uPointerActive + sin(uShock * 3.14159) * 0.85, 0.0, 1.0);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const CLOTH_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vFold;
  varying float vEnergy;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    vec3 keyDir = normalize(vec3(-0.5 + uPointer.x * 0.6, 0.75 + uPointer.y * 0.5, 0.7));
    vec3 rimDir = normalize(vec3(0.8, -0.4, 0.35));

    float diff = max(dot(N, keyDir), 0.0);
    // Anisotropic-like leather sheen
    float spec = pow(max(dot(reflect(-keyDir, N), V), 0.0), 26.0);
    float specWide = pow(max(dot(reflect(-keyDir, N), V), 0.0), 6.0);
    float rimSpec = pow(max(dot(reflect(-rimDir, N), V), 0.0), 14.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    vec3 pitchBlack = vec3(0.012, 0.012, 0.015);
    vec3 matteLeather = vec3(0.085, 0.084, 0.092);
    vec3 sterling = vec3(0.90, 0.90, 0.92);
    vec3 bone = vec3(0.80, 0.75, 0.66);
    vec3 driedBlood = vec3(0.68, 0.08, 0.13);

    vec3 color = mix(pitchBlack, matteLeather, diff * 0.85 + smoothstep(-0.2, 0.25, vFold) * 0.25);
    color += bone * specWide * 0.18;
    color += sterling * spec * 0.65;
    color += mix(bone, driedBlood, 0.48) * rimSpec * (0.35 + vEnergy * 0.45);
    color += sterling * fresnel * 0.34;

    // Fine leather pebble grain
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.022;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export type HeroMode = 0 | 1 | 2 | 3;

export interface ParticleTelemetry {
  fps: number;
  frameMs: string;
  particles: number;
  modeLabel: string;
}

interface HeroCanvasProps {
  activeShape: HeroMode;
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

  const targetShapeRef = useRef<HeroMode>(activeShape);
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
        antialias: true,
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

    const sharedPointer = new THREE.Vector2(0, 0);
    const particleUniforms = {
      uTime: { value: 0 },
      uPointer: { value: sharedPointer },
      uPointerActive: { value: 0 },
      uShock: { value: 0 },
      uPixelRatio: { value: dpr },
      uWeights: { value: weights },
      uMorphEnergy: { value: 0 },
    };

    const clothUniforms = {
      uTime: { value: 0 },
      uPointer: { value: sharedPointer },
      uPointerActive: { value: 0 },
      uShock: { value: 0 },
    };

    // Real-time 3D draped black leather cloth mesh (mode 3)
    const clothGeo = new THREE.PlaneGeometry(3.2, 2.6, 110, 90);
    const clothMat = new THREE.ShaderMaterial({
      vertexShader: CLOTH_VERT,
      fragmentShader: CLOTH_FRAG,
      uniforms: clothUniforms,
      side: THREE.DoubleSide,
    });
    const clothMesh = new THREE.Mesh(clothGeo, clothMat);
    clothMesh.visible = targetShapeRef.current === 3;
    scene.add(clothMesh);

    let points: THREE.Points | null = null;
    let particleGeo: THREE.BufferGeometry | null = null;
    let particleMat: THREE.ShaderMaterial | null = null;
    let particleCount = 15552;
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

        particleGeo = new THREE.BufferGeometry();
        particleGeo.setAttribute(
          "position",
          new THREE.BufferAttribute(b0.positions, 3)
        );
        particleGeo.setAttribute(
          "aPos1",
          new THREE.BufferAttribute(b1.positions, 3)
        );
        particleGeo.setAttribute(
          "aPos2",
          new THREE.BufferAttribute(b2.positions, 3)
        );
        particleGeo.setAttribute("aLuma0", new THREE.BufferAttribute(b0.lumas, 1));
        particleGeo.setAttribute("aLuma1", new THREE.BufferAttribute(b1.lumas, 1));
        particleGeo.setAttribute("aLuma2", new THREE.BufferAttribute(b2.lumas, 1));
        particleGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

        particleMat = new THREE.ShaderMaterial({
          vertexShader: PARTICLE_VERT,
          fragmentShader: PARTICLE_FRAG,
          uniforms: particleUniforms,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });

        points = new THREE.Points(particleGeo, particleMat);
        points.visible = targetShapeRef.current !== 3;
        scene.add(points);
        setWebglReady(true);
      })
      .catch(() => {
        setWebglReady(true);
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
        modulateAmbient(0.2, 0.4);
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

      // Audio-reactive ambient filter sweep as user interacts with the canvas
      modulateAmbient((ny + 1) * 0.5, 1.0);
    };

    const handlePointerLeave = () => {
      targetActive = 0;
      modulateAmbient(0.2, 0.4);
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

      const s = targetShapeRef.current;
      const isCloth = s === 3;
      clothMesh.visible = isCloth;
      if (points) points.visible = !isCloth;

      particleUniforms.uTime.value += dt;
      clothUniforms.uTime.value = particleUniforms.uTime.value;

      sharedPointer.lerp(targetPointer, 0.14);
      particleUniforms.uPointerActive.value +=
        (targetActive - particleUniforms.uPointerActive.value) * 0.1;
      clothUniforms.uPointerActive.value = particleUniforms.uPointerActive.value;

      if (!isCloth) {
        targetWeights.set(s === 0 ? 1 : 0, s === 1 ? 1 : 0, s === 2 ? 1 : 0);
        weights.lerp(targetWeights, 0.075);
        const morphDist = weights.distanceTo(targetWeights);
        particleUniforms.uMorphEnergy.value = Math.min(morphDist * 1.4, 1.0);
      }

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
        particleUniforms.uShock.value = shockProgress;
        clothUniforms.uShock.value = shockProgress;
      } else {
        particleUniforms.uShock.value = 0;
        clothUniforms.uShock.value = 0;
      }

      if (points && !isCloth) {
        const tx =
          -sharedPointer.y * 0.08 * particleUniforms.uPointerActive.value;
        const ty =
          sharedPointer.x * 0.08 * particleUniforms.uPointerActive.value;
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
          particles: isCloth ? 9900 : particleCount,
          modeLabel: isCloth ? "CLOTH.SIM" : "GPU.MORPH",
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
      clothGeo.dispose();
      clothMat.dispose();
      particleGeo?.dispose();
      particleMat?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const fallbackSrc =
    activeShape === 3 ? MORPH_SOURCES[0] : MORPH_SOURCES[activeShape];

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 overflow-hidden bg-[var(--bg)]"
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-cover bg-center transition-opacity duration-500 ${
          webglReady ? "opacity-0" : "opacity-85"
        }`}
        style={{ backgroundImage: `url('${fallbackSrc}')` }}
      />
    </div>
  );
}
