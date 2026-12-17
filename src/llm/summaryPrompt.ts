import type { PdfParseMode } from "../utils/prefs";

type PromptData = {
  title: string;
  abstract: string;
  content: string;
  fileName?: string;
};

const NOTE_FORMAT = String.raw`## Zotero 笔记排版与公式
- 只输出裸 Markdown 正文，不要用代码围栏包裹全文。用一至三级标题、短段落、最多两层列表和简短引用。不要输出 HTML、YAML、Markdown 表格、任务列表、图片嵌入或 Obsidian 专属语法；对比数据改用列表。
- 标题只用纯文本或 Unicode；加粗只用于短语，括号、标点与公式写在加粗外。例如：**雅可比矩阵** $J_{ij}$，而不是把公式放在加粗内部。含公式的段落或列表项不用反引号。
- 行内和独立公式都用单行单美元符号 $...$，定界符与内部内容之间不留空格。不用 $$、\(...\) 或 \[...\]。独立公式单占一段，前后留空行。行内公式与相邻中文之间留一个半角空格。
- 短式需有 TeX 命令、成对花括号或明确运算符。裸变量、只有括号/逗号/不等号的短式应加花括号，例如 $${"{h}"}$、$d({w})$、$${"{p}"} < 0$、$({i}, {j})$。
- 使用简洁的 KaTeX 语法，例如 \frac、\sum、\int、\mathbf。定界符优先用普通括号，绝对值写 |...|，范数写 \|...\|。不要用 \begin 环境、自定义宏、\left、\right、\lvert、\rvert、\Vert、\boldsymbol、\label 或 \eqref；公式编号在公式外写“式（编号）”。
- 输出前检查：标题和加粗中无公式，公式单行闭合，独立公式单占一段，关键变量含义和公式编号没有抄错；不确定的公式或符号不要猜测。`;

export function getDefaultSummaryPrompt(mode: PdfParseMode): string {
  const source =
    mode === "remote"
      ? "请阅读随请求上传的论文 PDF。按图号和子图说明各节中与论证有关的图表：它展示了什么、如何比较、支持什么结论。不清晰或无法辨认的图注明限制。"
      : "请阅读下方从 PDF 提取的正文（可能截断，公式也可能被打散）。只解读文字或图注能证实的图表信息，不推测未提供的图像细节、数据或公式。";
  const content = mode === "local" ? "\n- 正文片段：\n{content}" : "";

  return `请按论文原有章节顺序，用简体中文输出一份可直接保存到 Zotero 的逐节解读笔记。

${source}

## 解读要求
- 开头简要交代研究问题与核心结论。逐节分点说明研究动机、方法及其作用、实验或数值验证、主要发现与局限；不要只复述原文。
- 对支撑方法或结论的关键公式，尽量保留原文编号、符号、指标单位和适用条件，并解释主要变量及公式的物理或数学含义。关键数据指明比较对象、条件和来源；区分论文结论和你的解读。

${NOTE_FORMAT}

## 论文信息
- 题目：{title}
- 摘要：{abstract}
- PDF 文件：{fileName}${content}`;
}

export function buildSummaryPrompt(
  customTemplate: string,
  mode: PdfParseMode,
  data: PromptData,
): string {
  const template = customTemplate.trim() || getDefaultSummaryPrompt(mode);
  return template.replace(
    /\{(title|abstract|content|fileName)\}/g,
    (_, key: keyof PromptData) => data[key] || "",
  );
}
