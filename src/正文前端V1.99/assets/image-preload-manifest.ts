import { fullbodyPortraitProfiles, resolveFullbodyAssetUrl } from '../portrait-registry';
import { fullbodyPortraitProfiles as battlePortraits } from '../../性斗（Battle Fuck）/combat/portrait-registry';
import { fullbodyPortraitProfiles as openingPortraits } from '../../性斗学园测试版/战斗界面P5R/portrait-registry';
import { campusSceneAssets } from '../map/campus-map-scenes';
import { campusCharacterHabits, getCampusCharacterAvatarUrls } from '../map/campus-character-encounters';
import { campusImageUrl } from '../map/generated/campus-image-payload';
import { stageBackgrounds, resolveStageBackgroundUrls } from '../engine/stage-backgrounds';
import { getTuotuoChibiPreloadEntries, resolveRelationshipAvatarUrls } from './relationship-avatar';
import { resolveEntrancePortrait } from '../battle/entrance-portraits';
import { konataCameo } from '../modules/cameo-profile';
import { getEnemyPortraitUrl } from '../../性斗学园测试版/战斗界面/constants';
import { ENEMY_DATABASE } from '../phone/terminal/战斗界面/enemyDatabase';
import { CG_CONFIGS } from '../phone/terminal/战斗界面/data/cgConfig';
import { CG_CONFIGS as battleCGs } from '../../性斗（Battle Fuck）/combat/data/cgConfig';
import { CURRENT_BOSS_DEFINITIONS } from '../phone/terminal/战斗界面/bossDefinitions';
import { CURRENT_BOSS_DEFINITIONS as battleBosses } from '../../性斗（Battle Fuck）/combat/bossDefinitions';
import {
  AVATAR_VARIATION_CONFIGS,
  AVATAR_VARIATION_KEYS,
  getAvatarVariationUrl,
} from '../phone/terminal/shared/avatarVariationStore';
import {
  getDefaultPlayerAvatarUrls,
  getNormalAvatarUrl,
  getChibiAvatarName,
  getChibiAvatarUrl,
} from '../phone/terminal/性斗学园脚本/phone/backstreetAvatarSettings';
import type { ImageAssetGroup } from './image-preload-types';
import type { ImageAssetWithCandidates } from './persistent-image-cache';
import { preloadAssistantPortraitUrls } from './preload-assistant';
import { PHONE_LAUNCHER_PORTRAITS } from '../phone/terminal/shared/launcher-portraits';
import { admissionIdentityArt } from '../opening/admission-identity-art';
import { personalTalentPortraits } from './personal-talent-portraits';
import { bankArtworkUrl, fullscreenBankArtworkUrl } from '../bank/loan';
import { fullscreenGyaru24ArtworkUrl, gyaru24ArtworkUrl } from '../shop/artwork';
import { recruitmentArtworkUrl } from '../jobs/catalog';
import { trainingDisplayCharacter } from '../training/catalog';

const ENEMIES_WITHOUT_ART = new Set(['加藤鹰', '佐藤健', '田中勇', '李强', '浮士德']);

/** Use the same registries and URL builders as the consumers, including fallback hosts. */
export function collectForkImageAssets(): ImageAssetWithCandidates[] {
  const assets = new Map<string, ImageAssetWithCandidates>();
  const add = (source: string | string[] | null | undefined, label: string, group: ImageAssetGroup) => {
    const url = Array.isArray(source) ? source[0] : source;
    if (!url) return;
    const normalized = new URL(url).href;
    let row = assets.get(normalized);
    if (!row) {
      row = { url: normalized, label, group };
      assets.set(normalized, row);
    }
    if (Array.isArray(source)) row.candidates = source;
  };

  for (const url of preloadAssistantPortraitUrls) add(url, '阿洛娜 · 预载助手', 'portraits');
  add(resolveFullbodyAssetUrl('阿洛娜COT.png'), '阿洛娜 · 选项分析框', 'portraits');
  add(campusImageUrl, '天海学园 · 校园地图', 'scenes');
  for (const portrait of Object.values(PHONE_LAUNCHER_PORTRAITS)) {
    add(portrait.url, `${portrait.name} · 手机入口`, 'avatars');
  }
  add(bankArtworkUrl, '如月银行', 'scenes');
  add(gyaru24ArtworkUrl, '辣妹24', 'scenes');
  add(fullscreenBankArtworkUrl, '如月银行 · 全屏', 'scenes');
  add(fullscreenGyaru24ArtworkUrl, '辣妹24 · 全屏', 'scenes');
  add(recruitmentArtworkUrl, '信息服务中心 · 招工启事', 'scenes');
  add(trainingDisplayCharacter.fullbodyUrl, `${trainingDisplayCharacter.name} · 特训看板娘`, 'portraits');
  for (const art of Object.values(admissionIdentityArt)) {
    add(art.fullbodyUrl, `${art.name} · 开局立绘`, 'portraits');
    add(art.qAvatarUrl, `${art.name} · Q版`, 'avatars');
    add(art.battleUrl, `${art.name} · 开局战斗插图`, 'portraits');
  }
  for (const art of Object.values(personalTalentPortraits)) {
    add(art.portraitUrl, `${art.name} · 个人天赋`, 'portraits');
    add(art.fallbackPortraitUrl, `${art.name} · 个人天赋备用`, 'portraits');
  }
  for (const profile of [...fullbodyPortraitProfiles, ...battlePortraits, ...openingPortraits]) {
    add(profile.portraitUrl, profile.displayName, 'portraits');
    add(resolveEntrancePortrait(profile.displayName), `${profile.displayName} · 战斗入口`, 'portraits');
    add(resolveRelationshipAvatarUrls(profile.displayName), `${profile.displayName} · Q版`, 'avatars');
  }
  add(konataCameo.portraitUrl, konataCameo.name, 'portraits');
  add(konataCameo.avatarUrl, `${konataCameo.name} · Q版`, 'avatars');
  add(
    'https://cdn.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/%E5%85%A8%E8%BA%AB%E7%AB%8B%E7%BB%98/%E6%9E%81%E5%85%B6%E7%8C%AB4K.png',
    '极其猫 · 实况播报立绘',
    'portraits',
  );
  add(
    'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/%E5%85%A8%E8%BA%AB%E7%AB%8B%E7%BB%98/%E6%9E%81%E5%85%B6%E7%8C%ABQ%E7%89%88.png',
    '极其猫 · Q版播报头像',
    'avatars',
  );
  add(
    'https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@main/llm1/%E5%85%A8%E8%BA%AB%E7%AB%8B%E7%BB%98/%E5%B0%8F%E5%A4%9C%E6%9C%88%E9%AB%98%E6%BD%AECI.png',
    '小夜月静夜 · 高潮CI特写',
    'portraits',
  );
  for (const name of ['猫arc天音', '爱丽丝教师装']) {
    add(`https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/全身立绘/${name}.png`, name, 'portraits');
  }
  for (const name of Object.keys(ENEMY_DATABASE)) {
    if (ENEMIES_WITHOUT_ART.has(name)) continue;
    add(getEnemyPortraitUrl(name), `${name} · 入学立绘`, 'portraits');
    add(getNormalAvatarUrl(name), `${name} · 手机头像`, 'avatars');
    const chibi = getChibiAvatarName(name);
    if (chibi) add(getChibiAvatarUrl(chibi), `${name} · 手机Q版`, 'avatars');
  }
  for (const entry of getTuotuoChibiPreloadEntries()) {
    add(entry.urls, `${entry.name} · 新版Q版`, 'avatars');
  }
  for (const gender of ['男', '女'] as const) {
    const defaultAvatar = getDefaultPlayerAvatarUrls(gender)[0];
    if (defaultAvatar) add(defaultAvatar, `${gender === '男' ? '男主' : '女主'} · 默认Q版`, 'avatars');
  }
  for (const config of AVATAR_VARIATION_CONFIGS) {
    for (const key of AVATAR_VARIATION_KEYS) {
      add(getAvatarVariationUrl(config, key), `${config.characterName} · ${key}`, 'avatars');
    }
  }
  for (const person of campusCharacterHabits) {
    for (const url of getCampusCharacterAvatarUrls(person)) add(url, `${person.name} · 地图头像`, 'avatars');
  }
  for (const scene of Object.values(campusSceneAssets)) add(scene.url, scene.caption, 'scenes');
  for (const scene of stageBackgrounds) {
    for (const url of resolveStageBackgroundUrls(scene.name)) add(url, scene.name, 'scenes');
  }
  // Boss art may use phase-specific URLs which are absent from the neutral registry.
  const collectBossUrls = (value: unknown) => {
    if (typeof value === 'string' && /^https?:\/\/.+\.(?:png|jpe?g|webp|gif)(?:\?|$)/i.test(value)) {
      add(value, decodeURIComponent(value.split('/').pop()!), 'portraits');
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach(collectBossUrls);
    }
  };
  collectBossUrls([CURRENT_BOSS_DEFINITIONS, battleBosses]);
  for (const config of [...CG_CONFIGS, ...battleCGs]) {
    for (const gender of ['male', 'female'] as const) {
      for (const result of ['victory', 'defeat'] as const) {
        for (const event of config[gender][result]) {
          for (const file of event.images) {
            add(
              `https://img.vinsimage.org/性斗学园/cg/${config.characterName}/${gender === 'male' ? '男u' : '女u'}/${result === 'victory' ? '战胜事件' : '战败事件'}/${file}`,
              `${config.characterName} · ${file}`,
              'cg',
            );
          }
        }
      }
    }
  }
  return [...assets.values()];
}
