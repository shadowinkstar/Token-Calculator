import { useEffect, useState } from 'react';
import type { SourceType, Status, DownloadResponse, CachedModel } from '../types';
import * as api from '../api/client';
import { TimingBadge } from './TimingBadge';
import { TrendingPopover } from './TrendingPopover';
import { useLanguage } from '../i18n/context';

interface Props {
  modelId: string;
  source: SourceType;
  status: Status;
  modelInfo: DownloadResponse | null;
  error: string | null;
  onModelIdChange: (id: string) => void;
  onSourceChange: (source: SourceType) => void;
  onDownload: () => void;
  onSelectCached: (id: string, src: SourceType) => void;
  onSelectTrending: (modelId: string) => void;
}

export function ModelInput({
  modelId, source, status, modelInfo, error,
  onModelIdChange, onSourceChange, onDownload, onSelectCached, onSelectTrending,
}: Props) {
  const { tr } = useLanguage();
  const [cached, setCached] = useState<CachedModel[]>([]);

  useEffect(() => {
    api.getCachedModels().then((r) => setCached(r.models)).catch(() => {});
  }, [modelInfo]);

  return (
    <section className="card">
      <h2 className="card__title">
        <span className="step-num">1</span> {tr('step.chooseModel')}
      </h2>

      {cached.length > 0 && (
        <div className="model-tags">
          <span className="model-tags__label">{tr('cached.title')}:</span>
          {cached.map((m) => (
            <button
              key={`${m.source}/${m.model_id}`}
              className="model-tag model-tag--cached"
              onClick={() => onSelectCached(m.model_id, m.source as SourceType)}
              title={`${m.model_id} (${m.source})`}
            >
              {m.model_id.split('/').pop()}
              {m.has_chat_template && <span className="model-tag__dot" />}
            </button>
          ))}
        </div>
      )}

      <div className="model-input__row">
        <select
          className="select"
          value={source}
          onChange={(e) => onSourceChange(e.target.value as SourceType)}
        >
          <option value="huggingface">{tr('source.huggingface')}</option>
          <option value="modelscope">{tr('source.modelscope')}</option>
        </select>
        <input
          className="input"
          type="text"
          placeholder={tr('placeholder.modelId')}
          value={modelId}
          onChange={(e) => onModelIdChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onDownload()}
        />
        <button
          className="btn btn--primary"
          onClick={onDownload}
          disabled={status === 'loading' || !modelId.trim()}
        >
          {status === 'loading' ? tr('btn.downloading') : tr('btn.download')}
        </button>
      </div>

      <div className="model-tags" style={{ marginTop: 8, marginBottom: 0 }}>
        <TrendingPopover onSelect={onSelectTrending} />
      </div>

      {status === 'loading' && (
        <div className="status-bar status-bar--loading">
          <div className="spinner" />
          <span>{tr('status.downloading')}</span>
        </div>
      )}

      {status === 'ready' && modelInfo && (
        <div className="status-bar status-bar--success">
          <span className="model-info__badge">{tr('status.ready')}</span>
          {modelInfo.tokenizer_type && (
            <span>{tr('status.type')}: <strong>{modelInfo.tokenizer_type}</strong></span>
          )}
          {modelInfo.vocab_size && (
            <span>{tr('status.vocab')}: <strong>{modelInfo.vocab_size.toLocaleString()}</strong></span>
          )}
          <span>{tr('status.files')}: <strong>{modelInfo.files.length}</strong></span>
          {modelInfo.has_chat_template && (
            <span className="model-info__badge model-info__badge--template">{tr('status.chatTemplate')}</span>
          )}
          <TimingBadge elapsedMs={modelInfo.elapsed_ms} />
        </div>
      )}

      {status === 'error' && error && (
        <div className="status-bar status-bar--error"><span>{error}</span></div>
      )}

      <p className="hint">{tr('hint.download')}</p>
    </section>
  );
}
