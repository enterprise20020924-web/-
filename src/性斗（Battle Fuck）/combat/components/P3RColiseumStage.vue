<template>
  <section
    class="battle-stage arena39"
    :class="{
      'is-opening': opening,
      'is-engaged': engaged,
      'is-attacking': cue,
      'is-paused': paused,
      'is-reduced': motionReduced,
      'is-selecting': deciding,
      'is-over': finished,
      'is-ready': !locked && turnState.phase === 'playerInput',
      'has-signal': isBossFight,
    }"
    :data-light="light"
    :data-design="stellar ? 'stellar' : 'tide'"
    :data-cut="camera"
    :data-scale="uiScale"
    :data-phase="turnState.phase"
    :data-stage-mode="displayMode"
    aria-label="天海学园 39 号竞技场"
  >
    <ArenaView
      ref="arena"
      :player="hero"
      :enemy="opponent"
      :light="light"
      :camera="camera"
      :attack="cue"
      :contact="contact"
      :selecting="deciding"
      :report="report"
      :stellar="stellar"
      :winner="resultSide"
      :model="props"
      :opening="opening"
      :focused="intent?.command.kind === 'skill' && !intent.disables"
      :covered="!!panel"
    />
    <StellarCanopy v-if="stellar && !opening && !finished && !deciding" />
    <ArenaIntro
      v-if="opening"
      :stellar="stellar"
      :phone="phone"
      :hero="hero"
      :opponent="opponent"
      :light="light"
      :can-return="showReturnButton"
      :ready="prepared"
      :reduced="motionReduced"
      @finish="completeEntrance"
      @back="emit('return-to-story')"
    />
    <aside v-if="!opening" class="arena-top-left" aria-label="回合与行动顺序">
      <div class="moon-clock">
        <svg viewBox="0 0 230 208" aria-hidden="true">
          <ellipse cx="62" cy="48" rx="138" ry="144" fill="#003cf5" />
          <path d="M0 0h192A174 174 0 0 1 0 185Z" fill="#00d9ff" />
          <circle cx="48" cy="21" r="139" fill="#0813ae" />
          <path d="M0 0h166A146 146 0 0 1 0 139Z" fill="#000d44" />
          <path d="M204 0C161 36 96 70 0 80V0Z" fill="#061d75" />
          <circle cx="40" cy="11" r="142" stroke="white" stroke-width="6" stroke-dasharray="1 8" fill="none" />
          <circle cx="40" cy="11" r="149" stroke="#a9faff" stroke-width="1.7" fill="none" />
          <path d="m179 57-20 10 14 17 1-15Z" fill="#ffee64" />
          <path d="M0 150 169 82l-38 48L0 162Z" fill="#003aff" />
        </svg>
        <div class="round-bug">
          <svg v-if="stellar" viewBox="-18 -18 36 36" class="mobile-crest" aria-hidden="true" fill="none">
            <circle r="13" stroke="currentColor" stroke-opacity=".63" />
            <path d="M-13 5A14 14 0 0 1 3-14M13-5A14 14 0 0 1-3 14" stroke="currentColor" stroke-width="2" />
            <path d="M1-17 4-4 16 0 3 4-1 17-4 4-16 0-4-4Z" fill="#fff1bd" />
            <path d="M-5 0 0-7 4 0 0 6Z" fill="#513529" />
          </svg>
          <span>回合</span><b>{{ String(turnState.currentTurn).padStart(2, '0') }}</b>
        </div>
        <strong>{{ phaseText }}</strong>
        <span v-if="stellar" class="mobile-turn">{{
          turnState.phase === 'playerInput' ? '我方行动' : turnState.phase.startsWith('enemy') ? '对手行动' : phaseText
        }}</span>
      </div>
      <ol v-if="!finished" class="turn-strip" aria-label="行动顺序">
        <li
          v-for="(actor, i) in order"
          :key="i"
          :class="{ active: !i, rival: actor === opponent }"
          :aria-label="(i ? '随后 ' : '当前 ') + actor.name"
          :title="actor.name"
        >
          <span
            ><img v-if="actor.url" :src="actor.url" :style="avatarStyle(actor)" alt="" /><b v-else>{{
              actor.name.slice(0, 1)
            }}</b></span
          >
          <svg v-if="!i" viewBox="0 0 16 24" aria-hidden="true"><path d="m15 1-14 11 10 11 1-9Z" fill="#ffda78" /></svg>
        </li>
      </ol>
    </aside>
    <header v-if="!opening" ref="tools" class="a39-tools">
      <button
        v-if="showReturnButton"
        class="story-jump"
        type="button"
        title="返回正文"
        aria-label="返回正文"
        @click="emit('return-to-story')"
      >
        <svg
          class="radio-art story-flight"
          viewBox="0 0 188 72"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="home-draft" x1=".4" x2=".7" y2="1">
              <stop stop-color="#039eff" />
              <stop offset=".25" stop-color="#055eff" />
              <stop offset=".83" stop-color="#0426b0" />
              <stop offset="1" stop-color="#00206c" />
            </linearGradient>
          </defs>
          <path d="M12 40Q72-5 190 8L169 17 191 17Q176 36 147 49L181 47Q114 70 20 58Z" fill="#002080" />
          <path d="M17 33Q55 4 188 5L172 14 187 15Q166 31 156 51L59 57 127 48Q67 50 28 61Z" fill="url(#home-draft)" />
          <path d="M35 22C79 5 103 12 184 4L167 11Q85 11 35 22Z" fill="#6bffff" />
          <path d="M29 55Q143 59 179 30L158 51 108 57 132 52Q67 64 29 55Z" fill="#31e9ff" />
          <path d="m162 47 23-20-14 17Zm-36 11 59-14-19 10Z" fill="#3a84ff" />
          <path
            d="M3 39Q10 8 47 7C18 18 13 46 46 58 17 62 0 54 3 39Z"
            fill="#002585"
            stroke="#19dbff"
            stroke-width="2"
          />
          <g class="home-comet">
            <path
              d="M4 33 41 8 38 22Q67 22 58 45 49 34 34 39L30 53Z"
              fill="#031559"
              stroke="#01134e"
              stroke-width="4"
              stroke-linejoin="round"
            />
            <path d="M3 32 41 7 37 22Q65 21 57 45C55 34 43 33 33 37L30 51Z" fill="#eaffff" />
            <path d="m3 32 27 19 3-14Q44 31 54 39 45 26 3 32Z" fill="#62edff" />
            <path d="M3 32 41 7 20 26Z" fill="white" />
          </g>
          <path d="M9 44Q29 77 85 43 45 76 9 53Z" fill="#40deff" />
          <path d="M11 46Q37 64 66 53" stroke="white" stroke-width="1.7" />
          <path class="home-star" d="M46 40 49 50 60 53 49 56 46 68 43 56 32 53 43 50Z" fill="#ffea69" />
          <text
            x="113"
            y="42"
            text-anchor="middle"
            textLength="96"
            lengthAdjust="spacingAndGlyphs"
            fill="white"
            stroke="#061f73"
            stroke-width="3"
            paint-order="stroke fill"
            font-size="24"
            font-weight="1000"
            transform="translate(5 0) skewX(-9) rotate(-2 111 34)"
          >
            返回正文
          </text>
        </svg>
        <svg class="story-mark" viewBox="0 0 36 36" aria-hidden="true">
          <path d="M2 15 20 2 18 10C29 11 35 17 33 33 29 22 24 20 16 20L15 28Z" fill="currentColor" />
        </svg>
        <span>返回正文</span>
      </button>
      <button
        class="switch-design"
        type="button"
        :title="stellar ? '切换至蓝潮主题' : '切换至星轨主题'"
        :aria-label="stellar ? '切换至蓝潮主题' : '切换至星轨主题'"
        @click="switchDesign"
      >
        <svg class="transport-orb" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="19" stroke="#7aefff" stroke-width="2" fill="#153cbf" />
          <path d="M1 32A24 24 0 0 1 34 3Q3 4 8 34Z" fill="#19daff" />
          <ellipse rx="25" ry="8" cx="24" cy="24" transform="rotate(-28 24 24)" stroke="#fff" stroke-width="1.9" />
          <path d="M26 7Q24 22 8 26 22 23 22 42 25 27 41 23 26 24 26 7Z" fill="#ffe666" />
        </svg>
        <svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
          <path
            d="M17 3c-2 10-6 12-14 14 9 0 11 3 12 12 2-9 5-12 14-14-9 0-12-3-12-12Z"
            fill="currentColor"
            stroke="none"
          />
          <ellipse rx="16" ry="5.5" cx="16" cy="16" transform="rotate(-38 16 16)" /></svg
        ><span>{{ stellar ? '蓝潮' : '星轨' }}</span>
      </button>
      <button
        ref="mixerButton"
        class="desk-mixer"
        type="button"
        title="战斗设置"
        aria-label="战斗设置"
        :aria-expanded="mixing"
        @click="mixing = !mixing"
      >
        <svg class="transport-orb" viewBox="0 0 48 48" aria-hidden="true" fill="none">
          <circle cx="24" cy="24" r="19" fill="#1237ba" stroke="#55e6ff" stroke-width="2" />
          <path d="M1 32A24 24 0 0 1 34 3Q3 4 8 34Z" fill="#4af3ff" />
          <g stroke="white" stroke-width="2.2" stroke-linecap="round">
            <path d="M16 13V24m0 6v5m8-22v4m0 6v12m8-22v9m0 6v7" />
            <circle cx="16" cy="27" r="2.5" />
            <circle cx="24" cy="20" r="2.5" />
            <circle cx="32" cy="25" r="2.5" />
          </g>
          <path d="m35 36 7-4-1 7-10 4Z" fill="#fff578" />
        </svg>
        <svg
          viewBox="0 0 28 28"
          fill="none"
          stroke="currentColor"
          stroke-width="1.9"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M5 3v12m0 6v4M14 3v4m0 6v12M23 3v10m0 6v6" />
          <circle cx="5" cy="18" r="3" />
          <circle cx="14" cy="10" r="3" />
          <circle cx="23" cy="16" r="3" />
        </svg>
        <span>设置</span>
      </button>
      <section v-if="mixing" class="mix-sheet" aria-label="战斗设置">
        <button type="button" :title="'切换天光 · ' + timeLabel" @click="cycle">
          <ArenaIcon name="light" />赛场天光<b>{{ timeLabel }}</b>
        </button>
        <button type="button" title="界面大小" @click="emit('set-ui-scale', uiScale === 1 ? 1.2 : 1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M7 12h10M12 7v10" /></svg
          >界面大小<b>{{ uiScale }}×</b>
        </button>
        <button type="button" :title="motionReduced ? '开启动效' : '减少动效'" @click="emit('toggle-motion')">
          <ArenaIcon :name="motionReduced ? 'play' : 'pause'" />演出动效<b>{{ motionReduced ? '精简' : '完整' }}</b>
        </button>
      </section>
    </header>
    <svg
      v-if="cutting"
      :key="cutting"
      class="design-wipe"
      preserveAspectRatio="none"
      aria-hidden="true"
      viewBox="0 0 1440 810"
      @animationend.self="cutting = 0"
    >
      <g v-if="stellar" fill="none" stroke="#f3d8a3">
        <path d="M-48 813Q525-57 1550 49M-29 822Q501-37 1519 59" stroke-width="3" />
        <path d="M-132 923C199 203 937-94 1642 46L1666 150C794-5 225 408-132 923Z" fill="#fff4ca" fill-opacity=".15" />
        <path
          v-for="i of 9"
          :key="i"
          d="M0-20 4-4 20 0 4 4 0 20-4 4-20 0-4-4Z"
          :transform="'translate(' + i * 146 + ' ' + (40 + (10 - i) ** 2 * 6) + ')'"
          fill="#fff"
        />
      </g>
      <g v-else>
        <path d="M1466 0Q1010 750-165 677C801 951 1266 460 1466 0Z" fill="#003bff" />
        <path d="M1531-60Q987 746-89 686Q980 829 1531-60Z" fill="#29fbff" />
        <path d="M-17 728Q850 879 1465 31" stroke="white" stroke-width="5" fill="none" />
      </g>
    </svg>
    <FighterMeters
      side="player"
      :stellar="stellar"
      :actor="hero"
      :unit="player"
      :bound="playerBoundTurns"
      :cost="intent?.cost"
      @details="open('player')"
    />
    <FighterMeters
      side="enemy"
      :stellar="stellar"
      :actor="opponent"
      :unit="enemy"
      :bound="enemyBoundTurns"
      :damage="forecast?.normal"
      :potential="forecast?.high"
      @details="open('enemy')"
    />
    <button v-if="turnState.enemyIntention" class="a39-tell" type="button" @click="open('intention')">
      <svg v-if="stellar" class="intent-eye" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M2 16C10 6 22 6 30 16 22 26 10 26 2 16Z" stroke="currentColor" stroke-width="2" />
        <path d="M16 7 18 14 25 16 18 18 16 25 14 18 7 16 14 14Z" fill="currentColor" />
        <path d="m6 6 4 2m6-5v3m10 0-4 2" stroke="currentColor" stroke-width="2" />
      </svg>
      <span>对手预告</span><strong>{{ turnState.enemyIntention.name }}</strong
      ><ArenaIcon name="info" />
    </button>
    <BossSignal
      v-if="isBossFight && !opening && !finished"
      ref="signal"
      :model="props"
      :choice="intent"
      :forecast="forecast"
      :covered="!!cue || !!panel || !!intent"
      :timeout="phaseTransition === 'eden-game-over'"
      @detail="rulesOpen = $event"
    />
    <div v-for="side in sides" :key="side" class="a39-pops" :class="'is-' + side" aria-hidden="true">
      <strong v-for="p in side === 'enemy' ? enemyResourcePopups : playerResourcePopups" :key="p.id" :class="p.resource"
        >{{ p.delta > 0 ? '+' : '' }}{{ Math.round(p.delta) }}</strong
      >
      <b v-if="reactions[side]" :key="reactions[side]?.key">{{ reactions[side]?.label }}</b>
    </div>
    <EdenScreen
      v-if="bossState.bossId === 'eden' && !opening && !finished"
      :enemy="opponent"
      :cue="terminalShot ? cue : undefined"
      :reduced="motionReduced"
    />
    <InkImpact
      v-if="cue && !terminalShot"
      :key="cue.id"
      :cue="cue"
      :contact="contact"
      :player="hero"
      :enemy="opponent"
    />
    <BroadcastDesk
      v-if="!opening"
      ref="radio"
      :lines="broadcasts"
      :player="player.name"
      :enemy="enemy.name"
      :still="motionReduced"
      :count="logs.length"
      :intercept="cutOff"
      :interruption="commentary"
      @log="open('log')"
      @replay="open('replay')"
      @poke="pokeJikimao"
    />
    <CommandOrbit
      v-if="!finished && !opening"
      :stellar="stellar"
      :model="props"
      :estimate="estimate"
      :disabled="pending || !!panel || paused || !!(cue && cue.decision !== 'vacuum') || locked || rulesOpen"
      @act="act"
      @menu="emit('update:activeMenu', $event)"
      @preview="preview"
      @browse="deciding = $event"
    />
    <FighterDossier
      v-if="panel === 'player' || panel === 'enemy'"
      :model="props"
      :cast="cast"
      :announcer="radio?.src"
      :stellar="stellar"
      :initial="panel"
      @close="panel = null"
    />
    <div v-else-if="panel" class="a39-veil" @click.self="panel = null">
      <section
        role="dialog"
        aria-modal="true"
        class="a39-panel"
        :class="{
          'studio-recap': panel === 'replay' || panel === 'log',
          'vision-sheet': stellar && panel === 'intention',
        }"
        :aria-label="panelTitle"
      >
        <header>
          <div v-if="stellar && panel === 'intention'" class="vision-crown">
            <svg
              class="intent-scope"
              viewBox="0 0 400 132"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="309" cy="80" r="99" stroke="#fad499" opacity=".82" />
              <circle cx="309" cy="80" r="91" stroke="#ffe5b2" opacity=".67" stroke-width="6" stroke-dasharray="1 7" />
              <path d="M-15 134Q106 108 209 26T411 27" stroke="#fffbcd" opacity=".56" />
              <path d="M-48 139Q162 76 244 2Q165 96 14 143" fill="#fff1dc" opacity=".06" />
              <path d="M10 119H153L182 111H240" stroke="#fff6b0" />
              <path d="m197 19 3 10 9 3-9 2-3 10-3-10-9-2 9-3ZM152 111l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#ffe3a5" />
            </svg>
            <img
              v-if="opponent.url"
              :src="opponent.url"
              :style="framingStyles(opponent, 'face')"
              alt=""
              draggable="false"
            />
            <span>{{ enemy.name }}</span>
          </div>
          <h2>{{ panelTitle }}</h2>
          <span v-if="panel === 'replay'" class="recap-band">FM 39.0</span>
          <button ref="closeButton" type="button" aria-label="关闭" @click="panel = null">
            <ArenaIcon name="close" />
          </button>
        </header>
        <nav v-if="panel === 'log' || panel === 'replay'" class="desk-switch" aria-label="记录类型">
          <button type="button" :aria-pressed="panel === 'replay'" @click="open('replay')">播报回放</button>
          <button type="button" :aria-pressed="panel === 'log'" @click="open('log')">赛况记录</button>
        </nav>
        <div v-if="panel === 'replay'" ref="history" class="a39-history station-tracks">
          <button
            v-for="(line, n) in broadcasts"
            :key="n"
            class="desk-replay"
            :class="'line-' + line.tone"
            type="button"
            :aria-pressed="n === radio?.index"
            title="在底栏回放这条播报"
            @click="listen(n)"
          >
            <b>R{{ String(line.turn).padStart(2, '0') }}</b>
            <em>{{ line.tag }}</em
            ><span>{{ line.message }}</span>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              aria-hidden="true"
            >
              <path v-if="n === radio?.index" d="M2 7v6M6 3v14m4-11v8m4-13v18m4-12v6" />
              <path v-else d="M5 4 16 10 5 16Z" />
            </svg>
          </button>
        </div>
        <div v-else-if="panel === 'log'" ref="history" class="a39-history">
          <div v-for="line in logs" :key="line.id" :class="'line-' + line.type">
            <b>{{ String(line.turn).padStart(2, '0') }}</b
            ><span>{{ line.message }}</span>
          </div>
        </div>
        <div v-else-if="panel === 'intention' && turnState.enemyIntention" class="a39-stats">
          <h3>{{ turnState.enemyIntention.name }}</h3>
          <p>{{ turnState.enemyIntention.description }}</p>
          <p>{{ turnState.enemyIntention.data?.effectDescription }}</p>
          <p class="intent-timing">
            耐力 {{ turnState.enemyIntention.cost }} · 冷却 {{ turnState.enemyIntention.cooldown }} 回合
          </p>
        </div>
      </section>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, shallowRef, nextTick, onBeforeUnmount, onMounted, watch } from 'vue';
import { inferThemeFromTime, type ArenaTheme } from '../announcer/stage';
import BroadcastDesk from '../announcer/BroadcastDesk.vue';
import { openingCall, callExchange, sideline, type Broadcast } from '../announcer/broadcast';
import ArenaView from '../arena39/ArenaView.vue';
import ArenaIntro from '../arena39/ArenaIntro.vue';
import BossSignal from '../arena39/BossSignal.vue';
import '../arena39/boss.css';
import '../arena39/opening.css';
import CommandOrbit from '../arena39/CommandOrbit.vue';
import FighterMeters from '../arena39/FighterMeters.vue';
import FighterDossier from '../arena39/FighterDossier.vue';
import StellarCanopy from '../arena39/StellarCanopy.vue';
import ArenaIcon from '../arena39/ArenaIcon.vue';
import type { Menu, Command, ActionView, StageProps, Side, ReadAttack, Forecast } from '../arena39/stage-types';
import InkImpact from '../arena39/InkImpact.vue';
import EdenScreen from '../arena39/EdenScreen.vue';
import { bossState } from '../bossSystem';
import { createDirector } from '../arena39/director';
import { avatarStyle, framingStyles, type Cast } from '../arena39/framing';
import { arenaClock } from '../arena39/clock';
const props = defineProps<
  StageProps & {
    resultSide?: Side;
    estimate: ReadAttack;
    cast: Cast;
    pending: boolean;
    stellar: boolean;
    playEntrance: boolean;
    phone: boolean;
  }
>();
const emit = defineEmits<{
  'update:activeMenu': [value: Menu];
  act: [command: Command];
  'return-to-story': [];
  'toggle-design': [];
  'toggle-motion': [];
  'set-ui-scale': [value: 1 | 1.2];
}>();
const paused = arenaClock.paused;
const mixing = ref(false);
const tools = ref<HTMLElement>();
const mixerButton = ref<HTMLButtonElement>();
function closeMixer(e: Event) {
  if (!tools.value?.contains(e.target as Node)) mixing.value = false;
}
function mixerKey(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopImmediatePropagation();
  mixing.value = false;
  mixerButton.value?.focus({ preventScroll: true });
}
watch(mixing, (open, _, cleanup) => {
  if (!open) return;
  window.addEventListener('pointerdown', closeMixer, true);
  window.addEventListener('focusin', closeMixer, true);
  document.addEventListener('keydown', mixerKey, true);
  cleanup(() => {
    window.removeEventListener('pointerdown', closeMixer, true);
    window.removeEventListener('focusin', closeMixer, true);
    document.removeEventListener('keydown', mixerKey, true);
  });
});
const cutting = ref(0);
function switchDesign() {
  mixing.value = false;
  if (!props.motionReduced && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) cutting.value++;
  emit('toggle-design');
}
const opening = ref(props.playEntrance);
const arena = ref<InstanceType<typeof ArenaView>>();
const prepared = ref(false);
let release: (result: boolean) => void;
const entryGate = new Promise<boolean>(resolve => {
  release = resolve;
});
function completeEntrance() {
  if (paused.value) return;
  opening.value = false;
  release(true);
}
async function admit() {
  await nextTick();
  await arena.value?.decoding();
  await arenaClock.awake();
  prepared.value = true;
  return opening.value ? entryGate : true;
}
const signal = ref<InstanceType<typeof BossSignal>>();
const rulesOpen = ref(false);
const lightOverride = ref<ArenaTheme>();
const light = computed(() => lightOverride.value ?? inferThemeFromTime(props.stageTimeLabel, props.midnightMode));
const timeLabel = computed(() => ({ daylight: '日间', night: '夜场', dusk: '黄昏' })[light.value]);
function cycle() {
  lightOverride.value = light.value === 'daylight' ? 'dusk' : light.value === 'dusk' ? 'night' : 'daylight';
}
const hero = computed(() => props.cast.player);
const opponent = computed(() => props.cast.enemy);
const deciding = ref(false);
const order = computed(() =>
  props.turnState.phase.startsWith('enemy') ? [opponent.value, hero.value] : [hero.value, opponent.value],
);
const broadcasts = ref<Broadcast[]>([]);
const radio = ref<InstanceType<typeof BroadcastDesk>>();
let previousFocus: HTMLElement | null = null;
const report = shallowRef<Broadcast>();
let pokeIndex = 0;
function pokeJikimao() {
  broadcasts.value.push(sideline(props, intent.value, forecast.value, pokeIndex++));
}
const intent = shallowRef<ActionView>();
const forecast = shallowRef<Forecast>();
const sides = ['player', 'enemy'] as const;
const reactions = computed(() => ({ player: props.playerCombatReaction, enemy: props.enemyCombatReaction }));
const engaged = ref(false),
  locked = ref(true);
const finished = computed(() => ['victory', 'defeat', 'gameOver'].includes(props.turnState.phase));
function preview(action: ActionView | undefined, result: Forecast) {
  intent.value = action;
  forecast.value = result;
}
const panel = ref<Side | 'log' | 'replay' | 'intention' | null>(null);
const closeButton = ref<HTMLButtonElement>(),
  history = ref<HTMLElement>();
const panelTitle = computed(() =>
  panel.value === 'replay' ? '极其猫实况台' : panel.value === 'log' ? '本场战报' : '对手预告',
);
async function open(side: typeof panel.value) {
  if (!panel.value) previousFocus = document.activeElement as HTMLElement | null;
  panel.value = side;
  await nextTick();
  closeButton.value?.focus({ preventScroll: true });
  if (!history.value) return;
  const current = history.value.querySelector<HTMLElement>('[aria-pressed="true"]');
  history.value.scrollTop = current
    ? current.offsetTop - history.value.clientHeight * 0.42
    : history.value.scrollHeight;
}
function listen(n: number) {
  radio.value?.tuneTo(n);
  panel.value = null;
}
watch(panel, async value => {
  if (value !== null) return;
  await nextTick();
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  previousFocus = null;
});
function keydown(e: KeyboardEvent) {
  if (panel.value && e.key === 'Tab') {
    const buttons = Array.from(
      document.querySelectorAll<HTMLElement>('.a39-panel button:enabled, .dossier button:enabled'),
    );
    const first = buttons[0],
      last = buttons.at(-1);
    if (!document.activeElement?.closest('.a39-veil')) {
      e.preventDefault();
      (e.shiftKey ? last : first)?.focus();
    } else if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
    return;
  }
  if (e.key !== 'Escape' || paused.value) return;
  if (signal.value?.dismiss()) return;
  if (panel.value) panel.value = null;
  else if (props.showReturnButton) emit('return-to-story');
}
function act(command: Command) {
  if (locked.value || paused.value || props.turnState.phase !== 'playerInput') return;
  engaged.value = true;
  emit('act', command);
}
const {
  cue,
  contact,
  commentary,
  cutOff,
  decision,
  playAttackSequence,
  waitForAttackCue,
  cueAction,
  recharge,
  contract,
  start,
} = createDirector(props);
watch(cue, (event, previous) => {
  if (!event) return;
  if (event.id === previous?.id && event.charge === previous.charge && event.contract === previous.contract) return;
  const line = callExchange(event, props);
  broadcasts.value.push(line);
  report.value = line;
  pokeIndex = 0;
});
watch(
  () => intent.value?.id,
  () => {
    pokeIndex = 0;
  },
);
function showingHitsOn(target: Side) {
  return !!cue.value?.hits.length && (cue.value.self ? cue.value.side === target : cue.value.side !== target);
}
const camera = computed(() =>
  props.resultSide || cue.value?.decision ? 'side' : cue.value?.side === 'player' ? 'player' : 'rival',
);
const terminalShot = computed(() => cue.value?.decision === 'eden' || cue.value?.decision === 'deadline');
function playEquipmentCue(name: string, equipment: string) {
  props.journal.capture({
    side: 'player',
    actor: props.player.name,
    turn: props.turnState.currentTurn,
    type: 'equipment',
    title: name,
    detail: '来自' + equipment,
    priority: 36,
    framing: 'emblem',
  });
  void cueAction(name, equipment, 'spirit');
}
function playTransformCue(data: { formName: string; skillName: string; bondValue: number; summary: string }) {
  void cueAction(data.formName, data.skillName, 'charm');
}
function playDismantleCue(data: { formName: string; remainingMargin: number }) {
  void cueAction(data.formName, '解体', 'charm');
}
function playUltimateCue(data: { skillName: string; damage: number; sacrificed: number }) {
  props.journal.capture({
    side: 'player',
    actor: props.player.name,
    turn: props.turnState.currentTurn,
    type: 'equipment',
    title: data.skillName,
    detail: '造成 ' + data.damage + ' 点固定伤害',
    priority: 75,
    framing: 'eyes',
  });
  void cueAction(data.skillName, '奥义', 'spirit', data.damage);
}
function playItemCue(name: string) {
  void cueAction(name, '道具', 'recover');
}
function playEscapeCue(success: boolean, side: Side) {
  if (success)
    props.journal.capture({
      side,
      actor: props[side].name,
      turn: props.turnState.currentTurn,
      type: 'escape',
      title: '挣脱',
      detail: '解除束缚',
      priority: 39,
      framing: 'bust',
    });
  void cueAction(success ? '挣脱成功' : '挣脱失败', props[side].name, 'bind', 0, side);
}
function playSkipCue() {
  props.journal.capture({
    side: 'player',
    actor: props.player.name,
    turn: props.turnState.currentTurn,
    type: 'standby',
    title: '待机',
    detail: '让出本轮行动',
    priority: 8,
    framing: 'bust',
  });
  void cueAction('待机', '', 'recover');
}
function playShameCue(kind: 'self' | 'tempted' | 'tribute') {
  void cueAction({ self: '自我刺激', tempted: '接受诱惑', tribute: '上贡' }[kind], '特殊回应', 'spirit');
}
function playBattleStartCue() {
  locked.value = false;
  const line = openingCall(props, light.value);
  broadcasts.value.push(line);
  report.value = line;
  start();
}
onMounted(() => window.addEventListener('keydown', keydown));
onBeforeUnmount(() => {
  release(false);
  window.removeEventListener('keydown', keydown);
});
defineExpose({
  admit,
  decision,
  recharge,
  contract,
  showingHitsOn,
  playAttackSequence,
  waitForAttackCue,
  playEquipmentCue,
  playTransformCue,
  playDismantleCue,
  playUltimateCue,
  playItemCue,
  playEscapeCue,
  playSkipCue,
  playShameCue,
  playBattleStartCue,
});
</script>
