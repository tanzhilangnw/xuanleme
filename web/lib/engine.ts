export type DecisionMetric = {
  id: string;
  label: string;
  value: number;
};

export type DecisionCategory = {
  id: string;
  label: string;
  weight: number;
  metrics: DecisionMetric[];
};

export type DecisionState = {
  options: { a: string; b: string };
  categories: DecisionCategory[];
};

export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function calibrateWeights(
  categories: Array<Omit<DecisionCategory, "weight">>
): DecisionCategory[] {
  const n = categories.length;
  if (n === 0) return [];

  const exponents = categories.map((_, i) => Math.pow(2, n - i));
  const sum = exponents.reduce((acc, v) => acc + v, 0) || 1;

  return categories.map((c, i) => ({
    ...c,
    weight: exponents[i] / sum,
  }));
}

function avgMetricValue(category: DecisionCategory) {
  if (category.metrics.length === 0) return 0;
  const sum = category.metrics.reduce((acc, m) => acc + m.value, 0);
  return sum / category.metrics.length;
}

export function computeRationalScores(state: DecisionState) {
  const scoreB = state.categories.reduce((acc, cat) => {
    const metricAvg = avgMetricValue(cat);
    return acc + metricAvg * cat.weight * 10;
  }, 0);

  const scoreA = 100 - scoreB;
  return {
    scoreA: clamp(scoreA, 0, 100),
    scoreB: clamp(scoreB, 0, 100),
  };
}

export function computeRegretIndex(state: DecisionState, coefficient = 1) {
  const risk = state.categories.find((c) => c.id === "risk");
  if (!risk) return 0;

  const stability = clamp(avgMetricValue(risk), 0, 10);
  const riskWeight = risk.weight;
  const regret = (10 - stability) * riskWeight * coefficient;
  return Math.max(0, regret);
}

export function avgMetricValueForCategory(category: DecisionCategory) {
  return avgMetricValue(category);
}

export function computeCategoryAverages(state: DecisionState) {
  return state.categories.map((cat) => {
    const avgB = avgMetricValue(cat);
    const avgA = 10 - avgB;
    return { categoryId: cat.id, categoryLabel: cat.label, avgA, avgB, weight: cat.weight };
  });
}

export function computeScoreContribBByCategory(state: DecisionState) {
  return state.categories.map((cat) => {
    const avgB = avgMetricValue(cat);
    return { categoryId: cat.id, categoryLabel: cat.label, contribB: avgB * cat.weight * 10 };
  });
}

function truncateByChars(text: string, maxChars: number) {
  const arr = Array.from(text);
  return arr.length > maxChars ? arr.slice(0, maxChars).join("") : text;
}

export function generateLocalAiAudit(state: DecisionState) {
  const top = [...state.categories].sort((a, b) => b.weight - a.weight)[0];
  if (!top) return "";

  const risk = state.categories.find((c) => c.id === "risk");
  const money = state.categories.find((c) => c.id === "money");
  const growth = state.categories.find((c) => c.id === "growth");

  const avgTopB = avgMetricValue(top);

  const avgRiskB = risk ? avgMetricValue(risk) : 5;
  const regret = computeRegretIndex(state, 1);

  const topLeaning = avgTopB >= 5 ? "B" : "A";
  const topClaim = topLeaning === "B" ? `更偏 B（${state.options.b}）` : `更偏 A（${state.options.a}）`;

  let advice = "";
  if (money && top.id === "money" && regret > 2) {
    advice =
      `你把“金钱”排第一，但“风险”不服：${state.options.a}/${state.options.b} 的稳定性取向在拉扯。别急着用钱当借口，先把最容易后悔的那一块想清楚。`;
  } else if (growth && top.id === "growth" && avgRiskB < 5) {
    advice =
      `你把“成长”抬到最高，却在“风险/稳定”上偏低稳定（更像赌）。成长当然香，但别把不确定性当成必然回报。`;
  } else {
    advice =
      `结论很直接：你的最高优先级（${top.label}）和具体偏好方向是同一条线吗？现在看你总体偏向 ${topClaim}，其余类别只是在配合“让分”。`;
  }

  return truncateByChars(advice, 150);
}

export function generateDecisionReportMarkdown(state: DecisionState) {
  const scores = computeRationalScores(state);
  const regret = computeRegretIndex(state, 1);
  const winner = scores.scoreB > scores.scoreA ? state.options.b : state.options.a;

  const lines: string[] = [];
  lines.push(`# 选了吗（DecideAI）决策报告`);
  lines.push(``);
  lines.push(`- 选项 A：${state.options.a}`);
  lines.push(`- 选项 B：${state.options.b}`);
  lines.push(`- 胜出选项：${winner}`);
  lines.push(`- 理性得分：Score_B=${scores.scoreB.toFixed(1)} / Score_A=${scores.scoreA.toFixed(1)}`);
  lines.push(`- 后悔值预测：Regret Index=${regret.toFixed(3)}`);
  lines.push(``);

  const contribB = computeScoreContribBByCategory(state)
    .sort((a, b) => b.contribB - a.contribB);

  lines.push(`## 类别权重（指数级衰减）`);
  contribB.forEach((c) => {
    const weight = state.categories.find((x) => x.id === c.categoryId)?.weight ?? 0;
    lines.push(`- ${c.categoryLabel}：${(weight * 100).toFixed(1)}%（Score_B 贡献 ${c.contribB.toFixed(1)}）`);
  });
  lines.push(``);

  lines.push(`## 维度偏好（每个 Slider：A=0 / B=10）`);
  state.categories.forEach((cat) => {
    lines.push(`### ${cat.label}（权重 ${(cat.weight * 100).toFixed(1)}%）`);
    cat.metrics.forEach((m) => {
      lines.push(`- ${m.label}：${m.value}（更偏 ${m.value >= 5 ? "B" : "A"}）`);
    });
    lines.push(``);
  });

  return lines.join("\n");
}

