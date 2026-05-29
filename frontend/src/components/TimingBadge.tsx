interface Props {
  elapsedMs: number;
  label?: string;
}

export function TimingBadge({ elapsedMs, label }: Props) {
  const display = elapsedMs < 1000
    ? `${elapsedMs.toFixed(elapsedMs < 10 ? 2 : 1)}ms`
    : `${(elapsedMs / 1000).toFixed(2)}s`;

  let cls = 'timing-badge';
  if (elapsedMs < 10) cls += ' timing-badge--instant';
  else if (elapsedMs < 100) cls += ' timing-badge--fast';
  else if (elapsedMs < 1000) cls += ' timing-badge--medium';
  else cls += ' timing-badge--slow';

  return (
    <span className={cls} title={`${elapsedMs.toFixed(2)}ms`}>
      {label && <span className="timing-badge__label">{label}</span>}
      <span className="timing-badge__time">{display}</span>
    </span>
  );
}
