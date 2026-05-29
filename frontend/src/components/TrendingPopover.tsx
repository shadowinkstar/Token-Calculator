import { useState } from 'react';
import type { TrendingModel } from '../types';
import * as api from '../api/client';
import { useLanguage } from '../i18n/context';

interface Props {
  onSelect: (modelId: string) => void;
}

export function TrendingPopover({ onSelect }: Props) {
  const { tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [models, setModels] = useState<TrendingModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchTrending = async () => {
    if (models.length > 0) { setOpen(!open); return; }
    setLoading(true);
    setError('');
    try {
      const r = await api.getTrendingModels('huggingface', 20);
      setModels(r.models);
      setOpen(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : tr('trendingPopover.error'));
    }
    setLoading(false);
  };

  return (
    <div className="trending-popover">
      <button className="btn btn--small" onClick={fetchTrending} disabled={loading}>
        {loading ? tr('trendingPopover.loading') : tr('trendingPopover.button')}
      </button>
      {open && (
        <>
          <div className="trending-popover__overlay" onClick={() => setOpen(false)} />
          <div className="trending-popover__panel">
            <div className="trending-popover__header">
              <span>{tr('trendingPopover.titleHF')}</span>
              <span className="hint" style={{fontSize:'0.72rem'}}>↓ {tr('trendingPopover.downloadHint')}</span>
              <button className="btn btn--ghost btn--small" onClick={() => setOpen(false)}>✕</button>
            </div>
            {error && <p className="status-bar status-bar--error">{error}</p>}
            <div className="trending-popover__list">
              {models.map((m, i) => (
                <button key={m.model_id} className="trending-popover__item"
                  onClick={() => { onSelect(m.model_id); setOpen(false); }}>
                  <span className="trending-popover__rank">{i + 1}</span>
                  <span className="trending-popover__name">{m.model_id}</span>
                  <span className="trending-popover__stats">
                    {m.downloads > 0 && <span>↓{m.downloads.toLocaleString()}</span>}
                    {m.likes > 0 && <span>♥ {m.likes.toLocaleString()}</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
