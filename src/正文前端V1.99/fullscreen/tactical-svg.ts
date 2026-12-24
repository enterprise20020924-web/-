export type TacticalArmorKind = 'hero' | 'instrument' | 'item' | 'skill' | 'banner' | 'card';

export function buildArmorOutline(w: number, h: number, kind: TacticalArmorKind, inset = 0): string {
  const sw = Math.max(40, Math.round(w || 0));
  const sh = Math.max(24, Math.round(h || 0));
  const l = 1.5 + inset;
  const t = l;
  const r = sw - l;
  const v = sh - l;
  if (kind === 'hero') {
    return `M${l + 15} ${t}H${r - 10}L${r} ${t + 9}L${r - 11} ${v - 11}L${r - 23} ${v}H${l + 8}L${l} ${v - 9}Z`;
  }
  return `M${l + 9} ${t + 5}H${l + 32}L${l + 38} ${t}H${r}L${r - 6} ${v - 9}H${r - 12}L${r - 19} ${v}H${l}Z`;
}

export function buildArmorSheenPath(w: number, h: number, kind: TacticalArmorKind): string {
  const sw = Math.max(40, Math.round(w || 0));
  const sh = Math.max(24, Math.round(h || 0));
  const cap = kind === 'hero' || kind === 'instrument' || kind === 'item';
  const y = kind === 'hero' ? sh : cap ? Math.min(39, Math.max(4, sh - 4)) : Math.max(4, sh - 4);
  const dx = Math.round(y * 0.47);
  return `M${sw - 64} 2h25l-${dx} ${y}h-25Zm37 0h12l-${dx} ${y}h-12Z`;
}

export function buildArmorTrimPaths(w: number, h: number, kind: TacticalArmorKind) {
  const sw = Math.max(40, Math.round(w || 0));
  const sh = Math.max(24, Math.round(h || 0));
  const cap = kind === 'hero' || kind === 'instrument' || kind === 'item';
  return {
    cap,
    facet: `M${(sw * 0.73).toFixed(1)} 1H${sw}V${sh}H${(sw * 0.6).toFixed(1)}Z`,
    leftBar: `M11 6h5L6 ${sh - 3}H2Z`,
    leftEcho: `M17 7h3L9 ${sh - 4}H6Z`,
    topLip: `M12 2H${sw - 4}l-2 2H10Z`,
    topScarlet: 'M12 2h32l-3 2H10Z',
    bottomRail: `M17 ${sh - 5}h${cap ? 35 : 14}m5 0h8`,
    cornerTri: `M${sw - 28} ${sh - 10}h7l-7 6Z`,
  };
}

export const TACTICAL_TAB_SHAPE = 'M9 1.5H118.5L110.5 32.5H1.5Z';
export const TACTICAL_SIMPLE_PLATE_SHAPE = 'M8 1.5h90.5l-7 21H1.5Z';
export const TACTICAL_AVATAR_OCTAGON = 'M11 1.5h40l9.5 9.5v40L51 60.5H11L1.5 51V11Z';
export const TACTICAL_AVATAR_CORNERS = 'M4 18v-6l8-8h6m26 0h6l8 8v6m0 26v6l-8 8h-6m-26 0h-6l-8-8v-6';
export const TACTICAL_BANNER_PANE = 'M119 3h83v44l-6 7h-5l-6 7h-83Z';
export const TACTICAL_BANNER_OUTER = buildArmorOutline(205, 64, 'banner', 0);

export const TACTICAL_ASTROLABE_MARKS = Array.from({ length: 48 }, (_, i) => ({
  angle: i * 7.5,
  major: i % 4 === 0,
}));

export function buildGaugeTrackMetrics(value: number, max: number, core = false) {
  const safeMax = Math.max(1, max);
  const ratio = Math.min(1, Math.max(0, value / safeMax));
  const end = 5 + 190 * ratio;
  const capW = Math.min(3, Math.max(0, end - 5));
  const tickCount = core ? 5 : 4;
  const ticks = Array.from({ length: tickCount }, (_, i) => `M${(5 + ((i + 1) * 190) / (tickCount + 1)).toFixed(2)} 2l-4 10`);
  return {
    ratio,
    end,
    fillPath: ratio > 0 ? `M5 1.5H${end.toFixed(2)}l-4 11H1Z` : '',
    capPath: ratio > 0 ? `M${Math.max(5, end - 3).toFixed(2)} 1.5H${end.toFixed(2)}l-4 11h-${capW.toFixed(2)}Z` : '',
    glintPath: ratio > 0 ? `M${(end - 0.8).toFixed(2)} 1.8h.8l-3.8 10.4h-.8Z` : '',
    clipPath: ratio > 0 ? `M5 2H${end.toFixed(2)}l-3.6 10H1.4Z` : '',
    ticks,
  };
}
