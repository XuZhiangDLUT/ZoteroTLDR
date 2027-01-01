/* global assert, Zotero */
import { OPENAI_MODELS, minimumOpenAIEffort } from "../../src/llm/openai";
import { getPrefs } from "../../src/utils/prefs";

describe("OpenAI official model selection", function () {
  it("filters efforts, restores none, and persists the chosen model and effort", async function () {
    this.timeout(20000);
    const pane = Zotero.PreferencePanes.pluginPanes.find(
      (p) => p.pluginID === "hanchens-zotero-tldr@local",
    );
    const prefix = "extensions.zotero.hanchenszoterotldr.";
    Zotero.Prefs.set(prefix + "activeProvider", "openai-native", true);
    Zotero.Prefs.set(prefix + "openaiNativeReasoningEffort", "none", true);
    let win;
    const get = (key) =>
      win.document?.getElementById(
        "zotero-prefpane-hanchenszoterotldr-openaiNative" + key,
      );
    const choose = (key, value) =>
      get(key)
        .querySelector('menuitem[value="' + value + '"]')
        .doCommand();
    async function open() {
      win = Zotero.Utilities.Internal.openPreferences(pane.id);
      for (let n = 0; n < 100 && !get("Model")?.value; n++)
        await Zotero.Promise.delay(50);
    }
    try {
      await open();
      assert.equal(get("Model").label, "gpt-6-luna");
      assert.equal(get("ReasoningEffort").value, "none");
      for (const model of OPENAI_MODELS) {
        choose("Model", model);
        assert.equal(get("Model").label, model);
        assert.equal(getPrefs().model, model);
        const min = minimumOpenAIEffort(model);
        assert.equal(get("ReasoningEffort").label, min);
        assert.equal(getPrefs().openaiReasoningEffort, min);
        const none = get("ReasoningEffort").querySelector(
          'menuitem[value="none"]',
        );
        assert.equal(none.getAttribute("hidden") === "true", min !== "none");
      }
      choose("Model", "gpt-6-luna");
      assert.equal(get("ReasoningEffort").value, "none");
      choose("Model", "gpt-6.2-sol");
      for (const level of ["low", "medium", "high", "max", "xhigh"]) {
        choose("ReasoningEffort", level);
        assert.equal(getPrefs().openaiReasoningEffort, level);
      }
      win.close();
      await Zotero.Promise.delay(150);
      await open();
      assert.equal(get("Model").label, "gpt-6.2-sol");
      assert.equal(get("ReasoningEffort").label, "xhigh");
    } finally {
      win?.close();
    }
  });
});
