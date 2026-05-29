import { useEffect, useState } from 'react';
import * as api from '../api/client';
import { useLanguage } from '../i18n/context';

interface TemplateAnalysis {
  template: string; variables: string[]; conditions: string[];
  features: Feature[]; options: Record<string, OptionDef>;
  option_count: number; is_agent_style: boolean; agent_note: string | null;
}
interface Feature { id: string; name: string; description: string; variables: string[]; }
interface OptionDef { type: string; default: unknown; label: string; options?: string[]; }

interface Props {
  templateStr: string;
  onOptionsChange: (options: Record<string, unknown>) => void;
}

export function TemplateAnalyzer({ templateStr, onOptionsChange }: Props) {
  const { tr } = useLanguage();
  const [analysis, setAnalysis] = useState<TemplateAnalysis | null>(null);
  const [optionValues, setOptionValues] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!templateStr) return;
    setLoading(true);
    api.analyzeTemplate(templateStr)
      .then((a: unknown) => {
        const data = a as TemplateAnalysis;
        setAnalysis(data);
        const defaults: Record<string, unknown> = {};
        Object.entries(data.options).forEach(([key, opt]) => {
          defaults[key] = opt.default;
        });
        setOptionValues(defaults);
        onOptionsChange(defaults);
      })
      .catch(() => setAnalysis(null))
      .finally(() => setLoading(false));
  }, [templateStr]);

  if (loading) return <p className="hint">{tr('templateAnalyzer.loading')}</p>;
  if (!analysis || analysis.option_count === 0) {
    return <p className="hint">{tr('templateAnalyzer.noOptions')}</p>;
  }

  return (
    <div className="template-analyzer">
      <h3 className="token-viz__subtitle">{tr('templateAnalyzer.title')}</h3>
      <div className="template-analyzer__features">
        {analysis.features.map((f) => (
          <div key={f.id} className="feature-item" title={f.description}>
            <span className={`feature-item__dot feature-item__dot--${f.id}`} />
            <span>{f.name}</span>
          </div>
        ))}
      </div>
      {analysis.conditions.length > 0 && (
        <details className="template-analyzer__details">
          <summary className="template-analyzer__summary">
            {analysis.conditions.length}{tr('templateAnalyzer.conditionsDetected')}
          </summary>
          <div className="template-analyzer__conditions">
            {analysis.conditions.map((c, i) => (
              <code key={i} className="template-analyzer__cond">{c}</code>
            ))}
          </div>
        </details>
      )}
      <div className="template-analyzer__options">
        {Object.entries(analysis.options).map(([key, opt]) => (
          <div key={key} className="template-option">
            <label className="template-option__label">{opt.label}</label>
            {opt.type === 'bool' ? (
              <label className="toggle">
                <input type="checkbox" checked={!!optionValues[key]}
                  onChange={(e) => {
                    const next = { ...optionValues, [key]: e.target.checked };
                    setOptionValues(next);
                    onOptionsChange(next);
                  }}
                />
                <span className="toggle__slider" />
                <span className="toggle__text">{optionValues[key] ? tr('boolean.on') : tr('boolean.off')}</span>
              </label>
            ) : opt.type === 'select' && opt.options ? (
              <select className="select select--small"
                value={String(optionValues[key] || opt.default)}
                onChange={(e) => {
                  const next = { ...optionValues, [key]: e.target.value };
                  setOptionValues(next);
                  onOptionsChange(next);
                }}
              >
                {opt.options.map((o) => (<option key={o} value={o}>{o}</option>))}
              </select>
            ) : null}
          </div>
        ))}
      </div>
      {analysis.agent_note && (
        <p className="hint" style={{ marginTop: 8 }}>{analysis.agent_note}</p>
      )}
    </div>
  );
}
