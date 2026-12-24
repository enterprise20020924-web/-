/**
 * Zero-CDN semver comparator replacing runtime jsDelivr ESM imports of `compare-versions`.
 */
export type SemverOperator = '>' | '>=' | '<' | '<=' | '=' | '==';

function parseSemverParts(raw: string): number[] {
  const cleaned = String(raw || '')
    .trim()
    .replace(/^v/i, '')
    .split(/[-+]/)[0];
  if (!cleaned) return [0, 0, 0];
  return cleaned.split('.').map(part => {
    const num = Number.parseInt(part, 10);
    return Number.isFinite(num) ? num : 0;
  });
}

export function compareSemver(left: string, right: string, operator: SemverOperator): boolean {
  const a = parseSemverParts(left);
  const b = parseSemverParts(right);
  const len = Math.max(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < len; i++) {
    const av = a[i] ?? 0;
    const bv = b[i] ?? 0;
    if (av !== bv) {
      diff = av > bv ? 1 : -1;
      break;
    }
  }
  switch (operator) {
    case '>':
      return diff > 0;
    case '>=':
      return diff >= 0;
    case '<':
      return diff < 0;
    case '<=':
      return diff <= 0;
    case '=':
    case '==':
      return diff === 0;
    default:
      return false;
  }
}
