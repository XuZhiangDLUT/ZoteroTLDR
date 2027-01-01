import { config } from "../../package.json";
import { AISummaryModule } from "./aiSummary";
import { getString } from "../utils/locale";
import {
  DEFAULT_PROVIDER,
  getEmptyPromptTemplate,
  getPref,
  normalizeProvider,
  setActiveProvider,
  setPref,
} from "../utils/prefs";
import {
  DEFAULT_OPENAI_MODEL,
  DEFAULT_OPENAI_REASONING_EFFORT,
  minimumOpenAIEffort,
  normalizeOpenAIModel,
  normalizeOpenAIReasoningEffort,
} from "../llm/openai";

interface PreferenceMenuList extends Element {
  value: string;
}

const initializedMenuLists = new WeakSet<PreferenceMenuList>();
const paneId = `zotero-prefpane-${config.addonRef}-`;

export async function registerPrefsScripts(_window: Window) {
  try {
    (_window as any).MozXULElement?.insertFTLIfNeeded?.(
      `${config.addonRef}-preferences.ftl`,
    );
    (_window.document as any).l10n
      ?.translateFragment?.(_window.document.documentElement)
      ?.catch(() => undefined);
  } catch (err) {
    (Zotero as any).logError?.(err);
  }

  if (!addon.data.prefs) {
    addon.data.prefs = {
      window: _window,
      columns: [],
      rows: [],
    };
  } else {
    addon.data.prefs.window = _window;
  }
  bindPrefEvents();
  initMenuLists(_window);
  _window.document
    .getElementById(`${paneId}useOpenAI`)
    ?.addEventListener("command", selectOfficialOpenAI);
  updateProviderSettingsVisibility(_window.document);
}

/**
 * 初始化下拉控件的值（Zotero 7 需要手动处理）
 */
function initMenuLists(win: Window) {
  const doc = win.document;
  const menuPrefs = [
    ["activeProvider", DEFAULT_PROVIDER],
    ["geminiPdfParseMode", "remote"],
    ["openaiNativeModel", DEFAULT_OPENAI_MODEL],
    ["openaiNativePdfParseMode", "remote"],
    ["openaiNativeReasoningEffort", DEFAULT_OPENAI_REASONING_EFFORT],
    ["openaiCompatiblePdfParseMode", "remote"],
    ["mimoPdfParseMode", "local"],
    ["mimoBalancePdfParseMode", "local"],
  ] as const;

  for (const [pref, fallback] of menuPrefs) {
    const select = doc.querySelector<PreferenceMenuList>(`#${paneId}${pref}`);
    if (!select) continue;
    const value = getPref(pref);
    const hasValue = Array.from<Element>(
      select.querySelectorAll<Element>("menuitem"),
    ).some((item) => item.getAttribute("value") === value);
    select.value = hasValue ? value : fallback;

    if (initializedMenuLists.has(select)) continue;
    initializedMenuLists.add(select);

    select.addEventListener("command", () => {
      if (pref === "activeProvider") {
        setActiveProvider(normalizeProvider(select.value));
        // Let the native popup finish closing before changing the pane layout.
        win.setTimeout(() => updateProviderSettingsVisibility(doc), 0);
      } else {
        setPref(pref, select.value);
        if (pref === "openaiNativeModel") updateReasoningOptions(doc);
        if (pref.endsWith("PdfParseMode")) updatePromptPreview(doc);
      }
    });
  }
  updateReasoningOptions(doc);
}

function updateReasoningOptions(doc: Document) {
  const select = doc.querySelector<PreferenceMenuList>(
    `#${paneId}openaiNativeReasoningEffort`,
  );
  if (!select) return;
  const model = normalizeOpenAIModel(getPref("openaiNativeModel"));
  const none = select.querySelector('menuitem[value="none"]');
  if (minimumOpenAIEffort(model) === "none") {
    none?.removeAttribute("hidden");
    none?.removeAttribute("disabled");
  } else {
    none?.setAttribute("hidden", "true");
    none?.setAttribute("disabled", "true");
  }
  // Preserve a saved "none" when switching back to Luna or Terra.
  select.value = normalizeOpenAIReasoningEffort(
    getPref("openaiNativeReasoningEffort"),
    model,
  );
}

function selectOfficialOpenAI(event: Event) {
  const doc = (event.currentTarget as Element | null)?.ownerDocument;
  if (!doc) return;
  const select = doc.querySelector<PreferenceMenuList>(
    `#${paneId}activeProvider`,
  );
  if (!select) return;
  select.value = "openai-native";
  setActiveProvider("openai-native");
  updateProviderSettingsVisibility(doc);
}

function updateProviderSettingsVisibility(doc: Document) {
  const activeProvider = doc.querySelector<PreferenceMenuList>(
    `#${paneId}activeProvider`,
  )?.value;
  const selected = normalizeProvider(activeProvider);
  const sections = {
    "gemini-native": "geminiSettings",
    "openai-native": "openaiNativeSettings",
    "openai-compatible": "openaiCompatibleSettings",
    "mimo-token-plan": "mimoSettings",
    "mimo-balance-api": "mimoBalanceSettings",
  };
  for (const [provider, id] of Object.entries(sections)) {
    const settings = doc.getElementById(`${paneId}${id}`);
    if (provider === selected) {
      settings?.removeAttribute("hidden");
    } else {
      // XUL only hides elements when the attribute value is exactly "true".
      settings?.setAttribute("hidden", "true");
    }
  }
  updatePromptPreview(doc);
}

function updatePromptPreview(doc: Document) {
  const preview = doc.getElementById(`${paneId}promptPreview`);
  if (preview) {
    // Unlike a multiline textarea placeholder, this preview scrolls on its own.
    preview.textContent = getEmptyPromptTemplate(
      normalizeProvider(getPref("activeProvider")),
    );
  }
}

function bindPrefEvents() {
  // 绑定"测试 API"按钮
  addon.data
    .prefs!.window.document?.querySelector(
      `#zotero-prefpane-${config.addonRef}-apitest`,
    )
    ?.addEventListener("command", async () => {
      const progress = new ztoolkit.ProgressWindow(config.addonName)
        .createLine({ text: getString("pref-api-test-progress"), progress: 50 })
        .show();
      try {
        await AISummaryModule.testAPI();
      } finally {
        progress.startCloseTimer(500);
      }
    });
}
