<template>
  <section
    v-if="parallelEvents.length > 0"
    :class="['bp-parallel-events-mirror', { 'is-collapsed': isParallelEventsCollapsed }]"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
    aria-labelledby="bp-parallel-events-title"
  >
    <EventBar :open="!isParallelEventsCollapsed" :count="parallelEvents.length" @click="emit('toggle-parallel')" />

    <EventFeed v-if="!isParallelEventsCollapsed" :rows="eventRows" />
  </section>

  <StandaloneSupportPanel
    v-if="choiceOptions.length > 0 || sexBattleChoiceEntry !== null || context.choice_analysis"
    kind="choices"
  >
    <section
      v-if="choiceOptions.length > 0"
      class="bp-choice-options-mirror"
      :inert="backgroundInert"
      :aria-hidden="backgroundInert ? 'true' : undefined"
      aria-labelledby="bp-choice-options-title"
    >
      <header class="bp-choice-options-header">
        <h3 id="bp-choice-options-title" class="bp-choice-options-title">行动选项</h3>
      </header>
      <div class="bp-choice-options-grid">
        <button
          v-for="entry in choiceOptions"
          :key="entry.key"
          type="button"
          :class="[
            'bp-choice-option-card',
            `is-${getChoiceOptionVariant(entry.displayIndex)}`,
            { 'is-selected': selectedChoiceOptionKey === entry.key },
          ]"
          :aria-label="`选择 ${entry.option.label}：${entry.option.text}`"
          :aria-pressed="selectedChoiceOptionKey === entry.key"
          @click="emit('select-choice', entry)"
        >
          <RouteArt :index="entry.displayIndex" />
          <b class="route-letter">{{ entry.option.label }}</b>
          <strong>{{ entry.option.text }}</strong>
        </button>
      </div>
    </section>

    <section
      v-if="sexBattleChoiceEntry !== null"
      class="bp-choice-sex-battle-panel"
      :inert="backgroundInert"
      :aria-hidden="backgroundInert ? 'true' : undefined"
      aria-label="选项 E 发起性斗"
    >
      <ChallengeRoute
        class="bp-choice-sex-battle-button"
        :chosen="selectedChoiceOptionKey === sexBattleChoiceEntry.key"
        :pending="launchingSexBattle"
        :text="sexBattleChoiceEntry.option.text"
        @pointerenter="prewarmBattleEntrance"
        @focus="prewarmBattleEntrance"
        @click="emit('select-sex-battle', sexBattleChoiceEntry)"
      />
    </section>
  </StandaloneSupportPanel>
  <StandaloneSupportPanel v-if="jsonPatchPanel !== null" kind="variables">
    <section
      :class="['bp-jsonpatch-panel', { 'is-collapsed': isJsonPatchPanelCollapsed }]"
      :inert="backgroundInert"
      :aria-hidden="backgroundInert ? 'true' : undefined"
      aria-labelledby="bp-jsonpatch-panel-title"
    >
      <header class="bp-jsonpatch-panel-header">
        <svg class="bp-change-wave" viewBox="0 0 40 34" fill="none" aria-hidden="true">
          <path d="m3 10 18-8 16 8-18 8Z" fill="currentColor" />
          <path d="m3 17 16 8 18-8M3 24l16 8 18-8" stroke="currentColor" stroke-width="3" />
        </svg>
        <h3 id="bp-jsonpatch-panel-title" class="bp-jsonpatch-panel-title">变量更新</h3>
        <span class="bp-jsonpatch-panel-count">
          {{ jsonPatchPanel.operations.length > 0 ? `${jsonPatchPanel.operations.length} 条` : '原文' }}
        </span>
        <button
          type="button"
          class="bp-jsonpatch-collapse-button"
          :aria-expanded="!isJsonPatchPanelCollapsed"
          aria-controls="bp-jsonpatch-panel-body"
          @click="emit('toggle-jsonpatch')"
        >
          <svg class="bp-change-tab" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
            <path d="M9 0H100L91 32H0Z" fill="var(--delta-tag)" />
          </svg>
          <span>{{ isJsonPatchPanelCollapsed ? '展开' : '收起' }}</span>
          <span class="bp-jsonpatch-collapse-icon" aria-hidden="true"></span>
        </button>
        <button
          v-if="jsonPatchPanel.operations.length > 0"
          type="button"
          class="bp-jsonpatch-audit-button"
          :disabled="jsonPatchAudit.status === 'checking'"
          @click="emit('audit-jsonpatch')"
        >
          <svg class="bp-change-tab" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
            <path d="M9 0H100L91 32H0Z" fill="var(--delta-paper)" stroke="var(--delta-key)" />
          </svg>
          {{ jsonPatchAudit.status === 'checking' ? '校对中' : '校对变量' }}
        </button>
      </header>
      <div v-if="!isJsonPatchPanelCollapsed" id="bp-jsonpatch-panel-body" class="bp-jsonpatch-panel-body">
        <div
          v-if="jsonPatchAudit.status !== 'idle'"
          :class="['bp-jsonpatch-audit-summary', `is-${jsonPatchAudit.status}`]"
        >
          <span class="bp-jsonpatch-audit-summary-label">校对</span>
          <span class="bp-jsonpatch-audit-summary-text">{{ jsonPatchAudit.summary }}</span>
        </div>
        <div v-if="jsonPatchPanel.operations.length > 0" class="bp-jsonpatch-operation-list">
          <article
            v-for="operation in jsonPatchPanel.operations"
            :key="`${operation.index}-${operation.op}-${operation.path}`"
            :class="['bp-jsonpatch-operation-card', `is-${operation.tone}`]"
          >
            <svg class="bp-delta-sheet" viewBox="0 0 500 82" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 0H500V68L484 82H0Z" fill="var(--delta-paper)" />
              <path d="M0 0H76L54 82H0Z" fill="var(--delta-tag)" />
              <path d="M0 0H76L54 82H0Z" fill="#48efff" opacity=".12" />
              <path d="M0 76V82H55L56 76ZM476 82H484L500 68V62Z" fill="var(--delta-accent)" />
            </svg>
            <span :class="['bp-jsonpatch-operation-op', `is-${operation.tone}`]">{{ operation.opLabel }}</span>
            <span class="bp-jsonpatch-operation-body">
              <span class="bp-jsonpatch-operation-route">{{ operation.pathTrail }}</span>
              <span class="bp-jsonpatch-operation-title">{{ operation.title }}</span>
              <span class="bp-jsonpatch-operation-value">
                <span class="bp-jsonpatch-operation-value-prefix">{{ operation.valuePrefix }}</span>
                <span class="bp-jsonpatch-operation-value-text">{{
                  operation.valueText ?? operation.emptyValueText
                }}</span>
              </span>
            </span>
          </article>
        </div>
        <div v-if="jsonPatchAudit.items.length > 0" class="bp-jsonpatch-audit-list">
          <span
            v-for="item in jsonPatchAudit.items"
            :key="`${item.index}-${item.status}-${item.path}`"
            :class="['bp-jsonpatch-audit-item', `is-${item.status}`]"
          >
            <span class="bp-jsonpatch-audit-item-label">{{ item.label }}</span>
            <span class="bp-jsonpatch-audit-item-text">{{ item.message }}</span>
          </span>
        </div>
        <details v-if="jsonPatchPanel.operations.length > 0" class="bp-jsonpatch-raw-details">
          <summary>查看原始补丁</summary>
          <pre class="bp-jsonpatch-raw">{{ jsonPatchPanel.rawText }}</pre>
        </details>
        <pre v-else class="bp-jsonpatch-raw">{{ jsonPatchPanel.rawText }}</pre>
      </div>
    </section>
  </StandaloneSupportPanel>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import { prewarmBattleEntrance } from '../../map/shared-three-loader';
import type { ChoiceOptionEntry, JsonPatchAuditView, JsonPatchPanelView } from '../panel-runtime';
import type { ContentRendererContext, ParallelEvent } from '../../types/content-renderer';
import RouteArt from '../../stage/RouteArt.vue';
import EventBar from '../../stage/EventBar.vue';
import EventFeed from '../../stage/EventFeed.vue';
import ChallengeRoute from '../../stage/ChallengeRoute.vue';
import StandaloneSupportPanel from '../../modules/StandaloneSupportPanel.vue';

const context = inject<ContentRendererContext>('content_renderer_context')!;

const props = defineProps<{
  backgroundInert: boolean;
  parallelEvents: ParallelEvent[];
  isParallelEventsCollapsed: boolean;
  choiceOptions: ChoiceOptionEntry[];
  sexBattleChoiceEntry: ChoiceOptionEntry | null;
  launchingSexBattle?: boolean;
  selectedChoiceOptionKey: string | null;
  jsonPatchPanel: JsonPatchPanelView | null;
  jsonPatchAudit: JsonPatchAuditView;
  isJsonPatchPanelCollapsed: boolean;
  resolveParallelEventAvatarUrl: (characterName: string) => string | null;
  resolveParallelEventAffiliation: (characterName: string) => string;
}>();

const eventRows = computed(() =>
  props.parallelEvents.map(event => ({
    ...event,
    avatarUrl: props.resolveParallelEventAvatarUrl(event.character),
    affiliation: props.resolveParallelEventAffiliation(event.character),
  })),
);

const emit = defineEmits<{
  'toggle-parallel': [];
  'select-choice': [entry: ChoiceOptionEntry];
  'select-sex-battle': [entry: ChoiceOptionEntry];
  'toggle-jsonpatch': [];
  'audit-jsonpatch': [];
}>();

function getChoiceOptionVariant(index: number) {
  return index % 2 === 0 ? 'arona' : 'plana';
}
</script>
