"use client";

import { ClothCanvas } from "@/components/ClothCanvas";
import {
  ReactiveImage,
  type ImageEffect,
  type RenderTelemetry,
} from "@/components/ReactiveImage";

export type HeroMode = 0 | 1 | 2;
export type { RenderTelemetry };

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const HERO_LAYERS: Array<{ src: string; effect: ImageEffect; focusX?: number; zoom?: number }> = [
  { src: `${BASE}/images/vinted-xray-lily.jpg`, effect: "dither", focusX: 0.82, zoom: 0.72 },
  { src: `${BASE}/images/hero-chrome-hardware.jpg`, effect: "relight", focusX: 0.5, zoom: 1 },
];

interface HeroCanvasProps {
  activeShape: HeroMode;
  shockTrigger: number;
  onTelemetry?: (data: RenderTelemetry) => void;
}

export function HeroCanvas({ activeShape, shockTrigger, onTelemetry }: HeroCanvasProps) {
  if (activeShape === 2) {
    return (
      <div className="absolute inset-0 overflow-hidden bg-[var(--bg)]">
        <ClothCanvas trigger={shockTrigger} onTelemetry={onTelemetry} />
      </div>
    );
  }

  const layer = HERO_LAYERS[activeShape];
  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--bg)]">
      {/* Static fallback while the shader loads or when WebGL / motion is unavailable */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover opacity-80"
        style={{
          backgroundImage: `url('${layer.src}')`,
          backgroundPosition: `${(layer.focusX ?? 0.5) * 100}% center`,
        }}
      />
      <ReactiveImage
        key={activeShape}
        src={layer.src}
        effect={layer.effect}
        focusX={layer.focusX}
        zoom={layer.zoom}
        trigger={shockTrigger}
        onTelemetry={onTelemetry}
      />
    </div>
  );
}
