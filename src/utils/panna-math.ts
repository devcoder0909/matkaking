import type { Market } from '../data/markets';

export type PannaKind = 'single' | 'double' | 'triple';

export interface PannaGroup {
  ank: number;
  cutAnk: number;
  single: string[];
  double: string[];
  triple: string[];
}

export interface PannaStats {
  total: number;
  singleCount: number;
  doubleCount: number;
  tripleCount: number;
}

const MATKA_DIGIT_ORDER = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] as const;

let cachedGroups: PannaGroup[] | null = null;

/**
 * Generates the exact mathematical 220 Satta Matka Panna / Patti table:
 * - 120 Single Pannas (all 3 digits distinct in non-decreasing ring order 1..9, 0)
 * - 90 Double Pannas (exact pair + distinct digit)
 * - 10 Triple Pannas (all 3 digits identical)
 * Grouped by sum modulo 10 (Ank 0-9).
 */
export function getAllPannaGroups(): PannaGroup[] {
  if (cachedGroups) return cachedGroups;

  const groups: PannaGroup[] = Array.from({ length: 10 }, (_, ank) => ({
    ank,
    cutAnk: (ank + 5) % 10,
    single: [],
    double: [],
    triple: [],
  }));

  for (let i = 0; i < MATKA_DIGIT_ORDER.length; i++) {
    for (let j = i; j < MATKA_DIGIT_ORDER.length; j++) {
      for (let k = j; k < MATKA_DIGIT_ORDER.length; k++) {
        const d1 = MATKA_DIGIT_ORDER[i];
        const d2 = MATKA_DIGIT_ORDER[j];
        const d3 = MATKA_DIGIT_ORDER[k];
        const panna = `${d1}${d2}${d3}`;
        const ank = (Number(d1) + Number(d2) + Number(d3)) % 10;

        if (d1 === d2 && d2 === d3) {
          groups[ank].triple.push(panna);
        } else if (d1 === d2 || d2 === d3) {
          groups[ank].double.push(panna);
        } else {
          groups[ank].single.push(panna);
        }
      }
    }
  }

  // Present Ank 1..9 then 0 in traditional order
  cachedGroups = [
    ...groups.slice(1),
    groups[0],
  ];
  return cachedGroups;
}

export function getPannaStats(): PannaStats {
  const groups = getAllPannaGroups();
  const singleCount = groups.reduce((acc, g) => acc + g.single.length, 0);
  const doubleCount = groups.reduce((acc, g) => acc + g.double.length, 0);
  const tripleCount = groups.reduce((acc, g) => acc + g.triple.length, 0);
  return {
    total: singleCount + doubleCount + tripleCount,
    singleCount,
    doubleCount,
    tripleCount,
  };
}

export interface NotationExample {
  openPanna: string;
  openDigits: string;
  openRawSum: number;
  openAnk: number;
  closePanna: string;
  closeDigits: string;
  closeRawSum: number;
  closeAnk: number;
  jodi: string;
  fullFormat: string;
  partialFormat: string;
}

/**
 * Deterministic educational notation example derived from the mathematical
 * Panna table and market index. Explicitly for format explanation (never presented as a live draw).
 */
export function getSampleNotationExample(market: Market): NotationExample {
  const groups = getAllPannaGroups();
  const openGroup = groups[(market.sourceOrder * 3) % groups.length];
  const closeGroup = groups[(market.sourceOrder * 7 + 2) % groups.length];

  const openPanna = openGroup.single[(market.sourceOrder * 5) % openGroup.single.length];
  const closePanna =
    market.durationMinutes % 2 === 0
      ? closeGroup.single[(market.sourceOrder * 11) % closeGroup.single.length]
      : closeGroup.double[(market.sourceOrder * 3) % closeGroup.double.length];

  const sumDigits = (p: string) =>
    p.split('').reduce((s, ch) => s + Number(ch), 0);

  const openDigits = openPanna.split('').join(' + ');
  const closeDigits = closePanna.split('').join(' + ');
  const openRawSum = sumDigits(openPanna);
  const closeRawSum = sumDigits(closePanna);
  const openAnk = openRawSum % 10;
  const closeAnk = closeRawSum % 10;
  const jodi = `${openAnk}${closeAnk}`;

  return {
    openPanna,
    openDigits,
    openRawSum,
    openAnk,
    closePanna,
    closeDigits,
    closeRawSum,
    closeAnk,
    jodi,
    fullFormat: `${openPanna}-${jodi}-${closePanna}`,
    partialFormat: `${openPanna}-${openAnk}*-***`,
  };
}
