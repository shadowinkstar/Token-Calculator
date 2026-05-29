import { TimingBadge } from './TimingBadge';
import { useLanguage } from '../i18n/context';

interface Props {
  numTokens: number;
  numChars: number;
  elapsedMs: number;
  modelId: string;
}

export function StatsBar({ numTokens, numChars, elapsedMs, modelId }: Props) {
  const { tr } = useLanguage();
  const ratio = numChars > 0 ? (numChars / numTokens).toFixed(1) : '0';
  const tokensPerChar = numChars > 0 ? (numTokens / numChars).toFixed(2) : '0';

  return (
    <div className="stats-bar">
      <div className="stats-bar__item">
        <span className="stats-bar__label">{tr('stats.tokens')}</span>
        <span className="stats-bar__value">{numTokens}</span>
      </div>
      <div className="stats-bar__item">
        <span className="stats-bar__label">{tr('stats.chars')}</span>
        <span className="stats-bar__value">{numChars}</span>
      </div>
      <div className="stats-bar__item">
        <span className="stats-bar__label">{tr('stats.charsPerToken')}</span>
        <span className="stats-bar__value">{ratio}</span>
      </div>
      <div className="stats-bar__item">
        <span className="stats-bar__label">{tr('stats.tokensPerChar')}</span>
        <span className="stats-bar__value">{tokensPerChar}</span>
      </div>
      <div className="stats-bar__item">
        <span className="stats-bar__label">{tr('stats.model')}</span>
        <span className="stats-bar__value stats-bar__value--small">{modelId}</span>
      </div>
      <TimingBadge elapsedMs={elapsedMs} label={tr('stats.timing')} />
    </div>
  );
}
