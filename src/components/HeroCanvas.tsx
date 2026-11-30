"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Liquid oxidized mercury & dark sterling-silver topographic sculpture on pure pitch black
const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uPointer;
  uniform float uPointerStrength;

  varying vec2 vUv;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

  float snoise(vec2 v) {
    const vec4 C = vec4(
      0.211324865405187,
      0.366025403784439,
      -0.577350269189626,
      0.024390243902439
    );
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod289(i);
    vec3 p = permute(
      permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0)
    );
    vec3 m = max(
      0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)),
      0.0
    );
    m = m * m;
    m = m * m;
    vec3 x = 2.0 * fract(p * C.www) - 1.0;
    vec3 h = abs(x) - 0.5;
    vec3 ox = floor(x + 0.5);
    vec3 a0 = x - ox;
    m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
    vec3 g;
    g.x = a0.x * x0.x + h.x * x0.y;
    g.yz = a0.yz * x12.xz + h.yz * x12.yw;
    return 130.0 * dot(m, g);
  }

  float heightField(vec2 p, float t, vec2 ptr, float ptrAmp) {
    float n1 = snoise(p * 1.15 + vec2(t * 0.08, -t * 0.05));
    float n2 = snoise(p * 2.4 - vec2(t * 0.06, t * 0.1) + n1 * 0.48);
    float n3 = snoise(p * 5.0 + vec2(n2 * 0.35, -t * 0.04));
    float dist = length(p - ptr);
    float ripple = exp(-dist * 2.6) * sin(dist * 11.0 - t * 2.2) * 0.24 * ptrAmp;
    float swell = exp(-dist * 2.0) * 0.36 * ptrAmp;
    return n1 * 0.55 + n2 * 0.32 + n3 * 0.13 + ripple + swell;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * aspect * 1.65;
    vec2 ptr = (uPointer - 0.5) * aspect * 1.65;

    float t = uTime;
    float eps = 0.0065;

    float h = heightField(p, t, ptr, uPointerStrength);
    float hx = heightField(p + vec2(eps, 0.0), t, ptr, uPointerStrength);
    float hy = heightField(p + vec2(0.0, eps), t, ptr, uPointerStrength);

    vec3 normal = normalize(vec3((h - hx) * 7.8, (h - hy) * 7.8, 1.0));

    // Fine engraved metallic contour lines
    float contour = abs(fract(h * 18.0) - 0.5);
    float ridge = smoothstep(0.036, 0.004, contour);

    // Subtle etched archive grid
    vec2 gridUv = abs(fract(vUv * vec2(10.0, 8.0) - 0.5) - 0.5);
    float gridLine = 1.0 - smoothstep(0.0, 0.01, min(gridUv.x, gridUv.y));

    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 keyDir = normalize(vec3(-0.45, 0.72, 0.52));
    vec3 rimDir = normalize(vec3(ptr.x * 0.9 + 0.2, ptr.y * 0.9 - 0.2, 0.42));

    float keySpec = pow(max(dot(reflect(-keyDir, normal), viewDir), 0.0), 28.0);
    float rimSpec = pow(max(dot(reflect(-rimDir, normal), viewDir), 0.0), 14.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.6);

    vec3 pitchBlack = vec3(0.008, 0.008, 0.012);
    vec3 oxidizedIron = vec3(0.065, 0.066, 0.074);
    vec3 sterling = vec3(0.84, 0.85, 0.88);
    vec3 tarnishedBone = vec3(0.788, 0.741, 0.659);

    float elevation = smoothstep(-0.75, 0.85, h);
    vec3 color = mix(pitchBlack, oxidizedIron, elevation * 0.95);

    // Faint archive crosshair grid
    color += sterling * gridLine * 0.025;

    // Liquid chrome contour ridges lit by pointer proximity
    float pointerGlow = exp(-length(p - ptr) * 1.85) * (0.4 + 0.6 * uPointerStrength);
    vec3 ridgeColor = mix(sterling * 0.22, tarnishedBone * 0.95, clamp(pointerGlow * 1.35, 0.0, 1.0));
    color += ridge * ridgeColor * (0.3 + 0.65 * pointerGlow);

    // Sharp silver-gelatin metallic specular highlights
    color += sterling * keySpec * 0.42;
    color += tarnishedBone * rimSpec * (0.32 + 0.42 * pointerGlow);
    color += sterling * fresnel * 0.14;

    // Subtle pointer reticle
    float crossX = smoothstep(0.0025, 0.0, abs(vUv.x - uPointer.x)) * 0.09 * uPointerStrength;
    float crossY = smoothstep(0.0025, 0.0, abs(vUv.y - uPointer.y)) * 0.09 * uPointerStrength;
    color += tarnishedBone * (crossX + crossY);

    // Deep chiaroscuro vignette
    float edgeDist = length((vUv - 0.5) * vec2(1.22, 1.22));
    color = mix(pitchBlack, color, smoothstep(1.12, 0.14, edgeDist));

    // Silver-gelatin photographic grain
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.018;

    gl_FragColor = vec4(color, 1.0);
  }
`;

interface HeroCanvasProps {
  onTelemetry?: (x: number, y: number) => void;
}

export function HeroCanvas({ onTelemetry }: HeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;
  const [webglReady, setWebglReady] = useState(false);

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
    renderer.domElement.className = "h-full w-full block";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTime: { value: 0 },
      uResolution: {
        value: new THREE.Vector2(
          container.clientWidth * dpr,
          container.clientHeight * dpr
        ),
      },
      uPointer: { value: new THREE.Vector2(0.55, 0.52) },
      uPointerStrength: { value: 0.45 },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const targetPointer = new THREE.Vector2(0.55, 0.52);
    let targetStrength = 0.45;
    let isVisible = true;
    let isContextLost = false;
    let rafId = 0;
    let lastTime = performance.now();
    let lastTelemetry = 0;

    const handleResize = () => {
      if (!container || isContextLost) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w * dpr, h * dpr);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      const ny = Math.min(
        Math.max(1.0 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
      targetPointer.set(nx, ny);
      targetStrength = 1.0;

      const now = performance.now();
      if (telemetryRef.current && now - lastTelemetry > 60) {
        lastTelemetry = now;
        telemetryRef.current(nx, ny);
      }
    };

    const handlePointerLeave = () => {
      targetStrength = 0.45;
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLost = true;
      setWebglReady(false);
    };

    const handleVisibilityChange = () => {
      lastTime = performance.now();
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
    window.addEventListener("pointerleave", handlePointerLeave);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    setWebglReady(true);

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || document.hidden || isContextLost) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(targetPointer, 0.08);
      uniforms.uPointerStrength.value +=
        (targetStrength - uniforms.uPointerStrength.value) * 0.06;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLost
      );
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[var(--bg)]"
      aria-hidden="true"
    >
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
          webglReady ? "opacity-0" : "opacity-55"
        }`}
        style={{ backgroundImage: "url('/images/portfolio-mono.jpg')" }}
      />
    </div>
  );
}
