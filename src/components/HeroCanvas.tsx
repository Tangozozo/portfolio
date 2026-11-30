"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

// Real-time 3D sculpted liquid-chrome / oxidized-silver artifact shader
const SCULPTURE_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisp;

  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  void main() {
    float t = uTime * 0.35;
    float n1 = snoise(position * 1.45 + vec3(t, -t * 0.6, t * 0.4));
    float n2 = snoise(position * 3.2 - vec3(t * 0.8, t * 0.5, -t * 0.3));
    // Sharp gothic-chrome ridges
    float ridge = (1.0 - abs(n1)) * 0.22 + n2 * 0.08;
    float disp = ridge + (uPointer.x - 0.5) * 0.04;

    vec3 displaced = position + normal * disp;
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);

    vDisp = ridge;
    vWorldPos = worldPos.xyz;
    vNormal = normalize(mat3(modelMatrix) * normalize(normal + vec3(n2 * 0.25)));

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SCULPTURE_FRAG = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uPointer;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying float vDisp;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Dramatic chiaroscuro studio lights (sterling silver key + tarnished bone rim + cold underlight)
    vec3 keyDir = normalize(vec3(-0.65 + (uPointer.x - 0.5) * 1.2, 0.85 + (uPointer.y - 0.5) * 0.8, 0.65));
    vec3 rimDir = normalize(vec3(0.85, -0.35, -0.55));
    vec3 backDir = normalize(vec3(-0.2, -0.9, -0.4));

    float diff = max(dot(N, keyDir), 0.0);
    float specKey = pow(max(dot(reflect(-keyDir, N), V), 0.0), 42.0);
    float specBroad = pow(max(dot(reflect(-keyDir, N), V), 0.0), 9.0);
    float specRim = pow(max(dot(reflect(-rimDir, N), V), 0.0), 18.0);
    float rimBack = pow(max(dot(N, backDir), 0.0), 2.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    // Liquid chrome environment reflection bands (Chrome Hearts / oxidized silver patina)
    vec3 R = reflect(-V, N);
    float envBand1 = smoothstep(0.15, 0.92, sin(R.y * 7.5 + R.x * 3.0 + uTime * 0.4) * 0.5 + 0.5);
    float envBand2 = smoothstep(0.65, 0.98, cos(R.x * 11.0 - R.z * 5.0) * 0.5 + 0.5);

    vec3 obsidian = vec3(0.014, 0.014, 0.018);
    vec3 pewter = vec3(0.14, 0.142, 0.155);
    vec3 sterling = vec3(0.92, 0.925, 0.95);
    vec3 bone = vec3(0.82, 0.77, 0.68);

    // Base oxidized dark metal with engraved patina in crevices
    float cavity = smoothstep(0.0, 0.28, vDisp);
    vec3 color = mix(obsidian, pewter, diff * 0.75 + cavity * 0.35);

    // Chrome specular bands & sharp silver highlights
    color += sterling * envBand1 * (0.28 + 0.35 * fresnel);
    color += bone * envBand2 * 0.22;
    color += sterling * specBroad * 0.38;
    color += sterling * specKey * 1.15;
    color += bone * specRim * 0.65;
    color += sterling * fresnel * 0.85;
    color += bone * rimBack * 0.18;

    // Fine silver-gelatin film grain
    float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
    color += (grain - 0.5) * 0.02;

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
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x020203, 1);
    renderer.domElement.className = "h-full w-full block";
    renderer.domElement.setAttribute("aria-hidden", "true");
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      36,
      Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0, 5.4);

    const artifactGroup = new THREE.Group();
    scene.add(artifactGroup);

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    };

    // 1. Central liquid-chrome sculpted torus knot relic
    const knotGeo = new THREE.TorusKnotGeometry(1.05, 0.34, 220, 48, 2, 3);
    const knotMat = new THREE.ShaderMaterial({
      vertexShader: SCULPTURE_VERT,
      fragmentShader: SCULPTURE_FRAG,
      uniforms,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    artifactGroup.add(knotMesh);

    // 2. Delicate engraved outer chrome orbital rings (moodboard HUD / gothic astrolabe feel)
    const ringGeo1 = new THREE.TorusGeometry(1.88, 0.006, 8, 128);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0xc9bda8,
      transparent: true,
      opacity: 0.38,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI * 0.36;
    ring1.rotation.y = Math.PI * 0.18;
    artifactGroup.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.15, 0.004, 8, 128);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xeceae4,
      transparent: true,
      opacity: 0.16,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI * 0.28;
    ring2.rotation.z = Math.PI * 0.22;
    artifactGroup.add(ring2);

    // 3. Subtle suspended silver dust particles
    const particleCount = 110;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.9 + Math.random() * 1.9;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );
    const particleMat = new THREE.PointsMaterial({
      color: 0xd4d6dc,
      size: 0.022,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const targetPointer = new THREE.Vector2(0.5, 0.5);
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
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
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

      const now = performance.now();
      if (telemetryRef.current && now - lastTelemetry > 60) {
        lastTelemetry = now;
        telemetryRef.current(nx, ny);
      }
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
    document.addEventListener("visibilitychange", handleVisibilityChange);
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);

    setWebglReady(true);

    const animate = (now: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (!isVisible || document.hidden || isContextLost) return;

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      uniforms.uTime.value += dt;
      uniforms.uPointer.value.lerp(targetPointer, 0.06);

      // Slow sculptural rotation + responsive pointer tilt
      const px = (uniforms.uPointer.value.x - 0.5) * 1.1;
      const py = (uniforms.uPointer.value.y - 0.5) * 0.9;

      knotMesh.rotation.y += dt * 0.24;
      knotMesh.rotation.x += dt * 0.11;

      artifactGroup.rotation.y += (px - artifactGroup.rotation.y) * 0.05;
      artifactGroup.rotation.x += (-py - artifactGroup.rotation.x) * 0.05;

      ring1.rotation.z += dt * 0.14;
      ring2.rotation.y -= dt * 0.09;
      particles.rotation.y -= dt * 0.035;

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      renderer.domElement.removeEventListener(
        "webglcontextlost",
        handleContextLost
      );
      knotGeo.dispose();
      knotMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      particleGeo.dispose();
      particleMat.dispose();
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
      {/* Static monochrome fallback for reduced motion or WebGL failure */}
      <div
        className={`absolute inset-0 bg-cover bg-center transition-opacity duration-700 ${
          webglReady ? "opacity-0" : "opacity-75"
        }`}
        style={{ backgroundImage: "url('/images/portfolio-mono.jpg')" }}
      />
      {/* Subtle radial spotlight vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 38%, rgba(2,2,3,0.72) 100%)",
        }}
      />
    </div>
  );
}
