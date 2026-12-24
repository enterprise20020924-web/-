import { reactive } from 'vue';
import type { Character } from '../types';
import type { CameraCut, Subject } from './framing';
import type { AttackCue, Side } from './stage-types';
import type { applyPostBattlePlayerRecovery } from '../combatPersistence';

export interface RewardReceipt {
  experience: number;
  firstWin: boolean;
  levels: number;
  credit: number;
  items: string[];
  recovery: Awaited<ReturnType<typeof applyPostBattlePlayerRecovery>>;
}
export interface KeyFrame {
  turn: number;
  side: Side;
  type:
    | 'strike'
    | 'countdown'
    | 'escape'
    | 'awakening'
    | 'change'
    | 'standby'
    | 'equipment'
    | 'defense'
    | 'concede'
    | 'tide'
    | 'deadline'
    | 'tribute'
    | 'contract';
  actor: string;
  title: string;
  detail: string;
  framing: CameraCut;
  subject?: Subject;
  priority: number;
}
export type Verdict = 'victory' | 'defeat' | 'draw_escape' | 'stopped';
export function reportSide(phase: string, escaped: boolean, stopped: boolean): Side {
  return phase === 'victory' && !escaped && !stopped ? 'player' : 'enemy';
}
export const responses = {
  victory: ['见好就收', '保持强势', '留些情面', '当众调侃'],
  defeat: ['坦然认输', '心有不甘', '嘴硬到底', '记下这笔'],
  draw_escape: ['目送离开', '约定再战'],
  stopped: [],
} as const;
export interface MatchReport {
  turn: number;
  peaks: Record<Side, number>;
  pressure: { turn: number; player: number; enemy: number }[];
  reversal: number;
  frames: KeyFrame[];
  speech: { speaker: string; text: string }[];
  stance: string;
  receipt: RewardReceipt;
  stopped: boolean;
}
export function createMatchRecord(getSubject?: (side: Side) => Subject) {
  const record = reactive<MatchReport>({
    turn: 1,
    peaks: { player: 0, enemy: 0 },
    pressure: [],
    reversal: 0,
    frames: [],
    speech: [],
    stance: '',
    stopped: false,
    receipt: { experience: 0, firstWin: false, levels: 0, credit: 0, items: [], recovery: null },
  });
  let lead = 0,
    closed = false;
  let strike: { frame: KeyFrame; target: Side } | undefined;
  function observe(player: Character, enemy: Character, turn: number, resetting = false) {
    if (closed) return;
    record.turn = turn;
    const ratio = (unit: Character) =>
      Math.min(100, Math.max(0, Math.floor((100 * unit.stats.currentPleasure) / Math.max(1, unit.stats.maxPleasure))));
    const a = ratio(player),
      b = ratio(enemy);
    record.peaks.player = Math.max(record.peaks.player, a);
    record.peaks.enemy = Math.max(record.peaks.enemy, b);
    if (!record.pressure.length) record.pressure.push({ turn: 0, player: a, enemy: b });
    const last = record.pressure.at(-1)!;
    if (turn === last.turn) {
      last.player = Math.max(last.player, a);
      last.enemy = Math.max(last.enemy, b);
    } else record.pressure.push({ turn, player: a, enemy: b });
    if (resetting) {
      lead = 0;
      return;
    }
    const difference = b - a;
    if (
      strike &&
      strike.frame.turn === turn &&
      Math.min(a, b) >= 90 &&
      Math.max(a, b) < 100 &&
      strike.frame.priority < 87
    ) {
      strike.frame.priority = 87;
      saveFrame(strike.frame);
    }
    if (Math.abs(difference) > 12) {
      const now = Math.sign(difference);
      if (lead && lead !== now) record.reversal = turn;
      lead = now;
    }
  }
  function capture(event: KeyFrame) {
    if (closed) return;
    strike = undefined;
    saveFrame({ ...event, subject: getSubject?.(event.side) });
  }
  function saveFrame(event: KeyFrame) {
    const old = record.frames.filter(f => f.title !== event.title || f.type !== event.type || f.side !== event.side);
    record.frames = [event, ...old].sort((a, b) => b.priority - a.priority || b.turn - a.turn).slice(0, 3);
  }
  function action(turn: number, unit: Character, event: AttackCue) {
    if (closed) return;
    const hit = event.hits?.filter(s => !s.isDodged).length ?? 0;
    const note = event.isDodged
      ? '被完全闪避'
      : [
          event.self ? '误伤自身' : '',
          event.isCritical ? '暴击' : '',
          event.isPartialDodge ? '部分闪避' : '',
          (event.hits?.length ?? 0) > 1 ? '命中 ' + hit + ' / ' + event.hits!.length + ' 段' : '',
          event.damage ? '造成 ' + Math.round(event.damage) + ' 点伤害' : '',
        ]
          .filter(Boolean)
          .join('，');
    const frame: KeyFrame = {
      turn,
      side: event.attacker,
      type: 'strike',
      actor: unit.name,
      title: event.skillName,
      subject: getSubject?.(event.attacker),
      detail: note || '使用「' + event.skillName + '」',
      framing: event.isCritical ? 'eyes' : 'bust',
      priority:
        (event.damage ? 32 : 18) +
        (event.isCritical ? 13 : 0) +
        (event.isPartialDodge ? 5 : 0) +
        Math.min(16, event.damage * 0.035),
    };
    strike =
      event.damage > 0
        ? { frame, target: event.self ? event.attacker : event.attacker === 'enemy' ? 'player' : 'enemy' }
        : undefined;
    saveFrame(frame);
  }
  function confirmStrike(target: Side, turn: number) {
    if (!strike || closed || strike.target !== target || strike.frame.turn !== turn) return;
    strike.frame.priority = Math.max(strike.frame.priority, record.reversal === turn ? 93 : 75);
    saveFrame(strike.frame);
  }
  function speak(speaker: string, text: string) {
    if (closed || !text || record.speech.some(v => v.speaker === speaker && v.text === text)) return;
    const recent = record.speech;
    record.speech = recent.length >= 2 ? [recent[0], { speaker, text }] : [...recent, { speaker, text }];
  }
  function settle(turn: number, stopped: boolean) {
    closed = true;
    record.turn = turn;
    record.stopped = stopped;
  }
  return { record, observe, capture, action, confirmStrike, speak, settle };
}
export type MatchJournal = ReturnType<typeof createMatchRecord>;
export function decisiveFrame(record: MatchReport) {
  return record.frames[0];
}
export function summaryText(frame: KeyFrame) {
  return (
    '第 ' +
    frame.turn +
    ' 回合，' +
    frame.actor +
    '「' +
    frame.title +
    '」' +
    (frame.detail ? '，' + frame.detail : '') +
    '。'
  );
}
export function turningPoint(outcome: Verdict, match: MatchReport) {
  const turn = match.reversal ? '第 ' + match.reversal + ' 回合，场上形势反转。' : '';
  const close =
    outcome === 'victory' && match.peaks.player >= 90
      ? '你在临界边缘拿下了这场胜利。'
      : outcome === 'defeat' && match.peaks.enemy >= 90
        ? '你也曾把对手逼到临界。'
        : '';
  return turn + close;
}
export function momentum(outcome: Verdict, match?: MatchReport) {
  if (outcome === 'stopped' || match?.stopped) return '剧情中止了对战，双方按中止时的处境接续。';
  const tail =
    outcome === 'draw_escape'
      ? '对手在败局确定前撤离，本场平局。'
      : outcome === 'victory'
        ? '主角取胜。'
        : '主角落败。';
  if (!match) return tail;
  const warning =
    outcome === 'victory' && match.peaks.player >= 90
      ? '主角曾经濒临失守，最终险胜。'
      : outcome === 'defeat' && match.peaks.enemy >= 90
        ? '主角一度将对手逼到临界，最终落败。'
        : tail;
  const reversal = match.reversal ? '第 ' + match.reversal + ' 回合双方的临界压力发生反转。' : '';
  return '主角快感峰值 ' + match.peaks.player + '%，对手峰值 ' + match.peaks.enemy + '%。' + reversal + warning;
}
