export interface TokenData {
  id: number;
  text: string;
  offset: [number, number];
  is_special: boolean;
  category: 'image' | 'audio' | 'video' | 'thinking' | 'tool' | null;
}

export interface TokenizeResponse {
  tokens: TokenData[];
  num_tokens: number;
  num_chars: number;
  model_id: string;
  elapsed_ms: number;
  error?: string;
}

export interface DownloadResponse {
  status: string;
  model_id: string;
  source: string;
  files: string[];
  tokenizer_type?: string;
  vocab_size?: number;
  has_chat_template: boolean;
  elapsed_ms: number;
  error?: string;
}

export interface ResolveResponse {
  model_id: string;
  source: string;
  exists: boolean;
  tokenizer_files: string[];
  error?: string;
}

export interface SpecialTokensResponse {
  model_id: string;
  multimodal: {
    image: SpecialToken[];
    audio: SpecialToken[];
    video: SpecialToken[];
  };
  thinking: SpecialToken[];
  tool_calling: SpecialToken[];
  other_special: SpecialToken[];
}

export interface SpecialToken {
  id: number;
  text: string;
}

export interface ChatTemplateResponse {
  model_id: string;
  has_template: boolean;
  template?: string;
  format?: string;
  has_tools_support: boolean;
  has_multimodal_support: boolean;
  has_thinking_support: boolean;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface RenderTemplateResponse {
  rendered: string;
  success: boolean;
  elapsed_ms: number;
  error?: string;
}

export interface PromptTokenizeResponse {
  rendered_prompt: string;
  tokens: TokenData[];
  num_tokens: number;
  num_chars: number;
  render_elapsed_ms: number;
  tokenize_elapsed_ms: number;
  success: boolean;
  error?: string;
}

export interface CachedModel {
  model_id: string;
  source: string;
  tokenizer_type?: string;
  vocab_size?: number;
  has_chat_template: boolean;
}

export interface CachedModelsResponse {
  models: CachedModel[];
}

export interface TrendingModel {
  model_id: string;
  downloads: number;
  likes: number;
  task: string;
}

export interface TrendingModelsResponse {
  models: TrendingModel[];
}

export type SourceType = 'huggingface' | 'modelscope';

export type Status = 'idle' | 'loading' | 'ready' | 'error';
