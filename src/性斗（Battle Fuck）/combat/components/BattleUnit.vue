<template>
  <section
    class="duel-unit"
    :class="[isEnemy ? 'is-enemy' : 'is-player', `unit-phase-${turnState.phase}`]"
    :aria-label="`${isEnemy ? '对手' : '玩家'}：${character.name}`"
  >
    <div class="duel-standee" :class="combatReaction ? `reaction-${combatReaction.type}` : undefined">
      <span v-if="combatReaction" :key="combatReaction.key" class="duel-reaction-label" role="status">{{
        combatReaction.label
      }}</span>
      <span class="duel-ground-shadow" aria-hidden="true"></span>
      <img
        v-if="portraitAvailable"
        class="duel-standee-image"
        :src="portraitUrl"
        :alt="character.name"
        @error="handlePortraitError"
      />
      <div v-else class="duel-portrait-placeholder">
        <i class="fas fa-user" aria-hidden="true"></i><span>{{ character.name }}</span
        ><small>立绘暂不可用</small>
      </div>
      <span class="duel-unit-tag" aria-hidden="true"
        >{{ isEnemy ? 'TARGET' : 'PLAYER' }}<b>{{ isEnemy ? '02' : '01' }}</b></span
      >
    </div>

    <div class="duel-hud">
      <svg class="duel-hud-chassis" viewBox="0 0 640 220" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient :id="`${hudId}-shell`" x1="0" y1="0" x2=".8" y2="1">
            <stop stop-color="#285775" />
            <stop offset=".55" stop-color="#173c57" />
            <stop offset="1" stop-color="#102b43" />
          </linearGradient>
          <linearGradient :id="`${hudId}-deck`" x1="0" y1="0" x2="0" y2="1">
            <stop stop-color="#ffffff" />
            <stop offset="1" stop-color="#e6f2f9" />
          </linearGradient>
        </defs>
        <path class="hud-underwing" d="M192 16H639L614 88H167Z" />
        <path class="hud-shell" :fill="`url(#${hudId}-shell)`" d="M195 8H634L610 82H170Z" />
        <path class="hud-shell-facet" d="M195 8H431L363 82H170Z" />
        <g :fill="`url(#${hudId}-deck)`">
          <path class="hud-deck" d="M180 88H607L596 126H167Z" />
          <path class="hud-deck" d="M171 130H596L585 168H158Z" />
          <path class="hud-deck" d="M162 172H585L574 210H173L150 188Z" />
        </g>
        <path class="hud-rim" d="M199 13H622M174 126H589M165 168H578M177 210H567" />
        <path class="hud-spine" d="M196 8H262M615 15 597 70M574 182 567 204" />
        <path class="hud-link" d="m163 90 20 20-20 20" />
        <path class="hud-notch" d="m513 215 5-5h34l-5 5Z" />
        <g class="hud-calibration">
          <path d="m197 214 3-3m5 3 3-3m5 3 3-3M292 13h35m5 0h9" />
          <circle cx="155" cy="110" r="2" />
        </g>
      </svg>
      <button
        class="duel-avatar-button"
        type="button"
        :aria-expanded="statsExpanded"
        :aria-label="`${character.name}的属性`"
        @click="statsExpanded = !statsExpanded"
        @keydown.esc.stop="statsExpanded = false"
      >
        <span class="duel-avatar-index" aria-hidden="true">{{ isEnemy ? '02' : '01' }}</span>
        <span class="duel-avatar-diamond" :class="{ 'is-default-player-portrait': isDefaultPlayerPortrait }">
          <img v-if="portraitAvailable" :src="portraitUrl" alt="" />
          <i v-else class="fas fa-user" aria-hidden="true"></i>
        </span>
        <small>
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M6 2H2v4m8-4h4v4M2 10v4h4m8-4v4h-4M6 8h4M8 6v4" />
          </svg>
          <span>{{ statsExpanded ? '收起属性' : '查看属性' }}</span>
        </small>
      </button>
      <div class="duel-hud-body">
        <div class="duel-hud-label">
          <span class="duel-link-state"><i aria-hidden="true"></i>{{ isEnemy ? 'TARGET LOCK' : 'PLAYER LINK' }}</span>
          <div class="duel-level-badge" :aria-label="`等级 ${character.stats.level}`">
            <small>LV.</small><b>{{ character.stats.level }}</b>
          </div>
        </div>
        <h2 class="duel-unit-name" :title="character.name">{{ character.name }}</h2>
        <EnemyTraitBadges v-if="isEnemy" class="duel-traits" :trait-items="traitItems" />
        <div class="duel-resource-bars">
          <ProgressBar
            :value="character.stats.currentEndurance"
            :max="character.stats.maxEndurance"
            color="green"
            label="体力"
            code="EN"
            :show-value="true"
          />
          <ProgressBar
            :value="character.stats.currentPleasure"
            :max="character.stats.maxPleasure"
            color="pink"
            label="快感"
            code="PL"
            :show-value="true"
          />
          <ProgressBar
            :value="character.stats.climaxCount"
            :max="character.stats.maxClimaxCount"
            color="purple"
            label="高潮"
            code="CL"
            segmented
            :show-value="true"
          />
          <span
            v-for="popup in resourcePopups"
            :key="popup.id"
            class="duel-resource-popup"
            :class="[popup.resource, popup.delta > 0 ? 'gain' : 'loss']"
            :style="{ '--popup-offset': `${popup.offset}px`, '--popup-delay': `${popup.delay}ms` }"
            aria-hidden="true"
            >{{ popup.delta > 0 ? '+' : '' }}{{ popup.delta }}</span
          >
        </div>
      </div>
      <div
        v-if="isEnemy && turnState.phase === 'playerInput' && enemyIntention"
        class="duel-intention"
        aria-label="敌方行动预告"
      >
        <i class="fas fa-triangle-exclamation" aria-hidden="true"></i><span>敌方预告</span
        ><strong>{{ enemyIntention.name }}</strong>
      </div>
    </div>
    <Transition name="duel-inspect">
      <section
        v-if="statsExpanded"
        class="duel-stats-popup"
        :aria-label="`${character.name}的属性详情`"
        @keydown.esc.stop="statsExpanded = false"
      >
        <svg class="duel-stats-chassis" viewBox="0 0 420 210" preserveAspectRatio="none" aria-hidden="true">
          <path class="inspect-shell" d="M18 2H418L402 208H2Z" />
          <path class="inspect-rim" d="M22 7H407M395 196l-1 6H15" />
          <path class="inspect-accent" d="M20 2H90M407 165l-3 39h-48" />
        </svg>
        <div class="duel-stats-heading">
          <div class="duel-stats-title">
            <small>{{ isEnemy ? 'TARGET ANALYSIS' : 'PLAYER ANALYSIS' }}</small>
            <strong :title="character.name">{{ character.name }}<span> / 属性</span></strong>
          </div>
          <button type="button" aria-label="关闭属性" @click="statsExpanded = false">×</button>
        </div>
        <div class="duel-stats-body" tabindex="0" aria-label="属性与状态列表">
          <StatsPanel :stats="character.stats" :status-effects="character.statusEffects" compact />
        </div>
        <div class="duel-stats-footer" aria-hidden="true">
          <span><i></i> LIVE PARAMETERS</span><b>06</b>
        </div>
      </section>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import EnemyTraitBadges from '../../shared/EnemyTraitBadges.vue';
import type { EnemyTraitDefinition } from '../traitSystem';
import { resolveFullbodyPortraitProfile } from '../portrait-registry';
import type { Character, Skill, TurnState } from '../types';
import ProgressBar from './ProgressBar.vue';
import StatsPanel from './StatsPanel.vue';

const props = defineProps<{
  character: Character;
  isEnemy: boolean;
  turnState: TurnState;
  enemyIntention: Skill | null;
  combatReaction?: {
    key: number;
    type: 'item-use' | 'item-hit' | 'status-block' | 'status-self-hit';
    label: string;
  } | null;
  traitItems?: Pick<EnemyTraitDefinition, 'id' | 'name' | 'rarity' | 'description'>[];
  resourcePopups?: Array<{
    id: number;
    resource: 'stamina' | 'pleasure';
    delta: number;
    delay: number;
    offset: number;
  }>;
}>();
const hudId = `duel-hud-${useId()}`;
const statsExpanded = ref(false);
const portraitFailed = ref(false);
const portraitUrl = computed(() => {
  // Both sides use the full-body gallery, including named players and boss phases.
  const fullbody = resolveFullbodyPortraitProfile(props.character.name)?.portraitUrl;
  if (fullbody) return fullbody;
  const current = props.character.avatarUrl || '';
  return current.includes('/全身立绘/') || current.includes(`/${encodeURIComponent('全身立绘')}/`) ? current : '';
});
const portraitAvailable = computed(() => Boolean(portraitUrl.value) && !portraitFailed.value);
const isDefaultPlayerPortrait = computed(() => {
  const name = '男主_黑西装校服_普通学生';
  return portraitUrl.value.includes(name) || portraitUrl.value.includes(encodeURIComponent(name));
});
function handlePortraitError() {
  portraitFailed.value = true;
}
watch(portraitUrl, () => {
  portraitFailed.value = false;
});
</script>

<style lang="scss" scoped>
.duel-traits {
  position: absolute;
  bottom: calc(100% - 10px);
  left: 0;
  right: 25%;
  width: auto;
  margin: 0;
  flex-wrap: nowrap;
  z-index: 8;
  :deep(.trait-badge-wrap) {
    min-width: 0;
    flex: 0 1 auto;
  }
  :deep(.trait-badge) {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.duel-reaction-label {
  position: absolute;
  top: 30%;
  left: 25%;
  z-index: 10;
  padding: 0.4rem 0.8rem;
  border-radius: 0.35rem;
  background: #173c57;
  color: white;
  animation: reaction-pop 0.7s ease both;
}
.reaction-item-hit,
.reaction-status-self-hit {
  animation: reaction-hit 0.4s ease;
}
@keyframes reaction-pop {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes reaction-hit {
  25%,
  75% {
    filter: brightness(1.4);
  }
  50% {
    transform: translateX(5px);
  }
}
@media (prefers-reduced-motion: reduce) {
  .duel-standee,
  .duel-reaction-label {
    animation: none;
  }
}
</style>
