import type { SpecialTokensResponse } from '../types';
import { useLanguage } from '../i18n/context';

interface Props {
  data: SpecialTokensResponse | null;
}

export function SpecialTokensPanel({ data }: Props) {
  const { tr } = useLanguage();

  if (!data) {
    return (
      <section className="card">
        <h2 className="card__title">{tr('step.specialTokens')}</h2>
        <p className="hint">{tr('specialTokens.emptyState')}</p>
      </section>
    );
  }

  const hasMultimodal = Object.values(data.multimodal).some((arr) => arr.length > 0);
  const hasThinking = data.thinking.length > 0;
  const hasTools = data.tool_calling.length > 0;
  const idPrefix = tr('specialTokens.idPrefix');

  if (!hasMultimodal && !hasThinking && !hasTools && data.other_special.length === 0) {
    return (
      <section className="card">
        <h2 className="card__title">{tr('step.specialTokens')}</h2>
        <p className="hint">{tr('hint.noSpecial')}</p>
      </section>
    );
  }

  return (
    <section className="card">
      <h2 className="card__title">{tr('step.specialTokens')}</h2>
      {hasMultimodal && (
        <div className="special-tokens__group">
          <h3 className="special-tokens__label">{tr('multimodal.title')}</h3>
          <p className="hint">{tr('hint.multimodal')}</p>
          {(Object.keys(data.multimodal) as Array<keyof typeof data.multimodal>).map((modality) => {
            const tokens = data.multimodal[modality];
            if (tokens.length === 0) return null;
            return (
              <div key={modality} className="special-tokens__category">
                {tokens.map((t) => (
                  <span key={t.id} className={`token-tag token-tag--${modality}`}>
                    {t.text} <small>{idPrefix}{t.id}</small>
                  </span>
                ))}
              </div>
            );
          })}
        </div>
      )}
      {hasThinking && (
        <div className="special-tokens__group">
          <h3 className="special-tokens__label">{tr('thinking.title')}</h3>
          <div className="special-tokens__category">
            {data.thinking.map((t) => (
              <span key={t.id} className="token-tag token-tag--thinking">
                {t.text} <small>{idPrefix}{t.id}</small>
              </span>
            ))}
          </div>
        </div>
      )}
      {hasTools && (
        <div className="special-tokens__group">
          <h3 className="special-tokens__label">{tr('tools.title')}</h3>
          <div className="special-tokens__category">
            {data.tool_calling.map((t) => (
              <span key={t.id} className="token-tag token-tag--tool">
                {t.text} <small>{idPrefix}{t.id}</small>
              </span>
            ))}
          </div>
        </div>
      )}
      {data.other_special.length > 0 && (
        <div className="special-tokens__group">
          <h3 className="special-tokens__label">{tr('other.title')}</h3>
          <div className="special-tokens__category">
            {data.other_special.slice(0, 20).map((t) => (
              <span key={t.id} className="token-tag token-tag--other">
                {t.text} <small>{idPrefix}{t.id}</small>
              </span>
            ))}
            {data.other_special.length > 20 && (
              <span className="hint">+{data.other_special.length - 20}{tr('specialTokens.more')}</span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
