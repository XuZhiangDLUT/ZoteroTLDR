// 当前启用的 Provider
pref("activeProvider", "mimo-balance-api");

pref("openaiNativeApiKey", "");
pref("openaiNativeModel", "gpt-6-luna");
pref("openaiNativeReasoningEffort", "max");
pref("openaiNativePdfParseMode", "remote");
pref("openaiNativeConcurrency", 1);
pref("openaiNativeAttachmentFilter", "!* - mono.pdf, !* - dual.pdf");
pref("openaiNativeSkipExistingSummary", true);
pref("openaiNativePrompt", "");
pref("openaiNativePromptSource", "");

// Gemini Native 配置
pref("geminiApiBase", "https://x666.me/v1");
pref("geminiApiKey", "");
pref("geminiModel", "gemini-2.5-pro-1m");
pref("geminiTemperature", "0.2");
pref("geminiMaxOutputTokens", "65536");
pref("geminiPdfParseMode", "remote");
pref("geminiEnableThoughts", true);
pref("geminiThinkingBudget", -1);
pref("geminiConcurrency", 1);
pref("geminiMaxChars", "800000");
pref("geminiAttachmentFilter", "!* - mono.pdf, !* - dual.pdf");
pref("geminiMaxFileSizeMB", 25);
pref("geminiMaxPageCount", 50);
pref("geminiSkipExistingSummary", true);
pref("geminiRetryOnTransientErrors", 2);
pref("geminiRateLimitCount", 20);
pref("geminiRateLimitWindowMinutes", 5);
pref("geminiPrompt", "");

// OpenAI Compatible / cliproxyapi 配置
pref("openaiCompatibleApiBase", "https://cpa.20020519.xyz/v1");
pref("openaiCompatibleApiKey", "");
pref("openaiCompatibleModel", "ds2api-openai/deepseek-v4-pro-search");
pref("openaiCompatibleTemperature", "0.2");
pref("openaiCompatibleMaxOutputTokens", "1000000");
pref("openaiCompatiblePdfParseMode", "remote");
pref("openaiCompatibleEnableThoughts", true);
pref("openaiCompatibleThinkingBudget", -1);
pref("openaiCompatibleConcurrency", 5);
pref("openaiCompatibleMaxChars", "1000000");
pref("openaiCompatibleAttachmentFilter", "!* - mono.pdf, !* - dual.pdf");
pref("openaiCompatibleMaxFileSizeMB", 80);
pref("openaiCompatibleMaxPageCount", 50);
pref("openaiCompatibleSkipExistingSummary", true);
pref("openaiCompatibleRetryOnTransientErrors", 2);
pref("openaiCompatibleRateLimitCount", 100);
pref("openaiCompatibleRateLimitWindowMinutes", 1);
pref("openaiCompatiblePrompt", "");

// MiMo Token Plan 配置（OpenAI 兼容 /chat/completions）
pref("mimoApiBase", "https://token-plan-cn.xiaomimimo.com/v1");
pref("mimoApiKey", "");
pref("mimoModel", "mimo-v2.5-pro");
pref("mimoTemperature", "0.2");
pref("mimoMaxOutputTokens", "128000");
pref("mimoPdfParseMode", "local");
pref("mimoEnableThoughts", true);
pref("mimoThinkingBudget", -1);
pref("mimoConcurrency", 2);
pref("mimoMaxChars", "1000000");
pref("mimoAttachmentFilter", "!* - mono.pdf, !* - dual.pdf");
pref("mimoMaxFileSizeMB", 80);
pref("mimoMaxPageCount", 50);
pref("mimoSkipExistingSummary", true);
pref("mimoRetryOnTransientErrors", 2);
pref("mimoRateLimitCount", 100);
pref("mimoRateLimitWindowMinutes", 1);
pref("mimoPrompt", "");

// MiMo 充值余额 API 配置（OpenAI 兼容 /chat/completions）
pref("mimoBalanceApiBase", "https://api.xiaomimimo.com/v1");
pref("mimoBalanceApiKey", "");
pref("mimoBalanceModel", "mimo-v2.5-pro");
pref("mimoBalanceTemperature", "0.2");
pref("mimoBalanceMaxOutputTokens", "128000");
pref("mimoBalancePdfParseMode", "local");
pref("mimoBalanceEnableThoughts", true);
pref("mimoBalanceThinkingBudget", -1);
pref("mimoBalanceConcurrency", 2);
pref("mimoBalanceMaxChars", "1000000");
pref("mimoBalanceAttachmentFilter", "!* - mono.pdf, !* - dual.pdf");
pref("mimoBalanceMaxFileSizeMB", 80);
pref("mimoBalanceMaxPageCount", 50);
pref("mimoBalanceSkipExistingSummary", true);
pref("mimoBalanceRetryOnTransientErrors", 2);
pref("mimoBalanceRateLimitCount", 100);
pref("mimoBalanceRateLimitWindowMinutes", 1);
pref("mimoBalancePrompt", "");

// 兼容旧版本的单套配置键。新代码会把这些作为 Gemini Native 的迁移来源。
pref("apiBase", "https://x666.me/v1");
pref("apiKey", "");
pref("model", "gemini-2.5-pro-1m");
pref("temperature", "0.2");
pref("maxOutputTokens", "65536");
pref("pdfParseMode", "remote");
pref("enableThoughts", true);
pref("thinkingBudget", -1);
pref("concurrency", 1);
pref("maxChars", "800000");
pref("attachmentFilter", "!* - mono.pdf, !* - dual.pdf");
pref("maxFileSizeMB", 25);
pref("maxPageCount", 50);
pref("skipExistingSummary", true);
pref("retryOnTransientErrors", 2);
pref("rateLimitCount", 20);
pref("rateLimitWindowMinutes", 5);
pref("prompt", "");
