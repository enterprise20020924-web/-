<template>
  <section :class="['bp-chat-thread', `is-${layout}`, { 'is-midnight': isMidnightMode }]" aria-label="气泡聊天记录">
    <PaperBackdrop v-if="desktop" />
    <ChatPortraitInk v-if="desktop" :id="printId" />
    <template v-else>
      <LogStageBackdrop />
      <LogPortraitFrame :id="printId" />
    </template>

    <span v-if="isStreaming" class="bp-chat-thread-sync" aria-live="polite">
      <svg viewBox="0 0 14 16" aria-hidden="true"><path d="m1 10 5-8h3L4 10Zm5 4 5-8h3l-5 8Z" /></svg>续写中
    </span>

    <div ref="scrollViewport" class="bp-chat-thread-viewport" @scroll.passive="handleScroll">
      <div v-if="rows.length > 0" class="bp-chat-thread-list" :class="{ 'is-anchored': useEstimatedHeights }" role="list" aria-live="polite">
        <span v-if="isLongHistory && !useEstimatedHeights" ref="historyProbe" class="bp-chat-history-probe" aria-hidden="true"></span>
        <ol
          v-for="(group, groupIndex) in displayGroups"
          :key="groupIndex"
          v-memo="[group.rows, group.active, group.paint, group.archived, desktop, isLongHistory, avatarStyle, isMidnightMode, sceneBackgroundUrl, sceneBackdropUnavailable]"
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
              <p>
                <NarrativeRgbText v-if="row.rgbSpans?.length" :text="row.text" :rgb-spans="row.rgbSpans" :dark="isMidnightMode" />
                <span v-else class="bp-rgb-text">{{ row.text }}</span>
              </p>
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
                    <svg v-else-if="group.paint" class="radio-medal" :class="{ 'is-reverse': row.side === 'right' }" viewBox="0 0 72 72" fill="none" aria-hidden="true">
                      <use :href="`#${printId}-back`" />
                    </svg>
                    <span v-if="group.paint" class="bp-chat-cutin-clip" :class="{ 'is-mirrored': row.side === 'right' }">
                      <img
                        v-if="row.avatar"
                        :key="row.avatar.url"
                        :class="['bp-chat-avatar-image', `is-${row.avatar.kind}`]"
                        :src="row.avatar.url"
                        :alt="`${row.speaker}${row.avatar.kind === 'portrait' ? '立绘' : 'Q版'}头像`"
                        :loading="group.archived ? 'lazy' : 'eager'"
                        decoding="async"
                        @error="handleAvatarError"
                      />
                      <CrowdPortrait v-else-if="row.segmentKind === 'npc'" class="bp-chat-shadow" />
                      <span v-else class="bp-chat-avatar-fallback">{{ speakerInitials(row.speaker) }}</span>
                    </span>
                    <svg v-if="desktop && group.paint" class="chat-print-frame chat-print-ink is-front" :class="{ 'is-reverse': row.side === 'right' }" viewBox="0 0 224 173" aria-hidden="true">
                      <use :href="`#${printId}-${row.side === 'right' ? 'right' : 'left'}-front`"/>
                    </svg>
                    <svg v-else-if="group.paint" class="radio-medal is-front" :class="{ 'is-reverse': row.side === 'right' }" viewBox="0 0 72 72" fill="none" aria-hidden="true">
                      <use :href="`#${printId}-front`" />
                    </svg>
                  </span>
                </button>
              </div>

              <div class="bp-chat-message-stack">
                <div v-if="row.startsGroup && row.side !== 'right'" class="bp-chat-speaker-line">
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
                  <svg
                    v-if="!desktop"
                    v-radio-bubble="row.startsGroup && row.side !== 'center'"
                    class="p5-bubble-svg radio-bubble" :class="{ 'is-right': row.side === 'right' }"
                    preserveAspectRatio="none" aria-hidden="true" focusable="false"
                  >
                    <path fill="var(--msg-depth)" transform="translate(0 2)"/>
                    <path fill="var(--msg-face)" stroke="var(--msg-edge)" stroke-linejoin="round" />
                    <path stroke="var(--msg-trim)" stroke-width="1.2" fill="none"/>
                    <path v-if="row.sourceIndex === group.active" style="transform:translate(100%,100%)" d="M-4-12l1.6 5.4 5.4 1.6-5.4 1.6-1.6 5.4-1.6-5.4-5.4-1.6 5.4-1.6Z" fill="var(--msg-trim)" />
                  </svg>
                  <NarrativeBubbleSurface
                    v-else-if="group.paint"
                    :side="row.side"
                    :has-tail="row.startsGroup"
                    :active="row.sourceIndex === group.active"
                  />
                  <p class="bp-chat-bubble">
                    <NarrativeRgbText v-if="row.rgbSpans?.length" :text="row.text" :rgb-spans="row.rgbSpans" :dark="isMidnightMode" />
                    <span v-else class="bp-rgb-text">{{ row.text }}</span>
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
import { computed, nextTick, reactive, ref, useId, watch } from 'vue';
import { buildNarrativeChatRows, resolveNarrativeChatAppendAction } from '../engine/narrative-chat';
import { projectRgbSpans } from '../engine/rgb-names';
import { useNarrativeChatTheme } from './narrative-chat-theme';
import { chooseChatAvatar, useChatAvatarStyle } from './narrative-chat-avatar';
import NarrativeBubbleSurface from './NarrativeBubbleSurface.vue';
import { vRadioBubble } from './radio-bubble';
import NarrativeNarrationSurface from './NarrativeNarrationSurface.vue';
import LogStageBackdrop from '../vector/LogStageBackdrop.vue';
import PaperBackdrop from '../vector/PaperBackdrop.vue';
import ChatPortraitInk from '../vector/ChatPortraitInk.vue';
import { CrowdPortrait } from '../vector/crowd-portrait';
import { subscribeSvgSize } from '../vector/svg-size-observer';
import ChatExpressionPanel from './ChatExpressionPanel.vue';
import { chatExpressionFrame, loadDialoguePortraits } from '../stage/DialoguePortrait';
import NarrativeRgbText from './NarrativeRgbText.vue';
import LogPortraitFrame from '../vector/LogPortraitFrame.vue';
import type { NarrativeChatAvatarCandidate, NarrativeChatRow, NarrativeTranscript } from '../engine/narrative-chat';

const props = defineProps<{
  transcript: NarrativeTranscript;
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
const showLatestButton = ref(false);
const sceneBackdropUnavailable = ref(false);
const desktop = computed(() => props.layout === 'desktop');
const printId = 'bubble-frame-' + useId();
const rows = computed(() => buildNarrativeChatRows(props.transcript.paragraphs, props.transcript));
const openingCaption = computed(() => rows.value.find(row => row.kind === 'narration')?.id);
const failedFrames = reactive(new Set<number>());
type ChatItem = NarrativeChatRow & {
  avatar: NarrativeChatAvatarCandidate | null;
  frame?: ReturnType<typeof chatExpressionFrame>;
};

if (desktop.value) void loadDialoguePortraits();

const isLongHistory = computed(() => rows.value.length > 24);
// Without native scroll anchoring, measure each group before letting it collapse offscreen.
const useEstimatedHeights = computed(() => !desktop.value && CSS.supports('overflow-anchor: auto') && CSS.supports('content-visibility: auto'));
const historyGroups = computed(() => {
  const groupSize = desktop.value || !isLongHistory.value ? 12 : 4;
  const groups = [];
  let previous: ChatItem | undefined;
  const history = rows.value;
  for (let start = 0; start < history.length; start += groupSize) {
    groups.push(history.slice(start, start + groupSize).map(row => {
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
// Keep text, keyboard targets and selection intact. Only the desktop paper artwork needs a paint window.
const nearby = reactive(new Set<number>());
const displayGroups = computed(() => {
  const active = props.activeSourceIndex;
  return historyGroups.value.map((rows, index, groups) => {
    const selected = active !== null && rows[0].sourceIndex <= active && rows[rows.length - 1].sourceIndex >= active;
    const archived = index > 0 && index < groups.length - 1 && !selected;
    return { rows, archived, active: selected ? active : null, paint: !desktop.value || !archived || nearby.has(index) };
  });
});

// Measure nearby phone groups one frame at a time. The browser remembers their exact block sizes
// when content-visibility returns to auto, so fast scrolling does not have to lay them out from scratch.
const mobileHistory = computed(() => useEstimatedHeights.value && isLongHistory.value && !props.isStreaming
  && props.activeSourceIndex !== null ? rows.value : null);
watch([scrollViewport, mobileHistory], ([viewport, rows], _previous, onCleanup) => {
  if (!viewport || !rows) return;
  const view = viewport.ownerDocument.defaultView!;
  const groups = viewport.querySelectorAll<HTMLElement>('.bp-chat-history-group');
  const active = Number(viewport.querySelector('.bp-chat-row.is-active')?.parentElement?.dataset.group ?? 0);
  let left = active - 1, right = active + 1;
  let previous: HTMLElement | undefined;
  let frame = 0;
  const resume = _.debounce(() => { frame = view.requestAnimationFrame(measureNext); }, 200);
  const onMove = () => {
    view.cancelAnimationFrame(frame);
    resume();
  };
  const pause = () => {
    viewport.removeEventListener('scroll', onMove);
    view.cancelAnimationFrame(frame);
    resume.cancel();
    previous?.style.removeProperty('content-visibility');
  };
  function measureNext() {
    if (left < 1 && right >= groups.length - 1) {
      pause();
      visibility.disconnect();
      return;
    }
    previous?.style.removeProperty('content-visibility');
    const forward = left < 1 || (right < groups.length - 1 && right - active <= active - left);
    previous = groups[forward ? right++ : left--];
    previous.style.contentVisibility = 'visible';
    frame = view.requestAnimationFrame(measureNext);
  }
  const visibility = new view.IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      viewport.addEventListener('scroll', onMove, { passive: true });
      resume();
    } else pause();
  });
  visibility.observe(viewport);
  onCleanup(() => {
    visibility.disconnect();
    pause();
  });
}, { flush: 'post' });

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
  let writeFrame = 0;
  const heights = new Map<HTMLElement, number>();

  function measureGroup(group: HTMLOListElement) {
    heights.delete(group);
    group.removeAttribute('data-measured');
    observer.unobserve(group);
    observer.observe(group);
  }

  function remeasureGroups() {
    measuredSize = layoutSize();
    groups.forEach(measureGroup);
  }

  // Changing content visibility inside a resize delivery can invalidate that same delivery.
  function commitSizes() {
    writeFrame = 0;
    for (const [group, height] of heights) {
      group.style.containIntrinsicBlockSize = `auto ${height}px`;
      group.dataset.measured = '';
    }
    heights.clear();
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
        heights.set(group, contentRect.height);
      }
    }
    if (heights.size && !writeFrame) writeFrame = view.requestAnimationFrame(commitSizes);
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
        heights.delete(group);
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
    view.cancelAnimationFrame(writeFrame);
    observer.disconnect();
    visibility.disconnect();
    nearby.clear();
    for (const group of groups) {
      group.removeAttribute('data-measured');
      group.removeAttribute('data-onscreen');
      group.style.removeProperty('contain-intrinsic-block-size');
    }
  });
}, { flush: 'post' });

watch([scrollViewport, () => props.activeSourceIndex], ([viewport, source], _, onCleanup) => {
  if (!viewport || source === null) return;
  if (desktop.value) {
    scrollToActiveSegment(viewport, source);
    return;
  }
  // Center the phone transcript in the first layout delivery, before paint, not during Vue's DOM patch.
  const stop = subscribeSvgSize(viewport, rect => {
    if (!rect.height) return;
    stop();
    scrollToActiveSegment(viewport, source, rect);
  });
  onCleanup(stop);
}, { flush: 'post' });

watch(
  () => props.sceneBackgroundUrl,
  () => {
    sceneBackdropUnavailable.value = false;
  },
);

watch(
  () => rows.value.length,
  async (rowCount, previousRowCount) => {
    const appendAction = resolveNarrativeChatAppendAction({
      isStreaming: props.isStreaming,
      isNearLatest: !props.isStreaming || isNearLatest(),
      previousRowCount,
      rowCount,
    });
    await nextTick();

    if (appendAction === 'none') {
      handleScroll();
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
  if (showLatestButton.value && isNearLatest()) showLatestButton.value = false;
}

function isNearLatest() {
  const viewport = scrollViewport.value;
  return !viewport || viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 84;
}

function scrollToActiveSegment(viewport: HTMLElement, sourceIndex: number, rect?: DOMRectReadOnly) {
  const target = viewport.querySelector<HTMLElement>(`[data-source-index="${sourceIndex}"]`);
  if (target === null) {
    return;
  }

  prepareHistoryJump?.();
  const viewportRect = rect ?? viewport.getBoundingClientRect();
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
}
</script>

<style scoped>
.bp-rgb-text {
  font: inherit;
  color: inherit;
}
.radio-medal {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}
.radio-medal.is-reverse { transform: scaleX(-1); }
.radio-medal.is-front { z-index: 3; }
.radio-bubble {
  position: absolute;
  z-index: -1;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}
.radio-bubble.is-right { transform: scaleX(-1); }
.bp-chat-thread {
  --p5-paper: linear-gradient(142deg, #eef4fc 0%, #f5f9ff 46%, #e3edf9 100%);
  --p5-ink: #08144a;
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
<style scoped src="./narrative-chat-stellar.css"></style>
