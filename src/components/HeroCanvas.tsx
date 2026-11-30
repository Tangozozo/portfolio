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

// Ultra-dark black-box telemetry topographic field with laser-red contour scan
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
    float n1 = snoise(p * 1.25 + vec2(t * 0.09, -t * 0.06));
    float n2 = snoise(p * 2.5 - vec2(t * 0.07, t * 0.11) + n1 * 0.42);
    float n3 = snoise(p * 4.8 + vec2(n2 * 0.3, -t * 0.04));
    float dist = length(p - ptr);
    float ripple = exp(-dist * 2.8) * sin(dist * 12.0 - t * 2.6) * 0.22 * ptrAmp;
    float mound = exp(-dist * 2.1) * 0.34 * ptrAmp;
    return n1 * 0.54 + n2 * 0.3 + n3 * 0.12 + ripple + mound;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * aspect * 1.7;
    vec2 ptr = (uPointer - 0.5) * aspect * 1.7;

    float t = uTime;
    float eps = 0.007;

    float h = heightField(p, t, ptr, uPointerStrength);
    float hx = heightField(p + vec2(eps, 0.0), t, ptr, uPointerStrength);
    float hy = heightField(p + vec2(0.0, eps), t, ptr, uPointerStrength);

    vec3 normal = normalize(vec3((h - hx) * 7.2, (h - hy) * 7.2, 1.0));

    // Precision machined contour lines
    float contourFreq = 20.0;
    float contour = abs(fract(h * contourFreq) - 0.5);
    float ridge = smoothstep(0.038, 0.004, contour);

    // Subtle etched calibration grid inside the instrument viewport
    vec2 gridUv = abs(fract(vUv * vec2(12.0, 8.0) - 0.5) - 0.5);
    float gridLine = 1.0 - smoothstep(0.0, 0.012, min(gridUv.x, gridUv.y));

    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 rimDir = normalize(vec3(ptr.x * 0.85 + 0.25, ptr.y * 0.85 - 0.2, 0.45));
    float rimSpec = pow(max(dot(reflect(-rimDir, normal), viewDir), 0.0), 12.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

    vec3 voidBlack = vec3(0.012, 0.012, 0.016);
    vec3 carbon = vec3(0.055, 0.055, 0.068);
    vec3 chalk = vec3(0.925, 0.925, 0.910);
    vec3 laserRed = vec3(1.0, 0.180, 0.122);

    float elevation = smoothstep(-0.75, 0.85, h);
    vec3 color = mix(voidBlack, carbon, elevation * 0.9);

    // Etched faint coordinate grid
    color += chalk * gridLine * 0.032;

    // Topographic contours lit by pointer proximity
    float pointerGlow = exp(-length(p - ptr) * 1.9) * (0.4 + 0.6 * uPointerStrength);
    vec3 ridgeColor = mix(chalk * 0.24, laserRed * 1.05, clamp(pointerGlow * 1.5 + fresnel * 0.3, 0.0, 1.0));
    color += ridge * ridgeColor * (0.32 + 0.72 * pointerGlow);

    // Subtle pointer crosshair laser
    float crossX = smoothstep(0.003, 0.0, abs(vUv.x - uPointer.x)) * 0.12 * uPointerStrength;
    float crossY = smoothstep(0.003, 0.0, abs(vUv.y - uPointer.y)) * 0.12 * uPointerStrength;
    color += laserRed * (crossX + crossY);

    // Specular rim
    color += laserRed * rimSpec * (0.3 + 0.45 * pointerGlow);
    color += laserRed * fresnel * 0.07;

    // Edge vignette
    float edgeDist = length((vUv - 0.5) * vec2(1.25, 1.25));
    color = mix(voidBlack, color, smoothstep(1.15, 0.15, edgeDist));

    // Fine anti-banding film grain
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.014;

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
          webglReady ? "opacity-0" : "opacity-50"
        }`}
        style={{ backgroundImage: "url('/images/portfolio-v1.jpg')" }}
      />
    </div>
  );
}
