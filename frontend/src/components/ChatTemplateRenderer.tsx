import { useState } from 'react';
import type { SourceType, Status, ChatMessage, TokenData } from '../types';
import { TimingBadge } from './TimingBadge';
import { TokenVisualizer } from './TokenVisualizer';
import { useLanguage } from '../i18n/context';

interface Props {
  messages: ChatMessage[];
  modelId: string;
  source: SourceType;
  hasTemplate: boolean;
  status: Status;
  error: string | null;
  renderedPrompt: string | null;
  promptTokens: TokenData[];
  numTokens: number;
  renderElapsedMs: number;
  tokenizeElapsedMs: number;
  templateOptions: Record<string, unknown>;
  onAddMessage: (role: ChatMessage['role'], content: string) => void;
  onUpdateMessage: (index: number, content: string) => void;
  onRemoveMessage: (index: number) => void;
  onRenderTokenize: (extraVars?: Record<string, unknown>) => void;
}

export function ChatTemplateRenderer({
  messages, modelId, hasTemplate, status, error, renderedPrompt,
  promptTokens, numTokens, renderElapsedMs, tokenizeElapsedMs,
  templateOptions, onAddMessage, onUpdateMessage, onRemoveMessage, onRenderTokenize,
}: Props) {
  const { tr } = useLanguage();
  const [showPatterns, setShowPatterns] = useState(false);
  const [insertedPattern, setInsertedPattern] = useState<string | null>(null);

  const PATTERNS = {
    claude_code: {
      label: tr('pattern.claudeCode'),
      description: tr('pattern.claudeCodeDesc'),
      messages: [
        { role: 'system' as const, content: tr('pattern.msg.system.claude') },
        { role: 'user' as const, content: tr('pattern.msg.user.claude') },
        { role: 'user' as const, content: tr('pattern.msg.user2.claude') },
      ],
    },
    openclaw: {
      label: tr('pattern.openclaw'),
      description: tr('pattern.openclawDesc'),
      messages: [
        { role: 'system' as const, content: tr('pattern.msg.system.openclaw') },
        { role: 'user' as const, content: tr('pattern.msg.user.openclaw') },
      ],
    },
    generic_agent: {
      label: tr('pattern.genericAgent'),
      description: tr('pattern.genericAgentDesc'),
      messages: [
        { role: 'system' as const, content: tr('pattern.msg.system.generic') },
        { role: 'user' as const, content: tr('pattern.msg.user.generic') },
        { role: 'user' as const, content: tr('pattern.msg.user2.generic') },
      ],
    },
  };

  if (!hasTemplate) {
    return (
      <section className="card">
        <h2 className="card__title">{tr('step.promptRender')}</h2>
        <p className="hint">{tr('hint.noTemplate')}</p>
      </section>
    );
  }

  const handleInsertPattern = (key: string) => {
    const pattern = PATTERNS[key as keyof typeof PATTERNS];
    if (!pattern) return;
    pattern.messages.forEach((m) => onAddMessage(m.role, m.content));
    setInsertedPattern(key);
  };

  return (
    <section className="card">
      <div className="card__header-row">
        <h2 className="card__title">{tr('step.promptRender')}</h2>
        <div className="card__badges">
          {Object.keys(templateOptions).length > 0 && (
            <span className="badge badge--purple">
              {Object.keys(templateOptions).length}{tr('renderer.optionsActive')}
            </span>
          )}
          <button className="btn btn--small" onClick={() => setShowPatterns(!showPatterns)}>
            {showPatterns ? tr('renderer.hidePatterns') : tr('renderer.showPatterns')}
          </button>
        </div>
      </div>

      {showPatterns && (
        <div className="renderer__patterns">
          <p className="hint" style={{ marginBottom: 8 }}>{tr('renderer.patternsHint')}</p>
          <div className="renderer__pattern-btns">
            {Object.entries(PATTERNS).map(([key, p]) => (
              <button
                key={key}
                className={`btn btn--small ${insertedPattern === key ? 'btn--primary' : ''}`}
                onClick={() => handleInsertPattern(key)}
                title={p.description}
              >
                {p.label}
              </button>
            ))}
          </div>
          {insertedPattern && (
            <p className="hint" style={{ marginTop: 6 }}>
              {PATTERNS[insertedPattern as keyof typeof PATTERNS].description}
            </p>
          )}
        </div>
      )}

      <p className="hint" style={{ marginBottom: 10 }}>{tr('hint.renderer')}</p>

      <div className="renderer__messages">
        {messages.map((msg, i) => (
          <div key={i} className="renderer__msg">
            <span className={`renderer__role renderer__role--${msg.role}`}>{msg.role}</span>
            <textarea
              className="input renderer__content" rows={2}
              value={msg.content}
              onChange={(e) => onUpdateMessage(i, e.target.value)}
              placeholder={`${msg.role}${tr('renderer.msgPlaceholder')}`}
            />
            <button className="btn btn--ghost btn--small" onClick={() => onRemoveMessage(i)}>✕</button>
          </div>
        ))}
      </div>

      <div className="renderer__add-buttons">
        <button className="btn btn--small" onClick={() => onAddMessage('system', tr('renderer.defaultSystem'))}>
          {tr('btn.addSystem')}
        </button>
        <button className="btn btn--small" onClick={() => onAddMessage('user', tr('renderer.defaultUser'))}>
          {tr('btn.addUser')}
        </button>
        <button className="btn btn--small" onClick={() => onAddMessage('assistant', tr('renderer.defaultAssistant'))}>
          {tr('btn.addAssistant')}
        </button>
      </div>

      {messages.length > 0 && (
        <button className="btn btn--primary" style={{ marginTop: 12 }}
          onClick={() => onRenderTokenize(
            Object.keys(templateOptions).length > 0 ? templateOptions : undefined
          )}
          disabled={status === 'loading'}
        >
          {status === 'loading' ? tr('btn.rendering') : tr('btn.renderTokenize')}
        </button>
      )}

      {error && (
        <div className="status-bar status-bar--error" style={{ marginTop: 12 }}>
          <span>{error}</span>
        </div>
      )}

      {renderedPrompt !== null && (
        <div style={{ marginTop: 16 }}>
          <div className="renderer__output-header">
            <h3 className="token-viz__subtitle">{tr('rendered.title')}</h3>
            <TimingBadge elapsedMs={renderElapsedMs} label={tr('renderer.timingRender')} />
            <TimingBadge elapsedMs={tokenizeElapsedMs} label={tr('renderer.timingTokenize')} />
            {numTokens > 0 && (
              <span className="stats-bar__value" style={{ fontSize: '0.9rem' }}>{numTokens}{tr('renderer.numTokens')}</span>
            )}
          </div>
          <pre className="template-viewer template-viewer--output">
            <code>{renderedPrompt}</code>
          </pre>
          {promptTokens.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <h3 className="token-viz__subtitle">{tr('rendered.tokens')}</h3>
              <TokenVisualizer tokens={promptTokens} inputText={renderedPrompt} showLegend={true} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
