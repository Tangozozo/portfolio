"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const MASK_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

// Interactive Oxidized Silver + X-Ray Lens + Sobel Edge Radiography + Expanding Scan Pulse
const MASK_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uImageSize;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uTime;
  uniform float uXrayMix;
  uniform float uPulse;
  uniform vec2 uPulseOrigin;

  varying vec2 vUv;

  // Full-bleed aspect-preserving cover fit across the entire 100vw x 100svh viewport
  vec2 fitCover(vec2 uv, vec2 res, vec2 img) {
    float screenRatio = res.x / max(res.y, 1.0);
    float imgRatio = img.x / max(img.y, 1.0);
    vec2 scale = vec2(1.0);
    if (screenRatio > imgRatio) {
      scale.y = imgRatio / screenRatio;
    } else {
      scale.x = screenRatio / imgRatio;
    }
    return (uv - 0.5) * scale + 0.5;
  }

  float luma(vec3 c) {
    return dot(c, vec3(0.299, 0.587, 0.114));
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

    // Subtle physical parallax as pointer moves
    vec2 parallax = (uPointer - 0.5) * 0.02 * uPointerActive;
    vec2 baseUv = fitCover(vUv - parallax, uResolution, uImageSize);

    // Distance to cursor in aspect-corrected space
    float dist = length((vUv - uPointer) * aspect);
    float lensRadius = 0.23;
    float lensMask = smoothstep(lensRadius, lensRadius * 0.68, dist) * uPointerActive;
    float lensRing = smoothstep(0.008, 0.001, abs(dist - lensRadius * 0.92)) * uPointerActive;

    // Subtle glass magnification inside the lens
    vec2 lensUv = baseUv - (vUv - uPointer) * 0.055 * lensMask;

    // Sample mask texture cleanly (pitch black outside bounds)
    vec3 texColor = vec3(0.0);
    float inBounds =
      step(0.0, lensUv.x) * step(lensUv.x, 1.0) *
      step(0.0, lensUv.y) * step(lensUv.y, 1.0);

    if (inBounds > 0.5) {
      texColor = texture2D(uTexture, lensUv).rgb;
    }

    // Sobel edge detection for X-Ray filigree engraving contours
    vec2 texel = vec2(1.6) / max(uImageSize, vec2(1.0));
    float tl = luma(texture2D(uTexture, clamp(lensUv + vec2(-texel.x,  texel.y), 0.0, 1.0)).rgb);
    float tc = luma(texture2D(uTexture, clamp(lensUv + vec2(0.0,       texel.y), 0.0, 1.0)).rgb);
    float tr = luma(texture2D(uTexture, clamp(lensUv + vec2( texel.x,  texel.y), 0.0, 1.0)).rgb);
    float ml = luma(texture2D(uTexture, clamp(lensUv + vec2(-texel.x,  0.0),     0.0, 1.0)).rgb);
    float mr = luma(texture2D(uTexture, clamp(lensUv + vec2( texel.x,  0.0),     0.0, 1.0)).rgb);
    float bl = luma(texture2D(uTexture, clamp(lensUv + vec2(-texel.x, -texel.y), 0.0, 1.0)).rgb);
    float bc = luma(texture2D(uTexture, clamp(lensUv + vec2(0.0,      -texel.y), 0.0, 1.0)).rgb);
    float br = luma(texture2D(uTexture, clamp(lensUv + vec2( texel.x, -texel.y), 0.0, 1.0)).rgb);

    float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
    float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
    float edge = clamp(length(vec2(gx, gy)) * 2.4, 0.0, 1.0) * inBounds;

    float baseLuma = luma(texColor) * inBounds;

    // 1. Surface Mode: deep oxidized sterling silver + subtle warm bone specular
    vec3 pitchBlack = vec3(0.008, 0.008, 0.012);
    vec3 silverTone = vec3(0.91, 0.91, 0.94);
    vec3 boneTone = vec3(0.80, 0.75, 0.66);

    float spotlight = exp(-dist * 3.1) * 0.55 * uPointerActive;
    vec3 surfaceColor = mix(pitchBlack, texColor * silverTone, 0.86 + spotlight);
    surfaceColor += boneTone * edge * (0.14 + 0.35 * spotlight);

    // 2. X-Ray Radiography Mode: inverted luminous bone/silver contour glow + scanlines
    float scanline = 0.88 + 0.12 * sin(vUv.y * uResolution.y * 0.65 - uTime * 3.0);
    float maskPresence = smoothstep(0.04, 0.25, baseLuma);
    float xrayGlow = pow(1.0 - baseLuma, 1.7) * maskPresence * 0.42 + edge * 1.15;
    vec3 xrayColor = pitchBlack + mix(silverTone, boneTone, edge) * xrayGlow * scanline;

    // Combine: global X-Ray toggle OR local cursor X-Ray lens (inverts under cursor when in X-Ray mode!)
    float localReveal = mix(lensMask, 1.0 - lensMask * 0.85, uXrayMix);
    vec3 color = mix(surfaceColor, xrayColor, clamp(localReveal, 0.0, 1.0));

    // Expanding circular scan pulse on click (deep dried-crimson & silver edge)
    vec3 bloodTone = vec3(0.68, 0.08, 0.13);
    if (uPulse > 0.001 && uPulse < 1.55) {
      float pDist = length((vUv - uPulseOrigin) * aspect);
      float ring = smoothstep(0.055, 0.0, abs(pDist - uPulse));
      float fade = 1.0 - smoothstep(0.8, 1.5, uPulse);
      color += mix(bloodTone, silverTone, 0.32) * ring * fade * (0.75 + edge * 1.2);
    }

    // Precision optical lens ring with subtle crimson glint
    color += mix(boneTone, bloodTone, 0.42) * lensRing * 0.48;

    // Subtle filmic grain
    float grain = fract(sin(dot(gl_FragCoord.xy + uTime * 0.1, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.016;

    gl_FragColor = vec4(color, 1.0);
  }
`;

interface HeroCanvasProps {
  xrayMode: boolean;
  pulseTrigger: number;
  onTelemetry?: (x: number, y: number) => void;
  onCanvasClick?: () => void;
}

export function HeroCanvas({
  xrayMode,
  pulseTrigger,
  onTelemetry,
  onCanvasClick,
}: HeroCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;

  const clickCallbackRef = useRef(onCanvasClick);
  clickCallbackRef.current = onCanvasClick;

  const xrayTargetRef = useRef(xrayMode ? 1 : 0);
  xrayTargetRef.current = xrayMode ? 1 : 0;

  const pulseStartRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0.5,
    y: 0.5,
  });

  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    if (pulseTrigger > 0) {
      pulseStartRef.current = { active: true, x: 0.5, y: 0.5 };
    }
  }, [pulseTrigger]);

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
    renderer.domElement.className = "h-full w-full block cursor-crosshair";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uResolution: {
        value: new THREE.Vector2(
          container.clientWidth * dpr,
          container.clientHeight * dpr
        ),
      },
      uImageSize: { value: new THREE.Vector2(1408, 768) },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uPointerActive: { value: 0.0 },
      uTime: { value: 0.0 },
      uXrayMix: { value: xrayTargetRef.current },
      uPulse: { value: 2.0 },
      uPulseOrigin: { value: new THREE.Vector2(0.5, 0.5) },
    };

    const loader = new THREE.TextureLoader();
    const texture = loader.load("/images/hero-chrome-hardware.jpg", (loaded) => {
      const img = loaded.image as HTMLImageElement | undefined;
      if (img?.naturalWidth && img?.naturalHeight) {
        uniforms.uImageSize.value.set(img.naturalWidth, img.naturalHeight);
      }
      setWebglReady(true);
    });
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    uniforms.uTexture.value = texture;

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: MASK_VERT,
      fragmentShader: MASK_FRAG,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const targetPointer = new THREE.Vector2(0.5, 0.5);
    let targetActive = 0.0;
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
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!inside) {
        targetActive = 0.0;
        return;
      }

      const nx = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      const ny = Math.min(
        Math.max(1.0 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
      targetPointer.set(nx, ny);
      targetActive = 1.0;

      const now = performance.now();
      if (telemetryRef.current && now - lastTelemetry > 50) {
        lastTelemetry = now;
        telemetryRef.current(nx, ny);
      }
    };

    const handlePointerLeave = () => {
      targetActive = 0.0;
    };

    const handleClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
      const ny = Math.min(
        Math.max(1.0 - (e.clientY - rect.top) / rect.height, 0),
        1
      );
      pulseStartRef.current = { active: true, x: nx, y: ny };
      clickCallbackRef.current?.();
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
      uniforms.uXrayMix.value +=
        (xrayTargetRef.current - uniforms.uXrayMix.value) * 0.09;

      if (pulseStartRef.current.active) {
        uniforms.uPulse.value = 0.0;
        uniforms.uPulseOrigin.value.set(
          pulseStartRef.current.x,
          pulseStartRef.current.y
        );
        pulseStartRef.current.active = false;
      } else if (uniforms.uPulse.value < 1.6) {
        uniforms.uPulse.value += dt * 1.45;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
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
      texture.dispose();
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
      className="absolute inset-0 overflow-hidden bg-[var(--bg)]"
    >
      {/* Static fallback for reduced motion, SSR, or WebGL unavailable */}
      <div
        className={`pointer-events-none absolute inset-0 bg-contain bg-center bg-no-repeat transition-opacity duration-500 ${
          webglReady ? "opacity-0" : "opacity-90"
        } ${xrayMode ? "invert contrast-125" : ""}`}
        style={{ backgroundImage: "url('/images/hero-chrome-hardware.jpg')" }}
      />
    </div>
  );
}
