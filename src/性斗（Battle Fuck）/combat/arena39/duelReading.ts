import type { Character } from '../types';
import type { Glyph } from './skillEmblem';
import type { Side } from './stage-types';

export const measures = [
  { key: 'sexPower', name: '性斗力', glyph: 'strike' },
  { key: 'baseEndurance', name: '忍耐力', glyph: 'guard' },
  { key: 'charm', name: '魅力', glyph: 'charm' },
  { key: 'luck', name: '幸运', glyph: 'luck' },
  { key: 'evasion', name: '闪避率', glyph: 'veil', percent: true },
  { key: 'crit', name: '暴击率', glyph: 'spark', percent: true },
] as const satisfies ReadonlyArray<{ key: keyof Character['stats']; name: string; glyph: Glyph; percent?: boolean }>;
export type Measure = (typeof measures)[number]['key'];
export type Reading = Pick<Character['stats'], Measure>;

const round = (v: number) => Math.round(v * 100) / 100;
export function compareMeasures(player: Reading, enemy: Reading) {
  return measures.map(metric => {
    const a = round(player[metric.key]),
      b = round(enemy[metric.key]);
    const gap = round(a - b);
    const sum = Math.max(a, 0) + Math.max(b, 0);
    return {
      ...metric,
      player: a,
      enemy: b,
      percent: 'percent' in metric,
      leading: gap > 0 ? 'player' : gap < 0 ? 'enemy' : null,
      difference: Math.abs(gap),
      share: sum === 0 ? 50 : (Math.max(a, 0) * 100) / sum,
    };
  });
}
export function callMargin(m: ReturnType<typeof compareMeasures>[number], side: Side) {
  if (!m.leading) return m.name + '打平啦，双方都是 ' + m.player + (m.percent ? '%' : '') + '！';
  const leader = m.leading === 'player' ? '你' : '对手';
  if (m.percent) return leader + '的' + m.name + '高 ' + m.difference + ' 个百分点！';
  return m.name + '这项，' + leader + (m.leading === side ? '领先 ' : '高出 ') + m.difference + ' 点！';
}
