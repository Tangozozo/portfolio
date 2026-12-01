"use client";

import { ClothCanvas } from "@/components/ClothCanvas";
import {
  ReactiveImage,
  type ImageEffect,
  type RenderTelemetry,
} from "@/components/ReactiveImage";

export type HeroMode = 0 | 1 | 2;
export type { RenderTelemetry };

const HERO_LAYERS: Array<{ src: string; effect: ImageEffect }> = [
  { src: "/images/vinted-xray-lily.jpg", effect: "dither" },
  { src: "/images/hero-chrome-hardware.jpg", effect: "relight" },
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
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-80"
        style={{ backgroundImage: `url('${layer.src}')` }}
      />
      <ReactiveImage
        key={activeShape}
        src={layer.src}
        effect={layer.effect}
        trigger={shockTrigger}
        onTelemetry={onTelemetry}
      />
    </div>
  );
}
