<template>
  <section
    v-if="parallelEvents.length > 0"
    :class="['bp-parallel-events-mirror bp-story-strip', { 'is-collapsed': isParallelEventsCollapsed }]"
    :data-briefing="palette"
    :inert="backgroundInert"
    :aria-hidden="backgroundInert ? 'true' : undefined"
    aria-labelledby="bp-parallel-events-title"
  >
    <EventBar
      :open="!isParallelEventsCollapsed"
      :count="parallelEvents.length"
      :preview="isParallelEventsCollapsed ? eventPreview : []"
      @click="emit('toggle-parallel')"
    />

    <EventFeed v-if="!isParallelEventsCollapsed" :rows="eventRows" />
  </section>

  <StandaloneSupportPanel
    v-if="choiceOptions.length > 0 || sexBattleChoiceEntry !== null || context.choice_analysis"
    kind="choices"
  >
    <section
      class="bp-choice-options-mirror bp-story-strip"
      :class="{ 'has-cast': choiceOptions.length >= 3 }"
      :data-briefing="palette"
      :inert="backgroundInert"
      :aria-hidden="backgroundInert ? 'true' : undefined"
      :aria-labelledby="choiceOptions.length || sexBattleChoiceEntry ? 'bp-choice-options-title' : undefined"
    >
      <svg class="briefing-scene" viewBox="0 0 1080 260" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern :id="uid + '-mesh'" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
            <circle cx="3" cy="3" r="1.3" fill="var(--brief-primary)" />
          </pattern>
          <pattern
            :id="uid + '-screen'"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-14)"
          >
            <circle cx="2.5" cy="2.5" r="1.1" fill="var(--brief-sub)" />
          </pattern>
        </defs>
        <path fill="var(--brief-canvas)" d="M0 0H1080V260H0Z" />
        <path fill="var(--brief-flash)" d="M0 0H336L46 165 583 0H781L84 260H0ZM497 260 1080 4V260Z" />
        <path
          :fill="'url(#' + uid + '-mesh)'"
          opacity=".23"
          d="M0 0H131L0 144ZM815 0H1080V70L959 23ZM0 218L420 260H0ZM729 260 1080 174V260Z"
        />
        <path fill="var(--brief-primary)" opacity=".13" d="M0 192 540 258 481 246 1080 186V260H0ZM0 0H413L42 19Z" />
        <path
          d="M4 232 530 254 354 246 1059 212M250 260 1078 232"
          fill="none"
          stroke="var(--brief-primary)"
          opacity=".28"
        />
        <path d="M0 252 483 260H0ZM1080 225V260H785Z" fill="var(--brief-primary)" />
        <path d="M1080 235V260H962Z" fill="var(--brief-ink)" />
      </svg>
      <header class="bp-choice-options-header">
        <svg
          v-if="!context.choice_analysis"
          class="route-rays"
          viewBox="0 0 900 50"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path fill="var(--brief-rule)" d="M0 33 394 14 373 21ZM519 31 899 18 510 41Z" />
          <path fill="var(--brief-primary)" d="M92 36 419 16 356 26ZM560 24 862 13 598 20Z" />
          <path fill="var(--brief-edge)" d="M211 34 354 23 347 30ZM547 34 737 17 580 34Z" />
        </svg>
        <h3
          v-if="choiceOptions.length || sexBattleChoiceEntry"
          id="bp-choice-options-title"
          class="bp-choice-options-title"
        >
          <svg viewBox="0 0 234 72" fill="none" preserveAspectRatio="none" aria-hidden="true">
            <path d="M6 26 77 3 49 18 208 6 190 42 233 37 173 61 1 71 28 52Z" fill="var(--brief-spark)" />
            <path
              d="M2 58 20 33 5 37 69 7 61 14 209 0 186 48 221 45 159 65 173 58 20 71Z"
              fill="var(--brief-primary)"
            />
            <path
              d="M5 44 30 14 73 5 55 13 216 3 197 34 229 27 175 55 128 56 149 59 13 66 28 45Z"
              fill="var(--brief-ink)"
            />
            <path d="M26 14 102 2 87 9ZM171 56 219 46 188 57 126 63ZM0 57 24 51 17 59Z" fill="var(--brief-edge)" />
            <path d="m196 45 7-18-7 5 17-27-4 18 9-5Z" fill="var(--brief-spark)" />
            <path d="M23 6 25 18 37 20 24 24 19 40 18 25 6 23 18 18Z" fill="white" />
          </svg>
          <span>行动选项</span>
        </h3>
        <div v-if="context.choice_analysis" class="bp-action-advice" aria-label="阿洛娜分析">
          <svg class="advice-paper" viewBox="0 0 640 58" preserveAspectRatio="none" aria-hidden="true">
            <path d="M24 6 640 3 618 54 63 53 3 58 24 38Z" fill="var(--brief-primary)" />
            <path
              d="M20 4 638 1 621 49 66 51 5 57 22 38Z"
              fill="var(--brief-paper)"
              stroke="var(--brief-rule)"
              stroke-width="1.4"
              vector-effect="non-scaling-stroke"
            />
            <path d="m635 0-39 3 10 3-31 1 50 5ZM28 48 9 54l21-18Z" fill="var(--brief-edge)" />
          </svg>
          <span class="advice-label" aria-hidden="true">
            <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M9 20c0-4-4-5-4-10a8 8 0 0 1 16 0c0 5-4 6-4 10Zm0 4h8m-6 3h4M13 20v-7M9 9l4 4 4-4" />
              <path d="M23 2v7m-3-3.5h7" stroke="var(--brief-spark)" /></svg
            >阿洛娜
          </span>
          <p>{{ context.choice_analysis }}</p>
        </div>
      </header>
      <div v-if="choiceOptions.length" class="bp-route-stage">
        <template v-if="choiceOptions.length >= 3">
          <RouteArt :index="0" />
          <RouteArt :index="1" />
        </template>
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
            <svg class="route-slip" viewBox="0 0 390 76" preserveAspectRatio="none" aria-hidden="true">
              <path fill="var(--route-accent)" d="M9 13H390L366 76H0Z" />
              <path fill="var(--brief-ink)" d="M15 6 389 3 376 64 351 74 2 72Z" />
              <path
                fill="var(--route-paper)"
                d="M16 4 385 1 373 60 351 68 4 68Z"
                stroke="var(--route-line)"
                stroke-width="1.55"
                vector-effect="non-scaling-stroke"
              />
              <path :fill="'url(#' + uid + '-screen)'" opacity=".23" d="M380 6 372 57 335 65H289L347 43 334 42Z" />
              <path fill="var(--route-accent)" d="m306 68 67-12 9-36-6 42-19 8-101-1ZM69 5l109-2L63 9Z" />
              <path
                class="route-flight"
                d="M9 70 354 69 375 61 388 0"
                fill="none"
                stroke="var(--brief-spark)"
                stroke-width="4"
                pathLength="1"
              />
            </svg>
            <b class="route-letter">
              <svg viewBox="0 0 74 76" preserveAspectRatio="none" aria-hidden="true">
                <path d="M14 3 73 0 58 48 68 41 49 70 1 69Z" fill="var(--route-accent)" />
                <path d="M0 72 14 4 71 0 49 37 57 34 45 67Z" fill="var(--brief-ink)" />
                <path d="M1 65 16 4 64 1 47 41 56 38 39 68Z" fill="var(--route-seal)" />
                <path d="M6 71 45 64 64 47 47 71H4ZM0 43 13 1 40 2 15 6Z" fill="var(--route-accent)" />
                <path d="M3 43 12 25 6 51ZM45 67l9-3-2 4Z" fill="#fff" />
              </svg>
              <span>{{ entry.option.label }}</span>
            </b>
            <strong>{{ entry.option.text }}</strong>
            <svg class="route-trigger" viewBox="0 0 44 40" aria-hidden="true">
              <path d="M2 32 11 6 41 2 35 30 15 39 20 33Z" fill="var(--key-face,var(--route-seal))" />
              <path d="M0 34 25 29 16 35ZM9 4 42 1 30 6Z" fill="var(--route-accent)" />
              <path
                v-if="selectedChoiceOptionKey === entry.key"
                d="m13 18 6 6 13-13"
                fill="none"
                stroke="var(--brief-ink)"
                stroke-width="4.5"
              />
              <path v-else d="m14 11 10 7-14 9 7-9Zm9 0 10 7-14 9 7-9Z" fill="#fff" />
            </svg>
          </button>
        </div>
      </div>

      <div
        v-if="sexBattleChoiceEntry !== null"
        class="bp-choice-sex-battle-panel"
        :aria-label="'选项 E ' + (sexBattleChoiceEntry.duelLock || '发起性斗')"
      >
        <ChallengeRoute
          class="bp-choice-sex-battle-button"
          :chosen="selectedChoiceOptionKey === sexBattleChoiceEntry.key"
          :pending="launchingSexBattle"
          :lock="sexBattleChoiceEntry.duelLock"
          :text="sexBattleChoiceEntry.option.text"
          @pointerenter="!sexBattleChoiceEntry.duelLock && prewarmBattleEntrance()"
          @focus="prewarmBattleEntrance"
          @click="emit('select-sex-battle', sexBattleChoiceEntry)"
        />
      </div>
    </section>
  </StandaloneSupportPanel>
  <StandaloneSupportPanel v-if="jsonPatchPanel !== null" kind="variables">
    <section
      :class="['bp-jsonpatch-panel bp-story-strip', { 'is-collapsed': isJsonPatchPanelCollapsed }]"
      :data-briefing="palette"
      :inert="backgroundInert"
      :aria-hidden="backgroundInert ? 'true' : undefined"
      aria-labelledby="bp-jsonpatch-panel-title"
    >
      <header class="bp-jsonpatch-panel-header">
        <svg class="briefing-spine" viewBox="0 0 242 48" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 1H235L184 43 0 48Z" fill="var(--brief-primary)" />
          <path d="M0 2 213 0 176 44 0 43Z" fill="var(--brief-ink)" />
          <path d="M179 47 234 4 207 37 241 28 199 47Z" fill="var(--brief-edge)" />
        </svg>
        <svg class="bp-change-wave" viewBox="0 0 40 34" fill="none" aria-hidden="true">
          <path d="m3 10 18-8 16 8-18 8Z" fill="currentColor" />
          <path d="m3 17 16 8 18-8M3 24l16 8 18-8" stroke="currentColor" stroke-width="3" />
        </svg>
        <h3 id="bp-jsonpatch-panel-title" class="bp-jsonpatch-panel-title">变量更新</h3>
        <span class="bp-jsonpatch-panel-count" :class="{ 'is-raw': !jsonPatchPanel.operations.length }">
          {{ jsonPatchPanel.operations.length > 0 ? jsonPatchPanel.operations.length : '原文' }}
        </span>
        <svg class="briefing-rule" viewBox="0 0 520 22" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 12 326 8 348 12H517L305 15 298 12Z" fill="currentColor" />
          <path d="M491 20 501 2h7l-10 18ZM503 20 513 2h7l-10 18Z" fill="currentColor" />
        </svg>
        <button
          v-if="jsonPatchPanel.operations.length > 0"
          type="button"
          class="bp-jsonpatch-audit-button"
          :disabled="jsonPatchAudit.status === 'checking'"
          @click="emit('audit-jsonpatch')"
        >
          <svg class="bp-change-tab" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
            <path d="M8 2H100L91 32H0Z" fill="var(--brief-ink)" />
            <path
              d="M9 1H98L90 28H2Z"
              fill="var(--brief-paper)"
              stroke="var(--brief-rule)"
              stroke-width="1.25"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <svg
            class="audit-lens"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2.4"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="10" cy="10" r="8" />
            <path d="m16 16 6 6M6 10l3 3 5-6" />
          </svg>
          {{ jsonPatchAudit.status === 'checking' ? '校对中' : '校对变量' }}
        </button>
        <button
          type="button"
          class="bp-jsonpatch-collapse-button"
          :aria-expanded="!isJsonPatchPanelCollapsed"
          aria-controls="bp-jsonpatch-panel-body"
          @click="emit('toggle-jsonpatch')"
        >
          <svg class="bp-change-tab" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
            <path d="M9 0H100L91 32H0Z" fill="var(--brief-ink)" />
            <path d="M9 0H98L90 28H1Z" fill="var(--brief-primary)" />
            <path d="m57 32 37-7-3 7Z" fill="var(--brief-edge)" />
          </svg>
          <span>{{ isJsonPatchPanelCollapsed ? '展开' : '收起' }}</span>
          <svg class="bp-jsonpatch-collapse-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="m3 7 7 7 7-7" stroke="currentColor" stroke-width="3" />
          </svg>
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
            v-for="operation in operations"
            :key="`${operation.index}-${operation.op}-${operation.path}`"
            :class="[
              'bp-jsonpatch-operation-card',
              `is-${operation.tone}`,
              {
                'is-long': (operation.valueText ?? operation.emptyValueText).length > 10,
                'is-number': typeof operation.rawValue === 'number',
              },
            ]"
          >
            <svg class="bp-delta-sheet" viewBox="0 0 500 82" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 4H500V66L482 82H0Z" fill="var(--brief-rule)" />
              <path d="M2 2H499V63L479 78H2Z" fill="var(--brief-paper)" />
              <path d="M1 0H88L56 6H1ZM454 82 500 56V67L485 82Z" fill="var(--delta-tag)" />
            </svg>
            <span :class="['bp-jsonpatch-operation-op', `is-${operation.tone}`]">
              <svg class="delta-stub" viewBox="0 0 72 72" preserveAspectRatio="none" aria-hidden="true">
                <path d="M1 0H72L51 72H1Z" fill="var(--delta-tag)" />
                <path d="M1 0H62L50 72H1Z" fill="var(--brief-ink)" opacity=".25" />
                <path d="M1 72V67L51 63 72 7 57 72Z" fill="var(--delta-accent)" />
              </svg>
              <svg
                viewBox="0 0 24 24"
                class="delta-symbol"
                fill="none"
                stroke="currentColor"
                stroke-width="2.7"
                stroke-linejoin="round"
                aria-hidden="true"
              >
                <path v-if="operation.tone === 'insert'" d="M3 12h18M12 3v18" />
                <path v-else-if="operation.tone === 'remove'" d="M3 12h18" />
                <path v-else d="M3 11c1-8 12-11 17-4m0-5v6h-6m7 5C20 21 9 24 4 17m0 5v-6h6" />
              </svg>
              <b>{{ operation.opLabel }}</b>
            </span>
            <span class="bp-jsonpatch-operation-body">
              <span v-if="operation.pathTrail !== operation.subject" class="bp-jsonpatch-operation-route">{{
                operation.pathTrail
              }}</span>
              <span class="bp-jsonpatch-operation-title"
                >{{ operation.subject
                }}<svg viewBox="0 0 128 4" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d="M0 2H128"
                    stroke="currentColor"
                    stroke-width="1.4"
                    stroke-dasharray="2 4"
                    vector-effect="non-scaling-stroke"
                  /></svg
              ></span>
              <span class="bp-jsonpatch-operation-value">
                <span :class="operation.isDelta ? 'delta-amount' : 'bp-visually-hidden'">{{
                  operation.valuePrefix
                }}</span>
                <svg v-if="!operation.isDelta" class="delta-arrival" viewBox="0 0 28 20" aria-hidden="true">
                  <path d="M0 9h16l-4-7 16 8-19 9 6-7H0Z" fill="currentColor" />
                </svg>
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
          <summary>
            <svg viewBox="0 0 24 20" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path d="m7 4-5 6 5 6M17 4l5 6-5 6M14 1l-4 18" /></svg
            >查看原始补丁<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="m3 7 7 7 7-7" stroke="currentColor" stroke-width="3" />
            </svg>
          </summary>
          <pre class="bp-jsonpatch-raw">{{ jsonPatchPanel.rawText }}</pre>
        </details>
        <pre v-else class="bp-jsonpatch-raw">{{ jsonPatchPanel.rawText }}</pre>
      </div>
    </section>
  </StandaloneSupportPanel>
</template>

<script setup lang="ts">
import { computed, inject, useId } from 'vue';
import { stagePaletteKey } from '../../modules/narrative-palette';
import { resolveRelationshipAvatarUrl } from '../../assets/relationship-avatar';
import { prewarmBattleEntrance } from '../../map/shared-three-loader';
import {
  isJsonPatchDeltaOperation,
  type ChoiceOptionEntry,
  type JsonPatchAuditView,
  type JsonPatchPanelView,
} from '../panel-runtime';
import type { ContentRendererContext, ParallelEvent } from '../../types/content-renderer';
import RouteArt from '../../stage/RouteArt.vue';
import EventBar from '../../stage/EventBar.vue';
import EventFeed from '../../stage/EventFeed.vue';
import ChallengeRoute from '../../stage/ChallengeRoute.vue';
import StandaloneSupportPanel from '../../modules/StandaloneSupportPanel.vue';

const context = inject<ContentRendererContext>('content_renderer_context')!;
const palette = inject(stagePaletteKey)!.current;
const uid = useId();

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
const eventPreview = computed(() =>
  props.parallelEvents
    .slice(0, 2)
    .map(e => ({ character: e.character, avatarUrl: resolveRelationshipAvatarUrl(e.character) })),
);
const operations = computed(() =>
  props.jsonPatchPanel?.operations.map(item => ({
    ...item,
    subject: item.title.replace(/ (?:更新|新增|移除|变更)$/, ''),
    isDelta: isJsonPatchDeltaOperation(item.op),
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
