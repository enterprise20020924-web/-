import { computed, shallowRef, watch } from 'vue';
import { getEmbeddedCombatContext } from '../../integration/embedded-context';
import { resolveEntrancePortrait } from '../../../正文前端V1.99/battle/entrance-portraits';
import { admissionIdentityArt } from '../../../正文前端V1.99/opening/admission-identity-art';
import { CURRENT_BOSS_DEFINITIONS } from '../bossDefinitions';
import type { Subject } from './framing';
import frames from './entrance-faces.json';

// Source width, height, face centre in original pixels and height of the face.
const coordinates: Record<string, number[]> = frames;
const reflections: Record<string, [number, number, number, number]> = {
  小夜月静夜: [441, 407, 588, 406],
  白川千夏: [421, 209, 524, 204],
  响木天音: [454, 379, 569, 410],
  白石响子: [316, 332, 435, 319],
  山田花子: [348, 448, 513, 430],
  黑崎晴雯: [353, 297, 438, 288],
  沐芯兰_1: [368, 188, 455, 182],
  青鸾: [318, 208, 384, 288],
  '赤城 朱音': [394, 203, 478, 217],
  庄方宜: [219, 372, 298, 321],
  伊甸芙宁_1: [496, 410, 563, 388],
  左翔羽战斗: [539, 835, 827, 721],
  白川千春战斗: [780, 862, 1061, 1003],
  蕾米莉亚战斗: [394, 754, 558, 618],
};

export function entranceArt(name: string, identity: string | null = null) {
  const url = identity === null ? resolveEntrancePortrait(name) : admissionIdentityArt[identity]?.battleUrl;
  if (!url) return;
  const path = decodeURIComponent(new URL(url).pathname);
  // The old portrait resolver can return a standee. Never use that as a story illustration.
  if (identity === null && !path.startsWith('/性斗学园/立绘/')) return;
  const file = path.slice(path.lastIndexOf('/') + 1).replace(/\.png$/i, '');
  if (!Object.hasOwn(coordinates, file)) return;
  const [width, height, x, y, face] = coordinates[file];
  const bottom = Math.min(height, y + face * (file === '小夜月静夜' ? 0.94 : 0.65));
  return { url, width, height, x, y, face, bottom, gaze: reflections[file] };
}

export function opponentArtName(display: string, canonical?: string) {
  // Standalone sessions can start with the first phase title already on screen.
  return (
    canonical || CURRENT_BOSS_DEFINITIONS.find(boss => boss.phases[0]?.displayName === display)?.displayName || display
  );
}

export function useEntranceArt(
  actor: () => Subject,
  phone: boolean,
  side: 'hero' | 'rival',
  identity: string | null = null,
) {
  if (phone) return computed(actor);
  const host = getEmbeddedCombatContext();
  const name = computed(() =>
    side === 'rival'
      ? opponentArtName(actor().name, host?.narrationMeta?.canonicalEnemyName || host?.enemyName)
      : actor().name,
  );
  const art = computed(() => entranceArt(name.value, identity));
  const loaded = shallowRef('');
  watch(
    art,
    (frame, _, clean) => {
      loaded.value = '';
      if (!frame) return;
      const preview = new Image();
      preview.decoding = 'async';
      preview.fetchPriority = 'high';
      preview.onload = () => {
        if (preview.naturalWidth === frame.width && preview.naturalHeight === frame.height)
          loaded.value = preview.currentSrc || preview.src;
      };
      preview.src = host?.peekCachedImage?.(frame.url) ?? frame.url;
      clean(() => {
        preview.onload = null;
      });
    },
    { immediate: true },
  );
  return computed<Subject>(() => {
    const base = actor(),
      frame = art.value;
    if (!frame || !loaded.value) return { ...base, url: '', gaze: undefined };
    return {
      ...base,
      url: loaded.value,
      key: frame.url,
      grade: 'A',
      illustration: true,
      sourceWidth: frame.width,
      sourceHeight: frame.height,
      x: frame.x / frame.width,
      y: frame.y / frame.height,
      height: frame.face / frame.height,
      bottom: frame.bottom / frame.height,
      gaze: frame.gaze,
    };
  });
}
