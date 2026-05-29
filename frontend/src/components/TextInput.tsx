import type { Status } from '../types';
import { useLanguage } from '../i18n/context';

interface Props {
  text: string;
  status: Status;
  error: string | null;
  disabled: boolean;
  onTextChange: (text: string) => void;
  onTokenize: () => void;
  onClear: () => void;
}

export function TextInput({ text, status, error, disabled, onTextChange, onTokenize, onClear }: Props) {
  const { tr } = useLanguage();

  return (
    <section className="card">
      <h2 className="card__title">
        <span className="step-num">2</span> {tr('step.enterText')}
      </h2>
      <textarea
        className="textarea"
        rows={5}
        placeholder={tr('placeholder.text')}
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        disabled={disabled || status === 'loading'}
      />
      {error && (
        <div className="status-bar status-bar--error"><span>{error}</span></div>
      )}
      <div className="text-input__actions">
        <span className="char-count">{text.length}{tr('textInput.chars')}</span>
        <div className="text-input__buttons">
          <button className="btn btn--ghost" onClick={onClear} disabled={!text}>{tr('btn.clear')}</button>
          <button
            className="btn btn--primary"
            onClick={onTokenize}
            disabled={disabled || !text.trim() || status === 'loading'}
          >
            {status === 'loading' ? tr('btn.tokenizing') : tr('btn.tokenize')}
          </button>
        </div>
      </div>
    </section>
  );
}
