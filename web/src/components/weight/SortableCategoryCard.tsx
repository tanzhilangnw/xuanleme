"use client";

import * as React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { DecisionCategory } from "@/lib/engine";

export function SortableCategoryCard({
  category,
}: {
  category: DecisionCategory;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: category.id,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    touchAction: "manipulation",
  };

  return (
    <Card ref={setNodeRef} style={style} className="bg-white/3">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 px-0 text-slate-400 hover:text-slate-200 border border-white/10 bg-white/0"
            {...attributes}
            {...listeners}
            aria-label={`拖拽排序：${category.label}`}
          >
            <GripVertical className="h-4 w-4" />
          </Button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-semibold text-slate-200 truncate">{category.label}</div>
                <div className="text-xs text-slate-400 mt-1">{(category.weight * 100).toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

