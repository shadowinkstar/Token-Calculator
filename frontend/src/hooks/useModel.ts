import { useState, useCallback } from 'react';
import type { SourceType, Status, DownloadResponse } from '../types';
import * as api from '../api/client';

export interface ModelState {
  modelId: string;
  source: SourceType;
  status: Status;
  modelInfo: DownloadResponse | null;
  error: string | null;
}

export function useModel() {
  const [state, setState] = useState<ModelState>({
    modelId: '',
    source: 'huggingface',
    status: 'idle',
    modelInfo: null,
    error: null,
  });

  const setModelId = useCallback((modelId: string) => {
    setState((s) => ({ ...s, modelId, error: null }));
  }, []);

  const setSource = useCallback((source: SourceType) => {
    setState((s) => ({ ...s, source }));
  }, []);

  const download = useCallback(async (modelId?: string, source?: SourceType): Promise<boolean> => {
    const mid = modelId || state.modelId;
    const src = source || state.source;
    if (!mid.trim()) {
      setState((s) => ({ ...s, error: 'Please enter a model ID' }));
      return false;
    }
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const result = await api.downloadModel(mid.trim(), src);
      if (result.status === 'error') {
        setState((s) => ({ ...s, status: 'error', error: result.error || 'Download failed' }));
        return false;
      }
      setState((s) => ({ ...s, status: 'ready', modelInfo: result, error: null }));
      return true;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown error';
      setState((s) => ({ ...s, status: 'error', error: msg }));
      return false;
    }
  }, [state.modelId, state.source]);

  const reset = useCallback(() => {
    setState({
      modelId: '',
      source: 'huggingface',
      status: 'idle',
      modelInfo: null,
      error: null,
    });
  }, []);

  return { ...state, setModelId, setSource, download, reset };
}
