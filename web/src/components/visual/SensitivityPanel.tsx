"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function SensitivityPanel({
  items,
}: {
  items: Array<{
    categoryId: string;
    categoryLabel: string;
    contribB: number;
  }>;
}) {
  const max = Math.max(1, ...items.map((i) => i.contribB));

  return (
    <Card>
      <CardHeader>
        <CardTitle>敏感度（影响程度）</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items
          .slice()
          .sort((a, b) => b.contribB - a.contribB)
          .map((it) => {
            const pct = Math.round((it.contribB / max) * 100);
            return (
              <div key={it.categoryId} className="space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm text-slate-200 truncate">{it.categoryLabel}</div>
                  <div className="text-xs font-mono text-slate-400">{it.contribB.toFixed(1)}</div>
                </div>
                <div className="h-2 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className={cn(
                      "h-2 rounded-full bg-gradient-to-r from-[#00E5FF] to-[#A150FF]"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
      </CardContent>
    </Card>
  );
}

