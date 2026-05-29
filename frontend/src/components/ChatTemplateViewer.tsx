import { useState } from 'react';
import type { ChatTemplateResponse } from '../types';
import { highlightJinja2 } from '../utils/highlight';
import { useLanguage } from '../i18n/context';

interface Props {
  template: ChatTemplateResponse | null;
}

export function ChatTemplateViewer({ template }: Props) {
  const { tr } = useLanguage();
  const [copied, setCopied] = useState(false);

  if (!template || !template.has_template || !template.template) {
    return (
      <section className="card">
        <h2 className="card__title">{tr('step.chatTemplate')}</h2>
        <p className="hint">{tr('hint.noTemplate')}</p>
      </section>
    );
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(template.template!);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const highlighted = highlightJinja2(template.template!);

  return (
    <section className="card">
      <div className="card__header-row">
        <h2 className="card__title">{tr('step.chatTemplate')}</h2>
        <div className="card__badges">
          {template.has_tools_support && <span className="badge badge--orange">{tr('template.tools')}</span>}
          {template.has_multimodal_support && <span className="badge badge--green">{tr('template.multimodal')}</span>}
          {template.has_thinking_support && <span className="badge badge--purple">{tr('template.thinking')}</span>}
          <button className="btn btn--small" onClick={handleCopy}>
            {copied ? tr('btn.copied') : tr('btn.copy')}
          </button>
        </div>
      </div>
      <p className="hint">{tr('hint.chatTemplate')}</p>
      <pre className="template-viewer">
        <code dangerouslySetInnerHTML={{ __html: highlighted }} />
      </pre>
    </section>
  );
}
