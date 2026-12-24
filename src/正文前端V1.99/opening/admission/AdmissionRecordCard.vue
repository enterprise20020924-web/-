<template>
  <aside
    ref="card"
    class="am-record"
    :class="{
      'is-blueprint': isBlueprint,
      'is-ready': ready,
      'is-submitting': submitting,
      'is-materializing': materializing,
    }"
    aria-label="实时学籍摘要"
    @pointermove="onMove"
    @pointerleave="onLeave"
  >
    <svg class="am-record__effects" aria-hidden="true">
      <defs>
        <linearGradient :id="`${uid}-paper`" x1="0" x2=".2" y1="0" y2="1">
          <stop :stop-color="isBlueprint ? '#11215e' : '#ffffff'" />
          <stop offset="1" :stop-color="isBlueprint ? '#091238' : '#eef4ff'" />
        </linearGradient>
        <pattern :id="`${uid}-ruling`" width="14" height="14" patternUnits="userSpaceOnUse">
          <path
            d="M.5 14V.5H14"
            fill="none"
            :stroke="isBlueprint ? '#21dff31f' : '#0b17400d'"
          />
        </pattern>
        <linearGradient :id="`${uid}-foil`" x1="0" x2="1" y1="0" y2=".45">
          <stop offset=".32" stop-color="#21dff3" stop-opacity="0" />
          <stop offset=".46" stop-color="#21dff3" :stop-opacity="isBlueprint ? '.14' : '.22'" />
          <stop offset=".54" stop-color="#fff" :stop-opacity="isBlueprint ? '.22' : '.68'" />
          <stop offset=".68" stop-color="#fff" stop-opacity="0" />
        </linearGradient>
        <radialGradient :id="`${uid}-glare`">
          <stop stop-color="#fff" :stop-opacity="isBlueprint ? '.2' : '.68'" />
          <stop offset=".7" stop-color="#fff" stop-opacity="0" />
        </radialGradient>
        <pattern :id="`${uid}-guilloche`" width="36" height="36" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#1634eb" stroke-opacity=".07" stroke-width=".8">
            <circle cx="18" cy="18" r="16" />
            <circle cx="0" cy="0" r="16" />
            <circle cx="36" cy="0" r="16" />
            <circle cx="0" cy="36" r="16" />
            <circle cx="36" cy="36" r="16" />
          </g>
        </pattern>
        <linearGradient :id="`${uid}-strip`" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stop-color="#21dff3" stop-opacity=".55" />
          <stop offset=".22" stop-color="#dce95e" stop-opacity=".5" />
          <stop offset=".42" stop-color="#ff8fd0" stop-opacity=".45" />
          <stop offset=".62" stop-color="#8a7dff" stop-opacity=".5" />
          <stop offset=".82" stop-color="#21dff3" stop-opacity=".55" />
          <stop offset="1" stop-color="#dce95e" stop-opacity=".5" />
        </linearGradient>
        <pattern :id="`${uid}-strip-lines`" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <path d="M0 0v6" stroke="#ffffff" stroke-opacity=".7" stroke-width="1.4" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" :fill="`url(#${uid}-paper)`" />
      <rect width="100%" height="100%" :fill="`url(#${uid}-ruling)`" />
      <template v-if="!isBlueprint">
        <rect width="100%" height="100%" :fill="`url(#${uid}-guilloche)`" />
        <!-- 镶射防伪箔条：右侧竖向彩虹箔带 + 斜纹 -->
        <rect x="86%" y="0" width="16" height="100%" :fill="`url(#${uid}-strip)`" />
        <rect x="86%" y="0" width="16" height="100%" :fill="`url(#${uid}-strip-lines)`" />
        <rect x="86%" y="0" width="1" height="100%" fill="#ffffff" />
      </template>
      <rect v-if="!isBlueprint" class="am-record__foil" x="-30%" y="-30%" width="160%" height="160%" :fill="`url(#${uid}-foil)`" />
      <circle class="am-record__glare" r="240" :fill="`url(#${uid}-glare)`" />
    </svg>

    <!-- 数据变更或提交时触发一次单次电青校验扫描光带（静置不空转） -->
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
        <img v-if="portrait && !portraitFailed" :src="portrait" alt="" draggable="false" @error="portraitFailed = true" />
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
          <em v-else class="am-record__sign-empty">待签名</em>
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
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <svg viewBox="0 0 300 6" preserveAspectRatio="none" aria-hidden="true">
        <rect width="300" height="6" :fill="isBlueprint ? '#21dff324' : '#0b17401f'" />
        <rect :width="(progressValue / 100) * 300" height="6" :fill="isBlueprint ? '#21dff3' : '#1634eb'" />
      </svg>
      <span class="am-num">{{ Math.round(progressValue) }}%</span>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue';
import { resolveIdentityPortraitProfile } from '../../identity/presentation';
import type { CharacterData } from '../../../性斗学园测试版/开局/types';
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
const portraitFailed = ref(false);
const scanKey = ref(0);
let scanSeq = 0;

const portrait = computed(() => resolveIdentityPortraitProfile(props.data.archetypeId ?? '')?.portraitUrl ?? '');
watch(portrait, () => (portraitFailed.value = false));

// 第 1 步尚未选定身份与姓名时处于半透明深蓝蓝图待机态，进入第 2 步或填入角色即实体化为白纸学籍卡。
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

// 监听关键学籍数据变化，触发一次单次电青扫描光带反馈。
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

// 蓝图待机态转为白纸时做一次翻面实体化。
const materializing = ref(false);
let materializeTimer: ReturnType<typeof setTimeout> | undefined;
watch(isBlueprint, (value, previous) => {
  if (value || !previous) return;
  if (card.value?.closest('.am-root')?.getAttribute('data-motion') === 'reduced') return;
  materializing.value = true;
  clearTimeout(materializeTimer);
  materializeTimer = setTimeout(() => (materializing.value = false), 760);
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
  if (!element || event.pointerType !== 'mouse') return;
  if (element.closest('.am-root')?.getAttribute('data-motion') === 'reduced') return;
  const bounds = element.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width;
  const y = (event.clientY - bounds.top) / bounds.height;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    element.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
    element.style.setProperty('--ry', `${(x - 0.5) * 9}deg`);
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

  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  line-height: 1.3;
  padding: 18px 18px 16px;
  overflow: hidden;
  background: var(--am-paper-2);
  box-shadow:
    8px 8px 0 var(--am-deep),
    0 34px 46px -20px #000000f2,
    inset 0 0 0 1px #b9c8ee,
    inset 0 0 0 5px #ffffff,
    inset 0 0 0 6px #1634eb2e;
  color: var(--am-ink);
  transform: perspective(900px) rotateX(var(--rx)) rotateY(var(--ry));
  transition:
    transform 0.28s ease,
    background 0.3s ease,
    box-shadow 0.3s ease,
    color 0.3s ease;
}

/* 第 1 步蓝图待机态：半透明深靛线框，不与首屏主标题争抢高亮对比 */
.am-record.is-blueprint {
  background: #0c1849;
  box-shadow:
    8px 8px 0 var(--am-deep),
    inset 0 0 0 1px #21dff359;
  color: var(--am-text);
}

/* 第 5 步提交瞬间：钢印落章带动卡面轻微机械回弹 */
.am-record.is-submitting {
  animation: am-record-recoil 0.42s cubic-bezier(0.2, 0.9, 0.2, 1);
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

.am-record.is-materializing {
  animation: am-record-flip 0.72s cubic-bezier(0.2, 0.9, 0.25, 1);
}

@keyframes am-record-flip {
  0% {
    opacity: 0.4;
    transform: perspective(900px) rotateY(-80deg) scale(0.9);
  }
  60% {
    opacity: 1;
    transform: perspective(900px) rotateY(8deg);
  }
  100% {
    transform: perspective(900px) rotateY(0deg);
  }
}

/* 卡面全息斜光：缓慢周期扫过，只做位移 */
.am-record__holo {
  position: absolute;
  top: -10%;
  bottom: -10%;
  left: 0;
  z-index: 3;
  width: 34%;
  background: linear-gradient(90deg, #21dff300, #21dff31f 35%, #ffffff59 50%, #dce95e1f 65%, #21dff300);
  transform: translateX(-140%) skewX(-20deg);
  pointer-events: none;
  animation: am-record-holo 7.5s cubic-bezier(0.5, 0, 0.3, 1) 2s infinite;

  .is-blueprint & {
    background: linear-gradient(90deg, #21dff300, #21dff326 50%, #21dff300);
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
  color: var(--am-red);
  pointer-events: none;

  .is-blueprint & {
    color: var(--am-cyan);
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
  background: linear-gradient(180deg, #21dff300 0%, #21dff340 72%, #21dff3cc 96%, #fff 100%);
  pointer-events: none;
  animation: am-record-pulse 0.52s cubic-bezier(0.2, 0.8, 0.2, 1) both;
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
  color: var(--am-void);
  pointer-events: none;

  .is-blueprint & {
    color: #21dff366;
  }

  svg {
    width: 11px;
    height: 11px;
  }
}

.am-record__foil {
  transform: translate(calc((var(--gx) - 50%) * 0.65), calc((var(--gy) - 25%) * 0.5));
  mix-blend-mode: multiply;
  opacity: 0.5;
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
  background: linear-gradient(180deg, #e3eafb 0%, #f5f8ff 70%, #ffffff00 100%);
  box-shadow:
    inset 0 1px 0 #ffffff,
    inset 0 -1px 0 #1634eb33,
    0 3px 0 -1px #1634eb1f;

  .is-blueprint & {
    padding: 0;
    background: none;
    box-shadow: none;
  }

  strong {
    display: block;
    margin-top: 2px;
    font-size: var(--am-fs-26);
    font-weight: 900;
    font-style: italic;
    color: #13235e;
    text-shadow:
      0 1px 0 #ffffff,
      0 -1px 0 #0b174040,
      1px 2px 0 #c9d6f5;

    .is-blueprint & {
      font-size: var(--am-fs-20);
      color: inherit;
      text-shadow: none;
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
    color 0.25s ease,
    transform 0.25s cubic-bezier(0.18, 1.35, 0.32, 1);

  .is-blueprint & {
    color: #8af0ff99;
  }

  .is-ready & {
    color: var(--am-green);
  }

  .is-submitting & {
    color: var(--am-red);
    animation: am-stamp-slam 0.44s cubic-bezier(0.18, 1.35, 0.32, 1) both;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  /* 印泥质感：两组斜纹遮罩交叠，形成断续的油墨飞白 */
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
    transform: scale(2.15) rotate(-30deg);
  }
  65% {
    opacity: 1;
    transform: scale(0.94) rotate(-12deg);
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
  background: #0b17400f;

  .is-blueprint & {
    background: #21dff312;
    box-shadow: inset 0 0 0 1px #21dff32e;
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
  background: var(--am-ink);
  box-shadow:
    0 0 0 2px #ffffff,
    0 0 0 3px #1634eb66,
    4px 4px 0 3px #0b174026;
  color: #d8eaff78;

  /* 照片框角饰：四角青色直角卡扣 */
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
      linear-gradient(var(--am-cyan), var(--am-cyan)) 100% 100% / 2px 12px no-repeat,
      linear-gradient(180deg, #ffffff00 70%, #0b1740b3 100%);
    pointer-events: none;
  }

  .is-blueprint & {
    background: #070e2e;
    box-shadow: inset 0 0 0 1px #21dff34d;
    color: #21dff399;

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
    font-size: var(--am-fs-20);
    font-weight: 900;
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .am-tag {
    display: block;
    justify-self: start;
    min-width: 0;
    max-width: 100%;
    background: var(--am-ink);
    color: var(--am-cyan-2);
    white-space: normal;
    overflow-wrap: anywhere;
  }
}

.am-record__sign {
  display: grid;
  gap: 1px;
  min-width: 0;
  max-width: 132px;
  color: var(--am-ink-2);

  .is-blueprint & {
    color: var(--am-text-3);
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
    opacity: 0.55;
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
    background: #0b174009;

    .is-blueprint & {
      background: #ffffff0a;
    }
  }

  dt {
    color: var(--am-ink-2);
    font-size: var(--am-fs-10);

    .is-blueprint & {
      color: var(--am-text-3);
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
      fill: var(--am-text-2);
    }
  }
}

.am-record__radar-grid {
  fill: none;
  stroke: #0b17403b;
  stroke-width: 0.9;

  .is-blueprint & {
    stroke: #21dff338;
  }
}

.am-record__radar-profile {
  fill: var(--am-cyan);
  fill-opacity: 0.32;
  stroke: #007d94;
  stroke-width: 1.4;

  .is-blueprint & {
    fill-opacity: 0.18;
    stroke: var(--am-cyan);
  }
}

.am-record__radar-point {
  fill: var(--am-cyan);
  stroke: #007d94;
  stroke-width: 0.9;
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
    background: #0b174009;

    .is-blueprint & {
      background: #ffffff0a;
    }
  }

  dt {
    color: var(--am-ink-2);
    font-size: var(--am-fs-10);
    font-weight: 700;
    white-space: nowrap;

    .is-blueprint & {
      color: var(--am-text-3);
    }
  }

  dd {
    min-width: 0;
    margin: 0;
    color: #006e84;
    font-size: var(--am-fs-17);
    line-height: 1;

    .is-blueprint & {
      color: var(--am-cyan-2);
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
    background: #0b174014;
    font-size: var(--am-fs-12);
    font-weight: 700;

    .is-blueprint & {
      background: #ffffff0d;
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
    color: #0b174036;
    transition: color 0.2s ease;

    .is-blueprint & {
      color: #ffffff26;
    }

    &.is-on {
      color: #0089a2;

      .is-blueprint & {
        color: var(--am-cyan);
      }
    }
  }

  svg {
    display: block;
    width: 100%;
    height: 10px;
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
    transition: color 0.2s ease;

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
      color: var(--am-text);
    }

    small {
      color: var(--am-green);
    }
  }
}

.am-record__check {
  display: grid;
  place-items: center;
  flex: 0 0 auto;
  width: 20px;
  height: 20px;
  box-shadow: inset 0 0 0 1px #0b174040;
  color: var(--am-ink-2);
  transition:
    background 0.2s ease,
    box-shadow 0.2s ease,
    color 0.2s ease;

  .is-blueprint & {
    box-shadow: inset 0 0 0 1px #21dff34d;
    color: var(--am-cyan-2);
  }

  .is-complete & {
    background: var(--am-green);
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

/* 锁死 180px 物理宽度，避免单列宽屏下拉成粗黑积木块 */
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
  opacity: 0.36;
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
      color: var(--am-cyan-2);
    }
  }
}

@media (max-width: 1080px) {
  aside.am-record {
    position: relative;
    top: auto;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: 10px 16px;
    transform: none;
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
  aside.am-record {
    grid-template-columns: minmax(0, 1fr);
  }

  .am-record__attributes {
    grid-row: auto;
  }
}
</style>
