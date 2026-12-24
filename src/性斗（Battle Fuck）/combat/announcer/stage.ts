export type ArenaTheme = 'daylight' | 'dusk' | 'night';
const path = `${encodeURIComponent('全身立绘')}/${encodeURIComponent('极其猫Q版.png')}`;
export const JIKIMAO_CHIBI_URLS = [
  'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/' + path,
  'https://cdn.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/' + path,
  'https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/' + path,
] as const;

export function inferThemeFromTime(timeLabel?: string, midnightMode?: boolean): ArenaTheme {
  if (midnightMode) return 'night';
  const text = (timeLabel || '').trim();
  if (!text) return 'daylight';
  if (/深夜|午夜|夜晚|夜|凌晨|晚间|2[0-3]:|0[0-4]:/.test(text)) return 'night';
  if (/黄昏|傍晚|夕阳|日落|放学|1[6-9]:/.test(text)) return 'dusk';
  return 'daylight';
}
