import { useState } from 'react';
import type { TokenData } from '../types';
import { TokenChip } from './TokenChip';
import { useLanguage } from '../i18n/context';

interface Props {
  tokens: TokenData[];
  inputText: string;
  showLegend?: boolean;
}

export function TokenVisualizer({ tokens, inputText, showLegend = true }: Props) {
  const { tr } = useLanguage();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  return (
    <div className="token-viz">
      <div className="token-viz__chips">
        {tokens.map((token, i) => (
          <TokenChip
            key={`${i}-${token.id}`}
            token={token}
            index={i}
            isSelected={selectedIndex === i}
            onSelect={setSelectedIndex}
            onHover={setHoverIndex}
          />
        ))}
      </div>

      <div className="token-viz__alignment">
        <h3 className="token-viz__subtitle">{tr('alignment.title')}</h3>
        <div className="token-viz__text">
          {[...inputText].map((char, i) => {
            const tokenIdx = tokens.findIndex(
              (t) => t.offset[0] <= i && i < t.offset[1]
            );
            const isHighlighted = hoverIndex !== null && tokenIdx === hoverIndex;
            const isSelected = selectedIndex !== null && tokenIdx === selectedIndex;
            return (
              <span
                key={i}
                className={`token-viz__char ${isHighlighted ? 'token-viz__char--hover' : ''} ${isSelected ? 'token-viz__char--selected' : ''}`}
              >
                {char === ' ' ? '·' : char === '\n' ? '⏎' : char}
              </span>
            );
          })}
        </div>
        <div className="token-viz__bar">
          {tokens.map((token, i) => {
            const width = Math.max(token.offset[1] - token.offset[0], 0);
            return (
              <span
                key={i}
                className={`token-viz__bar-seg ${hoverIndex === i ? 'token-viz__bar-seg--hover' : ''} ${selectedIndex === i ? 'token-viz__bar-seg--selected' : ''}`}
                style={{ width: `${width}ch` }}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
                onClick={() => setSelectedIndex(i)}
              />
            );
          })}
        </div>
      </div>

      {selectedIndex !== null && tokens[selectedIndex] && (
        <div className="token-viz__detail">
          <h3 className="token-viz__subtitle">{tr('tokenDetail.title')}</h3>
          <div className="token-detail__grid">
            <div><strong>{tr('tokenDetail.index')}:</strong> {selectedIndex}</div>
            <div><strong>{tr('tokenDetail.id')}:</strong> {tokens[selectedIndex].id}</div>
            <div><strong>{tr('tokenDetail.text')}:</strong> <code>{tokens[selectedIndex].text}</code></div>
            <div><strong>{tr('tokenDetail.offset')}:</strong> [{tokens[selectedIndex].offset[0]}, {tokens[selectedIndex].offset[1]})</div>
            <div><strong>{tr('tokenDetail.special')}:</strong> {tokens[selectedIndex].is_special ? tr('boolean.yes') : tr('boolean.no')}</div>
            {tokens[selectedIndex].category && (
              <div><strong>{tr('tokenDetail.category')}:</strong> {tokens[selectedIndex].category}</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
