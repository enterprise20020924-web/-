<template>
  <section class="level-preview" aria-labelledby="level-preview-title">
    <div class="level-preview-heading">
      <h3 id="level-preview-title">预览等级</h3>
      <label class="level-preview-number">
        <span>Lv.</span>
        <input id="level-preview-input" v-model.number="draftLevel" type="number" min="1" max="100" step="1" aria-label="预览等级，1至100级" @change="commitLevel" @keydown.enter.prevent="commitLevel"/>
        <small>/ 100</small>
      </label>
    </div>

    <input class="level-preview-range" type="range" min="1" max="100" step="1" v-model.number="draftLevel" :style="{ '--level-fill': `${(safeDraft - 1) / 99 * 100}%` }" aria-label="调节预览等级" :aria-valuetext="`等级 ${safeDraft}`" @change="commitLevel"/>

    <div class="level-preview-presets" aria-label="等级快捷选择">
      <button v-for="value in presets" :key="value" type="button" :disabled="value < minimumLevel" :aria-pressed="level === value" :aria-label="`设为 ${value} 级`" :title="value < minimumLevel ? `当前点亮记录至少需要 ${minimumLevel} 级` : `预览 ${value} 级`" @click="chooseLevel(value)">Lv.{{ value }}</button>
    </div>

    <template v-if="showMajorQuota"><h3 class="setting-label">独立段位</h3><div class="level-preview-presets" aria-label="独立段位">
      <button v-for="tier in RANK_TIERS" :key="tier.rank" :disabled="rankIndex(tier.rank)<rankFloor" :aria-pressed="effectiveRank(state)===tier.rank" :title="rankIndex(tier.rank)<rankFloor?'已点亮大星要求至少 '+minimumRankForState(state)+' 阶':tier.rank" @click="emit('changeRank',tier.rank)">{{ tier.rank }}</button>
    </div></template>
    <div v-else class="level-preview-rank" aria-label="当前等阶">
      <span class="level-rank-seal">{{ rank === '无段位' ? '—' : rank }}</span>
      <div><strong>{{ rank === '无段位' ? rank : `${rank}阶` }}</strong><small>随等级晋升</small></div>
      <span v-if="nextRank" class="level-rank-next">下阶 <b>{{ nextRank.rank }}</b><small>Lv.{{ nextRank.minLevel }}</small></span>
      <span v-else class="level-rank-next">最高等阶</span>
    </div>

    <div v-if="showMajorQuota !== false" class="level-preview-quota">
      <div class="level-preview-quota-row"><span>大星名额</span><strong>{{ usedStars }}<small> / {{ starLimit }}</small></strong></div>
      <div class="level-preview-stars" aria-hidden="true"><i v-for="index in 10" :key="index" :class="{ 'is-open': index <= starLimit, 'is-used': index <= usedStars }"></i></div>
      <div v-if="nextQuotaLevel" class="level-preview-quota-note"><span>下一名额</span><b>Lv.{{ nextQuotaLevel }}</b></div>
    </div>

    <div class="level-preview-points"><span>{{ showMajorQuota === false ? '可用职业点' : '可用天赋点' }}</span><strong>{{ availablePoints }}<small> / {{ pointTotal }}</small></strong></div>
    <div v-if="minimumLevel > 1" class="level-preview-footnote"><span>当前最低 Lv.{{ minimumLevel }}</span></div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { majorStarLimit, majorStarCount, totalPoints, remainingPoints, minimumLevelForState, effectiveRank, minimumRankForState, rankIndex, playerRank } from './talent-model.mjs';
import { RANK_TIERS } from './reference-data.mjs';

const props = defineProps<{ state: any; showMajorQuota?: boolean; minimumLevelOverride?: number; availablePointsOverride?: number; pointTotalOverride?: number }>();
const emit = defineEmits<{ changeLevel: [level: number]; changeRank: [rank:string] }>();
const level = computed(() => props.state.level ?? 10);
const draftLevel = ref<number | string>(level.value);
const presets = [1, 10, 20, 30, 40, 60, 80, 100];
const rankFloor=computed(()=>rankIndex(minimumRankForState(props.state)));
const rank = computed(() => playerRank(level.value));
const nextRank = computed(() => RANK_TIERS.find(tier => tier.minLevel > level.value));
const safeDraft = computed(() => Math.max(1, Math.min(100, Math.round(Number(draftLevel.value) || level.value))));
const minimumLevel = computed(() => Math.max(minimumLevelForState(props.state),props.minimumLevelOverride??1));
const starLimit = computed(() => majorStarLimit(level.value));
const usedStars = computed(() => majorStarCount(props.state));
const nextQuotaLevel = computed(() => starLimit.value < 10 ? (starLimit.value + 1) * 10 : null);
const availablePoints = computed(() => props.availablePointsOverride??remainingPoints(props.state));
const pointTotal = computed(() => props.pointTotalOverride??totalPoints(props.state));

watch(level, value => { draftLevel.value = value; });
async function commitLevel() {
  const requestedLevel = safeDraft.value;
  emit('changeLevel', requestedLevel);
  // The parent owns validation; rejected changes must snap back to the actual level.
  await nextTick();
  draftLevel.value = level.value;
}
function chooseLevel(value: number) { draftLevel.value = value; void commitLevel(); }
</script>

<style scoped>
.level-preview { margin:0 0 18px; padding:0 0 15px; border-bottom:1px solid #83b9dd30; color:#cfe9fa; }
.level-preview-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:12px; }
.level-preview-heading h3 { margin:0; font:600 12px/1.4 var(--sans); letter-spacing:1px; color:#d5eafa; }
.level-preview-number { display:flex; align-items:baseline; padding:5px 7px 4px; gap:3px; border:1px solid #96cced48; background:#0a173982; border-radius:2px; }
.level-preview-number>span { font:11px Georgia,serif; color:#8bc9ec; }
.level-preview-number input { appearance:textfield; width:32px; padding:0; border:0; outline:0; background:transparent; color:#d7f5ff; font:18px/1.1 Georgia,serif; text-align:center; }
.level-preview-number input::-webkit-inner-spin-button,.level-preview-number input::-webkit-outer-spin-button { appearance:none; margin:0; }
.level-preview-number:focus-within { border-color:#b4edff; box-shadow:0 0 0 2px #8edbff19; }
.level-preview-number small { font:9px var(--sans); color:#6e8fab; }
.level-preview-range { appearance:none; display:block; width:100%; height:4px; padding:0; margin:13px 0 15px; border:0; border-radius:2px; background:linear-gradient(90deg,#9ae4ff 0 var(--level-fill),#274365 var(--level-fill) 100%); cursor:pointer; }
.level-preview-range::-webkit-slider-thumb { appearance:none; width:12px; height:12px; border:2px solid #d8f5ff; border-radius:2px; background:#479cca; box-shadow:0 0 8px #8fdcff55; transform:rotate(45deg); }
.level-preview-range::-moz-range-thumb { width:9px; height:9px; border:2px solid #d8f5ff; border-radius:2px; background:#479cca; box-shadow:0 0 8px #8fdcff55; transform:rotate(45deg); }
.level-preview-range:focus-visible { outline:1px solid #d8f5ff; outline-offset:7px; }
.level-preview-presets { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:5px; }
.level-preview-presets button { min-height:28px; padding:4px 5px; border:1px solid #77a7cd34; border-radius:2px; background:#4174a514; color:#90afcc; font:11px/1.3 var(--sans); }
.level-preview-presets button:hover:not(:disabled) { color:#e9f9ff; background:#7dc9ff1a; border-color:#82c8ee83; }
.level-preview-presets button[aria-pressed="true"] { color:#d8f7ff; background:#4ca5d22a; border-color:#9cdefbb3; box-shadow:inset 0 -1px #a9e6ff; }
.level-preview-presets button:disabled { color:#52677f; border-color:#6683a21b; background:#21334e0a; cursor:not-allowed; }
.level-preview-rank { display:flex; align-items:center; gap:10px; margin-top:13px; padding:11px 0; border-bottom:1px solid #83b9dd25; }
.level-rank-seal { display:grid; place-items:center; width:33px; height:33px; flex-shrink:0; border:1px solid #dcc69170; background:linear-gradient(145deg,#b4a67a26,#24456c38); color:#f1dfa9; font:18px Georgia,serif; clip-path:polygon(0 0,100% 0,100% 76%,76% 100%,0 100%); }
.level-preview-rank>div { display:flex; flex-direction:column; gap:4px; }
.level-preview-rank strong { color:#d8eaf9; font:600 11px var(--sans); }.level-preview-rank small { color:#7d9bb8; font:9px var(--sans); }
.level-rank-next { margin-left:auto; display:flex; align-items:baseline; gap:5px; color:#8ba9c6; font:10px var(--sans); }.level-rank-next b { color:#e0cd9b; font:16px Georgia,serif; }
.level-preview-quota { margin-top:15px; }
.level-preview-quota-row,.level-preview-points { display:flex; align-items:baseline; justify-content:space-between; gap:8px; font:11px/1.5 var(--sans); color:#b3cbe0; }
.level-preview-quota-row strong { font:20px/1.2 Georgia,serif; color:#e9d6a6; }
.level-preview-quota-row small,.level-preview-points small { font:11px Georgia,serif; color:#6d8ca8; }
.level-preview-stars { display:flex; justify-content:space-between; align-items:center; gap:7px; height:20px; padding:0 3px; margin:4px 0 3px; }
.level-preview-stars i { width:7px; height:7px; flex-shrink:0; border:1px solid #4c6480; background:#14263e; transform:rotate(45deg); }
.level-preview-stars i.is-open { border-color:#75b2d3; background:#3c739233; }
.level-preview-stars i.is-used { background:#e5d3a4; border-color:#fff0c8; box-shadow:0 0 7px #e1c68f55; }
.level-preview-quota-note { display:flex; align-items:baseline; justify-content:space-between; gap:6px; color:#6f91ae; font:9px/1.6 var(--sans); }
.level-preview-quota-note b { font-weight:400; color:#91bedb; white-space:nowrap; }
.level-preview-points { margin-top:12px; padding-top:9px; border-top:1px solid #799ab820; }
.level-preview-points strong { font:19px/1.2 Georgia,serif; color:#b9edff; }
.level-preview-footnote { display:flex; justify-content:space-between; gap:6px; margin-top:5px; color:#6986a0; font:9px/1.5 var(--sans); }
</style>
