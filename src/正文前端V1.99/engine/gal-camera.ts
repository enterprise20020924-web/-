import type { DialogueSegment } from '../types/narrative';
import type { StagePortrait } from './portrait-switch';

export type CameraMode = 'A' | 'B' | 'C' | 'D';
export type Tide = 'ebb' | 'flood' | 'dark';
export type Framing = 'wide' | 'two' | 'medium' | 'close' | 'over';
type Subject = 'user' | 'npc' | 'scene';
export interface Shot {
  frame: Framing;
  target: Subject;
  subject: string;
  reason: string;
  npc: StagePortrait | null;
}
export interface CameraBeat {
  speaker: StagePortrait | null;
  mappedFocus: string | null;
  shots: Record<CameraMode, Shot>;
  tide: Tide;
}

export const frameLabels: Record<Framing, string> = {
  wide: '环境远景', two: '双人中景', medium: '人物中景', close: '人物近景', over: '侧面反打',
};

const reaction = /愣住|一怔|怔了|愕然|攥紧|抬眼|屏住|垂下|咬住|回望|躲开|沉默|停下|停住|皱眉|迟疑|眨了|收回|转过身|点头|摇头/u;
const turn = /[?？]|难道|居然|竟然|没想到|原来|可是|为什么|当真|坦白|告诉你/u;
const crowd = /你们|各位|大家|众人|所有人|全班|同学们|诸位/u;
const danger = /警报响|危险！|快逃|别过来|站住！|住手！|你骗了我|别动！|大声质问|厉声|拍案|当面对质/u;
const challenge = /(?:怎么会|究竟|到底|凭什么|难道)[^。！!？?]*[？?]/u;

// Each row is a snapshot of the prefix up to this paragraph. No lookahead or history of UI clicks.
export function directDialogue(
  segments: readonly DialogueSegment[],
  player: StagePortrait,
  resolve: (name: string) => StagePortrait | null,
): CameraBeat[] {
  const people = new Set<string>();
  let partner: StagePortrait | null = null;
  let lastVoice: StagePortrait | null = null;
  let lastSpoke = -10;
  let run = 0;
  let lastReaction = -10;
  let previousC: Shot | undefined;
  let afterDark = false;

  return segments.map((row, index) => {
    const speech = row.kind !== 'narration' && row.speaker && (row.speakerSource === 'map'
      ? row.mapKind === 'speech'
      : row.id.includes('-quote-') || row.id.includes('-colon-'));
    const speaker = speech && !row.presentation ? (row.kind === 'user' ? player : resolve(row.speaker!)) : null;
    const acting = row.kind === 'narration' && reaction.test(row.text);
    const explicitSubject = acting && !row.focusSpeaker
      ? [player, partner].find(actor => actor?.label && row.text.startsWith(actor.label))
      : null;
    const focus = row.focusSpeaker ? resolve(row.focusSpeaker) : explicitSubject ?? null;
    const isPlayer = (actor: StagePortrait) => actor.label === player.label;
    const namedFocus = row.speakerSource === 'map' && !!row.focusSpeaker;
    const action = !!focus && (row.mapKind === 'action' || acting);
    const explicit = namedFocus && focus?.src && focus.label !== speaker?.label ? focus : null;
    const wasPartner = partner;
    const incoming = speaker && !isPlayer(speaker) ? speaker : focus && !isPlayer(focus) ? focus : null;
    const arrival = !!incoming?.src && !people.has(incoming.label);
    if (incoming?.src) partner = incoming;
    if (speaker && !isPlayer(speaker)) people.add(speaker.label);
    if ((explicit || action) && focus && !isPlayer(focus)) people.add(focus.label);
    const entering = !!partner && partner.label !== wasPartner?.label;
    const madeContact = !!speaker && !!lastVoice && speaker.label !== lastVoice.label && index - lastSpoke <= 2;
    const listener = speaker && partner && people.size === 1 && !crowd.test(row.text)
      ? isPlayer(speaker) ? partner : player
      : null;
    const directAddress = !!listener && (/[你您]/.test(row.text) || row.text.includes(listener.label));
    run = speaker && speaker.label === lastVoice?.label && lastSpoke === index - 1 ? run + 1 : 1;

    function shot(frame: Framing, actor: StagePortrait | null, reason: string): Shot {
      const npc = actor && !isPlayer(actor) ? actor : partner;
      return {
        frame,
        target: actor ? isPlayer(actor) ? 'user' : 'npc' : 'scene',
        subject: actor?.label ?? (npc ? '两人' : '场景'),
        reason,
        npc,
      };
    }
    const neutral = (reason: string) => shot(partner ? 'two' : 'wide', null, reason);
    const result = (A: Shot, B = A, C = A): CameraBeat => {
      const dark = danger.test(row.text) || (!!speech && challenge.test(row.text)) ||
        (row.mood === 'angry' && row.moodConfidence >= .75);
      const hold = !dark && afterDark && action;
      const tide = dark || hold ? 'dark' : index === 0 || arrival ? 'ebb' : 'flood';
      const why = dark ? '明确的冲突或追问，转入暗潮'
        : hold ? '紧接冲突的动作，保留一拍暗潮'
        : index === 0 ? '开场先退潮，再展开正文'
        : arrival ? '角色首次入场，退潮展示全身'
        : '平稳阅读，保持水位';
      const D = shot(partner ? 'two' : 'wide', null, why);
      afterDark = dark;
      if (speaker) {
        lastVoice = speaker;
        lastSpoke = index;
      }
      previousC = C;
      return { speaker, mappedFocus: row.focusSpeaker ?? null, shots: { A, B, C, D }, tide };
    };

    if (row.presentation === 'cameo') return result(neutral('客串沿用专属演出'));
    if (row.mapKind === 'sfx') return result(neutral('音效段保留场景'));
    if (namedFocus && !focus?.src) return result(neutral('标注焦点没有可用立绘'));
    if (!speaker) {
      const base = neutral(index === 0 ? '先交代地点与人物' : '旁白保留在场关系');
      if (row.kind !== 'narration') return result(neutral('发言人不明确，保留场景'));
      if ((action || explicit) && focus?.src) {
        const detail = shot('close', focus, namedFocus ? '正文指定了动作焦点' : '动作描写指向这个角色');
        lastReaction = index;
        return result(shot('medium', focus, '动作主体进入中景'), detail, detail);
      }
      return result(base);
    }
    if (!speaker.src) return result(neutral('发言人没有可用立绘'));

    const A = entering ? neutral('新人物入场，先交代站位')
      : row.text.length >= 38 || run >= 2 ? shot('close', speaker, run >= 2 ? '连续发言，推近说话人' : '长句跟随说话人')
      : shot('medium', speaker, '跟随当前发言人');
    if (explicit) {
      const directed = shot('close', explicit, '台词标签明确指定另一人');
      lastReaction = index;
      return result(A, directed, directed);
    }
    if (entering) return result(A);
    if (people.size > 1 || crowd.test(row.text)) {
      const safe = neutral('多方交谈，听者不唯一');
      return result(A, safe, safe);
    }
    if (!listener?.src) return result(A);
    if (!madeContact && !directAddress) {
      const safe = neutral('没有明确接话或称呼');
      return result(A, safe, run > 1 || row.text.length >= 38 ? A : safe);
    }

    const B = shot('close', listener, madeContact ? '两人刚刚接话，观察听者' : '直接称呼在场的另一人');
    if (previousC?.target !== 'scene' && previousC?.subject === speaker.label && lastReaction === index - 1) {
      return result(A, B, shot(previousC.frame, speaker, '听者接着开口，留在原机位'));
    }
    if (turn.test(row.text) && index - lastReaction > 1) {
      lastReaction = index;
      return result(A, B, shot('over', listener, '双人问答或转折，越过发言人看听者'));
    }
    return result(A, B, row.text.length >= 38 || run > 1 ? A : neutral('日常短句，留给两人'));
  });
}
