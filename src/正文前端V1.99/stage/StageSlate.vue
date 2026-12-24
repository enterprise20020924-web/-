<template>
  <ChatTabletBar v-if="tablet" :bar="tablet" :midnight="midnight" />
  <div
    ref="root" class="sky-tools stage-slate" :class="{ 'is-unfolded': opened, 'in-reading': !!reading, 'tablet-actions': !!tablet }"
    :data-reading="reading"
    role="group" aria-label="舞台显示控制"
    @pointerover="showHint" @pointerleave="hint = null" @focusin="showHint" @focusout="hint = null"
    @click.capture="hint = null" @keydown.esc.stop.prevent="escapeMenu" @click.self="dismiss()">
    <svg v-if="!tablet" class="slate-backdrop" viewBox="0 0 400 134" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <defs>
        <linearGradient :id="inkId" x1=".15" y1=".1" x2=".91" y2=".7">
          <stop stop-color="#031031" />
          <stop offset=".66" stop-color="#09228d" />
          <stop offset="1" stop-color="#050e34" />
        </linearGradient>
        <pattern :id="dotsId" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <circle cx="1.8" cy="1.8" r="1.25" fill="#49caff" />
        </pattern>
      </defs>
      <path d="M400 0H179L81 17 22 5 49 38 4 73 63 63 5 115 106 99C197 120 239 147 400 77Z" fill="#02071d"/>
      <path d="M400 0H156L40 20 93 27 3 72 89 52 29 100C193 77 243 185 400 68Z" fill="#073fee"/>
      <path d="M400 0H237Q141 3 21 92C156 53 222 159 400 74Z" fill="#4ff5ff"/>
      <path d="M400 0H265L67 56 27 85C213 57 242 144 400 73Z" :fill="'url(#' + inkId + ')'" />
      <path d="M18 50 93 7H166L55 75ZM255 1H400V42L315 71Z" :fill="'url(#' + dotsId + ')'" opacity=".52"/>
      <path d="M115 30Q274 2 400 7V72C256 125 211 72 70 82Z" fill="#030b2c"/>
      <path d="M64 84Q135 66 217 84T406 68L406 87Q301 129 211 102T51 102Z" fill="#040920"/>
      <path d="M54 92Q139 71 214 93T410 74" stroke="#9dcafa" stroke-width="5.5" stroke-dasharray="8 6"/>
      <path d="M63 86Q132 63 221 86T408 65" stroke="#487eff" stroke-width="1.5"/>
      <path d="M43 107Q119 69 211 102T400 81Q306 138 202 107T43 107Z" fill="#40edff"/>
      <path d="M163 112Q283 157 396 90Q302 165 163 112Z" fill="#1650ff"/>
      <path d="M396 1Q309 4 228 20Q270 3 302 0H396ZM12 102 83 53 54 83ZM34 24 109 14 55 29Z" fill="#f3ffff"/>
      <path d="M2 92 49 60 28 81ZM37 112 124 95 85 109ZM270 129 356 106 324 120Z" fill="#71ffff"/>
      <path d="M8 37 35 42 19 45ZM19 55 43 51 25 62ZM57 7 99 16 74 20Z" fill="#ffeb57"/>
      <path d="M261 12 265 0 267 10 278 12 267 14 264 24 262 14 252 13Z" fill="#7bf7ff"/>
      <path d="M39 65 43 47 46 63 63 63 46 68 42 84 40 69 23 68Z" fill="white"/>
    </svg>
    <button
      type="button" class="sky-mode slate-bubble" :aria-pressed="chat"
      :aria-label="chat ? '切换到 GAL 模式' : '切换到气泡聊天模式'"
      :aria-description="chat ? '切回 GAL，接着读当前段落' : '切换到气泡聊天，回看本楼对话'" @click="action('view')">
      <svg v-if="tablet" class="tablet-gal" viewBox="0 0 116 67" aria-hidden="true">
        <path fill="var(--pad-ink)" d="M1 18 112 0 105 20 116 15 101 58 11 67 16 55 0 60 12 27Z"/>
        <path fill="var(--pad-pop)" d="M10 21 111 9 94 58 6 61Z"/>
        <path fill="#fff" d="M14 9 112 3 99 46 21 58 2 53Z"/>
        <path fill="var(--pad-hot)" d="M17 13 106 6 94 46 6 53Z"/>
        <path fill="#fff" opacity=".4" d="m18 14 62-6L8 47Zm75 22 7-21-35 30Z"/>
        <path fill="var(--pad-ink)" d="M81 18h12l-2-6 10 8-14 9 3-6H79Zm14 16H81l2-5-11 8 14 7-3-6h10Z"/>
        <path fill="var(--pad-pop)" d="M15 1 21 12 0 5 9 5ZM0 18 10 17 5 25Z"/>
      </svg>
      <svg v-else viewBox="0 0 112 78" aria-hidden="true">
        <path d="M4 46 11 16 27 17 21 5 73 11 82 4 110 10 98 55 60 60 19 76 26 60 0 65 9 45Z" fill="#030a22"/>
        <path d="M1 24 47 1 24 18 107 8 94 54 51 58 28 70 31 56 5 59 14 30Z" fill="#124afb"/>
        <path d="M3 59 31 54 24 71 48 57 95 50 109 9 109 16 96 56 50 63 23 75 25 63 3 65Z" fill="#087ed5"/>
        <path d="M8 21 81 5 109 9 95 50 49 58 24 71 30 57 3 59 14 35Z" fill="white"/>
        <path d="M14 19 104 8 93 48 47 55 28 66 33 54 6 56Z" fill="var(--bubble-accent)"/>
        <path d="M18 22 100 11 88 45 46 51 32 61 37 49 10 53Z" fill="#051747"/>
        <path d="M18 22 47 18 12 46ZM100 11 88 45 62 49Z" fill="#1040cc"/>
        <path d="M6 19 9 6 18 8ZM85 51 99 47 88 58Z" fill="#fff"/>
        <path d="M27 10 33 0 35 11ZM5 47 0 36 6 37Z" fill="#ffea54"/>
        <path d="M61 50 111 43 101 68 52 68Z" fill="#020821"/>
        <path d="M68 54 90 50 89 45 103 51 87 59 89 54 66 57Z" fill="white"/>
        <path d="M96 58 73 61 74 56 58 64 75 68 74 65 95 61Z" fill="var(--bubble-accent)"/>
      </svg>
      <strong>{{ chat ? 'GAL' : '气泡' }}</strong>
    </button>
    <button
      ref="clapper" type="button" class="slate-board" :aria-expanded="opened"
      :aria-controls="panelId" :aria-label="tablet ? '阅读设置' : '场记板设置'"
      :aria-description="opened ? '收起设置，也可按 Esc 返回' : chat || lab ? '切换昼夜、配色，调整字号和取景' : '调整运镜、昼夜、配色与阅读显示'" @click="toggle">
      <template v-if="tablet">
        <TabletKeycap/>
        <svg class="tablet-mixer" viewBox="0 0 32 30" aria-hidden="true">
          <path d="M2 8h28M2 22h28" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>
          <g fill="var(--pad-pop)" stroke="currentColor" stroke-width="2.6">
            <circle cx="10" cy="8" r="4.4"/><circle cx="22" cy="22" r="4.4"/>
          </g>
        </svg>
      </template>
      <svg v-else viewBox="0 0 112 90" aria-hidden="true">
        <path d="M4 30 107 21 106 82 30 86 20 89 14 83 0 83Z" fill="#03091e"/>
        <path d="M8 32 106 29 102 77 8 84 13 48Z" fill="#43e9ff"/>
        <path d="M6 29 102 26 98 76 6 79Z" fill="white"/>
        <path d="M10 42 99 39 95 73 9 76Z" fill="#0a1a48"/>
        <path d="M10 42 51 41 21 75H9ZM97 52 95 73 59 74Z" fill="#144bf0"/>
        <path d="M9 69 47 45 24 70Z" fill="#226cff"/>
        <path d="M12 27 103 25 101 41 10 44Z" fill="#03091e"/>
        <path d="m28 29 11-.4 9 12-11 .4Zm23-1 11-.4 9 12-11 .4Zm23-1 11-.4 9 12-11 .4Z" fill="#f9fcff"/>
        <path d="M15 70 86 68 54 71Z" fill="#70ffff"/>
        <path class="slate-chevron" d="m80 53 14-.6-7 8Z" fill="#ffe858"/>
        <g class="slate-arm">
          <path d="M7 13 105 10 105 29 6 32Z" fill="#050a20" stroke="#030716" stroke-width="2" />
          <path d="M8 14 104 11M23 29 103 27" stroke="white" stroke-width="2"/>
          <path d="M22 28 32 14H44L34 28ZM45 28 55 13H67L57 27ZM68 27 78 12H90L80 27ZM91 26 101 12H104V26Z" fill="#fff"/>
          <path d="M7 14 22 14 13 28H7Z" fill="#ffeb56"/>
        </g>
        <path d="M6 17 18 17 30 36 23 47 5 47Z" fill="#274bf1" stroke="#02081c" stroke-width="2.5"/>
        <g fill="#fff" stroke="#080f23" stroke-width="1.7">
          <circle cx="13" cy="24" r="3.6"/><circle cx="12" cy="40" r="3"/><circle cx="22" cy="37" r="2.4"/>
        </g>
        <path class="slate-flash" d="M99 26 113 17 106 29 122 27 104 37 108 47 95 34Z" fill="#ffe74a"/>
      </svg>
      <strong>设置</strong>
    </button>

    <div v-show="opened && !colors" :id="panelId" class="film-tray" role="group" aria-label="场记板">
        <svg class="reel-thread" viewBox="0 0 200 216" preserveAspectRatio="none" aria-hidden="true">
          <path d="M173 -10Q94 95 145 208" fill="none" stroke="#030c2b" stroke-width="25"/>
          <path d="M168 -10Q89 95 140 208" fill="none" stroke="#43e8ff" stroke-width="5" stroke-dasharray="6 4"/>
          <path d="M177 -10Q98 95 149 208" fill="none" stroke="#164fe8" stroke-width="7"/>
          <path d="M186 -10Q107 95 158 208" fill="none" stroke="#61fdff" stroke-width="2"/>
        </svg>
        <button
          v-if="!chat && !lab" key="direction" type="button" class="film-strip director-toggle"
          :aria-label="directed ? '切换标准舞台' : '启用导演运镜'" :aria-pressed="directed"
          :aria-description="directed ? '关闭后使用固定取景' : '跟随对白切换远近景'" @click="action('director')">
          <FilmStock tone="cyan" :checked="directed" />
          <svg class="film-icon" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="20" fill="#07153b" stroke="white" stroke-width="2"/>
            <g stroke="#73faff" stroke-width="2.4" fill="none">
              <path v-for="n in 6" :key="n" d="m25 5-11 19" :transform="'rotate('+n*60+' 24 24)'"/>
            </g>
            <path d="m21 18 10 6-10 6Z" fill="#ffec5d"/>
          </svg>
          <strong>自动运镜</strong><span>{{ directed ? '开' : '关' }}</span>
        </button>
        <button
          key="theme" type="button" class="film-strip sky-theme"
          :aria-label="midnight ? '切换日间模式' : '切换午夜模式'" :aria-pressed="midnight"
          :aria-description="midnight ? '恢复日间配色，时间不变' : '换成夜色，剧情时间不变'" @click="action('theme')">
          <FilmStock tone="yellow" :checked="midnight" />
          <svg class="film-icon star-orbit" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="21" fill="#071844" stroke="#fff" stroke-width="2"/>
            <circle cx="24" cy="24" r="18" fill="none" stroke="#70d7ff" stroke-dasharray="1 3"/>
            <g class="orbit-pair">
              <g fill="#ffec4c">
                <circle cx="20" cy="21" r="9"/>
                <circle cx="20" cy="21" r="12" stroke="#ffe445" fill="none" stroke-width="3" stroke-dasharray="2.25 5.29"/>
              </g>
              <path d="M32 12A13 13 0 1 0 39 35Q21 33 32 12Z" fill="#9cffff" stroke="#0b2363" stroke-width="1.8" />
              <path d="m36 16 1 4 5 1-5 2-1 4-1-4-4-2 4-1Z" fill="white"/>
            </g>
          </svg>
          <strong>午夜模式</strong><span>{{ midnight ? '开' : '关' }}</span>
        </button>
        <NarrativeTextSettings
          key="reading" class="slate-reading"
          trigger-help="调整正文字号和立绘大小"
          @panel="readingPanel" @framing="standard">
          <template #trigger="{ percent }">
            <FilmStock tone="white" />
            <svg class="film-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M4 11Q13 6 24 14Q36 6 44 11V39Q35 35 24 41Q13 35 4 39Z" fill="#faffff" stroke="#031035" stroke-width="2.5"/>
              <path d="M24 14V40M29 18l10-3m-10 9 10-3m-10 9 6-2M9 31l4-14 5 14m-7-5h6" stroke="#1344e9" stroke-width="2.3" fill="none"/>
            </svg>
            <strong>字号与立绘</strong><span>{{ percent }}%</span>
          </template>
          <template #jacket><ReadingJacket /></template>
          <template v-if="directed && !chat && !lab" #framing-note>
            <span class="framing-note">选择后关闭自动运镜</span>
          </template>
          <template #shot="{ scale }">
            <FramingShot :scale="scale" :portrait="portrait" />
          </template>
        </NarrativeTextSettings>
        <button
          ref="paletteButton" type="button" class="film-strip palette-trigger"
          aria-label="舞台配色" aria-haspopup="dialog" :aria-expanded="colors"
          :aria-description="'当前配色 · ' + paletteInfo[current].name" @click="colors = true">
          <FilmStock tone="white" />
          <svg class="film-icon" viewBox="0 0 48 48" aria-hidden="true">
            <path d="M3 37 15 9 35 18 22 44Z" fill="white" stroke="#09122e" stroke-width="2"/>
            <path d="M9 26 20 7 40 18 29 39Z" fill="var(--p-flare,#49edff)" stroke="#09122e" stroke-width="2"/>
            <path d="M12 41 10 12 34 9 37 39Z" fill="#071139" stroke="white" stroke-width="2"/>
            <path d="M14 16 29 14 30 19 15 21Z" :fill="paletteInfo[current].colors[1]"/>
            <path d="M15 23 30 21 31 26 15 28Z" :fill="paletteInfo[current].colors[2]"/>
            <path d="M16 30 31 28 32 33 16 35Z" :fill="paletteInfo[current].colors[3]"/>
            <path d="M36 1 38 9 47 10 38 13 36 21 34 13 26 10 34 9Z" fill="white"/>
          </svg>
          <strong>舞台配色</strong><span>{{ paletteInfo[current].short }}</span>
        </button>
    </div>
    <StagePalettePicker v-if="colors" @back="backToMenu" />

    <div class="finder-pair">
      <button
        v-for="key in fullscreen ? exitKeys : windowKeys" :key="key.label" type="button"
        class="finder-key" :class="{ 'is-exit': fullscreen }"
        :aria-description="key.description" :aria-label="key.label" @click="action(key.action)">
        <TabletKeycap v-if="tablet" />
        <svg v-else class="finder-face" viewBox="0 0 56 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M8 0H56V51L49 60H0V8Z" fill="#010721"/>
          <path d="M2 47 54 39V50L48 57H2Z" fill="#1e52d9"/>
          <path d="M4 52H46L53 46 47 55H4Z" fill="#388afc"/>
          <path d="M9 1H54V46L47 53H1V9Z" fill="#94eaff"/>
          <path d="M9 1H54L50 5H10L1 14V9Z" fill="white"/>
          <path class="finder-enamel" d="M10 4H51V45L46 50H4V10Z"/>
          <path d="M4 10 10 4H49L40 12 4 30ZM31 50 51 31V44L45 50Z" fill="#63d8ff" opacity=".24"/>
          <path d="M5 40 50 29V44L45 49H5Z" fill="#051b5c" opacity=".45"/>
          <path d="M4 10 10 4H35L10 6 4 16ZM40 50 51 40V45L46 50Z" fill="white" opacity=".73"/>
        </svg>
        <svg class="finder-icon" viewBox="0 0 44 44" aria-hidden="true">
          <path :d="key.shape"/>
          <path class="finder-mark" :d="key.action === 'minimize' ? 'M13 16H31' : 'M16 22H28M22 16V28'"/>
        </svg>
        <span>{{ key.text }}</span>
      </button>
    </div>
    <SlateHint v-if="hint" :key="hint.text" :anchor="hint.anchor" :text="hint.text" :midnight="midnight" />
  </div>
</template>

<script setup lang="ts">
import { inject, nextTick, ref, shallowRef, useId, watch } from 'vue';
import NarrativeTextSettings from '../modules/NarrativeTextSettings.vue';
import { stagePaletteKey } from '../modules/narrative-palette';
import FilmStock from './FilmStock.vue';
import type { ChatTabletContext } from './SkyHeader.vue';
import ChatTabletBar from './ChatTabletBar.vue';
import TabletKeycap from './TabletKeycap.vue';
import FramingShot from './FramingShot.vue';
import ReadingJacket from './ReadingJacket.vue';
import SlateHint from './SlateHint.vue';
import StagePalettePicker, { paletteInfo } from './StagePalettePicker.vue';

const props = defineProps<{ chat: boolean; directed: boolean; fullscreen?: boolean; midnight: boolean; lab: boolean; portrait?: string; tablet?: ChatTabletContext }>();
const emit = defineEmits<{ view: []; theme: []; director: []; fullscreen: []; minimize: [] }>();
const root = ref<HTMLElement>();
const clapper = ref<HTMLButtonElement>();
const paletteButton = ref<HTMLButtonElement>();
const { current } = inject(stagePaletteKey)!;
const colors = ref(false);
const opened = ref(false);
const reading = ref<string>();
const hint = shallowRef<{ anchor: HTMLButtonElement; text: string } | null>(null);
const panelId = 'stage-slate-' + useId();
const inkId = panelId + '-ink';
const dotsId = panelId + '-dots';
const windowKeys = [
  { action: 'fullscreen', text: '全屏', label: '进入三分全屏模式', description: '并排查看剧情、手机和行动选项', shape: 'M7 16V7H16M28 7H37V16M7 28V37H16M28 37H37V28' },
  { action: 'minimize', text: '收起', label: '缩小剧情舞台', description: '缩成书签，点书签继续阅读', shape: 'M5 6H39V26H5ZM6 36H38' },
] as const;
const exitKeys = [
  { action: 'fullscreen', text: '退出全屏', label: '退出全屏模式', description: '退出全屏，回到酒馆聊天', shape: 'M15 5V15H5M29 5V15H39M15 39V29H5M29 39V29H39' },
] as const;

function showHint(event: PointerEvent | FocusEvent) {
  const button = (event.target as Element).closest('button');
  if (('pointerType' in event && event.pointerType === 'touch') ||
      (event.type === 'focusin' && !button?.matches(':focus-visible'))) return;
  if (button && (hint.value?.anchor === button ||
    (event.type === 'pointerover' && button.contains(event.relatedTarget as Node | null)))) return;
  const text = button?.getAttribute('aria-description');
  hint.value = button && text ? { anchor: button, text } : null;
}
function dismiss(restore = false) {
  hint.value = null;
  if (!opened.value) return;
  colors.value = false;
  opened.value = false;
  if (restore) clapper.value?.focus({ preventScroll: true });
}
function backToMenu() {
  colors.value = false;
  nextTick(() => paletteButton.value?.focus({ preventScroll: true }));
}
function escapeMenu() {
  if (colors.value) backToMenu();
  else dismiss(true);
}
function readingPanel(open: boolean) {
  // Choosing a framing disables the director. Keep the controls under the pointer until closed.
  const scene = root.value?.closest('.amami-stage')?.querySelector<HTMLElement>('.bp-galgame-screen');
  reading.value = open ? scene?.dataset.shot ?? (scene ? 'standard' : 'chat') : undefined;
}
function standard() {
  if (!props.chat && !props.lab && props.directed) emit('director');
}
const actions = {
  view: () => emit('view'),
  theme: () => emit('theme'),
  director: () => emit('director'),
  fullscreen: () => emit('fullscreen'),
  minimize: () => emit('minimize'),
};
function action(kind: keyof typeof actions) {
  actions[kind]();
  dismiss(kind === 'director' || kind === 'theme');
}
function outside(event: Event) {
  if (root.value && !event.composedPath().includes(root.value)) dismiss();
}
function toggle() {
  if (opened.value) return dismiss();
  opened.value = true;
  if (clapper.value?.matches(':focus-visible')) {
    nextTick(() => root.value?.querySelector<HTMLButtonElement>('.film-tray button')?.focus({ preventScroll: true }));
  }
}
watch(opened, (open, _, cleanup) => {
  if (!open) return;
  const doc = root.value!.ownerDocument;
  doc.addEventListener('pointerdown', outside, true);
  doc.addEventListener('focusin', outside, true);
  cleanup(() => {
    doc.removeEventListener('pointerdown', outside, true);
    doc.removeEventListener('focusin', outside, true);
  });
});
watch(() => [props.chat, props.fullscreen], () => dismiss());
</script>

<style src="./stage-slate.css"></style>
<style src="./reading-slate.css"></style>
<style src="./chat-tablet.css"></style>
