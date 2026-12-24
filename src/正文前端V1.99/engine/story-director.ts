import type { DialogueSegment } from '../types/narrative';
import type { StagePortrait } from './portrait-switch';
import type { Tide } from './gal-camera';

export type CastSlot = 'user' | 'npc' | 'guest';
export type StoryFrame = 'establish' | 'single' | 'two' | 'three' | 'over' | 'close';
export interface StoryBeat {
  frame: StoryFrame;
  target: CastSlot | 'scene';
  reason: string;
  speaker: StagePortrait | null;
  npc: StagePortrait | null;
  guest: StagePortrait | null;
  tide: Tide;
}

const action = /攥紧|一怔|怔住|愣住|僵住|屏住|停住|颤抖|咬紧|垂下|回望|避开.{0,3}目光|脸色.{0,3}变|哽咽|沉默了/u;
const pressure = /(?:你|您).{0,22}(?:明明|隐瞒|说谎|骗我|瞒着|出卖|背叛|承认)|(?:为什么|怎么会|怎么解释|凭什么|到底).{0,20}(?:昨晚|锁着|现场|证据|瞒着|隐瞒|失踪|骗|背叛|出卖|离开|消失|不告诉|没有告诉)|(?:证据|现场|口供|说谎|隐瞒|昨晚|失踪).{0,18}(?:为什么|怎么会|怎么解释|到底|难道)/u;
const crisis = /警报(?:声)?(?:骤然|突然|猛地)?响|(?:危险|快逃|住手|快躲开|别过来|别动)[！!]|厉声(?:喝|斥|质问)|拍案而起|拔腿就跑|紧急疏散|拉响警报/u;
const group = /两位|你们|在场的|诸位|大家|同学们|全班|各位/u;
const environment = /广场|教室|走廊|街道|钟声|铃声|校舍|海风|阳光|月光|夜色|窗外|海面|天空|雨声|街角|天台|校园|操场|水池|日落|晨光|广播/u;
const character = /我|她|他|你|您|同学|老师|少女|少年|有人|女生|男生|学生会长/u;
const same = (a: StagePortrait | null, b: StagePortrait | null) => !!a && a.label === b?.label;

// Only already introduced characters can become inferred listeners. A direct focus
// tag or a named person taking action can also introduce someone on this beat.
export function stageStory(
  rows: readonly DialogueSegment[],
  player: StagePortrait,
  lookup: (name: string) => StagePortrait | null,
): StoryBeat[] {
  const cast = new Map<string, StagePortrait | null>();
  const actor = (name: string | null | undefined) => {
    if (!name) return null;
    if (!cast.has(name)) cast.set(name, lookup(name));
    return cast.get(name) ?? null;
  };
  const seen = new Set<string>();
  let npc: StagePortrait | null = null;
  let guest: StagePortrait | null = null;
  let lastVoice: StagePortrait | null = null;
  let lastBeat: StoryBeat | null = null;
  let lastSpoke = -9;
  let lastCut = -9;
  let holdDark = false;
  const isPlayer = (a: StagePortrait | null) => same(a, player);
  function seat(a: StagePortrait | null) {
    if (isPlayer(a)) return 'user';
    if (same(a, npc)) return 'npc';
    if (same(a, guest)) return 'guest';
    return 'scene';
  }
  return rows.map((row, i) => {
    const spoken = row.speaker && row.kind !== 'narration' && !row.presentation &&
      (row.speakerSource === 'map' ? row.mapKind === 'speech' : /-(quote|colon)-/.test(row.id));
    const speaker = spoken ? (row.kind === 'user' ? player : actor(row.speaker)) : null;
    const addressedName = row.text.match(/^[“「『"\s]*([\p{Script=Han}·]{2,8})[，,、！!]/u)?.[1];
    const addressed = addressedName && speaker ? actor(addressedName) : null;
    const acting = row.kind === 'narration' && action.test(row.text);
    const focus = actor(row.focusSpeaker) ?? (acting
      ? [player, npc, guest].find(a => a?.label && row.text.startsWith(a.label)) ?? null : null);
    const marked = row.speakerSource === 'map' && !!row.focusSpeaker;
    const directed = marked && !!focus?.src && !same(focus, speaker);
    const entering = [speaker, focus].some(a => !!a?.src && !isPlayer(a) && !seen.has(a.label));
    const previous = lastBeat;
    const shared = group.test(row.text);

    function place(a: StagePortrait | null) {
      // A costume change keeps the actor's seat but needs the new portrait URL.
      if (a?.src && same(a, npc)) npc = a;
      if (a?.src && same(a, guest)) guest = a;
      if (!a?.src || isPlayer(a) || seat(a) !== 'scene') return;
      if (!npc) npc = a;
      else if (same(npc, addressed) || same(npc, lastVoice) || same(npc, speaker)) guest = a;
      else npc = a;
      seen.add(a.label);
    }
    if (!row.presentation) {
      place(speaker);
      if (directed || acting || row.kind === 'narration') place(focus);
    }

    const emergency = crisis.test(row.text) || (row.mood === 'angry' && row.moodConfidence >= .8);
    const dark = emergency || (holdDark && acting);
    holdDark = emergency;
    const tide: Tide = dark ? 'dark' : entering ? 'ebb' : 'flood';
    const ensemble = guest ? 'three' : npc ? 'two' : 'single';
    const cut = (frame: StoryFrame, reason: string, target: StoryBeat['target'] = 'scene'): StoryBeat => {
      const beat = { frame, target, reason, speaker, npc, guest, tide };
      if (speaker) {
        lastVoice = speaker;
        lastSpoke = i;
      }
      if (frame === 'close' || frame === 'over') lastCut = i;
      lastBeat = beat;
      return beat;
    };

    if (!speaker && !focus && !npc && row.kind === 'narration' &&
        (i === 0 || previous?.frame === 'establish') && environment.test(row.text) &&
        !character.test(row.text) && !row.rgbSpans?.length && !row.text.includes(player.label)) {
      return cut('establish', '环境开场，先留给场景');
    }
    if (row.presentation || row.mapKind === 'sfx' || (marked && !focus?.src)) return cut(ensemble, '保留当前场景');
    if (directed && focus) return cut('close', '原文明确指定另一位焦点', seat(focus));
    if (entering) return cut(ensemble, guest ? '新人物入画，保留对话双方' : '人物入场，交代站位');
    if (!speaker) {
      if (focus?.src && (acting || row.mapKind === 'action')) return cut('close', '动作承接，推近反应', seat(focus));
      return cut(ensemble, '旁白保留在场关系');
    }
    if (shared || !speaker.src) return cut(ensemble, '共同在场，保留关系景');
    if (previous?.frame === 'close' && previous.target === seat(speaker) && !same(previous.speaker, speaker)) {
      return cut('close', '被拍的人接话，保持机位', previous.target);
    }
    const listener = addressed?.src && seat(addressed) !== 'scene' && !same(addressed, speaker)
      ? addressed : guest || !npc ? null : isPlayer(speaker) ? npc : player;
    const exchange = !same(speaker, lastVoice) && i - lastSpoke <= 2;
    if (listener?.src && i - lastCut > 1 && (exchange || same(listener, addressed)) &&
        (pressure.test(row.text) || emergency)) {
      return cut('over', '有明确对象的追问，观察听者', seat(listener));
    }
    if (row.text.length >= 38 && !guest) return cut('close', '重要长句，交给发言人', seat(speaker));
    return cut(ensemble, '日常交谈，机位保持稳定');
  });
}
