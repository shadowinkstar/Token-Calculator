const GOLDEN_ANGLE = 137.508;

export function getTokenHue(index: number): number {
  return (index * GOLDEN_ANGLE) % 360;
}

export function getTokenColor(index: number, isSpecial: boolean, category?: string | null): {
  bg: string;
  text: string;
  border: string;
} {
  if (category === 'image') return { bg: '#e8f5e9', text: '#1b5e20', border: '2px solid #a5d6a7' };
  if (category === 'audio') return { bg: '#fce4ec', text: '#880e4f', border: '2px solid #f48fb1' };
  if (category === 'video') return { bg: '#e3f2fd', text: '#0d47a1', border: '2px solid #90caf9' };
  if (category === 'thinking') return { bg: '#f3e5f5', text: '#4a148c', border: '2px solid #ce93d8' };
  if (category === 'tool') return { bg: '#fff3e0', text: '#e65100', border: '2px solid #ffb74d' };

  if (isSpecial) {
    return { bg: '#ededed', text: '#555', border: '1px dashed #ccc' };
  }

  const hue = getTokenHue(index);
  const saturation = 28 + (index % 4) * 4;
  const lightness = 86 + (index % 5);
  return {
    bg: `hsl(${hue}, ${saturation}%, ${lightness}%)`,
    text: '#333',
    border: '1px solid rgba(0,0,0,0.06)',
  };
}

export function displayTokenText(text: string): string {
  if (text === '') return '␀';
  if (text === ' ') return '␣';
  if (text === '\n') return '⏎';
  if (text === '\t') return '⇥';
  if (text === '\r') return '↵';
  return text;
}
