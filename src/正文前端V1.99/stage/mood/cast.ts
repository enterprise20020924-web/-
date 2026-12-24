import { h, type CSSProperties } from 'vue';
import { normalizeCharacterDataName } from '../../character-name-runtime';
import { resolveFullbodyPortraitProfile, type FullbodyPortraitProfile } from '../../portrait-registry';
import { dialogueMoods, type DialogueSegment } from '../../types/narrative';
import atlas from '../../../../llm1/对话立绘/表情/atlas.json';

// Both layers must come from the same revision, including reused portraits.
const revision = '0f8d4ec4872f53782efb7c999ec273b97c3ce6c5';
const cdn = `https://testingcf.jsdelivr.net/gh/enterprise20020924-web/-@${revision}/llm1/`;
const raw = `https://raw.githubusercontent.com/enterprise20020924-web/-/${revision}/llm1/`;
const directory = '对话立绘/表情/';
type Art = (typeof atlas.portraits)[number] & { src?: string };
const byName = new Map<string, Art>();
const byBody = new Map<string, Art>();
const nameKey = (name: string) => normalizeCharacterDataName(name.replace(/\.png$/i, ''));

// An explicit costume takes precedence over the character's everyday profile.
const aliases: Record<number, string[]> = {
  2: ['伊甸阿斯莫德原版'],
  4: ['伊甸阿斯莫德', '阿斯莫德'],
  5: ['阿斯莫德魅魔'],
  6: ['响木天音', '天音', '天音卫冕者'],
  7: ['响木天音校服', '天音校服', '天音学生会制服'],
  22: ['橘美玲'],
  26: ['维多利亚原版'],
  27: ['维多利亚', '维多利亚戈德温'],
  29: ['美玲旧版'],
  30: ['艾丽卡'],
  31: ['艾琳'],
  33: ['角楯花凛'],
  34: ['响木天音苍蓝星形态', '响木天音苍蓝星', '天音苍蓝星形态', '天音苍蓝星'],
  46: ['伊甸恋成年', '伊甸恋托腮'],
  47: ['伊甸恋学生时代', '伊甸恋学生版'],
  50: ['天王寺悠旧版'],
  51: ['天王寺悠', '天王寺悠新版'],
  53: ['威玛西娜'],
  61: ['未央'],
  65: ['蕾米莉亚', '蕾米莉亚前景'],
  68: ['小夜月静夜魔装影姬', '塞蕾娜克西娅'],
  70: ['蕾米莉亚后景'],
};

const artById = new Map<number, Art>();
for (const entry of atlas.portraits) {
  const art: Art = { ...entry };
  artById.set(art.id, art);
  if (art.body) {
    const file = (art.body.endsWith('.webp') ? directory : '全身立绘/') + art.body;
    // The two speakers share a single image but have different overlay coordinates.
    art.src = new URL(file, cdn).href + (art.id === 70 ? '#back' : '');
    byBody.set(art.src, art);
  }
  for (const name of [art.master, art.master.replace(/[24]k\.png$/i, ''), art.name]) {
    const key = nameKey(name);
    if (!byName.has(key)) byName.set(key, art);
  }
}
for (const [id, names] of Object.entries(aliases)) {
  for (const name of names) byName.set(nameKey(name), artById.get(Number(id))!);
}

function lookup(name: string, profile: FullbodyPortraitProfile | null) {
  return byName.get(nameKey(name)) ?? (profile && (byName.get(nameKey(profile.fileName)) ?? byName.get(nameKey(profile.displayName))));
}

export function portraitUrl(name: string, profile: FullbodyPortraitProfile | null) {
  return lookup(name, profile)?.src ?? profile?.portraitUrl;
}

function speechMood(line?: DialogueSegment | null) {
  if (line?.kind !== 'npc' || line.presentation || (line.mapKind && line.mapKind !== 'speech') || !(line.moodConfidence >= .55)) return 0;
  return Math.max(0, dialogueMoods.indexOf(line.mood));
}

export function chatFrame(line: DialogueSegment) {
  if (!line.speaker || !speechMood(line)) return;
  const art = lookup(line.speaker, resolveFullbodyPortraitProfile(line.speaker));
  if (!art?.sheet) return;
  if (!art.body) return { id: art.id };
  if (!art.frame || !art.src) return;
  // 用差分图的实际覆盖区取景，适配不同身高和姿势。
  const [x, y, w, h] = art.frame;
  const [width, height] = art.size;
  return {
    id: art.id, src: art.src,
    style: {
      position: 'absolute', top: '50%', left: '50%', width: width / Math.max(w, h) * 100 + '%',
      transform: `translate(${-(x + w / 2) / width * 100}%, ${-(y + h / 2) / height * 100}%)`,
    } satisfies CSSProperties,
  };
}

function retry(event: Event, url: string) {
  const image = event.currentTarget as HTMLImageElement;
  if (image.dataset.retried) return false;
  image.dataset.retried = 'true';
  image.src = url.replace(cdn, raw);
  return true;
}

function patch(art: Art, index: number, style: CSSProperties) {
  const cols = art.body ? 3 : 4;
  const url = new URL(directory + art.sheet, cdn).href;
  return h('span', {
    key: art.id, 'aria-hidden': true, 'data-mood-sheet': art.id,
    'data-mood': art.body ? undefined : dialogueMoods[index],
    style: { overflow: 'hidden', ...style },
  }, [
    h('img', {
      key: url, src: url, alt: '', draggable: false, decoding: 'async',
      onError(event: Event) {
        if (!retry(event, url)) (event.currentTarget as HTMLImageElement).parentElement!.style.display = 'none';
      },
      style: {
        position: 'absolute', left: -(index % cols) * 100 + '%', top: -Math.floor(index / cols) * 100 + '%',
        width: cols * 100 + '%', height: '200%', maxWidth: 'none', maxHeight: 'none', maxInlineSize: 'none',
      },
    }),
  ]);
}

export function renderPortrait(src: string, line: DialogueSegment | null | undefined, attrs: Record<string, unknown>) {
  const art = byBody.get(src);
  if (!art?.frame) return null;
  const [w, height] = art.size;
  const [x, y, width, hgt] = art.frame;
  const mood = speechMood(line);
  const { class: cls, style, onError, ...imageAttrs } = attrs;
  return h('span', {
    class: cls, 'data-portrait-frame': w * 16 === height * 9 ? '9x16' : 'standard',
    'data-detail': 'high', 'data-mood': dialogueMoods[mood], 'data-outfit': art.id,
    style: [{ aspectRatio: w + '/' + height }, style],
  }, [
    h('img', {
      ...imageAttrs, src, style: 'display:block;width:100%;height:100%',
      onError(event: Event) {
        if (retry(event, src)) return;
        (event.currentTarget as HTMLImageElement).parentElement!.dataset.fallback = 'true';
        (onError as ((event: Event) => void) | undefined)?.(event);
      },
    }),
    mood ? patch(art, mood - 1, {
      position: 'absolute', left: x / w * 100 + '%', top: y / height * 100 + '%',
      width: width / w * 100 + '%', height: hgt / height * 100 + '%',
    }) : null,
  ]);
}

// Face-only sets have their own square canvas, never a guessed position on a legacy body.
export function renderHead(line?: DialogueSegment | null) {
  if (line?.kind !== 'npc' || !line.speaker || line.presentation || (line.mapKind && line.mapKind !== 'speech')) return null;
  const art = lookup(line.speaker, resolveFullbodyPortraitProfile(line.speaker));
  if (!art || art.body) return null;
  return patch(art, speechMood(line), {
    position: 'relative', flex: 'none', height: '100%', aspectRatio: '1', borderRadius: '50%',
    boxShadow: '0 0 0 2px var(--tide-marker),0 2px 6px #05153480',
  });
}
