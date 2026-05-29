import { useState, useCallback } from 'react';
import type { SourceType, Status, TokenData, TokenizeResponse } from '../types';
import * as api from '../api/client';

export interface TokenizationState {
  text: string;
  status: Status;
  tokens: TokenData[];
  numTokens: number;
  numChars: number;
  elapsedMs: number;
  error: string | null;
}

export function useTokenization() {
  const [state, setState] = useState<TokenizationState>({
    text: '',
    status: 'idle',
    tokens: [],
    numTokens: 0,
    numChars: 0,
    elapsedMs: 0,
    error: null,
  });

  const setText = useCallback((text: string) => {
    setState((s) => ({ ...s, text, error: null }));
  }, []);

  const tokenize = useCallback(async (modelId: string, source: SourceType) => {
    if (!state.text.trim()) {
      setState((s) => ({ ...s, error: 'Please enter some text' }));
      return;
    }
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const result: TokenizeResponse = await api.tokenizeText(modelId, source, state.text);
      setState((s) => ({
        ...s,
        status: 'ready',
        tokens: result.tokens,
        numTokens: result.num_tokens,
        numChars: result.num_chars,
        elapsedMs: result.elapsed_ms,
        error: null,
      }));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setState((s) => ({ ...s, status: 'error', error: msg }));
    }
  }, [state.text]);

  const clearTokens = useCallback(() => {
    setState((s) => ({ ...s, tokens: [], status: 'idle', error: null }));
  }, []);

  return { ...state, setText, tokenize, clearTokens };
}
