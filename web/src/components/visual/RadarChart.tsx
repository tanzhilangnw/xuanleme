"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Point = { x: number; y: number };

export function RadarChart({
  categories,
  options,
  className,
}: {
  categories: Array<{
    categoryId: string;
    categoryLabel: string;
    avgA: number;
    avgB: number;
  }>;
  options: { a: string; b: string };
  className?: string;
}) {
  const size = 320;
  const center = size / 2;
  const radius = size * 0.38;
  const steps = 4;

  const n = Math.max(3, categories.length);

  const axisAt = (i: number) => {
    const angle = (-Math.PI / 2) + (i * (2 * Math.PI)) / n;
    return {
      angle,
      x: center + Math.cos(angle) * radius,
      y: center + Math.sin(angle) * radius,
    };
  };

  const valueToPoint = (value0to10: number, axisIndex: number): Point => {
    const v = Math.max(0, Math.min(10, value0to10));
    const r = (v / 10) * radius;
    const { angle } = axisAt(axisIndex);
    return {
      x: center + Math.cos(angle) * r,
      y: center + Math.sin(angle) * r,
    };
  };

  const pointsA = categories
    .slice(0, n)
    .map((c, i) => valueToPoint(c.avgA, i));
  const pointsB = categories
    .slice(0, n)
    .map((c, i) => valueToPoint(c.avgB, i));

  const toPolygonPoints = (points: Point[]) =>
    points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>能力边界（雷达对比）</span>
          <span className="text-xs text-slate-400 font-mono">
            A / B
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3 text-xs text-slate-400 mb-3">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#00E5FF]" />
            {options.a}
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#A150FF]" />
            {options.b}
          </div>
        </div>
        <svg width="100%" viewBox={`0 0 ${size} ${size}`} className="max-w-[320px] mx-auto">
          {/* 网格 */}
          {Array.from({ length: steps }).map((_, s) => {
            const rr = ((s + 1) / steps) * radius;
            const pts = Array.from({ length: n }).map((__, i) => {
              const { angle } = axisAt(i);
              return {
                x: center + Math.cos(angle) * rr,
                y: center + Math.sin(angle) * rr,
              };
            });
            return (
              <polygon
                key={s}
                points={toPolygonPoints(pts)}
                fill="none"
                stroke="rgb(30 41 59 / 0.6)"
                strokeWidth="1"
              />
            );
          })}

          {/* 坐标轴 */}
          {Array.from({ length: n }).map((_, i) => {
            const { x, y } = axisAt(i);
            return (
              <line
                key={i}
                x1={center}
                y1={center}
                x2={x}
                y2={y}
                stroke="rgb(51 65 85 / 0.65)"
                strokeWidth="1"
              />
            );
          })}

          {/* Polygons */}
          <polygon
            points={toPolygonPoints(pointsA)}
            fill="rgb(0 229 255 / 0.18)"
            stroke="rgb(0 229 255 / 0.95)"
            strokeWidth="2"
          />
          <polygon
            points={toPolygonPoints(pointsB)}
            fill="rgb(161 80 255 / 0.18)"
            stroke="rgb(161 80 255 / 0.95)"
            strokeWidth="2"
          />

          {/* 标签 */}
          {categories.slice(0, n).map((c, i) => {
            const { x, y } = axisAt(i);
            return (
              <text
                key={c.categoryId}
                x={x}
                y={y}
                fill="rgb(148 163 184 / 0.95)"
                fontSize="11"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {c.categoryLabel}
              </text>
            );
          })}
        </svg>
      </CardContent>
    </Card>
  );
}

