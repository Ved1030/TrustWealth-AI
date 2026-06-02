function hashCode(s: string): number {
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    const char = s.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed + 1) * 10000;
  return x - Math.floor(x);
}

export function symbolSeed(symbol: string): number {
  return hashCode(symbol.toUpperCase());
}

export function symbolRandom(symbol: string, offset: number = 0): number {
  return seededRandom(symbolSeed(symbol) + offset);
}

export function symbolRange(
  symbol: string,
  offset: number,
  min: number,
  max: number
): number {
  return min + symbolRandom(symbol, offset) * (max - min);
}

export function generateTimeline(
  symbol: string,
  baseOffset: number,
  points: number,
  min: number,
  max: number,
  volatility: number = 0.3
): { value: number; label: string }[] {
  const result: { value: number; label: string }[] = [];
  let current = min + symbolRandom(symbol, baseOffset) * (max - min);
  const now = new Date();
  for (let i = points - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const label = `${d.getDate()}/${d.getMonth() + 1}`;
    current += (symbolRandom(symbol, baseOffset + i) - 0.5) * volatility * (max - min) * 0.1;
    current = Math.max(min, Math.min(max, current));
    result.push({ value: Math.round(current * 10) / 10, label });
  }
  return result;
}
