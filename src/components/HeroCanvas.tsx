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

// Obsidian topographic contour & liquid metal field with pointer-reactive vermilion rim light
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
    float n1 = snoise(p * 1.15 + vec2(t * 0.11, -t * 0.07));
    float n2 = snoise(p * 2.35 - vec2(t * 0.08, t * 0.13) + n1 * 0.45);
    float n3 = snoise(p * 4.5 + vec2(n2 * 0.35, -t * 0.05));
    float dist = length(p - ptr);
    float ripple = exp(-dist * 2.6) * sin(dist * 10.0 - t * 2.4) * 0.24 * ptrAmp;
    float mound = exp(-dist * 1.9) * 0.32 * ptrAmp;
    return n1 * 0.55 + n2 * 0.3 + n3 * 0.12 + ripple + mound;
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * aspect * 1.65;
    vec2 ptr = (uPointer - 0.5) * aspect * 1.65;

    float t = uTime;
    float eps = 0.008;

    float h = heightField(p, t, ptr, uPointerStrength);
    float hx = heightField(p + vec2(eps, 0.0), t, ptr, uPointerStrength);
    float hy = heightField(p + vec2(0.0, eps), t, ptr, uPointerStrength);

    vec3 normal = normalize(vec3((h - hx) * 6.5, (h - hy) * 6.5, 1.0));

    // Machined contour ridges
    float contourFreq = 16.0;
    float contour = abs(fract(h * contourFreq) - 0.5);
    float ridge = smoothstep(0.045, 0.004, contour);

    // Directional lighting: cool studio key + warm vermilion rim following pointer
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 keyDir = normalize(vec3(-0.55, 0.65, 0.52));
    vec3 rimDir = normalize(vec3(ptr.x * 0.8 + 0.35, ptr.y * 0.8 - 0.25, 0.45));

    float keySpec = pow(max(dot(reflect(-keyDir, normal), viewDir), 0.0), 22.0);
    float rimSpec = pow(max(dot(reflect(-rimDir, normal), viewDir), 0.0), 10.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.4);

    vec3 obsidian = vec3(0.027, 0.027, 0.035);
    vec3 graphite = vec3(0.085, 0.086, 0.105);
    vec3 ivory = vec3(0.957, 0.949, 0.929);
    vec3 vermilion = vec3(1.0, 0.302, 0.180);

    float elevation = smoothstep(-0.75, 0.85, h);
    vec3 color = mix(obsidian, graphite, elevation * 0.85);

    // Crisp topographic contour lines
    float pointerGlow = exp(-length(p - ptr) * 1.75) * (0.45 + 0.55 * uPointerStrength);
    vec3 contourColor = mix(ivory * 0.22, vermilion * 0.95, clamp(pointerGlow * 1.35 + fresnel * 0.35, 0.0, 1.0));
    color += ridge * contourColor * (0.28 + 0.62 * pointerGlow);

    // Specular highlights
    color += ivory * keySpec * 0.16;
    color += vermilion * rimSpec * (0.34 + 0.38 * pointerGlow);
    color += vermilion * fresnel * 0.09;

    // Editorial radial vignette keeping text legibility crisp on left and bottom
    float edgeDist = length((vUv - vec2(0.58, 0.46)) * vec2(1.15, 1.05));
    float vignette = smoothstep(1.25, 0.18, edgeDist);
    color = mix(obsidian, color, vignette);

    // Subtle filmic grain to prevent dark banding
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.012;

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function HeroCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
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
      uPointer: { value: new THREE.Vector2(0.62, 0.48) },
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

    const targetPointer = new THREE.Vector2(0.62, 0.48);
    let targetStrength = 0.45;
    let isVisible = true;
    let isContextLost = false;
    let rafId = 0;
    let lastTime = performance.now();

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
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = 1.0 - (e.clientY - rect.top) / rect.height;
      targetPointer.set(
        Math.min(Math.max(nx, 0), 1),
        Math.min(Math.max(ny, 0), 1)
      );
      targetStrength = 1.0;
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
      uniforms.uPointer.value.lerp(targetPointer, 0.065);
      uniforms.uPointerStrength.value +=
        (targetStrength - uniforms.uPointerStrength.value) * 0.05;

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
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Static poster fallback for reduced motion, SSR first frame, or no WebGL */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
          webglReady ? "opacity-0" : "opacity-55"
        }`}
        style={{ backgroundImage: "url('/images/portfolio-v1.jpg')" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 70% 35%, transparent 10%, rgba(7,7,9,0.58) 65%, rgba(7,7,9,0.94) 100%)",
        }}
      />
    </div>
  );
}
