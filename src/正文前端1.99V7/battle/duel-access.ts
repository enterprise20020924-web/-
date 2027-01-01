import { normalizeCharacterDataName, resolveCharacterDataName } from '../character-name-runtime';
import { sparringPartner, specialOpponents } from '../training/roster';

function opponentKey(name: string) {
  const bare = name.replace(/【[^】]*】|[（(][^）)]*[）)]/g, '').trim() || name;
  return resolveCharacterDataName(bare) ?? normalizeCharacterDataName(bare);
}

const specialKeys = new Set([
  ...Object.values(specialOpponents),
  // 战斗阶段、立绘名和战斗专用别名中未归到本体的键。
  '沐芯兰_2', '沐芯兰_3', '克莉丝汀_2', '꧁༺克莉丝汀༻꧂', '伊甸芙宁_1',
  '天音', '响木天音_苍蓝星形态', '响木天音校服', '艾琳',
  'muxinlan', 'christine', 'eden', 'funin', 'elizabeth', 'heisaki', 'agnes',
].map(opponentKey));

export function getDuelLock(name: string) {
  const key = opponentKey(name);
  if (key === sparringPartner || key === '欧金金') return '特训限定';
  if (specialKeys.has(key)) return '特殊战限定';
  return undefined;
}

/** 手动点名优先于楼层配置。仅用别名判断资格，开战仍使用原始对手名。 */
export function resolveOrdinaryDuel(
  stat: Mvu.MvuData['stat_data'] | undefined,
  selectedEnemyName?: string,
  optionText = '',
) {
  const configured = selectedEnemyName ?? stat?.性斗系统?.对手名称;
  const present = stat?.关系系统?.在场人物;
  let enemyName = String(configured ?? '').trim();
  if (configured == null && optionText && Array.isArray(present)) {
    for (const item of present) {
      const name = String(item ?? '').trim();
      if (name.length > enemyName.length && optionText.includes(name)) enemyName = name;
    }
  }
  if (enemyName) return { enemyName, duelLock: getDuelLock(enemyName) };

  // 空配置不创建对局；选项上明确写出的对手仍需展示限制。
  const label = optionText.trim()
    .replace(/^发起性斗\s*[：:]\s*/, '')
    .replace(/[！!。]$/, '')
    .replace(/^[向对与和跟](.+?)(?:(?:发起|进行|开始|进入)?(?:性斗|挑战))?$/, '$1');
  return { enemyName, duelLock: getDuelLock(label) };
}
