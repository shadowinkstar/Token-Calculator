import { useState, useCallback } from 'react';
import type { SourceType, Status, ChatMessage, ChatTemplateResponse, SpecialTokensResponse, TokenData } from '../types';
import * as api from '../api/client';

export interface ChatTemplateState {
  template: ChatTemplateResponse | null;
  specialTokens: SpecialTokensResponse | null;
  templateStatus: Status;
  messages: ChatMessage[];
  renderedPrompt: string | null;
  promptTokens: TokenData[];
  numTokens: number;
  status: Status;
  renderElapsedMs: number;
  tokenizeElapsedMs: number;
  error: string | null;
}

export function useChatTemplate() {
  const [state, setState] = useState<ChatTemplateState>({
    template: null,
    specialTokens: null,
    templateStatus: 'idle',
    messages: [],
    renderedPrompt: null,
    promptTokens: [],
    numTokens: 0,
    status: 'idle',
    renderElapsedMs: 0,
    tokenizeElapsedMs: 0,
    error: null,
  });

  const fetchTemplate = useCallback(async (modelId: string, source: SourceType) => {
    setState((s) => ({ ...s, templateStatus: 'loading', error: null }));
    try {
      const [tmpl, special] = await Promise.all([
        api.getChatTemplate(modelId, source),
        api.getSpecialTokens(modelId, source).catch(() => null),
      ]);
      setState((s) => ({
        ...s,
        template: tmpl,
        specialTokens: special,
        templateStatus: 'ready',
        error: null,
      }));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setState((s) => ({ ...s, templateStatus: 'error', error: msg }));
    }
  }, []);

  const addMessage = useCallback((role: ChatMessage['role'], content: string = '') => {
    setState((s) => ({ ...s, messages: [...s.messages, { role, content }] }));
  }, []);

  const updateMessage = useCallback((index: number, content: string) => {
    setState((s) => {
      const msgs = [...s.messages];
      msgs[index] = { ...msgs[index], content };
      return { ...s, messages: msgs };
    });
  }, []);

  const removeMessage = useCallback((index: number) => {
    setState((s) => ({ ...s, messages: s.messages.filter((_, i) => i !== index) }));
  }, []);

  const renderAndTokenize = useCallback(async (modelId: string, source: SourceType, extraVars?: Record<string, unknown>) => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const result = await api.promptTokenize(modelId, source, state.messages, true, undefined, extraVars);
      if (result.success) {
        setState((s) => ({
          ...s,
          renderedPrompt: result.rendered_prompt,
          promptTokens: result.tokens,
          numTokens: result.num_tokens,
          renderElapsedMs: result.render_elapsed_ms,
          tokenizeElapsedMs: result.tokenize_elapsed_ms,
          status: 'ready',
          error: null,
        }));
      } else {
        setState((s) => ({
          ...s,
          status: 'error',
          renderedPrompt: null,
          promptTokens: [],
          numTokens: 0,
          error: result.error || 'Render failed',
        }));
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setState((s) => ({ ...s, status: 'error', error: msg }));
    }
  }, [state.messages]);

  const reset = useCallback(() => {
    setState((s) => ({
      ...s,
      messages: [],
      renderedPrompt: null,
      promptTokens: [],
      numTokens: 0,
      status: 'idle',
      renderElapsedMs: 0,
      tokenizeElapsedMs: 0,
      error: null,
    }));
  }, []);

  return { ...state, fetchTemplate, addMessage, updateMessage, removeMessage, renderAndTokenize, reset };
}
