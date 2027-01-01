import type { SummarizeResult } from "./providers";

export const OPENAI_API_BASE = "https://api.openai.com/v1";
export const DEFAULT_OPENAI_MODEL = "gpt-6-luna";
export const OPENAI_MODELS = [
  DEFAULT_OPENAI_MODEL,
  "gpt-6.1-terra",
  "gpt-6.2-sol",
  "gpt-6.2-astra",
  "gpt-6.3-astra",
] as const;
export type OpenAIModel = (typeof OPENAI_MODELS)[number];

export function normalizeOpenAIModel(value: unknown): OpenAIModel {
  return OPENAI_MODELS.find((model) => model === value) ?? DEFAULT_OPENAI_MODEL;
}

export function minimumOpenAIEffort(model: OpenAIModel) {
  return model === "gpt-6-luna" || model === "gpt-6.1-terra" ? "none" : "low";
}

export const OPENAI_MAX_OUTPUT_TOKENS = 128_000;
export const OPENAI_PDF_SIZE_LIMIT = 50_000_000;

const OPENAI_REASONING_EFFORTS = [
  "none",
  "low",
  "medium",
  "high",
  "xhigh",
  "max",
] as const;

export type OpenAIReasoningEffort = (typeof OPENAI_REASONING_EFFORTS)[number];
export const DEFAULT_OPENAI_REASONING_EFFORT: OpenAIReasoningEffort = "max";

export function normalizeOpenAIReasoningEffort(
  value: unknown,
  model: OpenAIModel,
): OpenAIReasoningEffort {
  if (value === "none") return minimumOpenAIEffort(model);
  return (
    OPENAI_REASONING_EFFORTS.find((effort) => effort === value) ??
    DEFAULT_OPENAI_REASONING_EFFORT
  );
}

interface OpenAIResponse {
  status?: string;
  error?: { message?: string };
  incomplete_details?: { reason?: string };
  output?: Array<{
    type: string;
    content?: Array<{ type: string; text?: string }>;
  }>;
}

function getOutputText(response: OpenAIResponse): string {
  return (response.output ?? [])
    .filter((item) => item.type === "message")
    .flatMap((item) => item.content ?? [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text ?? "")
    .join("")
    .trim();
}

function responseError(response?: OpenAIResponse): string {
  return (
    response?.error?.message ||
    response?.incomplete_details?.reason ||
    response?.status ||
    "unknown error"
  );
}

async function postOpenAIResponse(
  apiKey: string,
  model: OpenAIModel,
  body: Record<string, unknown>,
): Promise<Response> {
  const response = await fetch(`${OPENAI_API_BASE}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ ...body, model, store: false }),
  });
  if (!response.ok) {
    throw new Error(
      `OpenAI ${response.status}: ${(await response.text()).slice(0, 900)}`,
    );
  }
  return response;
}

export async function testOpenAI(
  apiKey: string,
  model: OpenAIModel,
): Promise<string> {
  const effort = minimumOpenAIEffort(model);
  const response = await postOpenAIResponse(apiKey, model, {
    input: "Reply with just: pong",
    reasoning: { effort },
    max_output_tokens: effort === "none" ? 64 : 1024,
  });
  const data = (await response.json()) as unknown as OpenAIResponse;
  const text = getOutputText(data);
  if (data.status !== "completed" || !text) {
    throw new Error(`OpenAI 测试未返回正文: ${responseError(data)}`);
  }
  return text;
}

export async function streamOpenAIResponse(options: {
  apiKey: string;
  model: OpenAIModel;
  prompt: string;
  pdfBase64?: string;
  fileName?: string;
  reasoningEffort?: OpenAIReasoningEffort;
  onStreamChunk?: (chunk: string, isThought: boolean) => void;
}): Promise<SummarizeResult> {
  const {
    apiKey,
    model,
    prompt,
    pdfBase64,
    fileName,
    reasoningEffort,
    onStreamChunk,
  } = options;
  if (pdfBase64) {
    const padding = pdfBase64.endsWith("==")
      ? 2
      : pdfBase64.endsWith("=")
        ? 1
        : 0;
    if ((pdfBase64.length * 3) / 4 - padding >= OPENAI_PDF_SIZE_LIMIT) {
      throw new Error("OpenAI 413: PDF must be smaller than 50 MB");
    }
  }

  const content: Array<Record<string, string>> = [
    { type: "input_text", text: prompt },
  ];
  if (pdfBase64) {
    content.push({
      type: "input_file",
      filename: fileName || "document.pdf",
      file_data: `data:application/pdf;base64,${pdfBase64}`,
    });
  }

  const response = await postOpenAIResponse(apiKey, model, {
    instructions: "You are an academic assistant.",
    input: [{ role: "user", content }],
    reasoning: {
      effort: normalizeOpenAIReasoningEffort(reasoningEffort, model),
    },
    max_output_tokens: OPENAI_MAX_OUTPUT_TOKENS,
    truncation: "disabled",
    stream: true,
  });
  return readOpenAIStream(response, onStreamChunk);
}

async function readOpenAIStream(
  response: Response,
  onStreamChunk?: (chunk: string, isThought: boolean) => void,
): Promise<SummarizeResult> {
  const reader = response.body?.getReader() as
    | ReadableStreamDefaultReader<Uint8Array>
    | undefined;
  if (!reader) {
    throw new Error("OpenAI SSE stream error: missing response body");
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let markdown = "";
  let refusal = "";
  let completed: OpenAIResponse | undefined;

  function processEvent(frame: string) {
    const data = frame
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");
    if (!data || data === "[DONE]") return;

    const event = JSON.parse(data) as {
      type: string;
      delta?: string;
      response?: OpenAIResponse;
      message?: string;
    };
    switch (event.type) {
      case "response.output_text.delta":
        if (event.delta) {
          markdown += event.delta;
          onStreamChunk?.(event.delta, false);
        }
        break;
      case "response.refusal.delta":
        refusal += event.delta ?? "";
        break;
      case "response.completed":
        completed = event.response;
        break;
      case "response.incomplete":
        throw new Error(`OpenAI 摘要未完成: ${responseError(event.response)}`);
      case "response.failed":
        throw new Error(`OpenAI 摘要失败: ${responseError(event.response)}`);
      case "error":
        throw new Error(
          `OpenAI SSE stream error: ${event.message || "unknown error"}`,
        );
    }
  }

  try {
    while (!completed) {
      const { done, value } = await reader.read();
      if (done) {
        processEvent(buffer + decoder.decode(new Uint8Array()));
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const frames = buffer.split(/\r?\n\r?\n/);
      buffer = frames.pop() ?? "";
      for (const frame of frames) processEvent(frame);
    }
  } finally {
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }

  if (!completed) {
    throw new Error(
      "OpenAI SSE stream error: response ended before completion",
    );
  }
  const text = getOutputText(completed) || markdown.trim();
  if (!text && refusal)
    throw new Error(`OpenAI 拒绝生成摘要: ${refusal.trim()}`);
  if (text && !markdown) onStreamChunk?.(text, false);
  return { markdown: text };
}
