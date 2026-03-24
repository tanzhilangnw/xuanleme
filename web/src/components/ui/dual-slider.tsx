"use client";

import * as React from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

export type DualSliderProps = {
  value: number;
  onChange: (next: number) => void;
  leftLabel: string;
  rightLabel: string;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
};

const SliderRoot = React.forwardRef<
  React.ElementRef<typeof SliderPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root> & { thumbColor: string }
>(({ className, thumbColor, ...props }, ref) => (
  <SliderPrimitive.Root
    ref={ref}
    className={cn("relative flex w-full touch-none select-none items-center", className)}
    {...props}
  >
    <SliderPrimitive.Track className="relative h-1.5 w-full grow rounded-full bg-white/10">
      <SliderPrimitive.Range
        className="absolute h-1.5 rounded-full bg-gradient-to-r from-[#00E5FF] to-[#A150FF]"
        style={{
          boxShadow: "0 0 14px rgba(0,229,255,0.18), 0 0 18px rgba(161,80,255,0.12)",
        }}
      />
    </SliderPrimitive.Track>
    <SliderPrimitive.Thumb
      className="block h-5 w-5 rounded-full border border-white/10 transition-colors focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
      style={{
        backgroundColor: thumbColor,
        boxShadow: `0 0 18px ${thumbColor}`,
      }}
    />
  </SliderPrimitive.Root>
));
SliderRoot.displayName = SliderRoot.displayName || "SliderRoot";

export function DualSlider({
  value,
  onChange,
  leftLabel,
  rightLabel,
  min = 0,
  max = 10,
  step = 1,
  className,
}: DualSliderProps) {
  const a = { r: 0x00, g: 0xe5, b: 0xff }; // #00E5FF
  const b = { r: 0xa1, g: 0x50, b: 0xff }; // #A150FF
  const t = (value - min) / (max - min || 1);
  const tt = Math.max(0, Math.min(1, t));
  const mix = (x: number, y: number) => Math.round(x + (y - x) * tt);
  const thumbColor = `rgb(${mix(a.r, b.r)}, ${mix(a.g, b.g)}, ${mix(a.b, b.b)})`;

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
        <span className="truncate">{leftLabel}</span>
        <span className="text-slate-300 font-mono">{value}</span>
        <span className="truncate">{rightLabel}</span>
      </div>

      <SliderRoot
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v: number[]) => onChange(v[0] ?? min)}
        aria-label={`${leftLabel} to ${rightLabel}`}
        thumbColor={thumbColor}
      />
    </div>
  );
}

