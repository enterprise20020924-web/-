<template>
  <aside
    ref="card"
    class="am-record"
    :class="{
      'is-blueprint': isBlueprint,
      'is-ready': ready,
      'is-submitting': submitting,
      'is-materializing': materializing,
      'is-compact-open': compactExpanded || step === 5,
    }"
    aria-label="实时学籍摘要"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <!-- 窄屏（<=1080px）顶部 50px 速览折叠条：点按顺滑展开完整白纸学籍卡，第 5 步终审自动展开 -->
    <button
      type="button"
      class="am-record__compact-bar"
      :aria-expanded="compactExpanded || step === 5"
      @click="compactExpanded = !compactExpanded"
    >
      <span class="am-record__compact-tag">{{ isBlueprint ? '样卡' : '学籍卡' }}</span>
      <strong class="am-record__compact-name">{{ displayName }}</strong>
      <span class="am-record__compact-meta">{{ identityName }}</span>
      <b class="am-num">{{ Math.round(progressValue) }}%</b>
      <AdmissionIcon :name="compactExpanded || step === 5 ? 'minus' : 'chevron-down'" :size="15" />
    </button>

    <!-- 碧蓝档案什亭之匣：凸出式文件夹耳签 + 右上金属回形夹扣 -->
    <div class="am-record__ear" aria-hidden="true">
      <span class="am-record__ear-tab">
        <i></i>
        <b>{{ isBlueprint ? 'SCHALE // DRAFT' : 'SCHALE // ID PASS' }}</b>
      </span>
      <span class="am-record__clip"></span>
    </div>

    <div class="am-record__sheet">
      <!-- 什亭学园光环防伪底纹（Halo Watermark） -->
      <svg class="am-record__halo" viewBox="0 0 220 220" fill="none" aria-hidden="true">
        <circle cx="110" cy="110" r="88" stroke="currentColor" stroke-width="1.4" stroke-dasharray="18 8 3 8" />
        <circle cx="110" cy="110" r="68" stroke="currentColor" stroke-width="2.2" />
        <path d="M110 8v24M110 188v24M8 110h24M188 110h24" stroke="currentColor" stroke-width="2" />
        <polygon points="110,32 117,46 110,54 103,46" fill="currentColor" />
      </svg>
      <svg class="am-record__effects" aria-hidden="true">
        <defs>
          <linearGradient :id="`${uid}-paper`" x1="0" x2=".2" y1="0" y2="1">
            <stop :stop-color="isBlueprint ? '#1d76ec' : '#ffffff'" :stop-opacity="isBlueprint ? '.55' : '1'" />
            <stop offset="1" :stop-color="isBlueprint ? '#0b36a8' : '#eef5ff'" :stop-opacity="isBlueprint ? '.74' : '1'" />
          </linearGradient>
          <pattern :id="`${uid}-ruling`" width="14" height="14" patternUnits="userSpaceOnUse">
            <path
              d="M.5 14V.5H14"
              fill="none"
              :stroke="isBlueprint ? 'rgba(214, 252, 255, 0.16)' : 'rgba(12, 42, 138, 0.055)'"
            />
          </pattern>
          <linearGradient :id="`${uid}-foil`" x1="0" x2="1" y1="0" y2=".45">
            <stop offset=".32" stop-color="#1fe5f7" stop-opacity="0" />
            <stop offset=".46" stop-color="#1fe5f7" :stop-opacity="isBlueprint ? '.16' : '.22'" />
            <stop offset=".54" stop-color="#fff" :stop-opacity="isBlueprint ? '.26' : '.72'" />
            <stop offset=".68" stop-color="#fff" stop-opacity="0" />
          </linearGradient>
          <radialGradient :id="`${uid}-glare`">
            <stop stop-color="#fff" :stop-opacity="isBlueprint ? '.22' : '.7'" />
            <stop offset=".7" stop-color="#fff" stop-opacity="0" />
          </radialGradient>
          <pattern :id="`${uid}-guilloche`" width="36" height="36" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#1644e8" stroke-opacity=".065" stroke-width=".8">
              <circle cx="18" cy="18" r="16" />
              <circle cx="0" cy="0" r="16" />
              <circle cx="36" cy="0" r="16" />
              <circle cx="0" cy="36" r="16" />
              <circle cx="36" cy="36" r="16" />
            </g>
          </pattern>
          <!-- 纯净冰青 × 皇家钴蓝全息防伪微纹（彻底剔除旧版粉紫五色彩虹条） -->
          <linearGradient :id="`${uid}-strip`" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stop-color="#1fe5f7" stop-opacity=".46" />
            <stop offset=".28" stop-color="#bfefff" stop-opacity=".55" />
            <stop offset=".54" stop-color="#2b68f6" stop-opacity=".36" />
            <stop offset=".78" stop-color="#8ef8ff" stop-opacity=".52" />
            <stop offset="1" stop-color="#1644e8" stop-opacity=".4" />
          </linearGradient>
          <pattern :id="`${uid}-strip-lines`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
            <path d="M0 0v6" stroke="#ffffff" stroke-opacity=".75" stroke-width="1.4" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" :fill="`url(#${uid}-paper)`" />
        <rect width="100%" height="100%" :fill="`url(#${uid}-ruling)`" />
        <template v-if="!isBlueprint">
          <rect width="100%" height="100%" :fill="`url(#${uid}-guilloche)`" />
          <rect x="86.5%" y="0" width="15" height="100%" :fill="`url(#${uid}-strip)`" />
          <rect x="86.5%" y="0" width="15" height="100%" :fill="`url(#${uid}-strip-lines)`" />
          <rect x="86.5%" y="0" width="1" height="100%" fill="#ffffff" />
        </template>
        <rect v-if="!isBlueprint" class="am-record__foil" x="-30%" y="-30%" width="160%" height="160%" :fill="`url(#${uid}-foil)`" />
        <circle class="am-record__glare" r="240" :fill="`url(#${uid}-glare)`" />
      </svg>

      <span v-if="scanKey > 0" :key="scanKey" class="am-record__pulse" aria-hidden="true" @animationend="scanKey = 0"></span>
      <span class="am-record__holo am-amb" aria-hidden="true"></span>

      <svg class="am-record__binding" viewBox="0 0 300 4" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0h300v4H0z" fill="currentColor" />
      </svg>
      <span class="am-record__holes" aria-hidden="true">
        <svg v-for="hole in 5" :key="hole" viewBox="0 0 12 12">
          <path d="M6 1l5 5-5 5-5-5z" fill="currentColor" stroke="#0b174030" />
        </svg>
      </span>

      <header class="am-record__head">
        <div>
          <span class="am-kicker">{{ isBlueprint ? 'SCHALE // SAMPLE PASS' : 'STUDENT RECORD' }}</span>
          <strong>{{ isBlueprint ? '学籍卡预览' : '学籍卡' }}</strong>
        </div>
        <span class="am-record__stamp" :aria-label="stampText">
          <svg viewBox="0 0 76 76" aria-hidden="true">
            <circle
              cx="38"
              cy="38"
              r="34"
              fill="none"
              stroke="currentColor"
              :stroke-width="submitting || ready ? 2.4 : 1.8"
              :stroke-dasharray="submitting ? 'none' : '5 4'"
            />
            <circle cx="38" cy="38" r="27" fill="none" stroke="currentColor" stroke-width="1.3" />
            <path
              v-if="submitting || ready"
              d="M38 7l2.2 4.5L45 12l-3.5 3.4.8 4.8-4.3-2.3-4.3 2.3.8-4.8L31 12l4.8-.5z"
              fill="currentColor"
              opacity=".85"
            />
          </svg>
          <b>{{ stampText }}</b>
        </span>
      </header>

      <div class="am-record__identity">
        <span class="am-record__photo">
          <img
            v-if="portraitSrc"
            :src="portraitSrc"
            alt=""
            draggable="false"
            @error="onPortraitError"
          />
          <svg v-else viewBox="0 0 80 100" aria-hidden="true">
            <path d="M8 24V8h16m32 0h16v16M72 76v16H56M24 92H8V76" fill="none" stroke="currentColor" stroke-width="1.5" />
            <polygon points="40,18 52,32 40,48 28,32" fill="currentColor" opacity=".82" />
            <polygon points="18,86 28,58 52,58 62,86" fill="currentColor" opacity=".72" />
          </svg>
        </span>
        <div class="am-record__who">
          <strong>{{ displayName }}</strong>
          <span class="am-tag am-tag--ink">{{ identityName }}</span>
          <span class="am-record__sign" aria-hidden="true">
            <em v-if="data.name.trim()">{{ displayName }}</em>
            <em v-else class="am-record__sign-empty">SIGNATURE</em>
            <svg viewBox="0 0 120 2" preserveAspectRatio="none">
              <path d="M0 1h120" fill="none" stroke="currentColor" stroke-dasharray="4 3" />
            </svg>
          </span>
        </div>
      </div>

      <dl class="am-record__rows">
        <div>
          <dt>模式</dt>
          <dd>{{ mode }}</dd>
        </div>
        <div>
          <dt>难度</dt>
          <dd>{{ data.difficulty }}</dd>
        </div>
      </dl>

      <section class="am-record__attributes" aria-label="属性">
        <svg class="am-record__radar" viewBox="-108 -94 216 188" aria-hidden="true">
          <g v-for="axes in [[[0, -75], [65, -37.5], [65, 37.5], [0, 75], [-65, 37.5], [-65, -37.5]]]" :key="axes.length">
            <g class="am-record__radar-grid">
              <polygon
                v-for="scale in [1, 0.75, 0.5, 0.25]"
                :key="scale"
                :points="axes.map(([x, y]) => `${x * scale},${y * scale}`).join(' ')"
              />
              <line v-for="([x, y], index) in axes" :key="statDefs[index].label" :x2="x" :y2="y" />
            </g>
            <g
              v-for="points in [axes.map(([x, y], index) => {
                const ratio = Math.max(0.06, Math.min(1, tweened[index].value / statDefs[index].max));
                return [x * ratio, y * ratio];
              })]"
              :key="points.length"
            >
              <polygon class="am-record__radar-profile" :points="points.map(point => point.join(',')).join(' ')" />
              <path
                v-for="([x, y], index) in points"
                :key="statDefs[index].label"
                class="am-record__radar-point"
                :transform="`translate(${x} ${y}) rotate(45)`"
                d="M-2.75 -2.75h5.5v5.5h-5.5z"
              />
            </g>
            <text
              v-for="([x, y], index) in axes"
              :key="statDefs[index].label"
              :x="x + Math.sign(x) * 7"
              :y="x === 0 ? y + Math.sign(y) * 11 : y"
              :text-anchor="x === 0 ? 'middle' : x > 0 ? 'start' : 'end'"
              dominant-baseline="central"
            >{{ statDefs[index].label }}</text>
          </g>
        </svg>
        <dl class="am-record__stats">
          <div v-for="stat in stats" :key="stat.label">
            <dt>{{ stat.label }}</dt>
            <dd class="am-num">{{ stat.value }}</dd>
          </div>
        </dl>
      </section>

      <div class="am-record__loadout">
        <div>
          <span>主动技能</span>
          <span class="am-record__slots" aria-hidden="true">
            <i v-for="slot in 5" :key="slot" :class="{ 'is-on': slot <= data.initialActiveSkills.length }">
              <svg viewBox="0 0 22 10" preserveAspectRatio="none"><path d="M3 0h19l-3 10H0z" fill="currentColor" /></svg>
            </i>
          </span>
          <b class="am-num">{{ data.initialActiveSkills.length }}/5</b>
        </div>
        <div>
          <span>特殊体质</span>
          <span class="am-record__slots" aria-hidden="true">
            <i v-for="slot in 2" :key="slot" :class="{ 'is-on': slot <= data.initialPassiveSkills.length }">
              <svg viewBox="0 0 22 10" preserveAspectRatio="none"><path d="M3 0h19l-3 10H0z" fill="currentColor" /></svg>
            </i>
          </span>
          <b class="am-num">{{ data.initialPassiveSkills.length }}/2</b>
        </div>
      </div>

      <ul class="am-record__checks">
        <li v-for="item in checks" :key="item.label" :class="{ 'is-complete': item.complete }">
          <span class="am-record__check">
            <AdmissionIcon :name="item.complete ? 'check' : 'minus'" :size="13" />
          </span>
          {{ item.label }}
          <small>{{ item.complete ? '已登记' : item.pending }}</small>
        </li>
      </ul>

      <div class="am-record__foot">
        <svg class="am-record__barcode" viewBox="0 0 180 24" preserveAspectRatio="xMinYMid meet" aria-hidden="true">
          <rect v-for="bar in bars" :key="bar.x" :x="bar.x" :width="bar.width" height="24" fill="currentColor" />
        </svg>
        <span class="am-record__cutline" aria-hidden="true"></span>
        <span class="am-record__serial am-num">{{ serial }}</span>
      </div>

      <div
        class="am-record__progress"
        role="progressbar"
        aria-label="填报进度"
        :aria-valuenow="progress"
        :aria-valuemin="0"
        :aria-valuemax="100"
      >
        <svg viewBox="0 0 300 6" preserveAspectRatio="none" aria-hidden="true">
          <rect width="300" height="6" :fill="isBlueprint ? 'rgba(214, 252, 255, 0.22)' : 'rgba(11, 23, 64, 0.12)'" />
          <rect :width="(progressValue / 100) * 300" height="6" :fill="isBlueprint ? '#9efaff' : '#1644e8'" />
        </svg>
        <span class="am-num">{{ Math.round(progressValue) }}%</span>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import { resolveIdentityPortraitProfile } from '../../identity/presentation';
import type { CharacterData } from '../../../性斗学园测试版/开局/types';
import { resolveFallbackArtUrl, resolveFastArtUrl } from '../admission-identity-art';
import AdmissionIcon from './AdmissionIcon.vue';
import { useTween } from './useTween';

const props = withDefaults(
  defineProps<{
    step?: number;
    submitting?: boolean;
    data: CharacterData;
    identityName: string;
    mode: string;
    checks: { label: string; complete: boolean; pending: string }[];
    progress: number;
  }>(),
  { step: 2, submitting: false },
);

const uid = `am-rec-${useId()}`;
const card = ref<HTMLElement | null>(null);
const portraitUseRaw = ref(false);
const portraitFailed = ref(false);
const compactExpanded = ref(false);
const scanKey = ref(0);
let scanSeq = 0;

const rawPortrait = computed(() => resolveIdentityPortraitProfile(props.data.archetypeId ?? '')?.portraitUrl ?? '');
watch(rawPortrait, () => {
  portraitUseRaw.value = false;
  portraitFailed.value = false;
});
const portraitSrc = computed(() => {
  if (!rawPortrait.value || portraitFailed.value) return '';
  return portraitUseRaw.value ? rawPortrait.value : resolveFastArtUrl(rawPortrait.value);
});
function onPortraitError() {
  const fallback = resolveFallbackArtUrl(portraitSrc.value, rawPortrait.value);
  if (fallback && !portraitUseRaw.value) {
    portraitUseRaw.value = true;
    return;
  }
  portraitFailed.value = true;
}

// 第 1 步未填资料时为清透水光海玻璃样卡，第 2 步起翻面为全场唯一的实体白纸学籍卡。
const isBlueprint = computed(
  () => props.step === 1 && !props.data.name.trim() && !props.data.archetypeId,
);
const displayName = computed(() => props.data.name.trim() || '姓名待登记');
const ready = computed(() => props.checks.every(item => item.complete));

const stampText = computed(() => {
  if (props.submitting) return '准予入学';
  if (ready.value) return '可提交';
  if (isBlueprint.value) return '待建档';
  return '待提交';
});

const statDefs = [
  { label: '等级', read: (a: CharacterData['attributes']) => a.角色基础._等级, max: 40, digits: 0 },
  { label: '潜力', read: (a: CharacterData['attributes']) => a.核心状态._潜力, max: 10, digits: 1 },
  { label: '耐力', read: (a: CharacterData['attributes']) => a.核心状态.$最大耐力, max: 400, digits: 0 },
  { label: '快感', read: (a: CharacterData['attributes']) => a.核心状态.$最大快感, max: 400, digits: 0 },
  { label: '魅力', read: (a: CharacterData['attributes']) => a.基础属性._魅力, max: 60, digits: 0 },
  { label: '幸运', read: (a: CharacterData['attributes']) => a.基础属性._幸运, max: 60, digits: 0 },
] as const;
const tweened = statDefs.map(def => useTween(() => def.read(props.data.attributes)));
const stats = computed(() =>
  statDefs.map((def, index) => {
    const value = tweened[index].value;
    return {
      label: def.label,
      value: def.digits ? value.toFixed(def.digits) : String(Math.round(value)),
    };
  }),
);
const progressValue = useTween(() => props.progress);

const signature = computed(() =>
  [
    isBlueprint.value ? 'bp' : 'paper',
    props.submitting ? 'sub' : '',
    props.data.name.trim(),
    props.identityName,
    props.data.difficulty,
    props.data.initialActiveSkills.length,
    props.data.initialPassiveSkills.length,
    ...statDefs.map(def => def.read(props.data.attributes)),
  ].join('|'),
);

watch(signature, () => {
  const root = card.value?.closest('.am-root');
  if (root?.getAttribute('data-motion') === 'reduced') return;
  scanSeq += 1;
  scanKey.value = scanSeq;
});

const materializing = ref(false);
let materializeTimer: ReturnType<typeof setTimeout> | undefined;
watch(isBlueprint, (value, previous) => {
  if (value || !previous) return;
  if (card.value?.closest('.am-root')?.getAttribute('data-motion') === 'reduced') return;
  materializing.value = true;
  clearTimeout(materializeTimer);
  materializeTimer = setTimeout(() => (materializing.value = false), 680);
});
onBeforeUnmount(() => clearTimeout(materializeTimer));

const seed = computed(() => {
  const text = props.data.name.trim() || 'AMAMI';
  let hash = 7;
  for (const character of text) hash = (hash * 31 + character.codePointAt(0)!) >>> 0;
  return hash || 1;
});
const bars = computed(() => {
  const result: { x: number; width: number }[] = [];
  let state = seed.value;
  for (let index = 0, x = 0; index < 44 && x < 178; index++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    const width = 1 + (state % 4);
    if (index % 2 === 0) result.push({ x, width });
    x += width;
  }
  return result;
});
const serial = computed(() => 'AM-' + String(seed.value % 1_000_000).padStart(6, '0'));

let frame = 0;
function onMove(event: PointerEvent) {
  const element = card.value;
  if (!element || event.pointerType !== 'mouse' || window.innerWidth <= 1080) return;
  if (element.closest('.am-root')?.getAttribute('data-motion') === 'reduced') return;
  const bounds = element.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    element.style.setProperty('--rx', `${(0.5 - y) * 6}deg`);
    element.style.setProperty('--ry', `${(x - 0.5) * 8}deg`);
    element.style.setProperty('--gx', `${x * 100}%`);
    element.style.setProperty('--gy', `${y * 100}%`);
  });
}
function onLeave() {
  cancelAnimationFrame(frame);
  const element = card.value;
  if (!element) return;
  element.style.setProperty('--rx', '0deg');
  element.style.setProperty('--ry', '0deg');
  element.style.setProperty('--gx', '50%');
  element.style.setProperty('--gy', '25%');
}

onBeforeUnmount(() => cancelAnimationFrame(frame));
</script>

<style scoped lang="scss">
.am-record {
  --rx: 0deg;
  --ry: 0deg;
  --gx: 50%;
  --gy: 25%;
  --rec-tilt: 0.85deg;

  position: relative;
  min-width: 0;
  line-height: 1.3;
  transform: perspective(900px) rotate(var(--rec-tilt)) rotateX(var(--rx)) rotateY(var(--ry));
  transition: transform 240ms var(--am-ease-out);
}

@media (hover: hover) and (pointer: fine) {
  .am-record:hover {
    --rec-tilt: 0deg;
  }
}

.am-record__ear {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: -1px;
  padding-right: 18px;
}

.am-record__ear-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 24px;
  padding: 0 22px 0 12px;
  background: var(--am-cobalt);
  color: #ffffff;
  font-size: var(--am-fs-10);
  font-weight: 900;
  letter-spacing: 0.18em;
  clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 100%, 0 100%);

  i {
    width: 8px;
    height: 8px;
    background: var(--am-cyan);
    transform: rotate(45deg);
  }

  .is-blueprint & {
    background: rgba(16, 78, 212, 0.86);
    box-shadow: inset 0 1px 0 rgba(214, 252, 255, 0.55);
    color: var(--am-cyan-2);
  }
}

.am-record__clip {
  position: relative;
  width: 18px;
  height: 28px;
  margin-bottom: -14px;
  border: 2.5px solid #dbe9ff;
  border-bottom: 0;
  background: rgba(22, 68, 232, 0.16);
  box-shadow: 2px 2px 0 rgba(5, 22, 94, 0.35);
  transform: skewX(-10deg);
}

.am-record__halo {
  position: absolute;
  top: -34px;
  right: -36px;
  z-index: 0;
  width: 196px;
  height: 196px;
  color: rgba(22, 68, 232, 0.09);
  pointer-events: none;

  .is-blueprint & {
    color: rgba(196, 252, 255, 0.16);
  }
}

.am-record__compact-bar {
  display: none;
}

.am-record__sheet {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  padding: 18px 18px 16px;
  overflow: hidden;
  background: var(--am-paper-2);
  clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 14px 100%, 0 calc(100% - 14px));
  filter: drop-shadow(8px 10px 0 rgba(5, 22, 94, 0.46));
  box-shadow:
    inset 0 0 0 1px #b8ccef,
    inset 0 3px 0 var(--am-cobalt);
  color: var(--am-ink);
  transition:
    background 260ms var(--am-ease-out),
    box-shadow 260ms var(--am-ease-out),
    color 260ms var(--am-ease-out);

  .is-blueprint & {
    background: rgba(16, 74, 206, 0.56);
    box-shadow:
      inset 0 1px 0 rgba(232, 254, 255, 0.6),
      inset 0 0 0 1px rgba(176, 250, 255, 0.62);
    color: var(--am-text);
  }
}

.am-record.is-submitting .am-record__sheet {
  animation: am-record-recoil 380ms var(--am-ease-out);
}

@keyframes am-record-recoil {
  0% {
    transform: scale(1);
  }
  28% {
    transform: scale(0.985) translateY(3px);
  }
  100% {
    transform: scale(1);
  }
}

.am-record.is-materializing .am-record__sheet {
  animation: am-record-flip 640ms var(--am-ease-out);
}

@keyframes am-record-flip {
  0% {
    opacity: 0.45;
    transform: perspective(900px) rotateY(-72deg) scale(0.94);
  }
  60% {
    opacity: 1;
    transform: perspective(900px) rotateY(6deg);
  }
  100% {
    transform: perspective(900px) rotateY(0deg);
  }
}

.am-record__holo {
  position: absolute;
  top: -10%;
  bottom: -10%;
  left: 0;
  z-index: 3;
  width: 34%;
  background: linear-gradient(90deg, transparent, rgba(31, 229, 247, 0.14) 38%, rgba(255, 255, 255, 0.52) 52%, transparent);
  transform: translateX(-140%) skewX(-20deg);
  pointer-events: none;
  animation: am-record-holo 7.5s cubic-bezier(0.5, 0, 0.3, 1) 2s infinite;

  .is-blueprint & {
    background: linear-gradient(90deg, transparent, rgba(196, 252, 255, 0.22) 50%, transparent);
  }
}

@keyframes am-record-holo {
  0% {
    transform: translateX(-140%) skewX(-20deg);
  }
  30%,
  100% {
    transform: translateX(420%) skewX(-20deg);
  }
}

.am-record__binding {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 4px;
  color: var(--am-cobalt);
  pointer-events: none;

  .is-blueprint & {
    color: var(--am-cyan-2);
  }
}

.am-record__effects {
  position: absolute;
  inset: 1px;
  width: calc(100% - 2px);
  height: calc(100% - 2px);
  overflow: hidden;
  pointer-events: none;
}

.am-record__pulse {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  z-index: 4;
  height: 36px;
  background: linear-gradient(180deg, transparent 0%, rgba(31, 229, 247, 0.25) 72%, rgba(31, 229, 247, 0.8) 96%, #fff 100%);
  pointer-events: none;
  animation: am-record-pulse 480ms var(--am-ease-out) both;
}

@keyframes am-record-pulse {
  from {
    opacity: 0.95;
    transform: translateY(-100%);
  }
  to {
    opacity: 0;
    transform: translateY(1800%);
  }
}

.am-record__holes {
  position: absolute;
  top: 8px;
  left: 16px;
  right: 16px;
  display: flex;
  justify-content: space-between;
  color: var(--am-cobalt);
  pointer-events: none;

  .is-blueprint & {
    color: rgba(214, 252, 255, 0.55);
  }

  svg {
    width: 11px;
    height: 11px;
  }
}

.am-record__foil {
  transform: translate(calc((var(--gx) - 50%) * 0.65), calc((var(--gy) - 25%) * 0.5));
  opacity: 0.48;
}

.am-record__glare {
  cx: var(--gx);
  cy: var(--gy);
}

.am-record__head {
  position: relative;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  min-width: 0;
  margin-top: 6px;
  padding: 6px 8px 8px;
  background: linear-gradient(180deg, #e2ecff 0%, #f4f8ff 72%, transparent 100%);
  box-shadow:
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 rgba(22, 68, 232, 0.22),
    0 3px 0 -1px rgba(22, 68, 232, 0.12);

  .is-blueprint & {
    padding: 0;
    background: none;
    box-shadow: none;
  }

  strong {
    display: block;
    margin-top: 2px;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-26);
    font-weight: 900;
    letter-spacing: 0.03em;
    color: var(--am-ink);
    text-shadow: 0 1px 0 #ffffff;

    .is-blueprint & {
      font-size: var(--am-fs-20);
      color: #ffffff;
      text-shadow: var(--am-text-halo);
    }
  }

  .am-kicker {
    color: var(--am-cobalt);
    letter-spacing: 0.2em;

    .is-blueprint & {
      color: var(--am-cyan-2);
    }
  }
}

.am-record__stamp {
  position: relative;
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  color: var(--am-red);
  transform: rotate(-14deg);
  transition:
    color 220ms var(--am-ease-out),
    transform 220ms var(--am-ease-out);

  .is-blueprint & {
    color: rgba(214, 252, 255, 0.8);
  }

  .is-ready & {
    color: #0e9e5c;
  }

  .is-submitting & {
    color: var(--am-red);
    animation: am-stamp-slam 420ms var(--am-ease-out) both;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .am-record:not(.is-blueprint) & {
    -webkit-mask-image:
      repeating-linear-gradient(-28deg, #000 0 2px, #0008 2px 3px, #000 3px 6px),
      radial-gradient(circle at 70% 30%, #0006 0 18%, #000 40%);
    -webkit-mask-composite: source-in;
    mask-image:
      repeating-linear-gradient(-28deg, #000 0 2px, #0008 2px 3px, #000 3px 6px),
      radial-gradient(circle at 70% 30%, #0006 0 18%, #000 40%);
    mask-composite: intersect;
  }

  b {
    position: relative;
    font-size: var(--am-fs-11);
    font-weight: 900;
    letter-spacing: 0.05em;
  }
}

@keyframes am-stamp-slam {
  0% {
    opacity: 0;
    transform: scale(1.85) rotate(-26deg);
  }
  65% {
    opacity: 1;
    transform: scale(0.95) rotate(-12deg);
  }
  100% {
    opacity: 1;
    transform: scale(1) rotate(-14deg);
  }
}

.am-record__identity {
  position: relative;
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr);
  align-items: center;
  gap: 12px;
  min-width: 0;
  padding: 8px;
  background: rgba(16, 62, 198, 0.06);

  .is-blueprint & {
    background: rgba(196, 252, 255, 0.14);
    box-shadow: inset 0 0 0 1px rgba(196, 252, 255, 0.32);
  }
}

.am-record__photo {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 0;
  width: 72px;
  height: 90px;
  overflow: hidden;
  background: #1039a8;
  box-shadow:
    0 0 0 2px #ffffff,
    0 0 0 3px rgba(22, 68, 232, 0.42),
    4px 4px 0 3px rgba(11, 25, 92, 0.14);
  color: rgba(224, 250, 255, 0.72);

  &::after {
    content: '';
    position: absolute;
    inset: 3px;
    background:
      linear-gradient(var(--am-cyan), var(--am-cyan)) 0 0 / 12px 2px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 0 0 / 2px 12px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 100% 0 / 12px 2px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 100% 0 / 2px 12px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 0 100% / 12px 2px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 0 100% / 2px 12px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 100% 100% / 12px 2px no-repeat,
      linear-gradient(var(--am-cyan), var(--am-cyan)) 100% 100% / 2px 12px no-repeat;
    pointer-events: none;
  }

  .is-blueprint & {
    background: rgba(8, 34, 124, 0.65);
    box-shadow: inset 0 0 0 1px rgba(196, 252, 255, 0.5);
    color: var(--am-cyan-2);

    &::after {
      display: none;
    }
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 12%;
  }

  svg {
    width: 100%;
    height: 100%;
  }
}

.am-record__who {
  display: grid;
  gap: 7px;
  min-width: 0;

  strong {
    min-width: 0;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-20);
    font-weight: 900;
    letter-spacing: 0.02em;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .am-tag {
    display: block;
    justify-self: start;
    min-width: 0;
    max-width: 100%;
    background: var(--am-cobalt);
    box-shadow: none;
    color: #ffffff;
    white-space: normal;
    overflow-wrap: anywhere;

    .is-blueprint & {
      background: rgba(8, 34, 124, 0.72);
      box-shadow: inset 0 0 0 1px rgba(196, 252, 255, 0.45);
      color: var(--am-cyan-2);
    }
  }
}

.am-record__sign {
  display: grid;
  gap: 1px;
  min-width: 0;
  max-width: 132px;
  color: var(--am-ink-2);

  .is-blueprint & {
    color: var(--am-text-2);
  }

  em {
    overflow: hidden;
    font-size: var(--am-fs-12);
    font-style: italic;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .am-record__sign-empty {
    font-size: var(--am-fs-10);
    font-style: normal;
    letter-spacing: 0.18em;
    opacity: 0.6;
  }

  svg {
    display: block;
    width: 100%;
    height: 2px;
    opacity: 0.55;
  }
}

.am-record__rows {
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  min-width: 0;
  margin: 0;

  div {
    display: grid;
    gap: 2px;
    min-width: 0;
    padding: 4px 8px;
    background: rgba(16, 62, 198, 0.055);

    .is-blueprint & {
      background: rgba(255, 255, 255, 0.1);
    }
  }

  dt {
    color: var(--am-ink-2);
    font-size: var(--am-fs-10);
    font-weight: 800;

    .is-blueprint & {
      color: var(--am-text-2);
    }
  }

  dd {
    min-width: 0;
    margin: 0;
    font-size: var(--am-fs-13);
    font-weight: 800;
    overflow-wrap: anywhere;
  }
}

.am-record__attributes {
  position: relative;
  min-width: 0;
}

.am-record__radar {
  display: block;
  width: 216px;
  max-width: 100%;
  height: auto;
  margin: 0 auto 4px;

  text {
    fill: var(--am-ink-2);
    font-size: var(--am-fs-11);
    font-weight: 800;

    .is-blueprint & {
      fill: #ffffff;
    }
  }
}

.am-record__radar-grid {
  fill: none;
  stroke: rgba(16, 56, 178, 0.24);
  stroke-width: 0.9;

  .is-blueprint & {
    stroke: rgba(214, 252, 255, 0.34);
  }
}

.am-record__radar-profile {
  fill: #1fe5f7;
  fill-opacity: 0.34;
  stroke: var(--am-cobalt);
  stroke-width: 1.5;

  .is-blueprint & {
    fill-opacity: 0.24;
    stroke: #ffffff;
  }
}

.am-record__radar-point {
  fill: var(--am-cobalt);
  stroke: #ffffff;
  stroke-width: 0.9;

  .is-blueprint & {
    fill: #9efaff;
  }
}

.am-record__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
  margin: 0;

  div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px;
    min-width: 0;
    padding: 3px 6px;
    background: rgba(16, 62, 198, 0.055);

    .is-blueprint & {
      background: rgba(255, 255, 255, 0.1);
    }
  }

  dt {
    color: var(--am-ink-2);
    font-size: var(--am-fs-10);
    font-weight: 700;
    white-space: nowrap;

    .is-blueprint & {
      color: var(--am-text-2);
    }
  }

  dd {
    min-width: 0;
    margin: 0;
    color: var(--am-cobalt);
    font-size: var(--am-fs-17);
    line-height: 1;

    .is-blueprint & {
      color: #ffffff;
    }
  }
}

.am-record__loadout {
  position: relative;
  display: grid;
  gap: 1px;
  min-width: 0;

  div {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 5px 8px;
    background: rgba(16, 62, 198, 0.08);
    font-size: var(--am-fs-12);
    font-weight: 700;

    .is-blueprint & {
      background: rgba(255, 255, 255, 0.12);
    }
  }

  b {
    font-size: var(--am-fs-13);
  }
}

.am-record__slots {
  display: flex;
  gap: 3px;
  min-width: 0;

  i {
    flex: 0 1 22px;
    min-width: 0;
    color: rgba(16, 56, 178, 0.22);
    transition: color 180ms var(--am-ease-out);

    .is-blueprint & {
      color: rgba(255, 255, 255, 0.24);
    }

    &.is-on {
      color: var(--am-cobalt);

      .is-blueprint & {
        color: var(--am-cyan-2);
      }
    }

    svg {
      display: block;
      width: 100%;
      height: 10px;
    }
  }
}

.am-record__checks {
  position: relative;
  display: grid;
  gap: 4px;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--am-fs-13);
  font-weight: 700;

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    color: var(--am-ink-2);
    transition: color 180ms var(--am-ease-out);

    .is-blueprint & {
      color: var(--am-text-2);
    }
  }

  small {
    margin-left: auto;
    color: var(--am-ink-2);
    font-size: var(--am-fs-11);

    .is-blueprint & {
      color: var(--am-text-3);
    }
  }

  .is-complete {
    color: var(--am-ink);

    .is-blueprint & {
      color: #ffffff;
    }

    small {
      color: #0d9254;

      .is-blueprint & {
        color: #a8ffda;
      }
    }
  }
}

.am-record__check {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  box-shadow: inset 0 0 0 1px rgba(16, 56, 178, 0.28);
  color: var(--am-ink-2);
  transition:
    background 180ms var(--am-ease-out),
    box-shadow 180ms var(--am-ease-out),
    color 180ms var(--am-ease-out);

  .is-blueprint & {
    box-shadow: inset 0 0 0 1px rgba(214, 252, 255, 0.45);
    color: var(--am-cyan-2);
  }

  .is-complete & {
    background: #12b86d;
    box-shadow: none;
    color: #fff;
  }
}

.am-record__foot {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  color: var(--am-ink-2);

  .is-blueprint & {
    color: var(--am-cyan-2);
  }
}

.am-record__barcode {
  flex: 0 0 168px;
  width: 168px;
  max-width: 58%;
  height: 22px;
}

.am-record__cutline {
  flex: 1 1 auto;
  min-width: 8px;
  height: 1px;
  border-bottom: 1px dashed currentColor;
  opacity: 0.38;
}

.am-record__serial {
  flex: 0 0 auto;
  font-size: var(--am-fs-10);
  letter-spacing: 0.08em;
}

.am-record__progress {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  svg {
    flex: 1 1 auto;
    min-width: 0;
    height: 6px;
  }

  span {
    color: var(--am-ink);
    font-size: var(--am-fs-12);

    .is-blueprint & {
      color: #ffffff;
    }
  }
}

@media (max-width: 1080px) {
  aside.am-record {
    position: relative;
    top: auto;
    transform: none;
  }

  .am-record__compact-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 48px;
    padding: 8px 14px;
    border: 0;
    background: #ffffff;
    box-shadow:
      4px 4px 0 var(--am-cyan),
      7px 7px 0 rgba(5, 22, 94, 0.42);
    color: var(--am-ink);
    text-align: left;

    .is-blueprint & {
      background: rgba(20, 88, 224, 0.66);
      box-shadow:
        inset 0 1px 0 rgba(232, 254, 255, 0.6),
        inset 0 0 0 1px rgba(176, 250, 255, 0.6),
        4px 5px 0 rgba(5, 22, 94, 0.36);
      color: #ffffff;
    }

    b {
      margin-left: auto;
      color: var(--am-cobalt);
      font-size: var(--am-fs-14);

      .is-blueprint & {
        color: var(--am-cyan-2);
      }
    }
  }

  .am-record__compact-tag {
    padding: 2px 8px;
    background: var(--am-cobalt);
    color: #ffffff;
    font-size: var(--am-fs-11);
    font-weight: 800;
    transform: skewX(var(--am-skew));

    .is-blueprint & {
      background: var(--am-cyan);
      color: var(--am-ink);
    }
  }

  .am-record__compact-name {
    font-size: var(--am-fs-15);
    font-weight: 900;
    font-style: italic;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .am-record__compact-meta {
    color: var(--am-ink-2);
    font-size: var(--am-fs-12);
    font-weight: 700;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;

    .is-blueprint & {
      color: var(--am-text-2);
    }
  }

  .am-record:not(.is-compact-open) .am-record__ear,
  .am-record:not(.is-compact-open) .am-record__sheet {
    display: none;
  }

  .am-record.is-compact-open .am-record__ear {
    margin-top: 10px;
  }

  .am-record.is-compact-open .am-record__sheet {
    margin-top: 0;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 10px 16px;
  }

  .am-record__head,
  .am-record__foot,
  .am-record__progress {
    grid-column: 1 / -1;
  }

  .am-record__attributes {
    grid-row: span 3;
  }
}

@media (max-width: 600px) {
  .am-record.is-compact-open .am-record__sheet {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-record__attributes {
    grid-row: auto;
  }
}
</style>
