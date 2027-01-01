<template>
  <div class="report-stage">
    <section class="file-floor" :class="{ closeup, plotting }" :aria-label="contact.name + '的属性'">
      <PocketDossierSky :closeup="closeup"/>
      <div class="file-figure" aria-hidden="true"><slot/></div>
      <div class="file-glass" aria-hidden="true"></div>
      <button v-if="canView" class="camera" type="button" :aria-pressed="closeup"
        :aria-label="closeup ? '切回全身' : '推近人物'" @click="closeup = !closeup">
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/>
            <path d="m15 15 7 7M7 10h6"/><path v-if="!closeup" d="M10 7v6"/>
          </svg>
          {{ closeup ? '全身' : '近景' }}
        </span>
      </button>
      <div class="file-board">
        <div class="file-bio" data-panel-scroll @pointerdown="beginMousePan">
          <small>
            <svg viewBox="0 0 44 44" fill="currentColor" aria-hidden="true">
              <path d="M3 8l11 5 8-10 8 10 11-5-5 16-14 5-14-5ZM10 29l12 5 12-5-12 12Z"/>
              <path d="m22 11 3 6 6 2-6 2-3 4-3-4-6-2 6-2Z" fill="#122442"/>
            </svg>
            {{ affiliation }}<i></i>
          </small>
          <h4 :class="{ long: contact.name.length > 6 }">{{ contact.name }}</h4>
          <div class="file-role">{{ contact.relationType }}</div>
          <div class="file-level">
            <b v-if="Number.isFinite(level)">{{ formatNumber(level) }} 级</b>
            <span>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
                <path d="M12 21 3 12Q-2 3 7 3q3 0 5 4 2-4 5-4 9 0 4 9Z"/>
              </svg>好感 {{ formatNumber(contact.affection) }}
            </span>
          </div>
        </div>

        <button v-if="canView" type="button" class="report-view" @click="emit('view')">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="4"/>
          </svg>查看立绘
        </button>

        <div class="file-data">
          <div class="file-rule" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 0 15 9 24 12l-9 3-3 9-3-9-9-3 9-3Z" fill="currentColor"/></svg>
          </div>
          <div class="file-caps">
            <div>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 5c0 9-3 14-9 17C6 19 3 14 3 5ZM8 10h8m-4-4v10"/></svg>
              耐力上限<b>{{ formatNumber(stats?.endurance) }}</b>
            </div>
            <div>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-2 5 6-1 12 6c6-7 14-1 9 6Zm-8-9h5l3-4 2 7 2-3h4"/></svg>
              快感上限<b>{{ formatNumber(stats?.pleasure) }}</b>
            </div>
          </div>
          <div class="file-switch">
            <strong>基础属性</strong>
            <button v-if="stats" type="button" :aria-pressed="plotting" @click="plotting = !plotting">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path v-if="plotting" d="M3 5h2m-2 7h2m-2 7h2M10 5h11M10 12h11M10 19h11"/>
                <path v-else d="M12 1 22 7v11l-10 5-10-5V7Zm0 0v10L2 7m10 4 10-4M5 9l7-3 6 4-3 8H8Z"/>
              </svg>
              {{ plotting ? '属性列表' : '雷达图' }}
            </button>
          </div>
          <div class="file-attributes" data-panel-scroll @pointerdown="beginMousePan">
            <ShittimParameterBars :stats="stats" expanded :presentation="plotting ? 'radar' : 'list'">
              <template #glyph="{ index }">
                <svg v-if="!plotting" viewBox="0 0 24 24" aria-hidden="true"><path :d="marks[index]"/></svg>
              </template>
            </ShittimParameterBars>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CharacterBattleStats } from '../character-stats';
import type { RelationshipContact } from '../mobile/relationship-runtime';
import { beginMousePan } from '../mobile/reader-pan';
import ShittimParameterBars from '../vector/ShittimParameterBars.vue';
import PocketDossierSky from './PocketDossierSky.vue';

const props = defineProps<{
  contact: RelationshipContact;
  affiliation: string;
  stats: CharacterBattleStats | null;
  canView: boolean;
}>();
const emit = defineEmits<{ view: [] }>();
const closeup = ref(false);
const plotting = ref(false);
const level = computed(() => props.stats?.level ?? props.contact.level);
function formatNumber(value?: number) {
  return value !== undefined && Number.isFinite(value) ? value.toLocaleString('zh-CN') : '—';
}
const marks = [
  'M3 21 18 6l3-3-1 6L9 18m-5-6 8 8M12 9 19 3M2 5h6m-3-3v6',
  'M3 20V5h4v4h3V4h4v5h3V5h4v15Zm3-3h12M6 13h12',
  'M12 2q4 1 4 6 4-3 6 0 2 4-4 7 3 6-1 6-3 2-5-3-2 5-6 3-4-2 0-6-6-1-4-7 2-3 6 0 0-5 4-6Z M12 9v6m-3-3h6',
  'm12 1 2.5 8L22 12l-7.5 2.5L12 23l-2.5-8.5L2 12l7.5-3ZM4 4h3M5.5 2.5v3m13 13H22m-1.7-1.7v3.4',
  'M2 13Q10 2 22 3L11 15H5l5-5m1 8h6l3-4m-8 7h3M5 7 2 8',
  'm4 20 3-7-5-1 6-3-1-6 5 4L20 2l-2 8 5 3-7 1 1 7-6-5Zm6-7 5-4',
];
</script>

<style scoped src="./pocket-dossier-stage.css"></style>
<style scoped src="./pocket-dossier-attributes.css"></style>
