没问题，这份文档是专门为 **Cursor (Composer 模式)** 优化的版本。它包含了完整的技术栈定义、数据结构、核心算法公式以及交互规范，能够确保 AI 生成的代码具备“专业工具”的逻辑感。

你可以直接将以下内容保存为项目根目录的 **`xuanlema_PWA_Full_Spec.md`**。

---

# [Artifact] xuanlema_PWA_Full_Spec.md

## 1. 项目愿景与设计原则 (Design Philosophy)
* **产品名称：** 选了吗 (xuanlema)
* **核心定位：** 拒绝感性纠结，通过数学建模实现人生重大决策的量化分析。
* **克制 (Restraint)：** 纯黑背景 (#000000)，无社交干扰，无冗余动画，专注决策。
* **私密 (Privacy)：** **Data-on-Device** 原则。默认数据仅存于浏览器 LocalStorage，除非主动触发 AI 审计。
* **理性 (Rationality)：** 视觉采用冷色调刻度感，抵消用户的情绪化偏差。

## 2. 核心数据结构 (State Schema)
```typescript
interface DecisionState {
  options: { a: string; b: string }; // 初始输入的 Option A 和 B 名称
  // 权重排序列表，Index 0 权重最高
  categories: Array<{
    id: 'money' | 'growth' | 'life' | 'risk' | string;
    label: string;
    weight: number; // 动态计算出的权重系数
    metrics: Array<{
      id: string;
      label: string;
      value: number; // 0 (完全偏向 A) - 5 (中点) - 10 (完全偏向 B)
    }>;
  }>;
}
```

## 3. 核心功能逻辑模块

### 3.1 权重标定：指数级衰减排序 (Weight Calibration)
* **交互：** 支持拖拽排序 (Drag & Drop) 的列表。
* **计算公式：** 系统根据排序次序自动分配权重：
    * $W_i = \frac{2^{(n-i)}}{\sum 2^{(n-i)}}$ (其中 $n$ 为总类别数，$i$ 为当前排名)。
    * **目的：** 确保排名第一的维度在决策中具有核心支配地位。

### 3.2 决策矩阵：双向滑块 (The Matrix)
* **UI 组件：** 自定义 `DualSlider`，左侧代表 Option A，右侧代表 Option B。
* **动态扩展：** 每个分类卡片底部提供 `+ 补充维度` 按钮，用户输入 Label 后即刻生成新的 Slider。
* **预设维度（可增删）：**
    * **金钱：** 综合收入、地区消费力、买房压力。
    * **成长：** 平台背书、跳槽溢价、技能深度。
    * **生活：** 通勤时间、加班强度、离家距离。
    * **风险：** 岗位稳健性、退出难度。

### 3.3 结果分析引擎 (The Engine)
* **理性得分 (Rational Score)：**
    * $Score_B = \sum (MetricValue \times CategoryWeight \times 10)$
    * $Score_A = 100 - Score_B$
* **后悔值预测 (Regret Index)：**
    * 反映放弃该选项带来的“心理阴影面积”。
    * 计算公式：`Regret = (10 - 稳定性评分) * 风险权重 * 系数`。

### 3.4 AI 逻辑审计 (AI Audit - Optional)
* **触发机制：** 用户点击“AI 辅助复核”。
* **Payload：** 发送完整的 DecisionState JSON。
* **AI 要求：** 识别打分中的矛盾点（如：自称看重稳定，却给高风险项打高分），给出 150 字以内的毒舌且理性的建议。

## 4. 视觉与技术规范 (Technical Specs)
* **UI 风格：** **Linear Dark Mode**。黑色背景，Slate-200 文字，Blue-600/Indigo-600 强调色。
* **技术栈：** Next.js 14, Tailwind CSS, Shadcn/UI, Framer Motion, Lucide React.
* **PWA 规范：** * 包含 `manifest.json`，配置 `display: standalone` 和 `theme_color: #000000`。
    * 适配 iOS `apple-touch-icon`。
    * 离线 Service Worker 缓存基础资源。