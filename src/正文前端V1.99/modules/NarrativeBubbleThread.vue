<template>
  <section :class="['bp-chat-thread', `is-${layout}`, { 'is-midnight': isMidnightMode }]" aria-label="气泡聊天记录">
    <PaperBackdrop v-if="desktop" />
    <ChatPortraitInk v-if="desktop" :id="printId" />
    <div
      v-else-if="sceneBackgroundUrl.length > 0 && !sceneBackdropUnavailable"
      class="bp-chat-scene-backdrop"
      aria-hidden="true"
    >
      <img
        class="bp-chat-scene-backdrop-image"
        :src="sceneBackgroundUrl"
        alt=""
        decoding="async"
        @error="handleSceneBackdropError"
      />
    </div>
    <LogStageBackdrop v-if="!desktop" />
    <div v-if="!desktop" class="tide-memory" aria-hidden="true">
      <img :src="surface" alt="" decoding="async" />
      <svg viewBox="0 0 1200 580" preserveAspectRatio="none" fill="none">
        <path d="M0 182Q230 193 714 96T1200 2V580H0Z" fill="#164fd9" opacity=".15" />
        <path d="M0 205C621 207 865 26 1200 25" stroke="#61fcff" stroke-width="3"/>
        <path d="M0 196C500 198 804 2 1200 22M0 386Q812 390 1200 49" stroke="white" stroke-width="1.2"/>
        <path d="M0 221Q660 221 1190 37" stroke="white" stroke-dasharray="15 23 2 4 2 4"/>
        <g fill="white">
          <path d="M943 51 948 67 963 70 948 74 943 89 938 74 923 70 938 67Z"/>
          <path d="M383 155 386 165 396 168 386 171 383 181 380 171 370 168 380 165Z"/>
        </g>
      </svg>
    </div>

    <span v-if="isStreaming" class="bp-chat-thread-sync" aria-live="polite">
      <svg viewBox="0 0 14 16" aria-hidden="true"><path d="m1 10 5-8h3L4 10Zm5 4 5-8h3l-5 8Z" /></svg>续写中
    </span>

    <div ref="scrollViewport" class="bp-chat-thread-viewport" @scroll.passive="handleScroll">
      <div v-if="rows.length > 0" class="bp-chat-thread-list" role="list" aria-live="polite">
        <span v-if="isLongHistory" ref="historyProbe" class="bp-chat-history-probe" aria-hidden="true"></span>
        <ol
          v-for="(group, groupIndex) in displayGroups"
          :key="groupIndex"
          v-memo="[group.rows, group.active, group.paint, group.archived, isLongHistory, avatarStyle, isMidnightMode, sceneBackgroundUrl, sceneBackdropUnavailable]"
          :data-group="groupIndex"
          role="presentation"
          :class="{
            'bp-chat-history-group': isLongHistory,
            'is-archived': group.archived,
          }"
        >
          <li
            v-for="(row, rowIndex) in group.rows"
            :key="row.id"
            role="listitem"
            :data-source-index="row.sourceIndex"
            :class="[
              'bp-chat-row',
              `is-${row.kind}`,
              {
                'is-active': row.sourceIndex === group.active,
                'is-player': row.kind === 'dialogue' && row.side === 'right',
                'is-odd-tilt': rowIndex % 2 === 1,
              },
            ]"
          >
            <div v-if="row.kind === 'narration'" class="bp-chat-narration" :class="{ 'is-opening': row.id === openingCaption }">
              <NarrativeNarrationSurface v-if="group.paint" :paper="desktop" :opening="row.id === openingCaption" />
              <img
                v-if="row.id === openingCaption && sceneBackgroundUrl && !sceneBackdropUnavailable"
                class="chat-scene-photo" :src="sceneBackgroundUrl" alt="" decoding="async"
                @error="handleSceneBackdropError"
              />
              <p><NarrativeRgbText :text="row.text" :rgb-spans="row.rgbSpans" :dark="isMidnightMode" /></p>
            </div>

            <ChatExpressionPanel
              v-else-if="row.frame && row.expression"
              :row="row"
              :line="row.expression"
              :frame="row.frame"
              :paint="group.paint"
              :dark="isMidnightMode"
              @unavailable="failedFrames.add($event)"
            />

            <article
              v-else
              :class="[
                'bp-chat-dialogue',
                `is-${row.side}`,
                {
                  'starts-group': row.startsGroup,
                  'ends-group': row.endsGroup,
                },
              ]"
            >
              <div class="bp-chat-avatar-slot" :aria-hidden="row.startsGroup ? undefined : 'true'">
                <button
                  v-if="row.startsGroup"
                  type="button"
                  class="bp-chat-avatar-trigger"
                  :disabled="!row.avatar"
                  :title="!row.avatar ? undefined : avatarStyle === 'portrait' ? '当前显示立绘头像，点击切换为Q版头像' : '当前显示Q版头像，点击切换为立绘头像'"
                  :aria-label="row.avatar ? `${row.speaker}头像，点击切换为${avatarStyle === 'portrait' ? 'Q版' : '立绘'}头像` : row.speaker"
                  @click="toggleAvatarStyle"
                >
                  <span class="bp-chat-cutin-frame">
                    <svg v-if="desktop && group.paint" class="chat-print-frame chat-print-ink" :class="{ 'is-reverse': row.side === 'right' }" viewBox="0 0 224 173" aria-hidden="true">
                      <use :href="`#${printId}-${row.side === 'right' ? 'right' : 'left'}-back`"/>
                    </svg>
                    <LogPortraitFrame v-else-if="group.paint" layer="back" :mirrored="row.side === 'right'" />
                    <span v-if="group.paint" class="bp-chat-cutin-clip" :class="{ 'is-mirrored': row.side === 'right' }">
                      <img
                        v-if="row.avatar"
                        :key="row.avatar.url"
                        :class="['bp-chat-avatar-image', `is-${row.avatar.kind}`]"
                        :src="row.avatar.url"
                        :alt="`${row.speaker}${row.avatar.kind === 'portrait' ? '立绘' : 'Q版'}头像`"
                        decoding="async"
                        @error="handleAvatarError"
                      />
                      <CrowdPortrait v-else-if="row.segmentKind === 'npc'" class="bp-chat-shadow" />
                      <span v-else class="bp-chat-avatar-fallback">{{ speakerInitials(row.speaker) }}</span>
                    </span>
                    <svg v-if="desktop && group.paint" class="chat-print-frame chat-print-ink is-front" :class="{ 'is-reverse': row.side === 'right' }" viewBox="0 0 224 173" aria-hidden="true">
                      <use :href="`#${printId}-${row.side === 'right' ? 'right' : 'left'}-front`"/>
                    </svg>
                    <LogPortraitFrame v-else-if="group.paint" layer="front" :mirrored="row.side === 'right'" />
                  </span>
                </button>
              </div>

              <div class="bp-chat-message-stack">
                <div v-if="row.startsGroup && (!desktop || row.side !== 'right')" class="bp-chat-speaker-line">
                  <svg v-if="desktop" class="chat-name-stroke" viewBox="0 0 190 46" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M9 5 190 0 168 28 175 37 1 46Z" fill="var(--chat-edge)"/>
                    <path d="M12 2 185 1 165 32 3 42Z" fill="var(--chat-sign)"/>
                    <path d="M2 41 162 33 98 42ZM-5 17 20 3 4 28Z" fill="var(--chat-pop)"/>
                    <path d="m163 29 15-23-6 22-14 5Z" fill="#fff"/>
                  </svg>
                  <strong class="bp-chat-speaker-name">{{ row.speaker }}</strong>
                  <span v-if="!desktop && row.affiliation !== null" class="bp-chat-speaker-affiliation">{{ row.affiliation }}</span>
                </div>

                <div class="bp-chat-bubble-shell" :style="desktop ? copyMeasure(row.text) : undefined">
                  <NarrativeBubbleSurface
                    v-if="group.paint"
                    :paper="desktop"
                    :side="row.side"
                    :has-tail="row.startsGroup"
                    :active="row.sourceIndex === group.active"
                  />
                  <p class="bp-chat-bubble">
                    <NarrativeRgbText :text="row.text" :rgb-spans="row.rgbSpans" :dark="desktop ? isMidnightMode : row.side !== 'right'" />
                  </p>
                </div>
              </div>
            </article>
          </li>
        </ol>
      </div>

      <div v-else class="bp-chat-empty-state">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <path d="m20 1 17 19-17 19L3 20Z M20 12l2.2 5.8L28 20l-5.8 2.2L20 28l-2.2-5.8L12 20l5.8-2.2Z" fill="none" stroke="currentColor" stroke-width="1.6" />
        </svg>
        <strong>对话记录待同步</strong>
        <p>当前楼层没有可显示的正文段落。</p>
      </div>
    </div>

    <button v-if="showLatestButton" type="button" class="bp-chat-latest-button" @click="scrollToLatest(true)">
      <svg class="bp-chat-latest-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="m1 3 7 4 7-4-7 9Z" fill="#24e2f8" />
        <path d="m3 9 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.8" />
      </svg>
      <span>跳转最新</span>
    </button>
  </section>
</template>

<script setup lang="ts">
import surface from '../stage/amami-tide.webp?asset-url';
import { computed, nextTick, onMounted, reactive, ref, useId, watch } from 'vue';
import { resolveNarrativeChatAppendAction } from '../engine/narrative-chat';
import { projectRgbSpans } from '../engine/rgb-names';
import { useNarrativeChatTheme } from './narrative-chat-theme';
import { chooseChatAvatar, useChatAvatarStyle } from './narrative-chat-avatar';
import NarrativeBubbleSurface from './NarrativeBubbleSurface.vue';
import NarrativeNarrationSurface from './NarrativeNarrationSurface.vue';
import LogStageBackdrop from '../vector/LogStageBackdrop.vue';
import PaperBackdrop from '../vector/PaperBackdrop.vue';
import ChatPortraitInk from '../vector/ChatPortraitInk.vue';
import { CrowdPortrait } from '../vector/crowd-portrait';
import ChatExpressionPanel from './ChatExpressionPanel.vue';
import { chatExpressionFrame, loadDialoguePortraits } from '../stage/DialoguePortrait';
import NarrativeRgbText from './NarrativeRgbText.vue';
import LogPortraitFrame from '../vector/LogPortraitFrame.vue';
import type { NarrativeChatAvatarCandidate, NarrativeChatRow } from '../engine/narrative-chat';

const props = defineProps<{
  rows: NarrativeChatRow[];
  activeSourceIndex: number | null;
  isStreaming: boolean;
  sceneBackgroundUrl: string;
  layout: 'desktop' | 'mobile';
}>();

const emit = defineEmits<{
  'scene-error': [];
}>();

const { isMidnightMode } = useNarrativeChatTheme();
const { avatarStyle, setAvatarStyle } = useChatAvatarStyle();
const scrollViewport = ref<HTMLElement | null>(null);
const failedAvatarUrls = reactive(new Set<string>());
const isNearLatest = ref(true);
const showLatestButton = ref(false);
const sceneBackdropUnavailable = ref(false);
const desktop = computed(() => props.layout === 'desktop');
const printId = 'bubble-frame-' + useId();
const openingCaption = computed(() => desktop.value ? props.rows.find(row => row.kind === 'narration')?.id : undefined);
const failedFrames = reactive(new Set<number>());
type ChatItem = NarrativeChatRow & {
  avatar: NarrativeChatAvatarCandidate | null;
  frame?: ReturnType<typeof chatExpressionFrame>;
};

if (desktop.value) void loadDialoguePortraits();

const GROUP_SIZE = 12;
const isLongHistory = computed(() => props.rows.length > GROUP_SIZE * 2);
const historyGroups = computed(() => {
  const groups = [];
  let previous: ChatItem | undefined;
  for (let start = 0; start < props.rows.length; start += GROUP_SIZE) {
    groups.push(props.rows.slice(start, start + GROUP_SIZE).map(row => {
      const item: ChatItem = { ...row, avatar: null };
      if (item.kind === 'dialogue') {
        if (desktop.value && item.expression && (item.startsGroup || previous?.kind !== 'dialogue' || previous.expression?.mood !== item.expression.mood)) {
          const frame = chatExpressionFrame(item.expression);
          if (frame && !failedFrames.has(frame.id)) item.frame = frame;
        }
        if (previous?.frame) item.startsGroup = true;
        if (item.startsGroup && !item.frame) item.avatar = chooseChatAvatar(item.avatarCandidates, avatarStyle.value, failedAvatarUrls);
        if (item.text.startsWith(item.speaker + '：') || item.text.startsWith(item.speaker + ':')) {
          const offset = item.speaker.length + 1;
          const text = item.text.slice(offset).trimStart();
          if (text) {
            item.rgbSpans = projectRgbSpans(item.text, item.rgbSpans, text, offset).rgbSpans;
            item.text = text;
          }
        }
      }
      previous = item;
      return item;
    }));
  }
  return groups;
});
// 文字、焦点与头像占位常驻，保留查找、选择和真实排版高度。只为邻近视口的组绘制装饰。
const nearby = reactive(new Set<number>());
const displayGroups = computed(() => {
  const active = props.activeSourceIndex;
  return historyGroups.value.map((rows, index, groups) => {
    const selected = active !== null && rows[0].sourceIndex <= active && rows[rows.length - 1].sourceIndex >= active;
    const archived = index > 0 && index < groups.length - 1 && !selected;
    return { rows, archived, active: selected ? active : null, paint: !archived || nearby.has(index) };
  });
});

function sameRowLayout(a: ChatItem, b: ChatItem) {
  if (a.text !== b.text || a.frame?.id !== b.frame?.id) return false;
  if (a.kind === 'narration') return b.kind === 'narration';
  return b.kind === 'dialogue' && a.side === b.side && a.startsGroup === b.startsGroup
    && a.speaker === b.speaker && a.affiliation === b.affiliation;
}

const historyProbe = ref<HTMLElement | null>(null);
let prepareHistoryJump: (() => void) | undefined;
watch(historyProbe, (probe, _, onCleanup) => {
  if (!probe) return;
  const view = probe.ownerDocument.defaultView!;
  const list = probe.parentElement!;
  let groups: HTMLOListElement[] = [];
  const probeStyle = view.getComputedStyle(probe);
  const layoutSize = () => `${probeStyle.width} ${probeStyle.height}`;
  let measuredSize: string | undefined;
  let frame = 0;

  function measureGroup(group: HTMLOListElement) {
    group.removeAttribute('data-measured');
    observer.unobserve(group);
    observer.observe(group);
  }

  function remeasureGroups() {
    measuredSize = layoutSize();
    groups.forEach(measureGroup);
  }

  const observer = new view.ResizeObserver(entries => {
    for (const { target, contentRect } of entries) {
      if (target === probe) {
        if (measuredSize === undefined) {
          measuredSize = layoutSize();
        } else if (measuredSize !== layoutSize()) {
          // Let a live resize settle before laying out the skipped groups at the new width or font size.
          view.cancelAnimationFrame(frame);
          frame = view.requestAnimationFrame(() => {
            frame = view.requestAnimationFrame(remeasureGroups);
          });
        }
      } else if (contentRect.height > 0) {
        const group = target as HTMLOListElement;
        group.style.setProperty('--bp-measured-height', `${contentRect.height}px`);
        group.dataset.measured = '';
      }
    }
  });
  // Paint visible rows in their original stacking context, including artwork reaching outside the group.
  const visibility = new view.IntersectionObserver(entries => {
    for (const entry of entries) {
      const index = Number((entry.target as HTMLElement).dataset.group);
      if (entry.isIntersecting) nearby.add(index);
      else nearby.delete(index);
      entry.target.toggleAttribute('data-onscreen', entry.isIntersecting);
    }
  }, { root: scrollViewport.value, rootMargin: '100% 0px' });
  observer.observe(probe);
  prepareHistoryJump = () => {
    if (measuredSize !== undefined && layoutSize() !== measuredSize) {
      view.cancelAnimationFrame(frame);
      remeasureGroups();
    }
  };
  const stopGroups = watch(historyGroups, (current, previous) => {
    if (groups.length !== current.length) {
      const oldGroups = groups;
      groups = Array.from(list.querySelectorAll<HTMLOListElement>('.bp-chat-history-group'));
      for (const group of oldGroups.slice(current.length)) {
        observer.unobserve(group);
        visibility.unobserve(group);
        nearby.delete(Number(group.dataset.group));
      }
      for (const group of groups.slice(oldGroups.length)) {
        observer.observe(group);
        visibility.observe(group);
      }
    }
    groups.forEach((group, index) => {
      const rows = current[index];
      const old = previous?.[index];
      if (old && group.hasAttribute('data-measured')
        && (rows.length !== old.length || rows.some((row, i) => !sameRowLayout(row, old[i])))) {
        measureGroup(group);
      }
    });
  }, { immediate: true, flush: 'post' });

  onCleanup(() => {
    prepareHistoryJump = undefined;
    stopGroups();
    view.cancelAnimationFrame(frame);
    observer.disconnect();
    visibility.disconnect();
    nearby.clear();
    for (const group of groups) {
      group.removeAttribute('data-measured');
      group.removeAttribute('data-onscreen');
      group.style.removeProperty('--bp-measured-height');
    }
  });
}, { flush: 'post' });

onMounted(async () => {
  await nextTick();
  scrollToActiveSegment();
  updateNearLatestState();
});

watch(
  () => props.activeSourceIndex,
  async () => {
    await nextTick();
    scrollToActiveSegment();
  },
);

watch(
  () => props.sceneBackgroundUrl,
  () => {
    sceneBackdropUnavailable.value = false;
  },
);

watch(
  () => props.rows.length,
  async (rowCount, previousRowCount) => {
    const appendAction = resolveNarrativeChatAppendAction({
      isStreaming: props.isStreaming,
      isNearLatest: isNearLatest.value,
      previousRowCount,
      rowCount,
    });
    await nextTick();

    if (appendAction === 'none') {
      updateNearLatestState();
      return;
    }

    if (appendAction === 'follow') {
      scrollToLatest(false);
    } else {
      showLatestButton.value = true;
    }
  },
);

function toggleAvatarStyle() {
  setAvatarStyle(avatarStyle.value === 'portrait' ? 'avatar' : 'portrait');
}

function handleAvatarError(event: Event) {
  const image = event.currentTarget as HTMLImageElement;
  failedAvatarUrls.add(image.currentSrc || image.src);
}

function handleSceneBackdropError() {
  sceneBackdropUnavailable.value = true;
  emit('scene-error');
}

function speakerInitials(speaker: string) {
  const normalized = speaker.replace(/[{}【】[\]（）()\s]/g, '');
  return Array.from(normalized).slice(0, 2).join('') || '?';
}

// 两行对白优先在靠近中点的标点换行，沿用原文和 RGB 标记。
function copyMeasure(text: string) {
  const count = text.length;
  const middle = Math.floor(count / 2);
  const pause = count < 100 ? text.slice(middle, Math.ceil(count * .67)).search(/[，。？！；：]/) : -1;
  return {
    '--copy-count': count,
    '--pair-width': pause < 0 ? count * .515 + 1.6 : (middle + pause + 1) * 1.025 + .28,
    '--copy-wrap': pause < 0 ? 'balance' : 'wrap',
  };
}

function handleScroll() {
  updateNearLatestState();
}

function updateNearLatestState() {
  const viewport = scrollViewport.value;
  if (viewport === null) {
    return;
  }

  isNearLatest.value = viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 84;
  if (isNearLatest.value) {
    showLatestButton.value = false;
  }
}

function scrollToActiveSegment() {
  const viewport = scrollViewport.value;
  const sourceIndex = props.activeSourceIndex;
  if (viewport === null || sourceIndex === null) {
    return;
  }

  const target = viewport.querySelector<HTMLElement>(`[data-source-index="${sourceIndex}"]`);
  if (target === null) {
    return;
  }

  prepareHistoryJump?.();
  const viewportRect = viewport.getBoundingClientRect();
  const targetRect = target.getBoundingClientRect();
  const centeredTop =
    viewport.scrollTop + targetRect.top - viewportRect.top - (viewport.clientHeight - targetRect.height) / 2;
  viewport.scrollTo({ top: Math.max(0, centeredTop), behavior: 'auto' });
}

function scrollToLatest(smooth: boolean) {
  const viewport = scrollViewport.value;
  if (viewport === null) {
    return;
  }

  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  viewport.scrollTo({
    top: viewport.scrollHeight,
    behavior: smooth && !reduceMotion ? 'smooth' : 'auto',
  });
  showLatestButton.value = false;
  isNearLatest.value = true;
}
</script>

<style scoped>
.bp-chat-thread {
  --p5-paper: linear-gradient(142deg, #eef4fc 0%, #f5f9ff 46%, #e3edf9 100%);
  --p5-plane-a: rgba(9, 22, 74, 0.045);
  --p5-plane-b: rgba(9, 22, 74, 0.065);
  --p5-sweep-0: rgba(22, 62, 232, 0.075);
  --p5-sweep-1: rgba(36, 226, 248, 0.045);
  --p5-sweep-2: rgba(9, 22, 74, 0);
  --p5-spine-top: rgba(9, 22, 74, 0.04);
  --p5-spine-mid: rgba(9, 22, 74, 0.13);
  --p5-spine-line: rgba(36, 226, 248, 0.55);
  --p5-hairline-a: rgba(36, 226, 248, 0.52);
  --p5-hairline-b: rgba(244, 50, 82, 0.42);
  --p5-dot-color: rgba(9, 22, 74, 0.085);
  --p5-ink: #08144a;
  --p5-scene-opacity: 0.085;
  --p5-gutter: clamp(16px, 3.4%, 46px);
  --p5-portrait-w: clamp(176px, 20cqi, 248px);
  position: relative;
  isolation: isolate;
  box-sizing: border-box;
  display: grid;
  grid-template: minmax(0, 1fr) / minmax(0, 1fr);
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: var(--p5-ink);
  background: var(--p5-paper);
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
}

.bp-chat-scene-backdrop {
  position: absolute;
  inset: -12px;
  z-index: 0;
  pointer-events: none;
  opacity: var(--p5-scene-opacity, 0.09);
  filter: saturate(0.6) blur(10px);
}

.bp-chat-scene-backdrop-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tide-memory {
  position:absolute;
  bottom:0;
  width:100%;
  height:75%;
  z-index:1;
  opacity:.5;
  pointer-events:none;
  mask-image:linear-gradient(153deg,transparent 7%,#0006 42%,#000 100%);
}
.tide-memory svg,.tide-memory img {
  position:absolute;
  width:100%;
  height:100%;
  object-fit:cover;
  object-position:59% 50%;
}
.tide-memory img {
  mask-image:linear-gradient(170deg,transparent 12%,#000 54%);
}
.is-midnight .tide-memory {opacity:.78;}
.bp-chat-thread {timeline-scope:--tide-log;}
.bp-chat-thread-viewport {scroll-timeline:--tide-log y;}
@media (prefers-reduced-motion:no-preference) {
  @supports (animation-timeline:scroll()) {
    .tide-memory {
      height:92%;
      animation:tide-recall linear both;
      animation-timeline:--tide-log;
    }
    @keyframes tide-recall {
      from {transform:translate3d(0,30%,0) scale(1.05);}
      to {transform:translate3d(0,0,0) scale(1);}
    }
  }
}
.bp-chat-thread-sync {
  position: absolute;
  bottom: 10px;
  left: var(--p5-gutter);
  z-index: 6;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  background: #08144a;
  color: #24e2f8;
  border: 1.5px solid #24e2f8;
  transform: skewX(-10deg);
  font: 900 italic 11px/1.2 'Bahnschrift', monospace;
  letter-spacing: 0.1em;
  pointer-events: none;
}

.bp-chat-thread-sync svg {
  width: 13px;
  height: 13px;
  fill: currentColor;
  animation: bp-p5-sync 1.2s ease-in-out infinite alternate;
}

@keyframes bp-p5-sync {
  to {
    opacity: 0.45;
  }
}

.bp-chat-thread-viewport {
  position: relative;
  z-index: 2;
  min-height: 0;
  overflow: hidden auto;
  overscroll-behavior: contain;
  padding: 68px var(--p5-gutter) 44px;
}

:global(.bp-fs-workspace.is-compact-landscape .bp-chat-thread-viewport) {
  padding-top: 46px;
}

.bp-chat-thread-viewport::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

.bp-chat-thread-viewport::-webkit-scrollbar-track {
  background: transparent;
}

.bp-chat-thread-viewport::-webkit-scrollbar-thumb {
  background: rgba(42, 148, 232, 0.48);
  border-radius: 999px;
  border: 1px solid transparent;
}

.bp-chat-thread-viewport::-webkit-scrollbar-thumb:hover {
  background: rgba(22, 62, 232, 0.78);
}

.bp-chat-thread-viewport::-webkit-scrollbar-button {
  display: none;
  width: 0;
  height: 0;
}

@supports not selector(::-webkit-scrollbar) {
  .bp-chat-thread-viewport {
    scrollbar-width: thin;
    scrollbar-color: rgba(42, 148, 232, 0.56) transparent;
  }
}
.bp-chat-thread-list {
  display: flex;
  flex-direction: column;
  gap: 22px;
  width: 100%;
  max-width: none;
  list-style: none;
  margin: 0 auto;
  padding: 0;
}

.bp-chat-latest-button {
  position: absolute;
  z-index: 6;
  inset: auto var(--p5-gutter) 14px auto;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 20px;
  min-height: 38px;
  border: 2.5px solid #ffffff;
  border-radius: 0;
  background: #08144a;
  color: #ffffff;
  box-shadow: 5px 5px 0 #f43252;
  transform: rotate(-1.5deg) skewX(-8deg);
  font-family: var(--bp-title-font, sans-serif);
  font-size: 13px;
  font-weight: 950;
  letter-spacing: 0.08em;
  cursor: pointer;
  transition:
    transform 150ms cubic-bezier(0.2, 0.8, 0.2, 1),
    background 150ms ease,
    box-shadow 150ms ease;
}

.bp-chat-latest-icon {
  width: 15px;
  height: 15px;
  flex: none;
}

.bp-chat-latest-button:is(:hover, :focus-visible) {
  background: #163ee8;
  transform: rotate(-1.5deg) skewX(-8deg) translate(-2px, -2px);
  box-shadow: 7px 7px 0 #24e2f8;
}

.bp-chat-empty-state {
  display: grid;
  place-content: center;
  justify-items: center;
  min-height: 100%;
  gap: 8px;
  color: #3d5278;
  text-align: center;
}

.bp-chat-empty-state svg {
  width: 44px;
  height: 44px;
  color: #163ee8;
}

.bp-chat-empty-state strong {
  color: var(--p5-ink);
  font-size: 18px;
  font-weight: 900;
}

.bp-chat-empty-state p {
  margin: 0;
  font-size: 13px;
}

.bp-chat-thread.is-mobile {
  --p5-gutter: 12px;
  --p5-portrait-w: 118px;
}

.bp-chat-thread.is-mobile .bp-chat-thread-viewport {
  padding: 18px 12px 30px;
}

@container bp-host (max-width: 560px) {
  .bp-chat-thread {
    --p5-gutter: 12px;
    --p5-portrait-w: clamp(104px, 27cqi, 132px);
  }
  .bp-chat-thread .bp-chat-thread-viewport {
    padding: 18px 12px 30px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .bp-chat-thread-sync svg,
  .bp-chat-latest-button {
    animation: none;
    transition: none;
  }
}
</style>

<style scoped src="./narrative-chat-dialogue.css"></style>
<style scoped src="./narrative-chat-midnight.css"></style>
<style src="./chat-inks.css"></style>
<style scoped src="./narrative-chat-paper.css"></style>
