import {
  getQAvatarAssetUrls,
  getRelationshipAvatarUrl,
  isChibiAvatarUrl,
  resolveRelationshipAvatarUrl,
  resolveTuotuoChibiUrl,
  resolveTuotuoChibiUrls,
} from '../../../../assets/relationship-avatar';
import { resolveRegisteredCanonicalCharacterName } from '../../../../engine/character-name-registry';
import { resolveIdentityPortraitProfile } from '../../../../identity/presentation';

export { isChibiAvatarUrl };

export type BackstreetAvatarMode = 'chibi' | 'normal';

export const DEFAULT_BACKSTREET_AVATAR_MODE: BackstreetAvatarMode = 'chibi';
export const BACKSTREET_CONTACT_AVATAR_STORAGE_KEY = 'fatria-backstreet-contact-avatar-modes-v1';

const NORMAL_AVATAR_FILE_NAME_OVERRIDES: Record<string, string> = {
  黑无常: '无常',
  无常_小黑: '无常',
  白无常: '无常',
  无常_小白: '无常',
  沐芯兰: '沐芯兰_1',
  克莉丝汀: '克莉丝汀_1',
  贝阿特丽切: '贝阿切丝特',
  青鸾: '青鸢',
};

const Q_AVATAR_NAMES = new Set([
  '上杉亚衣',
  '中岛诗织',
  '九条凛音',
  '云溪',
  '伊丽莎白夜羽',
  '伊尼亚德瓦卢瓦',
  '伊甸芙宁',
  '伊莎贝拉',
  '伽拉娜',
  '佐藤幸子',
  '僵尸天羽',
  '克劳迪娅威斯特',
  '克洛伊',
  '克莉丝汀_1',
  '八尺夫人',
  '凰天羽',
  '响木天音',
  '响木天音校服',
  '堕落铃音',
  '墨柒',
  '夏洛特',
  '天宫院抚子',
  '威玛西娜',
  '女主',
  '如月诗乃',
  '娜塔莎斯迈尔',
  '安娜科兹洛娃',
  '安洁莉卡',
  '安琪',
  '小鸟游雏子',
  '山田花子',
  '布伦希尔德',
  '弗洛拉梅斯梅尔',
  '早坂蕾娜',
  '明日香',
  '星野光',
  '月下香',
  '月城遥',
  '望月静',
  '李小云',
  '柳烟霞',
  '桃乃爱',
  '梅朵',
  '梅菲丝',
  '森莉花',
  '樱井结衣',
  '樱岛麻衣',
  '沐芯兰',
  '潘多拉小姐',
  '爱丽丝温特',
  '特蕾莎',
  '犬饲真子',
  '猫宫宁宁',
  '玄霜',
  '玛利亚',
  '玛德琳',
  '男主',
  '白川千夏',
  '白石响子',
  '神崎凛',
  '竹取赫映',
  '米莉',
  '索亚伊万诺娃',
  '索菲亚',
  '绫濑川',
  '维多利亚戈德温',
  '维斯伊尔',
  '缪斯',
  '美咲绫',
  '艾丽卡施耐德',
  '艾格妮丝',
  '艾琳海德',
  '阿米莉亚安斯华斯',
  '艾米丽威廉姆斯',
  '芙莲',
  '角楯花凛',
  '莉莉丝',
  '莉莉娜',
  '莉莉安',
  '莎拉斯通',
  '菲奥娜',
  '蓝原结衣',
  '薇丝佩菈',
  '薇尔',
  '蝶',
  '贝尔芬格',
  '贝阿切丝特',
  '赤城朱音',
  '赵婷婷',
  '铃木惠美',
  '铃音',
  '辣妹子阳菜',
  '阿黛尔',
  '雪',
  '雪莉克里姆希尔德',
  '零',
  '露娜拉克缇丝',
  '露美',
  '青鸢',
  '风',
  '风音',
  '鬼巫女椿',
  '鬼樱',
  '黑塔小姐',
  '黑崎晴雯',
]);

function normalizeName(name: string): string {
  return String(name || '').trim();
}

export function getAvatarResourceName(name: string): string {
  // 敌人库用下划线区分战斗阶段/形态，头像目录按角色本名存放且不带间隔号。
  return normalizeName(name).replace(/[·・]/g, '').replace(/_[^_]+$/u, '');
}

export function normalizeBackstreetAvatarMode(value: unknown): BackstreetAvatarMode {
  return value === 'normal' ? 'normal' : 'chibi';
}

export function getNormalAvatarUrl(fullName: string): string {
  const resourceName = getAvatarResourceName(fullName);
  const avatarFileName = NORMAL_AVATAR_FILE_NAME_OVERRIDES[resourceName] || resourceName;

  return `https://img.vinsimage.org/性斗学园/头像/${encodeURIComponent(avatarFileName)}.png`;
}

export function getChibiAvatarName(fullName: string): string | null {
  const name = getAvatarResourceName(fullName);
  if (!name) return null;
  const canonicalName = resolveRegisteredCanonicalCharacterName(name);
  if (resolveTuotuoChibiUrl(canonicalName)) return canonicalName;
  if (resolveTuotuoChibiUrl(name)) return name;

  const candidates = [name, `${name}_1`, `${name}1`, name.replace(/\s+/g, '')];
  return candidates.find(candidate => Q_AVATAR_NAMES.has(candidate)) || null;
}

export function getChibiAvatarUrls(chibiName: string): string[] {
  const urls: string[] = [];
  const pushUnique = (url: string | null | undefined) => {
    const trimmed = String(url || '').trim();
    if (trimmed && !urls.includes(trimmed)) urls.push(trimmed);
  };

  for (const url of resolveTuotuoChibiUrls(chibiName)) {
    pushUnique(url);
  }

  const normalized = getAvatarResourceName(chibiName);
  const legacyCandidates = [chibiName, normalized, `${normalized}_1`, `${normalized}1`, normalized.replace(/\s+/g, '')];
  const legacyName = legacyCandidates.find(candidate => Q_AVATAR_NAMES.has(candidate));
  if (legacyName) {
    pushUnique(`https://img.vinsimage.org/性斗学园/Q版头像/${encodeURIComponent(legacyName)}.png`);
  } else if (urls.length === 0 && chibiName) {
    pushUnique(`https://img.vinsimage.org/性斗学园/Q版头像/${encodeURIComponent(chibiName)}.png`);
  }

  return urls;
}

export function getChibiAvatarUrl(chibiName: string): string {
  return (
    getChibiAvatarUrls(chibiName)[0] ??
    `https://img.vinsimage.org/性斗学园/Q版头像/${encodeURIComponent(chibiName)}.png`
  );
}

export function getDefaultPlayerAvatarUrls(
  gender: unknown,
  playerName?: unknown,
  identityId?: unknown,
): string[] {
  const urls: string[] = [];
  const pushUnique = (url: string | null | undefined) => {
    const trimmed = String(url || '').trim();
    if (trimmed && !urls.includes(trimmed)) urls.push(trimmed);
  };

  const identity = String(identityId || '').trim();
  if (identity) {
    const profile = resolveIdentityPortraitProfile(identity);
    if (profile?.displayName) {
      for (const u of resolveTuotuoChibiUrls(profile.displayName)) pushUnique(u);
    }
    if (profile?.qAvatarUrl) pushUnique(profile.qAvatarUrl);
    if (profile) {
      pushUnique(getRelationshipAvatarUrl(profile));
      if (profile.fileName) {
        for (const u of getQAvatarAssetUrls(profile.fileName)) pushUnique(u);
      }
    }
  }

  const rawName = String(playerName || '').trim();
  if (rawName) {
    for (const u of resolveTuotuoChibiUrls(rawName)) pushUnique(u);
    pushUnique(resolveRelationshipAvatarUrl(rawName));
  }

  const fallbackAvatarName = String(gender || '').trim() === '男' ? '男主' : '女主';
  for (const u of getChibiAvatarUrls(fallbackAvatarName)) pushUnique(u);

  return urls;
}

export function getDefaultPlayerAvatarUrl(
  gender: unknown,
  playerName?: unknown,
  identityId?: unknown,
): string {
  return getDefaultPlayerAvatarUrls(gender, playerName, identityId)[0] || getChibiAvatarUrl('女主');
}

export function hasChibiAvatar(fullName: string): boolean {
  return Boolean(getChibiAvatarName(fullName));
}

export function loadContactAvatarModes(): Record<string, BackstreetAvatarMode> {
  try {
    const raw = window.localStorage?.getItem(BACKSTREET_CONTACT_AVATAR_STORAGE_KEY);
    if (!raw) return {};

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const modes: Record<string, BackstreetAvatarMode> = {};
    for (const [name, mode] of Object.entries(parsed || {})) {
      const normalizedName = normalizeName(name);
      if (normalizedName) {
        modes[normalizedName] = normalizeBackstreetAvatarMode(mode);
      }
    }
    return modes;
  } catch {
    return {};
  }
}

export function saveContactAvatarModes(modes: Record<string, BackstreetAvatarMode>): void {
  try {
    window.localStorage?.setItem(BACKSTREET_CONTACT_AVATAR_STORAGE_KEY, JSON.stringify(modes));
  } catch {
    // localStorage 不可用时保留当前运行态即可。
  }
}
