"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { modulateAmbient, playImpulse } from "@/lib/sound";
import type { RenderTelemetry } from "@/components/ReactiveImage";

// Draped black leather: folds, finger press and whip computed per vertex on the GPU
const CLOTH_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uPointerActive;
  uniform float uShock;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vFold;
  varying float vEnergy;

  float clothHeight(vec2 p, float t, vec2 ptr, float isActive, float shock) {
    float fold1 = sin(p.x * 3.1 + t * 0.95 + cos(p.y * 1.8 - t * 0.5) * 0.9) * 0.19;
    float fold2 = cos(p.y * 2.6 - p.x * 1.4 - t * 0.75) * 0.14;
    float fold3 = sin((p.x + p.y) * 5.2 + t * 1.3) * 0.045;
    float dist = length(p - ptr);
    float press = -exp(-dist * 3.2) * 0.42 * isActive;
    float ripple = exp(-dist * 2.2) * sin(dist * 14.0 - t * 5.5) * 0.10 * isActive;
    float wave = sin(shock * 3.14159) * sin(dist * 9.0 - shock * 12.0) * 0.25;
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
    float spec = pow(max(dot(reflect(-keyDir, N), V), 0.0), 26.0);
    float specWide = pow(max(dot(reflect(-keyDir, N), V), 0.0), 6.0);
    float rimSpec = pow(max(dot(reflect(-rimDir, N), V), 0.0), 14.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    vec3 pitchBlack = vec3(0.03, 0.03, 0.038);
    vec3 leather = vec3(0.22, 0.22, 0.25);
    vec3 sterling = vec3(0.92, 0.92, 0.95);
    vec3 bone = vec3(0.84, 0.80, 0.72);
    vec3 blood = vec3(0.68, 0.08, 0.13);

    vec3 color = mix(pitchBlack, leather, diff * 0.9 + smoothstep(-0.22, 0.28, vFold) * 0.45);
    color += bone * specWide * 0.42;
    color += sterling * spec * 0.95;
    color += mix(bone, blood, 0.35) * rimSpec * (0.45 + vEnergy * 0.55);
    color += sterling * fresnel * 0.52;
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.022;
    gl_FragColor = vec4(color, 1.0);
  }
`;

interface ClothCanvasProps {
  trigger: number;
  onTelemetry?: (data: RenderTelemetry) => void;
}

export function ClothCanvas({ trigger, onTelemetry }: ClothCanvasProps) {
  const ref = useRef<HTMLDivElement>(null);
  const telemetryRef = useRef(onTelemetry);
  telemetryRef.current = onTelemetry;
  const fireRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (trigger > 0) fireRef.current?.();
  }, [trigger]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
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
    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / Math.max(el.clientHeight, 1), 0.1, 20);
    camera.position.set(0, 0, 2.75);

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uPointerActive: { value: 0 },
      uShock: { value: 0 },
    };
    const geometry = new THREE.PlaneGeometry(3.2, 2.6, 110, 90);
    const material = new THREE.ShaderMaterial({
      vertexShader: CLOTH_VERT,
      fragmentShader: CLOTH_FRAG,
      uniforms,
      side: THREE.DoubleSide,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const target = new THREE.Vector2(0, 0);
    let targetActive = 0;
    let shock = 1;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let frames = 0;
    let sampleStart = performance.now();

    const fire = () => {
      shock = 0;
      playImpulse();
    };
    fireRef.current = fire;

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = -(((e.clientY - r.top) / r.height) * 2 - 1);
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      target.set(nx * halfH * camera.aspect, ny * halfH);
      targetActive = 1;
      modulateAmbient((ny + 1) / 2, 1);
    };
    const onLeave = () => {
      targetActive = 0;
    };

    const resizeObserver = new ResizeObserver(() => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(el);
    const intersection = new IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    });
    intersection.observe(el);

    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", fire);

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
      if (!visible || document.hidden) return;

      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(target, 0.14);
      uniforms.uPointerActive.value += (targetActive - uniforms.uPointerActive.value) * 0.1;
      shock = Math.min(shock + dt * 1.15, 1);
      uniforms.uShock.value = shock < 1 ? shock : 0;

      renderer.render(scene, camera);
      frames++;
    };
    renderer.render(scene, camera);
    if (!prefersReduced) {
      raf = window.requestAnimationFrame(animate);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      fireRef.current = null;
      resizeObserver.disconnect();
      intersection.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", fire);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={ref} className="absolute inset-0 cursor-crosshair" />;
}
