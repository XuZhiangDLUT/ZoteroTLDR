import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSummaryPrompt,
  getDefaultSummaryPrompt,
} from "../src/llm/summaryPrompt";
import { summaryMarkdownToHTML } from "../src/modules/noteMarkdown";

const source = {
  title: "A paper with literal {content} in the title",
  abstract: "Abstract",
  content: "Local text including $J_{ij}$",
  fileName: "paper.pdf",
};

test("local and remote prompts share the Zotero math rules but use different evidence", () => {
  const remote = buildSummaryPrompt("", "remote", source);
  const local = buildSummaryPrompt(" ", "local", source);
  for (const prompt of [remote, local]) {
    assert.ok(prompt.includes("Zotero 笔记排版与公式"));
    assert.ok(prompt.includes(String.raw`\frac`));
    assert.ok(prompt.includes("${h}$"));
    assert.ok(prompt.includes("${p} < 0$"));
    assert.ok(prompt.includes(source.title));
    assert.ok(prompt.includes(source.fileName));
  }
  assert.ok(remote.includes("上传的论文 PDF"));
  assert.ok(!remote.includes(source.content));
  assert.ok(local.includes(source.content));
  assert.ok(!getDefaultSummaryPrompt("remote").includes("{content}"));
});

test("a custom or inherited template is not rewritten and fills placeholders once", () => {
  assert.equal(
    buildSummaryPrompt("My {title} and {content}", "local", source),
    `My ${source.title} and ${source.content}`,
  );
});

test("separates prose, inline math and display math without modifying TeX", () => {
  const html = summaryMarkdownToHTML(
    String.raw`## 方法

- **雅可比矩阵** $J_{ij}$，且 ${"${p}"} < 0$ 时采用该值。
- 残差为 $\|r\|$。

$\frac{a_{ij}}{b_i} = 1$

式（3）。`,
  );
  assert.match(html, /<h2>方法<\/h2>/);
  assert.ok(
    html.includes(
      '<strong>雅可比矩阵</strong> <span class="math">$J_{ij}$</span>',
    ),
  );
  assert.ok(
    html.includes('<span class="math">${p} &lt; 0$</span> 时采用该值。'),
  );
  assert.ok(html.includes(String.raw`<span class="math">$\|r\|$</span>`));
  assert.ok(
    html.includes(
      String.raw`<pre class="math">$$\frac{a_{ij}}{b_i} = 1$$</pre>`,
    ),
  );
});

test("preserves currency, escaped delimiters and Markdown code", () => {
  const text = [
    "Prices are $5 or $10, and the range is $15–$20.",
    "",
    "Escaped \\$x_i\\$ and code `$x_i$`, but real ${h}$.",
    "",
    "```tex",
    "$a_b$",
    "```",
  ].join("\n");
  const html = summaryMarkdownToHTML(text);
  assert.ok(html.includes("Prices are $5 or $10, and the range is $15–$20."));
  assert.ok(html.includes("Escaped $x_i$ and code <code>$x_i$</code>"));
  assert.ok(html.includes('<pre><code class="language-tex">$a_b$'));
  assert.equal(html.match(/class="math"/g)?.length, 1);
});

test("accepts paired display delimiters from older custom prompts", () => {
  assert.ok(
    summaryMarkdownToHTML("$$x &= y$$").includes(
      '<pre class="math">$$x &amp;= y$$</pre>',
    ),
  );
  assert.ok(
    summaryMarkdownToHTML("$$\n x_i = y_i\n$$\n\n正文").includes(
      '<pre class="math">$$x_i = y_i$$</pre>\n<p>正文</p>',
    ),
  );
});
