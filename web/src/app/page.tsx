"use client";

import * as React from "react";
import { DndContext, PointerSensor, closestCenter, useSensor, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Plus, Trash2 } from "lucide-react";

import { DualSlider } from "@/components/ui/dual-slider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { SortableCategoryCard } from "@/components/weight/SortableCategoryCard";
import { RadarChart } from "@/components/visual/RadarChart";
import { SensitivityPanel } from "@/components/visual/SensitivityPanel";

import {
  calibrateWeights,
  clamp,
  computeCategoryAverages,
  computeRegretIndex,
  computeRationalScores,
  computeScoreContribBByCategory,
  generateDecisionReportMarkdown,
  generateLocalAiAudit,
  type DecisionCategory,
  type DecisionMetric,
  type DecisionState,
} from "@/lib/engine";

const STORAGE_KEY = "xuanlema:decision-state:v1";
const CATEGORY_ORDER = ["money", "growth", "life", "risk"];

function uid() {
  const c = globalThis.crypto;
  if (c?.randomUUID) return c.randomUUID();
  return `id_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function randomNearMid() {
  // 让雷达图动起来：把初始值围绕 5 做小幅扰动
  const base = 5;
  const jitter = Math.random() < 0.5 ? -1 : 1;
  const v = base + jitter * (Math.random() < 0.7 ? 1 : 0.5);
  return clamp(Math.round(v), 0, 10);
}

function stripWeights(categories: DecisionCategory[]) {
  return categories.map((c) => {
    const { weight, ...rest } = c;
    void weight;
    return rest;
  });
}

function createDefaultState(): DecisionState {
  const categoriesNoWeight: Array<Omit<DecisionCategory, "weight">> = [
    {
      id: "money",
      label: "金钱",
      metrics: [
        { id: uid(), label: "综合收入", value: randomNearMid() },
        { id: uid(), label: "地区消费力", value: randomNearMid() },
        { id: uid(), label: "买房压力", value: randomNearMid() },
      ],
    },
    {
      id: "growth",
      label: "成长",
      metrics: [
        { id: uid(), label: "平台背书", value: randomNearMid() },
        { id: uid(), label: "跳槽溢价", value: randomNearMid() },
        { id: uid(), label: "技能深度", value: randomNearMid() },
      ],
    },
    {
      id: "life",
      label: "生活",
      metrics: [
        { id: uid(), label: "通勤时间", value: randomNearMid() },
        { id: uid(), label: "加班强度", value: randomNearMid() },
        { id: uid(), label: "离家距离", value: randomNearMid() },
      ],
    },
    {
      id: "risk",
      label: "风险",
      metrics: [
        { id: uid(), label: "岗位稳健性", value: randomNearMid() },
        { id: uid(), label: "退出难度", value: randomNearMid() },
      ],
    },
  ];

  return {
    options: { a: "选项 A", b: "选项 B" },
    categories: calibrateWeights(categoriesNoWeight),
  };
}

export default function Home() {
  const [state, setState] = React.useState<DecisionState>(() => createDefaultState());
  const [newMetricLabelByCat, setNewMetricLabelByCat] = React.useState<Record<string, string>>({});
  const [selectedCatId, setSelectedCatId] = React.useState<string>("money");
  const [addingMetric, setAddingMetric] = React.useState(false);
  const [copyState, setCopyState] = React.useState<"idle" | "copied" | "failed">("idle");

  const sensors = useSensor(PointerSensor, { activationConstraint: { distance: 6 } });
  const categoryIds = React.useMemo(() => state.categories.map((c) => c.id), [state.categories]);

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const loaded = JSON.parse(raw) as DecisionState;
      const categories = calibrateWeights(stripWeights(loaded.categories as DecisionCategory[]));
      setState({ ...loaded, categories });
      setSelectedCatId((prev) => (categories.some((c) => c.id === prev) ? prev : categories[0]?.id ?? "money"));
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const scores = React.useMemo(() => computeRationalScores(state), [state]);
  const regret = React.useMemo(() => computeRegretIndex(state, 1), [state]);
  const winner = scores.scoreB > scores.scoreA ? state.options.b : state.options.a;
  const categoryAverages = React.useMemo(() => computeCategoryAverages(state), [state]);
  const contribB = React.useMemo(() => computeScoreContribBByCategory(state), [state]);
  const aiAudit = React.useMemo(() => generateLocalAiAudit(state), [state]);
  const reportMarkdown = React.useMemo(() => generateDecisionReportMarkdown(state), [state]);

  const selectedCategory = React.useMemo(
    () => state.categories.find((c) => c.id === selectedCatId) ?? state.categories[0],
    [state.categories, selectedCatId]
  );

  function resetAll() {
    const next = createDefaultState();
    setState(next);
    setNewMetricLabelByCat({});
    setSelectedCatId("money");
    setAddingMetric(false);
    setCopyState("idle");
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function updateMetricValue(categoryId: string, metricId: string, value: number) {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => {
        if (cat.id !== categoryId) return cat;
        return {
          ...cat,
          metrics: cat.metrics.map((m) => (m.id === metricId ? { ...m, value: clamp(value, 0, 10) } : m)),
        };
      }),
    }));
  }

  function removeMetric(categoryId: string, metricId: string) {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => {
        if (cat.id !== categoryId) return cat;
        return { ...cat, metrics: cat.metrics.filter((m) => m.id !== metricId) };
      }),
    }));
  }

  function addMetric(categoryId: string) {
    const label = (newMetricLabelByCat[categoryId] ?? "").trim();
    if (!label) return;

    const metric: DecisionMetric = { id: uid(), label, value: randomNearMid() };
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => (cat.id === categoryId ? { ...cat, metrics: [...cat.metrics, metric] } : cat)),
    }));
    setNewMetricLabelByCat((prev) => ({ ...prev, [categoryId]: "" }));
    setAddingMetric(false);
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    if (active.id === over.id) return;

    setState((prev) => {
      const oldIndex = prev.categories.findIndex((c) => c.id === String(active.id));
      const newIndex = prev.categories.findIndex((c) => c.id === String(over.id));
      if (oldIndex < 0 || newIndex < 0) return prev;

      const reordered = arrayMove(prev.categories, oldIndex, newIndex);
      const categories = calibrateWeights(stripWeights(reordered));
      return { ...prev, categories };
    });
  }

  async function copyText(text: string) {
    setCopyState("idle");
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopyState("copied");
        return;
      }
    } catch {
      // ignore
    }

    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <div className="min-h-screen w-full">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-slate-200 font-mono tracking-wide">选了吗</div>
            {/* <div className="text-slate-400 text-sm mt-1">用排序 + 滑块把你的选择变得更清晰。</div> */}
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={resetAll}>
              重置
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between gap-4">
              <span>选项</span>
              <span className="text-xs text-slate-400 font-mono">
                {winner} 倾向更强
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="optA">选项 A</Label>
              <Input
                id="optA"
                value={state.options.a}
                onChange={(e) =>
                  setState((p) => ({ ...p, options: { ...p.options, a: e.target.value } }))
                }
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="optB">选项 B</Label>
              <Input
                id="optB"
                value={state.options.b}
                onChange={(e) =>
                  setState((p) => ({ ...p, options: { ...p.options, b: e.target.value } }))
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>价值观优先级</CardTitle>
          </CardHeader>
          <CardContent>
            <DndContext sensors={[sensors]} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={categoryIds} strategy={verticalListSortingStrategy}>
                <div className="grid gap-3">
                  {CATEGORY_ORDER.map((id) => {
                    const cat = state.categories.find((c) => c.id === id);
                    if (!cat) return null;
                    return <SortableCategoryCard key={cat.id} category={cat} />;
                  })}
                </div>
              </SortableContext>
            </DndContext>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>决策矩阵</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_ORDER.map((id) => {
                const cat = state.categories.find((c) => c.id === id);
                if (!cat) return null;
                const active = id === selectedCatId;
                return (
                  <Button
                    key={id}
                    variant={active ? "default" : "secondary"}
                    size="sm"
                    onClick={() => {
                      setSelectedCatId(id);
                      setAddingMetric(false);
                    }}
                    className="rounded-full"
                  >
                    {cat.label}
                  </Button>
                );
              })}

              <Button
                variant={addingMetric ? "default" : "secondary"}
                size="sm"
                className="rounded-full"
                onClick={() => setAddingMetric((v) => !v)}
              >
                <Plus className="h-4 w-4 mr-2" />
                补充维度
              </Button>
            </div>

            {selectedCategory && (
              <div className="space-y-3">
                {selectedCategory.metrics.map((m) => (
                  <div key={m.id} className="grid gap-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm text-slate-200 truncate">{m.label}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-slate-400 hover:text-slate-200 border border-white/10"
                        onClick={() => removeMetric(selectedCategory.id, m.id)}
                        aria-label={`删除维度：${m.label}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <DualSlider
                      value={m.value}
                      onChange={(next) => updateMetricValue(selectedCategory.id, m.id, next)}
                      leftLabel={state.options.a}
                      rightLabel={state.options.b}
                    />
                  </div>
                ))}

                {addingMetric && (
                  <div className="pt-3 border-t border-white/5">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="输入 Label，立即生成新的 Slider"
                        value={newMetricLabelByCat[selectedCategory.id] ?? ""}
                        onChange={(e) =>
                          setNewMetricLabelByCat((p) => ({ ...p, [selectedCategory.id]: e.target.value }))
                        }
                        className="h-9"
                      />
                      <Button
                        onClick={() => addMetric(selectedCategory.id)}
                        className="min-w-[44px] h-9 px-2"
                        aria-label="添加维度"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>扎心建议</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-slate-200 text-lg leading-7">{aiAudit || "调整你的权重与偏向后，这里会给出建议。"}</div>
            <div className="grid md:grid-cols-2 gap-4">
              <RadarChart
                categories={categoryAverages
                  .filter((c) => CATEGORY_ORDER.includes(c.categoryId))
                  .map((c) => ({
                    categoryId: c.categoryId,
                    categoryLabel: c.categoryLabel,
                    avgA: c.avgA,
                    avgB: c.avgB,
                  }))}
                options={state.options}
              />
              <SensitivityPanel
                items={contribB.map((c) => ({
                  categoryId: c.categoryId,
                  categoryLabel: c.categoryLabel,
                  contribB: c.contribB,
                }))}
              />
            </div>

            {/* <div className="flex items-center justify-between gap-3"> */}
              {/* <div className="text-sm text-slate-400">
                后悔值：<span className="font-mono text-slate-200">{regret.toFixed(3)}</span>
              </div> */}
              {/* <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => copyText(reportMarkdown)}
                >
                  {copyState === "copied" ? "已复制" : copyState === "failed" ? "复制失败" : "复制详细数据底层"}
                </Button>
              </div> */}
            {/* </div> */}

            <details className="rounded-xl border border-white/5 bg-white/2 p-3">
              <summary className="cursor-pointer text-slate-200 font-medium">
                详细数据底层
              </summary>
              <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-xs text-slate-200 font-mono bg-white/2 p-3 rounded-lg border border-white/5">
                {reportMarkdown}
              </pre>
            </details>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

