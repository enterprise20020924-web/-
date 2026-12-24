<template>
  <div v-if="boss.isBossFight || line" class="a39-interrupt" :data-boss="boss.bossId">
    <button
      v-if="boss.bossId === 'eden'"
      type="button"
      class="a39-counter console"
      :class="{ 'is-urgent': remaining <= 2, 'is-armed': binding }"
      :aria-label="'倒计时 ' + remaining + ' 回合，查看规则'"
      @click="toggle"
    >
      <svg
        class="a39-pad"
        viewBox="0 0 74 51"
        fill="none"
        stroke="currentColor"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M27 8 19 6Q10 4 7 16L2 38Q0 49 9 48l16-13h24l16 13q9 1 7-10l-5-22Q64 4 55 6L47 8Z" fill="#272253" />
        <path d="M15 21h12m-6-6v12m12-9h8" />
        <circle cx="53" cy="17" r="2.5" fill="#ff5069" stroke="none" />
        <circle cx="59" cy="23" r="2.5" fill="#58f7ff" stroke="none" />
        <circle cx="47" cy="23" r="2.5" fill="#ffcd63" stroke="none" />
      </svg>
      <span class="a39-stars">
        <svg
          v-for="i in EDEN.turns"
          :key="i"
          viewBox="0 0 28 28"
          class="a39-pixel"
          :class="{
            lit: i <= remaining,
            fading: binding && i > afterBind && i <= remaining,
            refuel: critical && i > remaining && i <= recharged,
          }"
          :aria-label="'星标 ' + i"
        >
          <path d="m14 1 4 8 9 2-6 6 2 10-9-5-9 5 2-10-6-6 9-2Z" fill="currentColor" />
          <path d="m14 4 1 8-10-1 6-1Z" fill="#fff8cf" opacity=".88" />
        </svg>
      </span>
      <strong>{{ remaining }}</strong>
      <span class="a39-hint">{{ hint }}</span>
    </button>
    <button v-else-if="boss.bossId === 'heisaki'" type="button" class="a39-counter debt" @click="toggle">
      <ArenaIcon name="special" />债务 <b>{{ boss.heisakiDebt }}</b>
      <span class="a39-hint" :class="{ 'at-risk': due }"
        >{{ debtExtra ? '透支 +' + debtExtra + ' · ' : ''
        }}{{ due ? '将触发清算' : '下次利息 +' + accrual(projectedDebt) }}</span
      >
    </button>
    <button v-else-if="boss.bossId === 'muxinlan'" type="button" class="a39-counter mirror" @click="toggle">
      <ArenaIcon :name="boss.currentPhase === 2 ? 'lock' : 'special'" />
      {{ ['代行机体', '镜面封印', '镜面破碎'][boss.currentPhase - 1] }} {{ boss.currentPhase }} / 3
      <span v-if="boss.currentPhase === 2" class="a39-hint">道具与投降已封印</span>
    </button>
    <button v-else-if="boss.bossId === 'zhuangFangyi'" class="a39-counter tide" type="button" @click="toggle">
      <svg viewBox="0 0 38 22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M2 10Q11-2 19 8T36 6M2 17Q11 5 19 15T36 13" />
      </svg>
      潮位 {{ boss.zhuangFangyiTideLevel }} / {{ TIDE.limit }}
      <span class="a39-hint" :class="{ 'at-risk': tideWarning }">{{
        tideWarning
          ? '下次倒灌 · 束缚无法阻止'
          : boss.zhuangFangyiTideLevel === TIDE.limit
            ? '已倒灌 · 下次重新涨潮'
            : '束缚无法阻止倒灌'
      }}</span>
    </button>
    <span v-else-if="boss.bossId === 'agnes'" class="a39-counter debt">卡路里 {{ boss.agnesCalories }}</span>
    <span v-else-if="boss.bossId === 'elizabeth' && boss.elizabethCurrentCommand" class="a39-counter mirror">
      {{ boss.elizabethCurrentCommand === 'kneel' ? '跪拜指令' : '献礼指令' }}
    </span>
    <div v-if="detail" class="a39-veil" @click.self="detail = false">
      <section role="dialog" aria-label="对手规则" class="a39-panel">
        <header>
          <h2>{{ model.enemy.name }}</h2>
          <button type="button" aria-label="关闭规则" @click="detail = false"><ArenaIcon name="close" /></button>
        </header>
        <div class="a39-rule-copy">{{ rule }}</div>
      </section>
    </div>
    <button
      v-if="line && !covered"
      :key="line.text"
      type="button"
      class="a39-quote"
      :disabled="!isDialogueSkippable"
      @click="skipDialogue"
    >
      <strong>{{ line.speaker }}</strong>
      <span>{{ line.text }}</span>
      <ArenaIcon v-if="isDialogueSkippable" name="next" />
    </button>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  bossState as boss,
  currentDialogue as line,
  isDialogueSkippable,
  skipDialogue,
  getEdenSlothDescription,
  getHeisakiGreedDescription,
} from '../bossSystem';
import { EDEN, TIDE, afterEdenTurn, afterEdenCritical, accrual } from '../encounterRules';
import type { ActionView, StageProps, Forecast } from './stage-types';
import ArenaIcon from './ArenaIcon.vue';

const props = defineProps<{
  model: StageProps;
  choice?: ActionView;
  covered: boolean;
  timeout: boolean;
  forecast?: Forecast;
}>();
const emit = defineEmits<{ detail: [shown: boolean] }>();
const detail = ref(false);
function toggle() {
  detail.value = !detail.value;
}
const remaining = computed(() => (props.timeout ? 0 : boss.edenCountdown));
const action = computed(() => props.choice?.command);
const skill = computed(() => (action.value?.kind === 'skill' ? action.value.value : null));
const binding = computed(() => !!skill.value && (props.model.bindsTarget(skill.value) || !!props.forecast?.bind));
const critical = computed(
  () =>
    !!props.forecast?.count &&
    props.forecast.crit > 0 &&
    ((skill.value?.data?.critModifier ?? 0) > 0 || props.forecast.crit === 100),
);
const afterBind = computed(() => afterEdenTurn(remaining.value, true));
const recharged = computed(() => afterEdenCritical(remaining.value));
const tideWarning = computed(() => boss.zhuangFangyiTideLevel === TIDE.limit - 1);
const hint = computed(() => {
  if (props.timeout) return '倒计时结束';
  if (binding.value) return '束缚生效后 −' + (EDEN.bindCost + EDEN.turnCost);
  if (critical.value) return '暴击回充至 ' + recharged.value;
  return boss.edenSleeping
    ? '沉睡 · 耐力 ×' + EDEN.stamina + ' 冷却 +' + EDEN.cooldown
    : '已苏醒 · 每回合 −' + EDEN.defenseDecay + '%';
});
const debtExtra = computed(() =>
  skill.value ? Math.max(0, (props.choice?.cost ?? 0) - props.model.player.stats.currentEndurance) : 0,
);
const projectedDebt = computed(() => boss.heisakiDebt + debtExtra.value);
const due = computed(
  () =>
    projectedDebt.value + accrual(projectedDebt.value) + props.model.player.stats.currentPleasure >
    props.model.player.stats.maxPleasure,
);
const rule = computed(() => {
  switch (boss.bossId) {
    case 'eden':
      return getEdenSlothDescription();
    case 'heisaki':
      return getHeisakiGreedDescription();
    case 'zhuangFangyi':
      return (
        '对手行动前潮位上升。潮位达到 ' +
        TIDE.limit +
        ' 时触发龙渊倒灌，伤害为快感上限的 ' +
        Math.round(TIDE.impact * 100) +
        '%。束缚无法阻止倒灌。'
      );
    case 'muxinlan':
      return '第二阶段封印道具和投降。进入第三阶段时解除。';
  }
  return '';
});
watch(detail, shown => emit('detail', shown));
watch(
  [line, () => props.covered],
  ([current, covered]) => {
    if (current && !covered) props.model.journal.speak(current.speaker, current.text);
  },
  { flush: 'post', immediate: true },
);
function dismiss() {
  if (!detail.value) return false;
  detail.value = false;
  return true;
}
defineExpose({ dismiss });
</script>
