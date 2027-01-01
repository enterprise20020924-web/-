import { fullbodyPortraitProfiles, resolveFullbodyAssetUrl, resolveFullbodyPortraitProfile, type FullbodyPortraitProfile } from '../portrait-registry';
import { repositoryImageCandidates } from './persistent-image-cache';

const GALLERY_CDN_URL = 'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/';
const GALLERY_RAW_URL = 'https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/';
export const MEILING_Q_AVATAR_FILE = '橘美玲Q版.png';
export const KANZAKI_RIN_Q_AVATAR_FILE = '神崎凛Q版.png';
export const UESUGI_AI_Q_AVATAR_FILE = '上杉亚衣Q版.png';
export const SHIRAKAWA_CHINATSU_Q_AVATAR_FILE = '白川千夏Q版.png';
export const SARAH_STONE_Q_AVATAR_FILE = '莎拉·斯通Q版.png';
export const VICTORIA_Q_AVATAR_FILE = '维多利亚·戈德温Q版.png';
export const EDEN_FUNING_Q_AVATAR_FILE = '伊甸芙宁Q版.png';
export const ASMODEUS_Q_AVATAR_FILE = '伊甸阿斯莫德常服Q版.png';
export const TAKETORI_KAGUYA_Q_AVATAR_FILE = '竹取赫映Q版.png';
export const VOYMASTINA_Q_AVATAR_FILE = '威玛西娜Q版.png';

interface TuotuoChibiAsset {
  directory: string[];
  fileName: string;
  /** 仓库超 jsDelivr 50MB 缓存阈值时，未命中边缘缓存的文件直连 GitHub 源地址更稳定。 */
  preferRaw?: boolean;
}

const TUOTUO_CHIBI_ASSETS: Record<string, TuotuoChibiAsset> = {
  上杉亚衣: { directory: ['全身立绘'], fileName: UESUGI_AI_Q_AVATAR_FILE },
  白川千夏: { directory: ['全身立绘'], fileName: SHIRAKAWA_CHINATSU_Q_AVATAR_FILE },
  神崎凛: { directory: ['全身立绘'], fileName: KANZAKI_RIN_Q_AVATAR_FILE },
  橘美玲: { directory: ['全身立绘', 'Q版'], fileName: MEILING_Q_AVATAR_FILE },
  美玲: { directory: ['全身立绘', 'Q版'], fileName: MEILING_Q_AVATAR_FILE },
  莎拉斯通: { directory: ['全身立绘'], fileName: SARAH_STONE_Q_AVATAR_FILE },
  维多利亚戈德温: { directory: ['全身立绘'], fileName: VICTORIA_Q_AVATAR_FILE, preferRaw: true },
  竹取赫映: { directory: ['全身立绘'], fileName: TAKETORI_KAGUYA_Q_AVATAR_FILE },
  响木天音: { directory: ['全身立绘'], fileName: '响木天音Q版.png' },
  响木天音卫冕者: { directory: ['全身立绘'], fileName: '响木天音卫冕者Q版.png' },
  响木天音校服: { directory: ['全身立绘'], fileName: '响木天音学生会制服Q版.png' },
  响木天音学生会制服: { directory: ['全身立绘'], fileName: '响木天音学生会制服Q版.png' },
  响木天音苍蓝星形态: { directory: ['全身立绘'], fileName: '苍蓝星Q版.png' },
  响木天音_苍蓝星形态: { directory: ['全身立绘'], fileName: '苍蓝星Q版.png' },
  苍蓝星: { directory: ['全身立绘'], fileName: '苍蓝星Q版.png' },
  艾琳海德: { directory: ['全身立绘'], fileName: '艾琳海德Q版.png' },
  伊甸芙宁: { directory: ['全身立绘'], fileName: EDEN_FUNING_Q_AVATAR_FILE },
  伊甸阿斯莫德: { directory: ['全身立绘'], fileName: ASMODEUS_Q_AVATAR_FILE },
  阿斯莫德: { directory: ['全身立绘'], fileName: ASMODEUS_Q_AVATAR_FILE },
  伊甸阿斯莫德常服: { directory: ['全身立绘'], fileName: ASMODEUS_Q_AVATAR_FILE },
  伊甸阿斯莫德魅魔: { directory: ['全身立绘'], fileName: '伊甸阿斯莫德魅魔Q版.png' },
  伊甸恋: { directory: ['全身立绘'], fileName: '伊甸恋Q版.png', preferRaw: true },
  伊甸恋学生时代: { directory: ['全身立绘'], fileName: '伊甸恋学生时代Q版.png' },
  墨柒: { directory: ['全身立绘'], fileName: '墨柒Q版.png' },
  如月诗乃: { directory: ['全身立绘'], fileName: '如月诗乃Q版.png' },
  森莉花: { directory: ['全身立绘'], fileName: '森莉花Q版.png' },
  风: { directory: ['全身立绘'], fileName: '风Q版.png', preferRaw: true },
  江口虎子: { directory: ['全身立绘'], fileName: '江口虎子Q版.png' },
  左翔羽: { directory: ['全身立绘'], fileName: '左翔羽Q版.png', preferRaw: true },
  蕾米莉亚: { directory: ['全身立绘'], fileName: '蕾米莉亚Q版.png', preferRaw: true },
  白川千春: { directory: ['全身立绘'], fileName: '白川千春Q版.png', preferRaw: true },
  希安: { directory: ['全身立绘'], fileName: '希安Q版.png', preferRaw: true },
  迦南: { directory: ['全身立绘'], fileName: '迦南Q版.png' },
  欧鲸鲸: { directory: ['全身立绘'], fileName: '欧鲸鲸Q版.png' },
  阿洛娜: { directory: ['全身立绘'], fileName: '阿洛娜Q版.png' },
  普拉娜: { directory: ['全身立绘'], fileName: '普拉娜_Q版立绘_v1.png' },
  极其猫: { directory: ['全身立绘'], fileName: '极其猫Q版.png' },
  卡莉: { directory: ['全身立绘'], fileName: '卡莉Q版.png' },
  天王寺悠: { directory: ['全身立绘'], fileName: '天王寺悠Q版.png', preferRaw: true },
  威玛西娜: { directory: ['全身立绘'], fileName: VOYMASTINA_Q_AVATAR_FILE, preferRaw: true },
  威玛希娜: { directory: ['全身立绘'], fileName: VOYMASTINA_Q_AVATAR_FILE, preferRaw: true },
  白獒: { directory: ['全身立绘'], fileName: VOYMASTINA_Q_AVATAR_FILE, preferRaw: true },
  康娜: { directory: ['全身立绘'], fileName: '康娜Q版.png' },
  格里芬斯通: { directory: ['全身立绘'], fileName: '格里芬·斯通Q版.png', preferRaw: true },
  清水未央: { directory: ['全身立绘'], fileName: '清水未央Q版.png', preferRaw: true },
  莉音: { directory: ['全身立绘'], fileName: '莉音Q版.png', preferRaw: true },
  阿斯特拉: { directory: ['全身立绘'], fileName: '阿斯特拉Q版.png' },
  黑法老奈亚拉托提普: { directory: ['全身立绘'], fileName: '黑法老奈亚拉托提普Q版.png' },
  奈亚拉托提普: { directory: ['全身立绘'], fileName: '黑法老奈亚拉托提普Q版.png' },
};

const Q_AVATAR_DIRECTORIES: Record<string, string[]> = {
  [MEILING_Q_AVATAR_FILE]: ['全身立绘', 'Q版'],
  [KANZAKI_RIN_Q_AVATAR_FILE]: ['全身立绘'],
  [UESUGI_AI_Q_AVATAR_FILE]: ['全身立绘'],
  [SHIRAKAWA_CHINATSU_Q_AVATAR_FILE]: ['全身立绘'],
  [SARAH_STONE_Q_AVATAR_FILE]: ['全身立绘'],
  [EDEN_FUNING_Q_AVATAR_FILE]: ['全身立绘'],
  [ASMODEUS_Q_AVATAR_FILE]: ['全身立绘'],
  [TAKETORI_KAGUYA_Q_AVATAR_FILE]: ['全身立绘'],
  [VOYMASTINA_Q_AVATAR_FILE]: ['全身立绘'],
};
const Q_AVATAR_FILE_OVERRIDES: Record<string, string> = {
  '响木天音_苍蓝星形态.png': '响木天音.png',
  '响木天音校服.png': '响木天音.png',
  '橘美玲4K.png': MEILING_Q_AVATAR_FILE,
  '神崎凛4K.png': KANZAKI_RIN_Q_AVATAR_FILE,
  '上杉亚衣4K.png': UESUGI_AI_Q_AVATAR_FILE,
  '白川千夏4K.png': SHIRAKAWA_CHINATSU_Q_AVATAR_FILE,
  '莎拉斯通.png': SARAH_STONE_Q_AVATAR_FILE,
  '伊甸阿斯莫德常服4K.png': ASMODEUS_Q_AVATAR_FILE,
  '竹取赫映4K.png': TAKETORI_KAGUYA_Q_AVATAR_FILE,
  '威玛西娜4K.png': VOYMASTINA_Q_AVATAR_FILE,
  '新版爱丽丝4k.png': '爱丽丝.png',
  '男主_黑西装校服_普通学生.png': '男主.png',
};

function normalizeTuotuoKey(name: string): string {
  return String(name || '')
    .trim()
    .replace(/[{}·・•‧∙･．.\s-]/g, '');
}

function buildAssetUrls(asset: TuotuoChibiAsset): [string, string] {
  const path = [...asset.directory, asset.fileName].map(encodeURIComponent).join('/');
  const cdn = `${GALLERY_CDN_URL}${path}`;
  const raw = `${GALLERY_RAW_URL}${path}`;
  return asset.preferRaw ? [raw, cdn] : [cdn, raw];
}

export const rawFirstRelationshipAvatars = Object.values(TUOTUO_CHIBI_ASSETS)
  .filter(asset => asset.preferRaw)
  .map(asset => buildAssetUrls(asset)[0]);

export function getTuotuoChibiPreloadEntries(): Array<{ name: string; urls: [string, string] }> {
  const seenFiles = new Set<string>();
  const entries: Array<{ name: string; urls: [string, string] }> = [];
  for (const [name, asset] of Object.entries(TUOTUO_CHIBI_ASSETS)) {
    const fileKey = `${asset.directory.join('/')}/${asset.fileName}`;
    if (seenFiles.has(fileKey)) continue;
    seenFiles.add(fileKey);
    entries.push({ name, urls: buildAssetUrls(asset) });
  }
  return entries;
}
function findTuotuoAsset(name: string): TuotuoChibiAsset | null {
  const trimmed = String(name || '').trim();
  if (!trimmed) return null;
  const direct = TUOTUO_CHIBI_ASSETS[trimmed];
  if (direct) return direct;
  const normalized = normalizeTuotuoKey(trimmed);
  if (normalized && TUOTUO_CHIBI_ASSETS[normalized]) return TUOTUO_CHIBI_ASSETS[normalized];
  const strippedStage = normalized.replace(/_[^_]+$/u, '');
  if (strippedStage && TUOTUO_CHIBI_ASSETS[strippedStage]) return TUOTUO_CHIBI_ASSETS[strippedStage];
  return null;
}

/** 返回已上线新版坨坨脸 Q 版的候选地址（含主/备源），未上线坨坨脸时返回空数组。 */
export function resolveTuotuoChibiUrls(name: string): string[] {
  const asset = findTuotuoAsset(name);
  if (asset) return buildAssetUrls(asset);
  const profile = resolveFullbodyPortraitProfile(name);
  if (profile) {
    const byDisplay = findTuotuoAsset(profile.displayName);
    if (byDisplay) return buildAssetUrls(byDisplay);
  }
  return [];
}

export function resolveTuotuoChibiUrl(name: string | null): string | null {
  return name ? resolveTuotuoChibiUrls(name)[0] ?? null : null;
}

export function isChibiAvatarUrl(url: string): boolean {
  const value = String(url || '').trim();
  if (!value) return false;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return (
    decoded.includes('/Q版头像/') ||
    decoded.includes('/Q版/') ||
    /Q版(?:立绘[^/]*)?\.png(?:[?#]|$)/i.test(decoded)
  );
}

export function getQAvatarAssetUrls(fileName: string): [string, string] {
  if (fileName === VICTORIA_Q_AVATAR_FILE) return buildAssetUrls(TUOTUO_CHIBI_ASSETS.维多利亚戈德温);
  const directory = Q_AVATAR_DIRECTORIES[fileName] ?? ['Q版'];
  const path = [...directory, fileName].map(encodeURIComponent).join('/');
  return [`${GALLERY_CDN_URL}${path}`, `${GALLERY_RAW_URL}${path}`];
}

export function resolveRelationshipAvatarUrls(name: string): string[] {
  const tuotuo = findTuotuoAsset(name);
  if (tuotuo) return buildAssetUrls(tuotuo);
  const profile = resolveFullbodyPortraitProfile(name);
  const byDisplay = profile && findTuotuoAsset(profile.displayName);
  return byDisplay ? buildAssetUrls(byDisplay) : getRelationshipAvatarUrls(profile);
}

export function resolveRelationshipAvatarUrl(name: string) {
  return resolveRelationshipAvatarUrls(name)[0] ?? null;
}

export function getRelationshipAvatarUrls(profile: FullbodyPortraitProfile | null): string[] {
  if (!profile) return [];
  if (profile.displayName === '小夜月静夜') return getQAvatarAssetUrls('小夜月静夜.png');
  if (profile.qAvatarUrl) return repositoryImageCandidates(profile.qAvatarUrl);
  const tuotuo = findTuotuoAsset(profile.displayName);
  if (tuotuo) return buildAssetUrls(tuotuo);
  if (!fullbodyPortraitProfiles.some(registered => registered.fileName === profile.fileName)) return [];
  if (profile.fileName === '阿洛娜4K.png') return repositoryImageCandidates(resolveFullbodyAssetUrl('阿洛娜Q版.png'));
  const fileName = Q_AVATAR_FILE_OVERRIDES[profile.fileName] ?? profile.fileName;
  return getQAvatarAssetUrls(fileName);
}

export function getRelationshipAvatarUrl(profile: FullbodyPortraitProfile | null) {
  return getRelationshipAvatarUrls(profile)[0] ?? null;
}
