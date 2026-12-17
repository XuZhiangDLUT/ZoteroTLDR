import { Marked, type TokenizerAndRendererExtension } from "marked";

type MathToken = { type: string; raw: string; tex: string };

// Look for math syntax rather than treating arbitrary dollar-delimited prose
// as math. TeX control symbols such as \| are valid here, too.
function readInlineMath(src: string): MathToken | undefined {
  const match = /^\$(?![$\s])((?:\\[^\r\n]|[^$\\\r\n])+?)\$(?![$\d])/.exec(src);
  if (!match) return;
  const [, rawTex] = match;
  if (
    !rawTex ||
    /\s$/.test(rawTex) ||
    !/\\(?:[A-Za-z]+|[|{}])|\{.*\}|[+*/=^_-]/.test(rawTex)
  ) {
    return;
  }
  return { type: "zoteroInlineMath", raw: match[0], tex: rawTex };
}

function escapeMath(tex: string): string {
  return tex.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Emit the note editor's serialized math nodes, not rendered KaTeX HTML.
const inlineMath: TokenizerAndRendererExtension = {
  name: "zoteroInlineMath",
  level: "inline",
  start: (src) => src.indexOf("$"),
  tokenizer: readInlineMath,
  renderer: (token) => `<span class="math">$${escapeMath(token.tex)}$</span>`,
};

const displayMath: TokenizerAndRendererExtension = {
  name: "zoteroDisplayMath",
  level: "block",
  tokenizer(src): MathToken | undefined {
    // Also accept common display delimiters if a custom template uses them.
    const display =
      /^\$\$(?:(?:[ \t]*\n)([\s\S]+?)\n[ \t]*|([^\n]+?))\$\$[ \t]*(?:\n|$)/.exec(
        src,
      );
    const displayTex = (display?.[1] ?? display?.[2])?.trim();
    if (display && displayTex) {
      return { type: "zoteroDisplayMath", raw: display[0], tex: displayTex };
    }
    const single = readInlineMath(src);
    if (
      single &&
      /^[ \t]*(?:\n[ \t]*\n|\n?$)/.test(src.slice(single.raw.length))
    ) {
      return { ...single, type: "zoteroDisplayMath" };
    }
  },
  renderer: (token) => `<pre class="math">$$${escapeMath(token.tex)}$$</pre>\n`,
};

const parser = new Marked({ extensions: [inlineMath, displayMath] });

export function summaryMarkdownToHTML(markdown: string): string {
  return markdown
    ? (parser.parse(markdown, { async: false }) as string)
    : "<p>(无内容)</p>";
}
