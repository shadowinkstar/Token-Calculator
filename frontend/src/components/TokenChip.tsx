import type { TokenData } from '../types';
import { getTokenColor, displayTokenText } from '../utils/colors';
import { useLanguage } from '../i18n/context';

interface Props {
  token: TokenData;
  index: number;
  isSelected: boolean;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
}

export function TokenChip({ token, index, isSelected, onSelect, onHover }: Props) {
  const { tr } = useLanguage();
  const colors = getTokenColor(index, token.is_special, token.category);
  const display = displayTokenText(token.text);
  const hasBpeSpace = token.text.startsWith('Ġ') || token.text.startsWith('▁');

  const categoryLabel = token.category
    ? `${tr('tokenChip.category')}${token.category}`
    : token.is_special
      ? tr('tokenChip.special')
      : '';

  return (
    <span
      className={`token-chip ${isSelected ? 'token-chip--selected' : ''} ${token.is_special ? 'token-chip--special' : ''}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
        border: colors.border,
      }}
      title={`ID: ${token.id} | "${token.text}" | Offset: [${token.offset[0]}, ${token.offset[1]})${categoryLabel}${hasBpeSpace ? tr('tokenChip.bpeSpace') : ''}`}
      onClick={() => onSelect(index)}
      onMouseEnter={() => onHover(index)}
      onMouseLeave={() => onHover(null)}
    >
      <span className="token-chip__text">{display}</span>
      <span className="token-chip__id">{token.id}</span>
    </span>
  );
}
