/* global assert, Zotero, Services */
import { summaryMarkdownToHTML } from "../../src/modules/noteMarkdown";

async function until(read) {
  for (let n = 0; n < 100; n++) {
    const value = read();
    if (value) return value;
    await Zotero.Promise.delay(100);
  }
  throw new Error("Timed out waiting for Zotero UI");
}

describe("ZoteroTLDR prompt and math", function () {
  this.timeout(25000);

  it("keeps a long inherited prompt inside a separate scrollable preview", async function () {
    const prefix = "zotero-prefpane-hanchenszoterotldr-";
    const pref = "extensions.zotero.hanchenszoterotldr.";
    const pane = Zotero.PreferencePanes.pluginPanes.find(
      (p) => p.pluginID === "hanchens-zotero-tldr@local",
    );
    const inherited =
      "Custom {content}\n" +
      "A_WIDE_FORMULA_".repeat(50) +
      "\nText.\n".repeat(40);
    Zotero.Prefs.set(pref + "activeProvider", "openai-compatible", true);
    Zotero.Prefs.set(pref + "openaiCompatiblePrompt", inherited, true);
    const win = Zotero.Utilities.Internal.openPreferences(pane.id);
    try {
      const get = (key) => win.document?.getElementById(prefix + key);
      await until(() => get("useOpenAI"));
      get("useOpenAI").click();
      await until(() => get("promptPreview").textContent === inherited.trim());
      const editor = get("openaiNativePrompt");
      const preview = get("promptPreview");
      const details = preview.parentElement;
      const footer = details.nextElementSibling;
      assert.equal(editor.placeholder, "");
      assert.equal(editor.value, "");
      assert.isFalse(details.open);
      details.open = true;
      await until(() => preview.clientHeight > 0);
      assert.isAbove(preview.scrollHeight, preview.clientHeight);
      assert.isAtMost(preview.scrollWidth, preview.clientWidth + 1);
      assert.isAtMost(
        editor.getBoundingClientRect().bottom,
        details.getBoundingClientRect().top,
      );
      assert.isAtMost(
        preview.getBoundingClientRect().bottom,
        footer.getBoundingClientRect().top,
      );

      editor.value = inherited;
      editor.dispatchEvent(new win.Event("input", { bubbles: true }));
      assert.equal(
        Zotero.Prefs.get(pref + "openaiNativePrompt", true),
        inherited,
      );
      assert.isAbove(editor.scrollHeight, editor.clientHeight);
      editor.value = "";
      editor.dispatchEvent(new win.Event("input", { bubbles: true }));
      Zotero.Prefs.set(pref + "openaiCompatiblePrompt", "", true);
      get("openaiNativePdfParseMode")
        .querySelector('menuitem[value="local"]')
        .doCommand();
      assert.include(preview.textContent, "{content}");
      assert.include(preview.textContent, "Zotero 笔记排版与公式");
      get("openaiNativePdfParseMode")
        .querySelector('menuitem[value="remote"]')
        .doCommand();
      assert.notInclude(preview.textContent, "{content}");
    } finally {
      win.close();
    }
  });

  it("renders inline and display formulas in the actual note editor", async function () {
    const note = new Zotero.Item("note");
    note.setNote(
      summaryMarkdownToHTML(
        "已知 ${p} < 0$ ，参考式（1）。\n\n$\\frac{a_i}{b_i} = 1$",
      ),
    );
    await note.saveTx();
    let win;
    try {
      Zotero.getMainWindow().ZoteroPane.openNoteWindow(note.id);
      win = await until(() => Services.wm.getMostRecentWindow("zotero:note"));
      const doc = await until(() => {
        const editor = win.document?.getElementById("zotero-note-editor");
        const doc = editor?._iframe?.contentDocument;
        return doc?.querySelector(".ProseMirror .katex") && doc;
      });
      assert.lengthOf(doc.querySelectorAll(".ProseMirror .katex"), 2);
      assert.lengthOf(doc.querySelectorAll(".ProseMirror .katex-display"), 1);
      assert.include(
        doc.querySelector(".ProseMirror").textContent,
        "参考式（1）",
      );
    } finally {
      win?.close();
      await note.eraseTx();
    }
  });
});
