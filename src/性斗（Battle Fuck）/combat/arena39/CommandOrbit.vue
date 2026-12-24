<template>
  <section
    class="a39-deck"
    :class="{ 'has-choice': choice, 'is-busy': !available, 'is-all': catalog, 'is-browsing': browsing }"
    aria-label="行动指令"
  >
    <nav
      ref="wheelEl"
      class="command-wheel"
      aria-label="战斗轮盘"
      @pointerleave="restore"
      @pointercancel="restore"
      @wheel="rollMenu"
      @focusout="focusOut"
    >
      <OrbitRail
        ref="dial"
        :key="String(stellar)"
        :stellar="stellar"
        :target="highlighted"
        :reduced="model.motionReduced"
        :active="available && !browsing"
        :extra="secondary"
        @point="pointed = $event"
        @select="to"
      />
      <button
        v-for="(cmd, i) in [...primary, ...secondary]"
        :key="cmd"
        :data-tab="cmd"
        type="button"
        class="orbit-command"
        :class="['slot-' + cmd, { lit: highlighted === cmd }]"
        :style="socketStyle(cmd, stellar)"
        :aria-expanded="browsing && tab === cmd"
        :aria-label="labels[cmd]"
        :disabled="!available || blocked(cmd)"
        :title="sealReason(cmd)"
        @click="to(cmd)"
        @pointerenter="aim(cmd)"
        @focus="aim(cmd)"
      >
        <StarMedallion v-if="stellar" :action="cmd" />
        <kbd>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <circle r="22" cx="24" cy="24" fill="#010a35" stroke="#0333e3" stroke-width="3" />
            <circle r="18.2" cx="24" cy="24" stroke="currentColor" fill="none" stroke-width="2.5" />
            <path d="m18 3 13 0Q42 8 45 21L37 9Z" fill="white" />
          </svg>
          <ArenaIcon v-if="sealed(cmd)" name="lock" /><template v-else>{{
            i < 4 ? i + 1 : cmd === 'equipment' ? 'Q' : 'R'
          }}</template>
        </kbd>
        <span
          ><svg class="cmd-sweep" viewBox="0 0 208 80" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 65Q78 14 208 24L74 63 34 79l18-15Z" fill="#0726e7" />
            <path d="M21 70Q91 28 205 30L46 64Z" fill="#47ffff" /></svg
          ><strong>{{ labels[cmd] }}</strong></span
        >
      </button>
    </nav>

    <svg v-if="browsing && !stellar" class="tide-compass" viewBox="0 0 960 960" fill="none" aria-hidden="true">
      <circle cx="460" cy="410" r="405" stroke="currentColor" stroke-width="12" stroke-dasharray="2 14" />
      <circle cx="460" cy="410" r="429" stroke="currentColor" stroke-width="1.4" />
      <path d="M34 281C162-61 714-192 919 445Q855 73 476 13 192-37 34 281Z" fill="currentColor" />
      <path d="M64 810C334 935 889 822 881 314 988 822 430 1065 64 810Z" fill="currentColor" />
      <path
        d="m36 110 79 8 99-94-74 116-11 85-23-82ZM710 678l15 53 50 23-51 3-49 38 18-51-28-41 41 9Z"
        fill="currentColor"
      />
    </svg>
    <div v-if="stellar && browsing && inspect?.emblem" class="stellar-seal" aria-hidden="true">
      <svg viewBox="-63 -63 126 126" class="star-globe" fill="none">
        <circle r="50" fill="#101829" fill-opacity=".89" stroke="#f9da9c" stroke-width="1.5" />
        <circle r="44" stroke="#89cbec" stroke-width="1.4" stroke-dasharray="2 6" opacity=".72" />
        <path d="M-49-16A52 52 0 0 1 19-50M49 16A52 52 0 0 1-19 50" stroke="#fff5df" stroke-width="3" />
        <path
          d="M-59 0-50-5-39 0-50 5ZM59 0 50-5 39 0 50 5ZM0-63 4-53 0-42-4-53ZM0 62 4 53 0 42-4 53Z"
          fill="#fff5d8"
        />
      </svg>
      <SkillEmblem :key="inspect.id" :glyph="inspect.emblem.glyph" />
      <span>{{ inspect.emblem.text }}</span>
    </div>
    <section v-if="browsing" class="orbit-picker" :aria-label="tabLabel" :data-tab-type="tab" @wheel="wheel">
      <div class="a39-cmd-caption">
        <svg v-if="!stellar" class="caption-tail" viewBox="0 0 330 130" fill="none" aria-hidden="true">
          <path d="M0 129Q74 30 329 35L154 59l147-7L37 108l45-20Z" fill="#0625cb" />
          <path d="M8 127Q111 64 287 57L90 97l29-13Z" fill="#42fbff" />
          <path d="M25 77Q1 32 94 8M45 105Q-13 44 71 21" stroke="#00eaff" stroke-width="4" />
          <path d="m22 18 4 21 19 7-20 4-10 24-1-24L0 44l17-6Z" fill="#fff568" />
        </svg>
        <strong>{{ tabLabel }}</strong>
        <span v-if="tab === 'skills' && !model.playerBoundTurns">{{ list.length }} 招</span>
        <button type="button" aria-label="返回轮盘" @click="home">
          <svg v-if="!stellar" viewBox="0 0 120 52" class="return-stroke" aria-hidden="true">
            <path d="M11 46Q34-2 120 3L98 40 56 39Z" fill="#000c55" />
            <path d="M3 41 23 14 66 3 31 19ZM40 47Q98 30 116 11L101 42Z" fill="#17dfff" />
            <path d="m6 27 27-22-3 11q21 1 18 21-6-13-21-9l-3 10Z" fill="#fff" />
          </svg>
          <ArenaIcon v-else name="back" />返回
        </button>
      </div>
      <div :key="tab + '-' + page + '-' + catalog" class="a39-actions">
        <button
          v-for="(action, i) in shown"
          :key="action.id"
          type="button"
          :data-action="action.id"
          :data-mark="stellar ? action.emblem?.glyph : undefined"
          :title="action.name"
          class="a39-move"
          :aria-pressed="chosen === action.id"
          :class="{
            unusable: action.disables,
            focus: inspect?.id === action.id,
            chosen: chosen === action.id,
            denied: model.unusableSkillFeedbackId === action.id,
            'long-title': stellar && action.name.length > 7,
          }"
          :disabled="!available"
          :style="{ '--step': Math.min(5, i) }"
          @click="select(action)"
          @pointerenter="preview($event, action)"
          @focus="hovered = action.id"
        >
          <svg
            v-if="!stellar && inspect?.id === action.id"
            class="surge-selection"
            viewBox="0 0 720 80"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M0 12 731 4 714 74 622 69 607 75 96 75 79 80 2 76Z" fill="#25f3ff" />
            <path d="M7 7 299 8 332 3 720 5 702 68 2 68Z" fill="#f8ffff" />
            <path d="M434 5 699 6 656 67 647 68ZM497 7 641 7 577 42Z" fill="#abeaff" opacity=".44" />
            <path d="M710 65 673 68 720 6ZM97 75H611L92 80Z" fill="#0d8dff" />
            <path d="M-13 13 11 38-14 61-12 43-6 38-12 32Z" fill="#ffeb45" stroke="#011653" stroke-width="2" />
          </svg>
          <svg
            v-if="stellar"
            class="move-foil"
            viewBox="0 0 184 58"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <path d="M28 3H179L182 6V43L168 55H28C-7 55-7 3 28 3Z" fill="var(--ticket)" stroke="var(--ticket-edge)" />
            <path d="M29 4H175L128 14 157 13 48 38 16 20Z" fill="var(--ticket-light)" opacity=".09" />
            <path d="M40 55H168L182 42M150 51h15l8-7M44 6h48" stroke="var(--ticket-edge)" />
            <path d="M118 53H165L155 49Z" fill="var(--ticket-light)" opacity=".35" />
            <path
              v-if="inspect?.id === action.id"
              d="m169 0 2 6 7 2-7 2-2 7-2-7-7-2 7-2ZM178 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"
              fill="#fffced"
              stroke="#d19e45"
              stroke-width=".7"
            />
          </svg>
          <span class="a39-key">{{ String(i + 1).padStart(2, '0') }}</span>
          <SkillEmblem v-if="action.emblem" :glyph="action.emblem.glyph" />
          <ArenaIcon v-else :name="action.command.kind === 'escape' ? 'drag' : tab" />
          <span v-if="action.multiplier && action.multiplier !== 1" class="a39-gold-tag">×{{ action.multiplier }}</span>
          <span class="a39-action-title">{{ action.name }}</span>
          <span v-if="!stellar && action.emblem" class="move-impact">{{ action.emblem.text }}</span>
          <span v-if="!stellar && action.emblem" class="move-prices">
            <span :aria-label="'耐力消耗 ' + action.cost"><ArenaIcon name="pulse" />{{ action.cost }}</span>
            <span v-if="!action.disables" :aria-label="'冷却 ' + action.cooldown + ' 回合'">
              <svg
                viewBox="0 0 26 26"
                fill="none"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M5 7a10 10 0 1 1-2 9M4 2v6h6m3 0v6l4 2" />
              </svg>
              {{ action.cooldown }}
            </span>
            <span v-else class="price-block">{{ action.disables }}</span>
          </span>
          <span v-else class="a39-action-cost">
            <template v-if="action.disables"><ArenaIcon name="lock" />{{ action.disables }}</template>
            <template v-else>
              <b v-if="action.mark">{{ action.mark }}</b>
              <template v-else-if="tab === 'skills'"
                ><ArenaIcon name="pulse" /><b>{{ action.cost }}</b></template
              >
              <b v-else-if="action.cost < 0">耐力 +{{ -action.cost }}</b>
              <span v-if="action.cooldown">冷却 {{ action.cooldown }}</span>
              <span v-else-if="tab !== 'skills'">{{ action.turn }}</span>
            </template>
          </span>
        </button>
        <div v-if="!list.length" class="a39-no-move">
          {{ tab === 'items' ? '没有可用的战斗道具' : tab === 'equipment' ? '当前装备没有附带招式' : '尚未习得招式' }}
        </div>
      </div>
      <div v-if="pages > 1" class="a39-hotbar">
        <svg v-if="!stellar" viewBox="0 0 540 48" preserveAspectRatio="none" class="pages-stroke" aria-hidden="true">
          <path d="M5 6Q67 0 356 8H537L519 42 2 45Z" fill="#010d46" />
          <path d="M0 0H268L5 6Zm109 46 416-8 8-13-7 18Z" fill="#56edff" />
          <path d="M213 27l8-9h95l-9 9Z" fill="#142a80" />
        </svg>

        <button
          v-if="tab === 'skills' && !model.playerBoundTurns"
          type="button"
          :disabled="!available"
          :aria-pressed="catalog"
          @click="showCatalog"
        >
          <ArenaIcon name="skills" />{{ catalog ? '按页显示' : '全部招式' }}
        </button>
        <div v-if="!catalog" class="a39-pages">
          <button type="button" aria-label="上一页招式" :disabled="pages < 2" @click="flip(-1)">
            <ArenaIcon name="next" />
          </button>
          <span
            ><b>{{ page + 1 }}</b> / {{ pages }}</span
          >
          <button type="button" aria-label="下一页招式" :disabled="pages < 2" @click="flip(1)">
            <ArenaIcon name="next" />
          </button>
        </div>
      </div>
    </section>
    <div
      v-if="browsing && inspect && available"
      class="a39-action-info"
      :class="{ 'is-pinned': choice, 'has-expanded': expanded }"
    >
      <span v-if="stellar && inspect.emblem" class="star-watermark" aria-hidden="true">
        <svg viewBox="-70 -70 140 140" fill="none">
          <path d="M-57 39A69 69 0 0 1 36-59M-67-11A68 68 0 0 1 24-64" stroke="currentColor" stroke-width="1.24" />
          <circle r="59" stroke="currentColor" stroke-width="5" stroke-dasharray="1 6" />
          <path d="M-61 18l4 11 13 1-12 5-3 12-5-11-13-3 12-5Z" fill="currentColor" />
        </svg>
        <SkillEmblem :key="inspect.id" :glyph="inspect.emblem.glyph" />
      </span>
      <svg v-if="!stellar" class="reading-arc" viewBox="0 0 560 240" preserveAspectRatio="none" aria-hidden="true">
        <path d="M21 236Q-13 125 50 16L555 1 543 215Z" fill="#0130de" />
        <path d="M18 233Q-21 122 42 24L537 5 559 217Z" fill="#49faff" />
        <path d="M28 226Q-1 112 52 12L559 0 545 193 556 210Z" fill="#000834" fill-opacity=".97" />
        <path d="M0 201C-2 93 13 74 55 7L123 5Q16 37 0 201Z" fill="#007aff" />
        <path d="M30 72Q5 167 35 233M93 8 438 5" fill="none" stroke="white" stroke-width="2" />
        <path d="m13 67 3 26 26 9-27 5-9 27-3-26-18-6 19-6Z" fill="#fff351" />
        <path d="M520 219 553 183 535 186 560 159 552 217Z" fill="#0065ff" />
      </svg>
      <SkillEmblem
        v-if="!stellar && inspect.emblem"
        :key="inspect.id"
        :glyph="inspect.emblem.glyph"
        class="readout-seal"
      />
      <button
        v-if="!stellar && inspect.emblem"
        type="button"
        class="a39-move-details tide-readout"
        :aria-expanded="expanded"
        aria-label="招式详情"
        @click="expanded = !expanded"
      >
        <span class="readout-title">
          <strong>{{ inspect.name }}</strong>
          <b v-if="inspect.command.kind === 'skill' && inspect.command.value.data?.level"
            >Lv.{{ inspect.command.value.data.level }}</b
          >
          <ArenaIcon :name="expanded ? 'close' : 'info'" />
        </span>
        <span class="readout-numbers">
          <span
            >耐力 <b>{{ Math.round(model.player.stats.currentEndurance) }}</b
            ><i>→</i><b>{{ Math.round(Math.max(0, model.player.stats.currentEndurance - inspect.cost)) }}</b></span
          >
          <span v-if="forecast?.count" class="risk-values"
            >预估{{ forecast.crit === 100 ? '暴击' : '命中' }} <b>{{ forecast.normal }}</b>
            <template v-if="forecast.high !== forecast.normal"
              ><i>/</i> 暴击 <b>{{ forecast.high }}</b></template
            >
          </span>
        </span>
        <span class="a39-note"
          ><em>{{ inspect.turn }}</em> {{ inspect.note }}</span
        >
        <span v-if="expanded && effects" class="a39-note">{{ effects }}</span>
        <span v-if="expanded && forecast?.count" class="a39-note">
          {{ forecast.count }} 段 · 每段暴击 {{ percent(forecast.crit) }} · 部分闪避
          {{ percent(forecast.partialDodgeChance) }} · 完全闪避 {{ percent(forecast.fullDodgeChance) }}
        </span>
      </button>
      <button
        v-else
        type="button"
        class="a39-move-details"
        :aria-expanded="expanded"
        aria-label="招式详情"
        @click="expanded = !expanded"
      >
        <span
          ><strong>{{ inspect.name }}</strong
          ><b>{{ inspect.turn }}</b>
          <small
            v-if="stellar && inspect.command.kind === 'skill' && inspect.command.value.data?.level"
            class="star-level"
            >Lv.{{ inspect.command.value.data.level }}</small
          >
          <small v-if="inspect.command.kind === 'skill'"
            >剩余耐力 {{ Math.max(0, model.player.stats.currentEndurance - inspect.cost) }} · 冷却
            {{ inspect.cooldown }}</small
          >
          <small v-if="forecast?.count" class="a39-projection"
            >{{ forecast.crit === 100 ? '暴击' : '命中' }} {{ forecast.normal
            }}<template v-if="forecast.high !== forecast.normal"> / 暴击 {{ forecast.high }}</template></small
          >
          <small v-if="inspect.command.kind === 'gear'"
            >{{ inspect.mark }} · {{ inspect.command.value.sharedCooldown ? '共用冷却' : '冷却' }} {{ inspect.cooldown
            }}<template v-if="inspect.cost"> · 耐力 −{{ inspect.cost }}</template></small
          >
          <small v-if="inspect.command.kind === 'escape'">{{ inspect.mark }} · 耐力 {{ inspect.cost }}</small>
          <ArenaIcon name="info" />
        </span>
        <span v-if="stellar && inspect.command.kind === 'skill'" class="star-preview">
          <span
            >耐力 <b>{{ Math.round(model.player.stats.currentEndurance) }}</b
            ><i>→</i><b>{{ Math.round(Math.max(0, model.player.stats.currentEndurance - inspect.cost)) }}</b></span
          >
          <span v-if="forecast?.count"
            >预估{{ forecast.crit === 100 ? '暴击' : '命中' }} <b>{{ forecast.normal }}</b>
            <template v-if="forecast.high !== forecast.normal"
              ><i>/</i> 暴击 <b>{{ forecast.high }}</b></template
            >
          </span>
          <span v-else
            >冷却 <b>{{ inspect.cooldown }}</b> 回合</span
          >
        </span>
        <span v-if="inspect.note" class="a39-note"
          >{{ inspect.note }} <template v-if="expanded">{{ effects }}</template></span
        >
        <span v-if="expanded && forecast?.count" class="a39-note"
          >{{ forecast.count }} 段 · 每段暴击 {{ percent(forecast.crit) }} · 部分闪避
          {{ percent(forecast.partialDodgeChance) }} · 完全闪避 {{ percent(forecast.fullDodgeChance)
          }}<template v-if="forecast.bind"> · 附加束缚</template></span
        >
      </button>
      <div v-if="stellar && !choice && !expanded && forecast?.count" class="star-odds">
        <span
          >每段暴击 <b>{{ percent(forecast.crit) }}</b></span
        >
        <span
          >部分闪避 <b>{{ percent(forecast.partialDodgeChance) }}</b></span
        >
        <span
          >完全闪避 <b>{{ percent(forecast.fullDodgeChance) }}</b></span
        >
      </div>
      <template v-if="choice">
        <button type="button" class="a39-cancel" aria-label="取消选择" @click="clear">
          <ArenaIcon name="close" /><span v-if="!stellar">取消</span>
        </button>
        <button
          v-if="canSwipe"
          type="button"
          class="a39-flick"
          :class="{ armed: pull >= 64 }"
          :style="{ '--lift': pull + 'px' }"
          aria-label="上推释放"
          @pointerdown="begin"
          @pointermove="track"
          @pointerup="release"
          @pointercancel="cancel"
          @lostpointercapture="cancel"
          @click.prevent.stop
        >
          <i v-if="pull > 0" class="a39-throw-rail" aria-hidden="true"></i>
          <ArenaIcon name="drag" /><span>{{ pull >= 64 ? '松手' : '上推' }}</span>
        </button>
        <button type="button" class="a39-confirm" :disabled="!!choice.disables" @click="confirm">
          <svg
            v-if="stellar"
            class="confirm-comet"
            viewBox="0 0 230 55"
            preserveAspectRatio="none"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="cast-gilt" x2=".94" y2=".35">
                <stop stop-color="#fff0ca" />
                <stop offset=".45" stop-color="#fffbeb" />
                <stop offset="1" stop-color="#f1cc83" />
              </linearGradient>
            </defs>
            <path d="M2 28Q2 4 28 4H227Q222 51 197 51H24Q2 51 2 28Z" fill="#4e3827" stroke="#ffe3ae" />
            <path d="M5 27Q5 7 29 7H223Q216 48 193 48H27Q5 48 5 27Z" fill="url(#cast-gilt)" />
            <path
              d="M36 7Q4 23 21 46Q1 40 5 23 8 6 36 7M151 48Q190 42 223 10Q217 42 202 46Z"
              fill="#bb8d3e"
              opacity=".42"
            />
            <path d="M136 44Q183 44 211 15M24 43Q6 37 11 23" stroke="white" stroke-width="1.6" />
            <path d="M20 29 31 25 37 12 38 24 50 27 38 31 32 44 31 32Z" fill="#423933" />
            <path d="M24 11l1.7 6 5.3 1-6 1-1.6 5-1.1-5-5.3-1 5-1Z" fill="white" />
          </svg>
          <svg v-if="!stellar" class="cast-wing" viewBox="0 0 222 65" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 57Q20 19 88 13L222 2 203 35 214 31 183 59 63 58 30 65Z" fill="#02c5ff" />
            <path d="M4 51Q17 6 67 6L219 0 194 41 208 36 190 51 19 58Z" fill="currentColor" />
            <path d="m34 4 1 13 19-5-14 13 8 3-17 4-17 23 5-23-10 1 12-10Z" fill="#082590" />
            <path d="M22 51C25 33 40 16 63 8M75 52 199 44" stroke="white" stroke-width="2" fill="none" />
          </svg>
          {{ choice.disables || confirmTitle }}<ArenaIcon name="next" />
        </button>
      </template>
    </div>
    <div v-if="danger && choice" class="a39-veil" @click.self="danger = false">
      <section role="alertdialog" class="a39-alert" aria-label="确认行动">
        <h3>确认{{ choice.name }}？</h3>
        <p>{{ choice.note }}</p>
        <div>
          <button ref="cancelButton" type="button" @click="danger = false">取消</button>
          <button type="button" class="a39-accept" @click="commit">确认{{ choice.name }}</button>
        </div>
      </section>
    </div>
  </section>
</template>
<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import ArenaIcon from './ArenaIcon.vue';
import SkillEmblem from './SkillEmblem.vue';
import OrbitRail from './OrbitRail.vue';
import StarMedallion from './StarMedallion.vue';
import { socketStyle, slots as primary } from './orbitGeometry';
import { choices, tabs } from './actions';
import type { StageProps, Tab, ActionView, Command, Menu, ReadAttack, Forecast } from './stage-types';
const props = defineProps<{ model: StageProps; disabled: boolean; estimate: ReadAttack; stellar: boolean }>();
const emit = defineEmits<{
  act: [command: Command];
  menu: [value: Menu];
  browse: [value: boolean];
  preview: [value: ActionView | undefined, forecast: Forecast];
}>();
const page = ref(0),
  tab = ref<Tab>('skills'),
  catalog = ref(false);
const browsing = ref(false);
const pointed = ref<Tab>();
const wheelEl = ref<HTMLElement>();
const dial = ref<InstanceType<typeof OrbitRail>>();
const highlighted = computed(() => pointed.value ?? (browsing.value ? tab.value : 'skills'));
function aim(key: Tab) {
  pointed.value = key;
  dial.value?.pointAt(key);
}
function restore() {
  pointed.value = undefined;
  dial.value?.pointAt(highlighted.value);
}
function focusOut(e: FocusEvent) {
  if (!wheelEl.value?.contains(e.relatedTarget as Node | null)) restore();
}
function stepMenu(dir: number, keyboard = false) {
  const keys = [...primary, ...secondary.value].filter(key => !blocked(key));
  const key = keys[(keys.indexOf(highlighted.value) + dir + keys.length) % keys.length];
  aim(key);
  if (keyboard)
    wheelEl.value?.querySelector<HTMLButtonElement>('[data-tab="' + key + '"]')?.focus({ preventScroll: true });
}
function rollMenu(event: WheelEvent) {
  if (!available.value || browsing.value || event.ctrlKey || danger.value || Math.abs(event.deltaY) < 7) return;
  event.preventDefault();
  if (performance.now() < wheelUntil) return;
  wheelUntil = performance.now() + 130;
  stepMenu(Math.sign(event.deltaY));
}
const secondary = computed<Tab[]>(() => {
  const out: Tab[] = [];
  if (props.model.hasEquipmentSkills) out.push('equipment');
  if (props.model.magicGirlUltimate) out.push('ultimate');
  return out;
});
const labels = computed(() => ({
  ...tabs,
  skills: props.model.playerBoundTurns ? '挣脱' : '技能',
  items: '背包',
  special: '投降',
}));
function sealReason(key: Tab) {
  if (key === 'special') return sealed(key) ? props.model.surrenderDisabledReason : '投降与特殊回应';
  if (key === 'items' && sealed(key)) return props.model.itemsDisabledReason;
  return labels.value[key];
}
const hovered = ref(''),
  chosen = ref(''),
  expanded = ref(false),
  danger = ref(false);
const cancelButton = ref<HTMLButtonElement>();
const available = computed(() => props.model.turnState.phase === 'playerInput' && !props.disabled);
const list = computed(() => (browsing.value ? choices(tab.value, props.model) : []));
const pages = computed(() => Math.max(1, Math.ceil(list.value.length / 6)));
const shown = computed(() => (catalog.value ? list.value : list.value.slice(page.value * 6, page.value * 6 + 6)));
const choice = computed(() => list.value.find(a => a.id === chosen.value));
const inspect = computed(() => choice.value || shown.value.find(a => a.id === hovered.value) || shown.value[0]);
const tabLabel = computed(() => (tab.value === 'skills' && props.model.playerBoundTurns ? '挣脱' : tabs[tab.value]));
const forecast = computed(() => {
  const command = inspect.value?.command;
  if (command?.kind !== 'skill' || !command.value.data) return;
  return props.estimate(command.value);
});
const percent = (n: number) => Number(n.toFixed(1)) + '%';
function blocked(key: Tab) {
  return (key === 'equipment' && (!props.model.hasEquipmentSkills || props.model.playerBoundTurns > 0)) || sealed(key);
}
function sealed(key: Tab) {
  return (key === 'special' && props.model.isSurrenderDisabled) || (key === 'items' && props.model.isItemsDisabled);
}
const effects = computed(() => {
  const command = inspect.value?.command;
  const values =
    command?.kind === 'skill'
      ? props.model.skillEffects(command.value)
      : command?.kind === 'item'
        ? props.model.itemEffects(command.value)
        : [];
  return values.map(effect => effect.description).join(' ');
});
function preview(event: PointerEvent, action: ActionView) {
  if (event.pointerType === 'mouse') hovered.value = action.id;
}
const confirmTitle = computed(() => {
  const kind = choice.value?.command.kind;
  return kind === 'skill' ? '确认出招' : kind === 'escape' ? '尝试挣脱' : kind === 'wait' ? '待机' : '确认行动';
});
const pull = ref(0);
let pointer = -1,
  startY = 0,
  swallowUntil = 0;
const canSwipe = computed(() => choice.value && !choice.value.disables && choice.value.command.kind === 'skill');
function begin(e: PointerEvent) {
  if (!canSwipe.value || pointer !== -1 || e.button !== 0) return;
  pointer = e.pointerId;
  startY = e.clientY;
  (e.currentTarget as HTMLElement).setPointerCapture(pointer);
}
function track(e: PointerEvent) {
  if (e.pointerId === pointer) pull.value = Math.min(98, Math.max(0, startY - e.clientY));
}
function cancel() {
  pointer = -1;
  pull.value = 0;
}
function release(e: PointerEvent) {
  if (e.pointerId !== pointer) return;
  track(e);
  const armed = pull.value >= 64;
  cancel();
  if (armed && canSwipe.value) {
    swallowUntil = performance.now() + 340;
    commit();
  }
}
function select(action: ActionView) {
  if (performance.now() < swallowUntil || !available.value) return;
  cancel();
  chosen.value = action.id;
  expanded.value = !!action.disables;
  if (catalog.value) {
    page.value = Math.floor(list.value.indexOf(action) / 6);
    catalog.value = false;
  }
}
function clear() {
  chosen.value = hovered.value = '';
  expanded.value = false;
  danger.value = false;
  cancel();
}
function home() {
  clear();
  browsing.value = false;
  catalog.value = false;
  restore();
  emit('menu', 'main');
}
function toTab(key: Tab) {
  clear();
  browsing.value = true;
  tab.value = key;
  aim(key);
  catalog.value = false;
  page.value = 0;
  emit('menu', key === 'special' || key === 'standby' ? 'main' : key);
  if (key === 'standby' || key === 'ultimate') chosen.value = list.value[0]?.id ?? '';
}
function to(key: Tab) {
  if (!available.value || blocked(key) || danger.value) return;
  if (browsing.value && tab.value === key) home();
  else toTab(key);
}
function showCatalog() {
  clear();
  catalog.value = !catalog.value;
}
function flip(step: number) {
  if (pages.value < 2 || catalog.value || !available.value || danger.value) return;
  clear();
  page.value = (page.value + step + pages.value) % pages.value;
}
let wheelUntil = 0;
function wheel(event: WheelEvent) {
  if (
    pages.value < 2 ||
    catalog.value ||
    event.ctrlKey ||
    Math.abs(event.deltaY) < 7 ||
    (event.target as Element).closest('.a39-action-info')
  )
    return;
  event.preventDefault();
  if (performance.now() < wheelUntil) return;
  wheelUntil = performance.now() + 220;
  flip(Math.sign(event.deltaY));
}
function confirm() {
  if (!choice.value || choice.value.disables || performance.now() < swallowUntil) return;
  if (['surrender', 'tribute', 'self', 'tempted'].includes(choice.value.command.kind)) {
    danger.value = true;
    void nextTick(() => cancelButton.value?.focus({ preventScroll: true }));
  } else commit();
}
function commit() {
  if (!available.value || !choice.value || choice.value.disables) return;
  const command = choice.value.command;
  home();
  emit('act', command);
}
function keydown(e: KeyboardEvent) {
  if (
    !available.value ||
    e.altKey ||
    e.ctrlKey ||
    e.metaKey ||
    e.repeat ||
    (e.target instanceof Element && e.target.closest('input,textarea,.desk-channel')) ||
    document.querySelector('.mix-sheet')
  )
    return;
  if (e.key === 'Escape') {
    if (danger.value) danger.value = false;
    else if (chosen.value) clear();
    else if (catalog.value) showCatalog();
    else if (browsing.value) home();
    else return;
  } else if (danger.value) return;
  else if (!browsing.value && ['ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft'].includes(e.key)) {
    stepMenu(e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1, true);
  } else if (
    !browsing.value &&
    e.key === 'Enter' &&
    (!(e.target as HTMLElement)?.closest('button') || wheelEl.value?.contains(e.target as Node))
  )
    to(highlighted.value);
  else if (!browsing.value && /^[1-4]$/.test(e.key)) to(primary[Number(e.key) - 1]);
  else if (browsing.value && /^[1-6]$/.test(e.key)) {
    const item = shown.value[Number(e.key) - 1];
    if (item) select(item);
  } else if (browsing.value && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && shown.value.length) {
    const current = shown.value.findIndex(a => a.id === inspect.value?.id);
    const index = (current + (e.key === 'ArrowUp' ? -1 : 1) + shown.value.length) % shown.value.length;
    const item = shown.value[index];
    if (choice.value) select(item);
    else hovered.value = item.id;
    document.querySelectorAll<HTMLButtonElement>('.a39-move')[index]?.focus();
  } else if (e.key === 'ArrowRight') flip(1);
  else if (e.key === 'ArrowLeft') flip(-1);
  else if (
    e.key === 'Enter' &&
    browsing.value &&
    !choice.value &&
    inspect.value &&
    !(e.target as HTMLElement)?.closest('button')
  )
    select(inspect.value);
  else if (e.key.toLowerCase() === 'q' && props.model.hasEquipmentSkills) to('equipment');
  else if (e.key.toLowerCase() === 'r' && props.model.magicGirlUltimate) to('ultimate');
  else if (
    e.key === 'Enter' &&
    choice.value &&
    (!(e.target as HTMLElement)?.closest('button') || (e.target as HTMLElement).closest('.a39-move,.orbit-command'))
  )
    confirm();
  else return;
  e.preventDefault();
  e.stopImmediatePropagation();
}
watch(browsing, value => emit('browse', value));
watch([inspect, forecast], ([action, result]) => emit('preview', action, result), { immediate: true });
watch(pages, v => (page.value = Math.min(page.value, v - 1)));
watch(() => props.model.playerBoundTurns, home);
watch(
  () => props.model.turnState.phase,
  phase => {
    if (phase !== 'playerInput') home();
  },
);
watch(available, v => {
  if (!v) cancel();
});
watch(available, async ready => {
  if (!ready || !choice.value) return;
  await nextTick();
  if (available.value && document.activeElement === document.body)
    document.querySelector<HTMLButtonElement>('.a39-move.chosen')?.focus({ preventScroll: true });
});
onMounted(() => window.addEventListener('keydown', keydown, true));
onBeforeUnmount(() => window.removeEventListener('keydown', keydown, true));
</script>
