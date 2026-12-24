import { onBeforeUnmount, shallowRef, ref, watch } from 'vue';
import type { StageProps, AttackCue, Side, FireStyle } from './stage-types';
import { arenaClock as clock } from './clock';

export type Decision =
  | 'break'
  | 'unyielding'
  | 'eden'
  | 'deadline'
  | 'tide'
  | 'undertow'
  | 'mirror'
  | 'release'
  | 'transition'
  | 'withdraw'
  | 'vacuum'
  | 'survive';
export type Hit = NonNullable<AttackCue['hits']>[number];
export type Interruption = 'eden' | 'mirror' | 'tide' | 'gold' | '';
export interface SceneCue {
  id: number;
  side: Side;
  style: FireStyle;
  rank: number;
  decision?: Decision;
  name: string;
  label: string;
  critical: boolean;
  hits: Hit[];
  duration: number;
  charge?: [number, number];
  contract?: { rate: number; debt: number };
  self?: boolean;
}
const effects: Record<Decision, [string, string]> = {
  break: ['决胜', 'CLIMAX BREAK'],
  unyielding: ['不屈意志', '防线重整'],
  survive: ['坚持', '抵住临界'],
  eden: ['苏醒', '伊甸芙宁'],
  deadline: ['GAME OVER', '倒计时归零'],
  mirror: ['镜面封印', '道具与投降封印'],
  release: ['破镜', '封印解除'],
  transition: ['转阶段', ''],
  tide: ['潮汐更迭', ''],
  undertow: ['龙渊倒灌', '潮位已满'],
  withdraw: ['撤离', '山田花子'],
  vacuum: ['双临界', ''],
};
const attackStyle: Record<string, FireStyle> = {
  身份压制: 'spirit',
  意志压制: 'spirit',
  魅影回声: 'charm',
  星火不灭: 'charm',
};
export function resolveStyle(attack: AttackCue, model: StageProps): FireStyle {
  const forced = attackStyle[attack.skillName];
  if (forced) return forced;
  const skill = attack.skill;
  if (!skill) return 'impact';
  if (
    !attack.isDodged &&
    ((attack.attacker === 'player' && model.bindsTarget(skill)) || skill.data?.buffs.some(b => b.type === 'bind'))
  )
    return 'bind';
  if (!attack.hits?.length && skill.data?.buffs.some(b => b.type === 'regen' || b.type === 'def_up')) return 'recover';
  const kind = skill.data?.type ?? skill.type;
  if (kind === 'charm' || skill.data?.damageFormula?.[0]?.source === 'charm') return 'charm';
  if (kind === 'mental' || kind === 'debuff' || kind === 'buff' || kind === 'support') return 'spirit';
  if (kind === 'control') return 'bind';
  return 'impact';
}
export function summarizeExchange(event: AttackCue) {
  if (event.self) return '';
  const hits = event.hits ?? [];
  const count = hits.length;
  const partial = hits.filter(hit => hit.isPartiallyDodged).length;
  const landed = hits.filter(hit => !hit.isDodged).length;
  const crit = hits.filter(hit => hit.isCritical).length;
  if (event.isDodged) return count > 1 ? '一连 ' + count + ' 段，全躲开了喵！' : '好险，刚好躲过！';
  if (partial) return count === 1 ? '擦过去了！只吃到一半伤害。' : partial + ' 段只打中一半，稳住了！';
  if (crit === count && count > 1) return count + ' 段全暴击！你们看清了吗？';
  if (crit)
    return count > 1 ? '命中 ' + landed + ' 段，其中 ' + crit + ' 段暴击！' : '「' + event.skillName + '」打出暴击！';
  return '';
}
export function createDirector(model: StageProps) {
  const cue = shallowRef<SceneCue>();
  const contact = shallowRef<{ hit: Hit; index: number }>();
  const commentary = ref(''),
    cutOff = ref<Interruption>('');
  let active = Promise.resolve(),
    settle: (() => void) | undefined;
  let order = 0,
    commentTimer = 0,
    intercepted = false;
  const handles: number[] = [];
  function resetTimeline() {
    handles.forEach(clock.cancel);
    handles.length = 0;
    cue.value = undefined;
    contact.value = undefined;
    if (cutOff.value) {
      commentary.value = '';
      cutOff.value = '';
    }
  }
  function clear() {
    resetTimeline();
    settle?.();
    settle = undefined;
  }
  function advance(fn: () => void, at: number) {
    handles.push(clock.later(fn, at));
  }
  function announce(text: string) {
    clock.cancel(commentTimer);
    commentary.value = text;
    if (text) commentTimer = clock.later(() => (commentary.value = ''), 1350);
  }
  function interrupt(mode: Interruption) {
    if (!mode || intercepted || !commentary.value) return;
    intercepted = true;
    cutOff.value = mode;
    clock.cancel(commentTimer);
    advance(
      () => {
        commentary.value = '';
        cutOff.value = '';
      },
      model.motionReduced ? 100 : 422,
    );
  }
  function hitAt(hit: Hit, index: number, at: number) {
    advance(() => {
      contact.value = { hit, index };
    }, at);
  }
  type Plan = Omit<SceneCue, 'id'>;
  function present(spec: Plan) {
    const reduced = model.motionReduced;
    const duration = reduced ? (spec.decision ? 300 : 163) : spec.duration;
    cue.value = { ...spec, id: ++order, duration };
    if (spec.decision) {
      const kind = spec.decision;
      if (['eden', 'deadline', 'mirror', 'undertow', 'tide'].includes(kind) && !intercepted) {
        if (!commentary.value)
          commentary.value =
            kind === 'deadline'
              ? '最后一颗星也熄灭了！'
              : kind === 'undertow' || kind === 'tide'
                ? '潮位还在涨！'
                : kind === 'mirror'
                  ? '镜面那边还有人？'
                  : '裁决要落下了，等等……';
        interrupt(kind === 'mirror' ? 'mirror' : kind === 'undertow' || kind === 'tide' ? 'tide' : 'eden');
      }
    }
    const delay = reduced ? 0 : spec.critical ? 187 : 53;
    spec.hits.forEach((hit, index) =>
      hitAt(hit, index, delay + Math.floor(((duration - delay) * 0.78 * index) / spec.hits.length)),
    );
    advance(clear, duration);
  }
  function animate(spec: Plan) {
    if (cue.value && cue.value.rank > spec.rank) return active;
    const previous = cue.value;
    const index = contact.value ? contact.value.index + 1 : 0;
    // Keep the real contacts in the wind-up. At the decision we can finish the
    // current shot early, but never invent hits or play a second attack.
    if (spec.decision && spec.rank === 6 && previous && !previous.decision && previous.hits.length > index) {
      const rest = previous.hits.slice(index);
      handles.forEach(clock.cancel);
      handles.length = 0;
      cue.value = { ...previous, rank: spec.rank };
      const intro = model.motionReduced ? 54 : Math.min(325, (previous.critical ? 139 : 72) + rest.length * 54);
      rest.forEach((hit, i) => hitAt(hit, index + i, Math.floor((intro * (i + 0.28)) / (rest.length + 0.35))));
      if (spec.decision === 'eden') spec.charge = previous.charge;
      advance(() => {
        resetTimeline();
        present(spec);
      }, intro);
      return active;
    }
    clear();
    active = new Promise(resolve => {
      settle = resolve;
    });
    present(spec);
    return active;
  }
  function playAttackSequence(attack: AttackCue) {
    model.journal.action(model.turnState.currentTurn, model[attack.attacker], attack);
    const critical = !!attack.isCritical;
    announce(summarizeExchange(attack));
    const label = attack.self
      ? '误伤自身'
      : attack.isDodged
        ? '完全闪避'
        : attack.isPartialDodge
          ? '部分闪避'
          : critical
            ? '暴击'
            : '';
    const hits = attack.hits ?? [];
    void animate({
      side: attack.attacker,
      style: resolveStyle(attack, model),
      name: attack.skillName,
      label,
      critical,
      hits,
      self: attack.self,
      duration: critical ? 828 : Math.min(630, 437 + 38 * Math.max(1, hits.length)),
      rank: critical || attack.isDodged ? 4 : 3,
    });
  }
  function cueAction(name: string, label: string, style: FireStyle = 'impact', amount = 0, side: Side = 'player') {
    if (!cue.value) announce('');
    return animate({
      side,
      style,
      name,
      label,
      critical: false,
      rank: 3,
      hits: amount ? [{ damage: amount, isCritical: false, isDodged: false }] : [],
      duration: 490,
    });
  }
  function recharge(from: number, to: number) {
    if (!cue.value || cue.value.decision || cue.value.rank === 6) return;
    cue.value = { ...cue.value, charge: [from, to], rank: 5 };
  }
  function contract(rate: number, debt: number) {
    if (!cue.value || cue.value.decision || cue.value.rank === 6) return;
    cue.value = { ...cue.value, contract: { rate, debt }, rank: 5 };
    if (!commentary.value && !intercepted) commentary.value = '这招下次要花多少耐力？';
    interrupt('gold');
  }
  function decision(kind: Decision, side: Side = 'enemy', text = '') {
    const [name, subtitle] = effects[kind];
    const rank = kind === 'vacuum' ? 3 : kind === 'undertow' ? 5 : 6;
    const duration =
      kind === 'eden'
        ? 1390
        : kind === 'deadline'
          ? 1480
          : kind === 'break' || kind === 'withdraw'
            ? 835
            : kind === 'vacuum'
              ? 1150
              : rank === 5
                ? 636
                : 842;
    return animate({
      side,
      style: 'spirit',
      name,
      label: text || subtitle,
      critical: false,
      hits: [],
      decision: kind,
      duration,
      rank,
    });
  }
  let shared = false,
    live = false;
  function start() {
    live = true;
    pressure();
  }
  function pressure() {
    const level = (side: Side) => model[side].stats.currentPleasure / Math.max(1, model[side].stats.maxPleasure);
    const p = level('player'),
      e = level('enemy');
    const max = Math.max(p, e);
    if (
      !live ||
      max >= 1 ||
      clock.paused.value ||
      model.turnState.phase !== 'playerInput' ||
      model.turnState.climaxTarget !== null
    )
      return;
    if (!shared && Math.min(p, e) >= 0.9 && !cue.value) {
      shared = true;
      void decision('vacuum');
    }
  }
  watch(
    () => [
      model.player.stats.currentPleasure,
      model.enemy.stats.currentPleasure,
      model.turnState.phase,
      clock.paused.value,
      cue.value?.id,
    ],
    pressure,
    { flush: 'post' },
  );
  watch(
    () => [model.playerBoundTurns, model.enemyBoundTurns] as const,
    ([p, e], [lastP, lastE]) => {
      const prev = cue.value;
      if (!prev || prev.decision || attackStyle[prev.name]) return;
      const bound = prev.side === 'player' ? e > lastE : p > lastP;
      if (bound) cue.value = { ...prev, style: 'bind' };
    },
    { flush: 'post' },
  );
  watch(
    () => model.motionReduced,
    v => {
      if (v && cue.value) clear();
    },
  );
  onBeforeUnmount(() => {
    clear();
    clock.cancel(commentTimer);
  });
  return {
    cue,
    commentary,
    cutOff,
    contact,
    playAttackSequence,
    cueAction,
    decision,
    recharge,
    contract,
    start,
    waitForAttackCue: () => active,
  };
}
