<template>
  <section
    class="result-overlay a39-result"
    :data-result="outcome"
    role="dialog"
    aria-modal="true"
    :aria-label="headline"
  >
    <div class="verdict-portrait" aria-hidden="true">
      <svg class="verdict-orbit" viewBox="-400 -400 800 800" fill="none">
        <circle r="331" stroke="currentColor" stroke-width="2"/>
        <circle r="288" stroke="currentColor" stroke-width="8" stroke-dasharray="1.5 14.5"/>
        <path v-for="i in 8" :key="i" :transform="'rotate('+i*45+')'" d="M0-375 5-337 21-331 5-325 0-287-5-325-21-331-5-337Z" fill="currentColor"/>
        <path d="M-375 56C-294 340 312 166 343-162M-320-157C-34-447 363-328 396 4" stroke="currentColor" stroke-width="2"/>
      </svg>
      <div class="verdict-cut">
        <img v-if="lead.url" :src="lead.url" :style="framingStyles(lead,lead.grade==='A'?'front':'bust')" alt="" draggable="false">
        <SteelSeal v-else/>
      </div>
    </div>
    <svg class="a39-final-trim" preserveAspectRatio="none" viewBox="0 0 1400 820" aria-hidden="true">
      <path d="M0 0H803Q379-2 0 72Z" fill="#001061" />
      <path d="M0 0H492L0 38Z" fill="#0df8ff" />
      <path d="M0 820V597Q426 644 806 310L723 820Z" fill="#040d45" />
      <path d="M0 562Q468 696 725 328Q490 669 0 648Z" fill="#024aff" />
      <path d="M0 580Q354 674 581 467Q299 664 0 600ZM0 790 612 820H0Z" fill="#5cf4ff" />
    </svg>
    <div class="a39-champion">
      <div class="a39-outcome-ink">
        <span>{{ leadName }}</span>
        <h1 :class="{long:headline.length>2}">{{ headline }}</h1>
        <div aria-hidden="true" class="a39-decision-stamp">
          <SteelSeal />
          <b>{{ seal }}</b>
        </div>
      </div>
      <div
        v-if="frames.length"
        class="a39-story-panels"
        :class="{ 'is-single': frames.length === 1 }"
        role="group"
        aria-label="本场分镜"
      >
        <button
          v-for="(event, i) in frames"
          :key="event.turn + '-' + event.type + '-' + i"
          type="button"
          :class="{ 'is-opponent': event.side === 'enemy' }"
          :aria-pressed="moment === event"
          :aria-label="'回看第 ' + event.turn + ' 回合 ' + event.title"
          @click="readFrame(event)"
        >
          <img
            v-if="actor(event).url"
            :src="actor(event).url"
            alt=""
            draggable="false"
            :style="framingStyles(actor(event), frameCut(event))"
          />
          <small>第 {{ event.turn }} 回合</small>
          <strong>{{ event.title }}</strong>
        </button>
      </div>
    </div>
    <section class="a39-report-sheet">
      <header class="a39-result-toolbar">
        <span>第 {{ match.turn }} 回合</span>
        <button type="button" @click="mode = mode === 'journal' ? 'summary' : 'journal'">
          <ArenaIcon name="book" />{{ mode === 'journal' ? '返回终页' : '查看战报' }}
        </button>
        <button v-if="cgImageUrl" type="button" @click="mode = mode === 'gallery' ? 'summary' : 'gallery'">
          {{ mode === 'gallery' ? '收起插图' : '本场插图' }}
        </button>
        <button type="button" aria-label="收起结算" title="收起结算" :disabled="sending" @click="emit('close')">
          <ArenaIcon name="close" />
        </button>
      </header>
      <div v-if="mode === 'journal'" ref="journal" class="a39-recap">
        <div v-for="(entry, i) in logs" :key="entry.id + '-' + i" :class="'line-' + entry.type">
          <b>{{ String(entry.turn).padStart(2, '0') }}</b
          ><span>{{ entry.message }}</span>
        </div>
      </div>
      <div v-else-if="mode === 'gallery' && cgImageUrl" class="a39-gallery">
        <img
          :src="cgImageUrl"
          :alt="cgDescription"
          @error="
            emit('imageError');
            mode = 'summary';
          "
        />
      </div>
      <div v-else class="a39-report-scroll">
        <section :key="moment?.turn + '-' + moment?.title" class="a39-deciding" aria-live="polite">
          <div class="a39-flagline">
            <span>{{ focusFrame ? '第 ' + moment?.turn + ' 回合' : moment ? '关键一手' : '本场结果' }}</span>
            <button v-if="focusFrame" type="button" @click="focusFrame = undefined">返回关键一手</button>
            <b v-if="moment">{{ moment.turn.toString().padStart(2, '0') }}</b>
          </div>
          <h2>{{ moment?.title || headline }}</h2>
          <p v-if="moment">
            <strong>{{ moment.actor }}</strong> {{ moment.detail }}
          </p>
          <p v-else-if="subtitleOverride">{{ subtitleOverride }}</p>
        </section>
        <blockquote v-if="statement">
          <b>{{ statement.speaker }}</b
          ><span>{{ statement.text }}</span>
        </blockquote>
        <div class="a39-peak" aria-label="快感峰值">
          <div v-for="side in sides" :key="side">
            <span>{{ cast[side].name }}</span>
            <strong>{{ match.peaks[side] }}%</strong>
            <i><b :style="{ '--score': match.peaks[side] + '%' }"></b></i>
          </div>
          <span>快感峰值</span>
        </div>
        <PressureStrip v-if="match.turn > 1" :record="match" :turn="moment?.turn" />
        <p v-if="remark" class="a39-momentum">{{ remark }}</p>
        <div class="a39-receipt" :aria-busy="settling">
          <p v-if="settling" role="status">正在结算…</p>
          <template v-else>
            <div v-if="receipt.experience">
              <span>{{ receipt.firstWin ? '首胜经验' : '复战经验' }}</span
              ><strong>+{{ receipt.experience }}</strong>
            </div>
            <div v-if="receipt.levels">
              <span>等级提升</span><strong>+{{ receipt.levels }}</strong>
            </div>
            <div v-if="receipt.credit">
              <span>天海信用点</span><strong>+{{ receipt.credit }}</strong>
            </div>
            <div v-for="reward in receipt.items" :key="reward" class="a39-loot">
              <span>新获得</span><strong>{{ reward }}</strong>
            </div>
            <template v-if="receipt.recovery">
              <div>
                <span>耐力</span><strong>{{ receipt.recovery.oldStamina }} → {{ receipt.recovery.newStamina }}</strong>
              </div>
              <div>
                <span>快感</span
                ><strong>{{ receipt.recovery.oldPleasure }} → {{ receipt.recovery.newPleasure }}</strong>
              </div>
            </template>
          </template>
        </div>
      </div>
      <footer class="a39-report-controls">
        <div v-if="options.length && mode === 'summary'" class="a39-choices" role="group" aria-label="战后态度">
          <strong>战后态度</strong>
          <button
            v-for="label in options"
            :key="label"
            :disabled="sent || sending"
            type="button"
            :aria-pressed="match.stance === label"
            @click="emit('stance', match.stance === label ? '' : label)"
          >
            {{ label }}
          </button>
        </div>
        <p v-if="errorMessage" class="a39-result-error" role="alert">{{ errorMessage }}</p>
        <div class="a39-exit">
          <button type="button" :disabled="sending" class="a39-leave" @click="leave">
            <ArenaIcon name="back" />{{ canReturnToStory ? '直接返回正文' : '收起结算' }}
          </button>
          <button type="button" class="btn-process" :disabled="settling || sending || sent" @click="emit('sendLog')">
            {{ settling ? '结算中' : sending ? '生成中…' : sent ? '已发送' : '生成战后剧情' }}<ArenaIcon name="next" />
          </button>
        </div>
      </footer>
    </section>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import type { CombatLogEntry } from '../types';
import {
  decisiveFrame,
  turningPoint,
  responses,
  reportSide,
  type MatchReport,
  type KeyFrame,
  type Verdict,
} from '../arena39/record';
import { framingStyles, type Cast, type CameraCut } from '../arena39/framing';
import SteelSeal from '../arena39/SteelSeal.vue';
import PressureStrip from '../arena39/PressureStrip.vue';
import ArenaIcon from '../arena39/ArenaIcon.vue';
import '../arena39/final.css';
import '../arena39/result-stellar.scss';

const props = defineProps<{
  phase: 'victory' | 'defeat';
  yamadaHanakoEscapeDraw: boolean;
  cast: Cast;
  logs: CombatLogEntry[];
  match: MatchReport;
  cgImageUrl: string | null;
  cgDescription: string;
  settling?: boolean;
  sending?: boolean;
  sent?: boolean;
  errorMessage?: string;
  canReturnToStory?: boolean;
  titleOverride?: string;
  subtitleOverride?: string;
}>();
const emit = defineEmits<{ imageError: []; sendLog: []; returnToStory: []; close: []; stance: [value: string] }>();
const mode = ref<'summary' | 'journal' | 'gallery'>('summary');
const journal = ref<HTMLElement>();
const actor = (frame: KeyFrame) => frame.subject || props.cast[frame.side];
const outcome = computed<Verdict>(() =>
  props.match.stopped ? 'stopped' : props.yamadaHanakoEscapeDraw ? 'draw_escape' : props.phase,
);
const headline = computed(
  () =>
    props.titleOverride ||
    { victory: '胜利', defeat: '败北', draw_escape: '平局撤离', stopped: '战斗中止' }[outcome.value],
);
const seal = computed(() => ({ victory: '胜', defeat: '负', draw_escape: '和', stopped: '止' })[outcome.value]);
const lead = computed(() => props.cast[reportSide(props.phase, props.yamadaHanakoEscapeDraw, props.match.stopped)]);
const leadName = computed(() => lead.value.name);
const options = computed(() => responses[outcome.value]);
const receipt = computed(() => props.match.receipt);
const sides = ['player', 'enemy'] as const;
const frames = computed(() => [...props.match.frames].sort((a, b) => a.turn - b.turn || a.priority - b.priority));
const focusFrame = ref<KeyFrame>();
const moment = computed(() => focusFrame.value || decisiveFrame(props.match));
const remark = computed(() => turningPoint(outcome.value, props.match));
function readFrame(event: KeyFrame) {
  mode.value = 'summary';
  focusFrame.value = event === focusFrame.value || event === decisiveFrame(props.match) ? undefined : event;
}
const statement = computed(() => props.match.speech.at(-1));
function frameCut(event: KeyFrame): CameraCut {
  if (actor(event).grade === 'C') return 'full';
  return event.framing === 'eyes' && actor(event).grade === 'A' && frames.value.length < 3 ? 'eyes' : 'face';
}
watch(mode, async v => {
  if (v === 'journal') {
    await nextTick();
    if (journal.value) journal.value.scrollTop = journal.value.scrollHeight;
  }
});
function leave() {
  if (props.canReturnToStory) emit('returnToStory');
  else emit('close');
}
function onKey(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  e.stopImmediatePropagation();
  if (mode.value !== 'summary') mode.value = 'summary';
  else if (!props.sending) emit('close');
}
onMounted(() => window.addEventListener('keydown', onKey, true));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey, true));
</script>
