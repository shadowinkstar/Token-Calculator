import type {
  ResolveResponse,
  DownloadResponse,
  TokenizeResponse,
  SpecialTokensResponse,
  ChatTemplateResponse,
  RenderTemplateResponse,
  PromptTokenizeResponse,
  CachedModelsResponse,
  TrendingModelsResponse,
  SourceType,
  ChatMessage,
} from '../types';

const BASE = '/api';

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

async function get<T>(url: string): Promise<T> {
  const res = await fetch(`${BASE}${url}`);
  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export function resolveModel(modelId: string, source: SourceType) {
  return post<ResolveResponse>('/models/resolve', { model_id: modelId, source });
}

export function downloadModel(modelId: string, source: SourceType, force = false) {
  return post<DownloadResponse>('/tokenizer/download', { model_id: modelId, source, force });
}

export function tokenizeText(modelId: string, source: SourceType, text: string, addSpecialTokens = true) {
  return post<TokenizeResponse>('/tokenize', {
    model_id: modelId, source, text, add_special_tokens: addSpecialTokens,
  });
}

export function promptTokenize(
  modelId: string, source: SourceType, messages: ChatMessage[],
  addGenerationPrompt = true, tools?: Record<string, unknown>[],
  extraVars?: Record<string, unknown>,
) {
  return post<PromptTokenizeResponse>('/prompt-tokenize', {
    model_id: modelId, source, messages,
    add_generation_prompt: addGenerationPrompt,
    tools: tools || null,
    extra_vars: extraVars || null,
  });
}

export function getCachedModels() {
  return get<CachedModelsResponse>('/models/cached');
}

export function getTrendingModels(source: SourceType, limit = 20) {
  return get<TrendingModelsResponse>(`/models/trending?source=${source}&limit=${limit}`);
}

export function getSpecialTokens(modelId: string, source: SourceType) {
  const safe = modelId.replace(/\//g, '--');
  return get<SpecialTokensResponse>(`/models/${safe}/special-tokens?source=${source}`);
}

export function getChatTemplate(modelId: string, source: SourceType) {
  const safe = modelId.replace(/\//g, '--');
  return get<ChatTemplateResponse>(`/models/${safe}/chat-template?source=${source}`);
}

export function analyzeTemplate(template: string) {
  return post<Record<string, unknown>>('/template/analyze', { template });
}

export function renderTemplate(
  modelId: string, source: SourceType,
  messages: ChatMessage[], addGenerationPrompt = true,
  tools?: Record<string, unknown>[],
) {
  return post<RenderTemplateResponse>('/chat-template/render', {
    model_id: modelId, source, messages,
    add_generation_prompt: addGenerationPrompt, tools: tools || null,
  });
}
