<template>
  <article
    class="gallery"
    :class="{
      'is-night': isMidnightMode,
      'is-handheld': phonePresentation,
      'is-zoomed': zoom > 1,
      'is-plain': plain,
      'is-held': holding,
      'is-animated': animate,
      'is-narrow': narrow,
      'has-intro': sideNote,
      'has-wardrobe': hasWardrobe,
      'note-open': showNote,
    }"
    :data-ink="palette"
    @keydown="keys"
    @error.capture="checkSheet"
  >
    <template v-if="!phonePresentation">
    <svg class="gallery-silkscreen" width="0" height="0" aria-hidden="true">
      <defs>
        <filter :id="uid + '-print'" color-interpolation-filters="sRGB">
          <feColorMatrix type="saturate" values="0"/>
          <feComponentTransfer>
            <feFuncR type="table" :tableValues="ink[0]"/>
            <feFuncG type="table" :tableValues="ink[1]"/>
            <feFuncB type="table" :tableValues="ink[2]"/>
          </feComponentTransfer>
        </filter>
        <path :id="uid + '-light'" d="M0 -34Q3 -4 24 0Q3 4 0 34Q-3 4 -24 0Q-3 -4 0 -34"/>
        <path :id="uid + '-petal'" d="M0 -14C-25 -27 -132 -159 -115 -263C-105 -319 -48 -361 0 -373C48 -361 105 -319 115 -263C132 -159 25 -27 0 -14Z"/>
      </defs>
    </svg>
    <div class="gallery-paper" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="none" class="gallery-sky" aria-hidden="true">
        <defs>
          <linearGradient :id="uid + '-day'" x1="0%" y1="0%" x2="85%" y2="100%">
            <stop stop-color="var(--glint)" offset="0"/><stop stop-color="var(--field)" offset=".6"/><stop stop-color="var(--mist)" offset="1"/>
          </linearGradient>
          <pattern :id="uid + '-dots'" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(20)">
            <circle cx="4" cy="4" r="2.5" fill="var(--key)"/>
          </pattern>
          <pattern :id="uid + '-shade'" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(30)">
            <path d="M0 0V7" stroke="var(--ink)" stroke-width="2"/>
          </pattern>
        </defs>
        <path :fill="'url(#' + uid + '-day)'" d="M0 0H1440V900H0Z"/>
        <path fill="var(--paper)" opacity=".76" d="M436 774 802 0H1051ZM602 805 1440 14V67ZM760 850 1440 370V506Z"/>
        <path fill="var(--glint)" opacity=".42" d="M436 672 709 0H821ZM536 765 712 364 818 261ZM1190 198 1384 0H1440V48Z"/>
        <path fill="var(--key)" opacity=".075" d="M580 748 1118 0H1182ZM658 770 1440 126V244Z"/>
        <path :fill="'url(#' + uid + '-dots)'" opacity=".19" d="M1140 0H1440V422L1372 320 1396 195 1280 248Z"/>
        <g v-if="art?.id === 54" transform="translate(1258 340) rotate(23) scale(.85)" fill="var(--paper)" opacity=".57">
          <use :href="'#' + uid + '-petal'"/><use :href="'#' + uid + '-petal'" transform="rotate(72)"/><use :href="'#' + uid + '-petal'" transform="rotate(144)"/>
          <use :href="'#' + uid + '-petal'" transform="rotate(216)"/><use :href="'#' + uid + '-petal'" transform="rotate(288)"/>
          <circle r="55" fill="var(--field)"/><circle r="33"/>
        </g>
        <g v-else fill="var(--paper)" opacity=".51" transform="translate(1278 263) rotate(12)">
          <path d="M0-330 48-59 310-123 91 18 213 254 0 94-215 249-96 17-312-110-49-54Z"/>
          <path d="M-247 46 18-192 78-210-219 75Z"/>
        </g>
        <g fill="none" stroke="var(--paper)">
          <path d="M653 823Q1264 345 1440 56M622 514Q1096 356 1460 -74" stroke-width="3"/>
          <path d="M504 831Q1167 433 1260 -35" stroke-width="1.6" stroke-dasharray="66 8 3 15"/>
        </g>
        <g fill="var(--key)">
          <use :href="'#' + uid + '-light'" x="1156" y="196"/><use :href="'#' + uid + '-light'" transform="translate(1337 470) scale(.5)"/>
          <use :href="'#' + uid + '-light'" transform="translate(689 411) scale(.55)"/>
        </g>
        <g fill="var(--paper)">
          <use :href="'#' + uid + '-light'" transform="translate(1195 213) scale(.5)"/><use :href="'#' + uid + '-light'" transform="translate(1310 508) scale(1.15)"/>
          <use :href="'#' + uid + '-light'" transform="translate(742 110) scale(.77)"/><use :href="'#' + uid + '-light'" transform="translate(1152 580) scale(.64)"/>
        </g>
        <path fill="var(--key)" opacity=".16" d="M493 898 1440 547V900Z"/>
        <path fill="var(--mist)" d="M642 867 1440 524V597Z"/>
        <path fill="var(--key)" d="M450 927 1440 657V900Z"/>
        <path fill="var(--accent)" d="M640 889 1440 616V634ZM817 899 1440 701V799Z"/>
        <path fill="var(--ink)" d="M720 919 1440 761V900Z"/>
        <path :fill="'url(#' + uid + '-shade)'" d="M1152 827 1440 700V754Z"/>
        <path fill="var(--paper)" d="M598 889 1440 662V705ZM1151 772 1440 652 1362 696Z"/>
        <path fill="var(--warm)" d="M1248 670 1440 560V596Z"/>
        <path fill="var(--ink)" d="M556 888 956 830 1002 850 904 883Z"/>
        <path fill="var(--paper)" d="M671 883 907 857 874 873Z"/>
        <path fill="var(--accent)" d="M505 900 828 865 745 887Z"/>
      </svg>
    </div>
    <div class="gallery-panel" :inert="!poster" :aria-hidden="!poster || undefined">
      <svg class="gallery-rail" viewBox="0 0 786 900" preserveAspectRatio="none" aria-hidden="true">
        <path fill="var(--accent)" d="M0 0H786L470 900H0Z"/>
        <path fill="var(--ink)" d="M0 0H754L462 900H0Z"/>
        <path fill="var(--paper)" d="M0 0H750L436 900H0Z"/>
        <path fill="var(--ink)" d="M719 0 408 900H0V0Z"/>
        <path stroke="var(--paper)" stroke-width="13" stroke-dasharray="15 9" d="M701 -5 391 907"/>
        <path fill="var(--paper)" d="M764 2 620 476 642 381ZM614 536 539 738 627 527Z"/>
        <path d="M785 0 694 173 746 0Z" fill="var(--warm)"/>
        <path fill="var(--key)" d="M688 0 712 0 628 202Z"/>
      </svg>
      <div class="gallery-cut" aria-hidden="true" :style="{ filter: 'url(#' + uid + '-print)' }">
        <GalleryPortrait class="gallery-photo" :style="photo" alt="" draggable="false" />
        <div class="gallery-grain"></div>
      </div>
      <svg class="gallery-slashes" viewBox="0 0 786 900" preserveAspectRatio="none" aria-hidden="true">
        <path fill="var(--ink)" d="M0 652 461 615 382 893 348 900H0Z"/>
        <path fill="var(--key)" d="M0 639 514 548 330 736 553 748 299 900H0Z"/>
        <path fill="var(--accent)" d="M0 694 560 555 188 705 451 684 210 837 0 889Z"/>
        <path fill="var(--ink)" d="M0 730 449 622 416 816 378 900H0Z"/>
        <path fill="var(--key)" d="M0 799 422 726 371 900H0Z"/>
        <path :fill="'url(#' + uid + '-dots)'" d="M0 436 176 618 0 732Z" opacity=".6"/>
        <path fill="var(--ink)" d="M0 836 514 745 443 900H0Z"/>
        <path fill="var(--accent)" d="M0 894 407 860 271 900H0Z"/>
        <path fill="var(--paper)" d="M0 597 174 591 0 627ZM195 889 566 774 422 802Z"/>
        <path fill="var(--key)" d="M274 900 549 798 455 873Z"/>
        <path fill="var(--warm)" d="M0 613 125 613 0 643ZM361 900 537 824 469 882Z"/>
        <path stroke="var(--paper)" stroke-width="2" fill="none" d="M0 880 576 744 555 748 599 722M0 643 596 556"/>
        <path fill="var(--paper)" d="M0 166 273 20 208 40 265 0H0Z"/>
        <path fill="var(--accent)" d="M0 138 218 33 198 0H0Z"/>
        <path fill="var(--key)" d="M0 82 251 0H0Z"/>
        <path fill="var(--ink)" d="M0 37 168 0H0Z"/>
        <use :href="'#' + uid + '-light'" x="531" y="554" fill="var(--paper)"/>
        <use :href="'#' + uid + '-light'" transform="translate(65 550) scale(.64)" fill="var(--paper)"/>
      </svg>
      <button class="gallery-focus" type="button" aria-label="查看面部特写" @click="closeUp">
        <span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>
          特写
        </span>
      </button>
      <div class="gallery-name">
        <svg viewBox="0 0 680 176" preserveAspectRatio="none" aria-hidden="true">
          <path fill="var(--ink)" d="M0 33 596 0 562 31 679 19 610 56 637 65 590 120 650 119 511 157 0 171Z"/>
          <path fill="var(--accent)" d="M0 61 476 13 46 57 0 131ZM26 160 670 120 528 151 598 148 99 173Z"/>
          <path fill="var(--paper)" d="M0 24 350 18 0 47ZM530 13 599 0 570 27Z"/>
          <path fill="var(--warm)" d="M103 166 471 152 361 170Z"/>
          <path fill="var(--ink)" d="M581 45 598 9 610 45 664 46 611 66 600 113 586 68 562 71Z"/>
          <path fill="var(--paper)" d="M594 49 602 7 609 49 653 51 609 58 601 99 594 58 552 54Z"/>
          <path fill="var(--accent)" d="m626 88 4-13 3 12 14 2-14 2-4 14-3-13-13-2Z"/>
        </svg>
        <h3 :style="{ '--letters': Math.max(5, name.length) }">{{ name }}</h3>
      </div>
    </div>
    </template>
    <div
      ref="surface"
      class="loupe"
      role="group"
      :aria-label="name + '立绘，可用滚轮或双指缩放，放大后拖动查看'"
      tabindex="0"
      @wheel.prevent.stop="wheel"
      @dblclick.prevent="toggleZoom"
      @pointerdown="begin"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @lostpointercapture="end"
    >
      <GalleryPortrait
        :alt="name"
        class="bp-portrait-preview-image"
        :style="picture"
        draggable="false"
        @load="fitImage"
        @error="originalOnly = true"
      />
    </div>
    <GalleryOrrery
      v-if="phonePresentation"
      ref="orrery"
      :name="name"
      :night="isMidnightMode"
      :profile="introduction"
      :outfit="hasWardrobe && art ? art.id : null"
      :mood="mood"
      :mood-label="canChangeMood ? moodLabels[dialogueMoods[mood]] : null"
      :zoom="zoom"
      :plain="plain"
      @wear="wear"
      @cycle="cycle"
      @scale="scale"
      @background="togglePaper"
      @focus="closeUp"
      @close="emit('close')"
    />
    <template v-else>
    <button class="gallery-return" type="button" aria-label="关闭立绘预览" @click="emit('close')">
      <svg viewBox="0 0 28 24" aria-hidden="true"><path d="m12 4-9 9 9 8M4 13h12q8 0 9-8"/></svg>
      返回
    </button>
    <template v-if="poster && introduction">
      <button
        v-if="!sideNote"
        class="gallery-toggle" type="button" :aria-expanded="showNote" :aria-controls="uid + '-note'"
        @click="showNote = !showNote"
      >
        <svg viewBox="0 0 22 22" aria-hidden="true">
          <path v-if="showNote" d="m5 5 12 12M5 17 17 5"/>
          <path v-else d="M3 2h16v18H3ZM8 8h6m-6 5h6"/>
        </svg>
        {{ showNote ? '收起' : '简介' }}
      </button>
      <aside v-show="sideNote || showNote" :id="uid + '-note'" class="gallery-bio" :aria-labelledby="uid + '-intro'">
        <svg class="bio-stock" viewBox="0 0 300 190" preserveAspectRatio="none" aria-hidden="true">
          <path d="M14 18 298 2 288 163 253 177 286 177 1 190Z" fill="var(--ink)"/>
          <path d="M10 15 295 0 282 167 235 172 268 179 3 185Z" fill="var(--accent)"/>
          <path d="M8 12 293 3 279 163 244 175 0 181Z" fill="var(--ink)"/>
          <path d="M12 16 289 7 275 159 243 171 4 176Z" fill="var(--paper)"/>
          <path d="M245 171 256 158 276 157Z" fill="var(--key)"/>
          <path d="M8 173 54 155 29 168 107 163 54 175Z" fill="var(--mist)"/>
          <path d="m266 10 21 1-2 25Z" fill="var(--warm)"/>
        </svg>
        <h4 :id="uid + '-intro'">
          <svg viewBox="0 0 26 24" aria-hidden="true">
            <path d="M2 3h22v17H2Z" fill="none" stroke="currentColor" stroke-width="2.3"/>
            <circle cx="9" cy="9" r="2.9"/><path d="M4.8 17a4.2 4.2 0 0 1 8.4 0ZM15 8h6v2h-6zm0 5h5v2h-5Z"/>
          </svg>
          <span>{{ narrow ? name : '人物简介' }}</span>
        </h4>
        <dl>
          <div v-for="(value, key) in introduction" :key="key">
            <dt>{{ key }}</dt>
            <dd>{{ value }}</dd>
          </div>
        </dl>
      </aside>
    </template>
    <AmaneWardrobe
      v-if="hasWardrobe && art"
      v-show="poster"
      :active="art.id"
      :mood="mood"
      :compact="!sideNote"
      @wear="wear"
    />
    <div v-if="canChangeMood" class="gallery-mood" role="group" aria-label="切换表情">
      <strong>表情</strong>
      <button type="button" aria-label="上一个表情" @click="cycle(-1)">
        <svg viewBox="0 0 20 22" aria-hidden="true"><path d="m14 4-8 7 8 7"/></svg>
      </button>
      <output aria-live="polite">{{ moodLabels[dialogueMoods[mood]] }}</output>
      <button type="button" aria-label="下一个表情" @click="cycle(1)">
        <svg viewBox="0 0 20 22" aria-hidden="true"><path d="m6 4 8 7-8 7"/></svg>
      </button>
    </div>
    <div class="gallery-tools" role="group" aria-label="立绘缩放">
      <button class="gallery-background" type="button" :aria-pressed="plain" :title="plain ? '显示海报' : '纯色背景'" @click="togglePaper">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v18H3ZM3 17l5-6 5 5 3-3 5 5"/><circle cx="15" cy="8" r="1.6"/></svg>
        <span>{{ plain ? '海报' : '纯色' }}</span>
      </button>
      <div class="gallery-scale">
        <button type="button" aria-label="缩小立绘" :disabled="zoom <= 1" @click="scale(zoom / 1.32)">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17"/></svg>
        </button>
        <button class="gallery-ratio" type="button" aria-label="恢复完整立绘" title="恢复完整立绘" @click="reset">
          {{ Math.round(zoom * 100) }}%
        </button>
        <button type="button" aria-label="放大立绘" :disabled="zoom >= 5" @click="scale(zoom * 1.32)">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10H17M10 3V17"/></svg>
        </button>
      </div>
    </div>
    </template>
  </article>
</template>

<script setup lang="ts">
import { computed, h, inject, onMounted, ref, shallowRef, useId, watch, type FunctionalComponent } from 'vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { defaultStagePalette, stagePaletteKey } from '../modules/narrative-palette';
import { dialogueMoods, type DialogueMood, type DialogueSegment } from '../types/narrative';
import { observeSvgSize } from '../vector/svg-size-observer';
import AmaneWardrobe from './AmaneWardrobe.vue';
import GalleryOrrery from './GalleryOrrery.vue';
import { amaneOutfits, galleryArt, renderPortrait, speechMood, type AmaneOutfit } from './mood/cast';
import { portraitIntroduction } from './portrait-introductions';

const props = defineProps<{ src: string; name: string; line?: DialogueSegment | null }>();
const emit = defineEmits<{ close: [] }>();
const uid = 'proof-' + useId();
const { isMidnightMode } = useNarrativeChatTheme();
const phonePresentation = usePhonePresentation();
const orrery = ref<InstanceType<typeof GalleryOrrery>>();
const colors = inject(stagePaletteKey, null);
const palette = computed(() => colors?.current.value ?? defaultStagePalette);
const ink = computed(() => {
  switch (palette.value) {
    case 'red': return ['.04 .12 .55 .92 1 1 1', '.025 .034 .02 .02 .47 .84 1', '.05 .07 .11 .2 .44 .76 .96'];
    case 'peach': return ['.1 .36 .7 .98 1 1 1', '.04 .1 .18 .37 .6 .86 1', '.13 .21 .27 .32 .42 .67 .95'];
    case 'mint': return ['.01 .015 .02 .035 .22 .68 1', '.07 .24 .43 .66 .84 .97 1', '.13 .34 .53 .7 .77 .86 1'];
    case 'cobalt': return ['.045 .12 .22 .35 .6 .81 1', '.03 .07 .14 .27 .55 .83 1', '.15 .49 .83 1 1 1 1'];
    default: return ['.014 .02 .018 .025 .056 .125 .35 .65 .90 1', '.045 .104 .185 .265 .385 .53 .7 .873 .97 1', '.202 .376 .61 .819 .96 1 1 1 1 1'];
  }
});

const surface = ref<HTMLDivElement | null>(null);
const { width, height } = observeSvgSize(surface);
const zoom = ref(1);
const x = ref(0);
const y = ref(0);
const holding = ref(false);
const animate = ref(false);
const plain = ref(false);
const showNote = ref(false);
const introduction = computed(() => portraitIntroduction(props.name));
const poster = computed(() => !plain.value && zoom.value === 1);
const narrow = computed(() => width.value < 560 || width.value < height.value * 1.08);
const sideNote = computed(() =>
  !!introduction.value && !narrow.value && height.value >= 338 && width.value >= height.value * 1.22,
);

const originalOnly = ref(false);
const sheetMissing = ref(false);
const aspect = ref(9 / 16);
const outfit = shallowRef<AmaneOutfit | null>(null);
const art = computed(() => originalOnly.value ? undefined : outfit.value?.art ?? galleryArt(props.src, props.name));
const hasWardrobe = computed(() => amaneOutfits.some(item => item.art.id === art.value?.id));
function wear(selected: AmaneOutfit) {
  sheetMissing.value = false;
  outfit.value = selected;
}
const moodLabels: Record<DialogueMood, string> = {
  neutral: '默认', happy: '开心', angry: '生气', surprised: '惊讶', sad: '难过', shy: '害羞', smug: '得意',
};
const mood = ref(speechMood(props.line));
const canChangeMood = computed(() => Boolean(art.value?.frame && art.value.sheet && !sheetMissing.value));
function cycle(step: number) {
  mood.value = (mood.value + step + dialogueMoods.length) % dialogueMoods.length;
}
function checkSheet(event: Event) {
  const image = event.target as HTMLImageElement;
  if (image.dataset.retried && image.parentElement?.hasAttribute('data-mood-sheet') && !image.closest('.gallery-wardrobe')) {
    sheetMissing.value = true;
    mood.value = 0;
  }
}
const GalleryPortrait: FunctionalComponent = (_, { attrs }) => {
  const entry = art.value;
  if (!entry?.src || !entry.frame) return h('img', { ...attrs, src: props.src });
  return renderPortrait(entry.src, props.line, attrs, { art: entry, mood: mood.value });
};
GalleryPortrait.inheritAttrs = false;

// 特写和全身共用同一份底图与表情坐标。没有定位数据的旧图取较宽的上半身。
const face = computed(() => {
  const entry = art.value;
  if (!entry?.frame) return { x: .5, y: .21, span: .2 };
  const [w, h] = entry.size;
  const [left, top, fw, fh] = entry.frame;
  return { x: (left + fw / 2) / w, y: (top + fh / 2) / h, span: Math.max(fw, fh) / h };
});
const ratio = computed(() => art.value?.frame ? art.value.size[0] / art.value.size[1] : aspect.value);
const photo = computed(() => {
  const f = face.value;
  const span = Math.min(width.value * (narrow.value ? .365 : .29), height.value * .475);
  const h = span / f.span;
  return { width: h * ratio.value + 'px', height: h + 'px', transform: 'translate(' + -100 * f.x + '%,' + -100 * f.y + '%)' };
});
const size = computed(() => {
  const w = width.value, h = height.value;
  if (phonePresentation.value) {
    const fit = Math.min(h * .975, w * .98 / ratio.value);
    return { w: fit * ratio.value, h: fit, cx: 0, cy: 0 };
  }
  const tall = narrow.value && h > w;
  const maxWidth = !poster.value ? w : w * (narrow.value ? .78 : sideNote.value ? .383 : .49);
  const maxHeight = !poster.value ? .978 * h : h * (tall ? .78 : narrow.value ? .84 : .978);
  const imageHeight = Math.min(maxHeight, maxWidth / ratio.value);
  return {
    w: imageHeight * ratio.value, h: imageHeight,
    cx: poster.value ? w * (narrow.value ? .132 : sideNote.value ? .093 : .128) : 0,
    cy: poster.value && tall ? -h * .067 : 0,
  };
});
const picture = computed(() => {
  const { w, h, cx, cy } = size.value;
  return {
    width: w + 'px', height: h + 'px',
    transform: 'translate3d(' + (cx + x.value) + 'px,' + (cy + y.value) + 'px,0) scale(' + zoom.value + ')',
  };
});
function fitImage(event: Event) {
  const image = event.currentTarget as HTMLImageElement;
  aspect.value = image.naturalWidth / image.naturalHeight;
}
function bound(position: number, length: number, total: number) {
  const extent = Math.max(0, (length * zoom.value - total) / 2);
  return Math.max(-extent, Math.min(extent, position));
}
function place(dx: number, dy: number) {
  x.value = bound(dx, size.value.w, width.value);
  y.value = bound(dy, size.value.h, height.value);
}
interface Point { x: number; y: number }
const origin = { x: 0, y: 0 };
function scale(next: number, from = origin, to = from, smooth = true) {
  const before = size.value;
  const prev = zoom.value;
  animate.value = smooth;
  showNote.value = false;
  zoom.value = Math.max(1, Math.min(5, next));
  const factor = (size.value.h * zoom.value) / (before.h * prev || 1);
  place((x.value + before.cx - from.x) * factor + to.x, (y.value + before.cy - from.y) * factor + to.y);
}
function reset() {
  scale(1);
}
function togglePaper() {
  animate.value = true;
  showNote.value = false;
  plain.value = !plain.value;
}
function closeUp() {
  const f = face.value;
  const { w, h, cx, cy } = size.value;
  scale(.455 * height.value / (f.span * Math.min(height.value * .978, width.value / ratio.value)),
    { x: cx + (f.x - .5) * w, y: cy + (f.y - .5) * h }, origin);
  surface.value?.focus({ preventScroll: true });
}
function relative(event: MouseEvent) {
  const box = surface.value!.getBoundingClientRect();
  return { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 };
}
function wheel(event: WheelEvent) {
  const at = relative(event);
  scale(zoom.value * Math.exp(-event.deltaY * (event.deltaMode === 0 ? .002 : .04)), at, at, false);
}
function toggleZoom(event: MouseEvent) {
  scale(zoom.value === 1 ? 2.5 : 1, relative(event));
}
const pointers = new Map<number, Point>();
function begin(event: PointerEvent) {
  if (event.button !== 0) return;
  orrery.value?.collapse();
  showNote.value = false;
  surface.value!.setPointerCapture(event.pointerId);
  holding.value = true;
  pointers.set(event.pointerId, relative(event));
}
function end(event: PointerEvent) {
  pointers.delete(event.pointerId);
  holding.value = pointers.size > 0;
}
function gesture() {
  const [a, b] = pointers.values();
  if (!b) return { center: a, distance: 1 };
  return {
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
  };
}
function move(event: PointerEvent) {
  if (!pointers.has(event.pointerId)) return;
  const previous = gesture();
  pointers.set(event.pointerId, relative(event));
  const current = gesture();
  scale((zoom.value * current.distance) / previous.distance, previous.center, current.center, false);
}
function keys(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey) return;
  switch (event.key) {
    case 'Escape':
      if (orrery.value?.collapse()) break;
      if (showNote.value && !sideNote.value) showNote.value = false;
      else emit('close');
      break;
    case '0': reset(); break;
    case '-': scale(zoom.value / 1.32); break;
    case '+':
    case '=': scale(zoom.value * 1.32); break;
    case 'ArrowLeft':
    case 'ArrowRight': {
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      if (zoom.value === 1 && canChangeMood.value) cycle(direction);
      else place(x.value - 48 * direction, y.value);
      break;
    }
    case 'ArrowDown': place(x.value, y.value - 48); break;
    case 'ArrowUp': place(x.value, y.value + 48); break;
    default: return;
  }
  event.stopPropagation();
  event.preventDefault();
}
watch([width, height], () => {
  animate.value = false;
  showNote.value = false;
  place(x.value, y.value);
});
watch(() => props.src, () => {
  outfit.value = null;
  sheetMissing.value = originalOnly.value = plain.value = false;
  mood.value = speechMood(props.line);
  reset();
});
onMounted(() => surface.value?.focus({ preventScroll: true }));
</script>

<style scoped src="./portrait-gallery.css"></style>
<style scoped>
.gallery.is-handheld { --clean: #e2e6ef; background: var(--clean); }
.gallery.is-handheld.is-night { --clean: #151e30; }
.gallery.is-handheld .loupe { inset: max(var(--bp-safe-top, 0px), 49px) 0 calc(68px + var(--bp-safe-bottom, 0px)); }
.gallery.is-handheld .loupe .bp-portrait-preview-image { filter: drop-shadow(1px 6px 7px #101e3736); }
.gallery.is-handheld:is(.is-plain,.is-zoomed) .loupe .bp-portrait-preview-image { filter: none; }
@container gallery (orientation: landscape) and (min-width: 550px) {
  .gallery.is-handheld .loupe { inset: 0 126px 0 132px; }
}
</style>
