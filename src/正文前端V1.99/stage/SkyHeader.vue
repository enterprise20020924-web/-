<template>
  <header class="sky-header" :class="{ 'is-chat': chat, 'is-touch': mobile, 'is-short': compact, 'is-celestial': celestial }">
    <button
      v-if="!chat || !$slots.desktopTools"
      class="sky-dial"
      type="button"
      :title="location + ' · ' + time"
      :aria-label="location + '，' + time + '，打开校园地图'"
      @click="openMap"
      @pointerenter="mapWarm.arm"
      @pointerleave="mapWarm.cancel"
      @focus="mapWarm.arm"
      @blur="mapWarm.cancel"
    >
      <svg v-if="celestial" class="sky-clock" viewBox="0 0 210 72" fill="none" aria-hidden="true">
        <defs>
          <linearGradient :id="uid">
            <stop stop-color="#071026" stop-opacity=".95" />
            <stop offset=".68" stop-color="#0d1b35" stop-opacity=".85" />
            <stop offset="1" stop-color="#0f223c" stop-opacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 0H210V43L172 65H0Z" :fill="'url(#' + uid + ')'" />
        <g stroke="#ffdea2">
          <circle cx="26" cy="28" r="14" stroke-opacity=".5" />
          <circle cx="26" cy="28" r="18" stroke-dasharray="29 3 1 7 29 8" />
          <path d="M2 28H9M26 5V12M26 44V51M43 28H163L183 8M0 65H169L191 43" stroke-width=".9" />
          <path d="M26 10 29 25 41 28 29 31 26 46 23 31 11 28 23 25Z" fill="#ffdfad" :transform="'rotate(' + dialAngle + ' 26 28)'"/>
        </g>
        <path d="M26 18 28 27 34 28 27 29 26 38 25 29 18 28 25 27Z" fill="white" />
      </svg>
      <svg v-else :key="date?.[3]" class="sky-clock" viewBox="0 0 320 155" fill="none" aria-hidden="true">
        <defs>
          <pattern :id="uid" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
            <circle cx="2" cy="2" r="1.3" fill="#43eaff" />
          </pattern>
        </defs>
        <path d="M0 0H282L173 117 0 145Z" fill="#001036"/>
        <path d="M0 0H302Q226 124 0 153V104L81 51 0 73Z" fill="#074dff"/>
        <path d="M0 0H170L0 54ZM0 135 224 63 175 114Z" :fill="'url(#' + uid + ')'" />
        <path d="M0 55 97 14 72 27 164 0H261L157 90 0 107Z" fill="#060c28" />
        <path d="M0 84 123 25 92 49 180 0H192L78 91 0 114Z" fill="#1d39e4" />
        <path d="M0 147Q223 100 317 0L246 91 195 88 94 144 125 119Z" fill="#43ecff"/>
        <path d="M0 152Q275 96 303 1M0 31 75 1" stroke="white" stroke-width="1.2" />
        <path d="M154 20 254 5 225 71 143 85Z" fill="#080a21"/>
        <path d="M161 17 252 7 231 40 150 48Z" fill="var(--tide-marker)"/>
        <path d="M164 12 213 5 167 16ZM134 84 230 74 185 82Z" fill="white" />
        <g transform="translate(262 44)">
          <path d="M-39-6 12-37 4-19 55-24 27-3 44 13 21 12 20 32-3 19-28 55-18 23-51 32Z" fill="#05091d"/>
          <path d="M-9-13 37-41 24-19 55-26 26-8 31 8-13 39Z" fill="#f8ffff" />
          <circle r="33" fill="#0a29b9" stroke="#060920" stroke-width="3" />
          <circle r="30" stroke="#6cefff" stroke-width="1.5" stroke-dasharray="98 7 33 4" />
          <circle r="26" stroke="white" stroke-width="3" stroke-dasharray=".9 4.2" />
          <g :transform="'rotate(' + dialAngle + ')'">
            <path d="M0-37 5-23H-5Z" fill="var(--tide-gold)" />
          </g>
          <path v-if="midnight" fill="#abfeff" d="M3-18A18 18 0 1 0 18 6 16 16 0 0 1 3-18ZM10-16 12-11 17-9 12-8 10-3 9-8 4-9 9-11Z"/>
          <g v-else fill="#ffe444">
            <circle r="13" />
            <circle r="18" stroke="#ffe444" stroke-width="5" stroke-dasharray="3 6.42" fill="none" />
          </g>
        </g>
        <g :key="location" class="sky-ticket">
          <path d="M0 91 281 73 258 120 0 139Z" fill="#04091d" />
          <path d="M0 93 270 77 264 89Q254 92 259 99L254 110 0 129Z" fill="var(--tide-paper)" />
          <path d="M230 81 220 113" stroke="var(--tide-dark)" stroke-dasharray="2 3" />
          <path d="m235 85-7 23m11-24-7 24m13-24-7 23m10-24-7 23m12-23-7 23" stroke="var(--tide-dark)" stroke-width="2"/>
          <path d="M0 129 150 119 110 129 0 133Z" fill="#51efff"/>
        </g>
        <path d="m139 1 3 10 11 1-10 4-4 12-3-10-10-3 10-4Z" fill="#fff"/>
      </svg>
      <template v-if="date">
        <span :key="date[2] + '/' + date[3]" class="sky-date" :class="{ 'is-long': date[2].length + date[3].length === 4 }">
          <b>{{ date[2] }}</b
          ><svg viewBox="0 0 22 58" aria-hidden="true"><path d="M16 2h6L6 58H0Z" fill="currentColor" /></svg
          ><b>{{ date[3] }}</b>
        </span>
        <span class="sky-weekday">{{ date[4] || date[1] }}</span>
        <time>{{ date[5] || date[1] }}</time>
      </template>
      <span v-else class="sky-alt-date">{{ time }}</span>
      <span :key="'place-' + location" class="sky-place" :class="{ 'is-long': location.length > 10 }"
        ><svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 23Q1 13 3 8A9.3 9.3 0 0 1 21 8Q23 13 12 23ZM8 10a4 4 0 1 0 8 0 4 4 0 1 0-8 0"
            fill-rule="evenodd"
            fill="currentColor"
          /></svg
        ><strong>{{ location }}</strong></span
      >
    </button>
    <slot v-if="$slots.desktopTools" name="desktopTools" :tablet="chat ? { date, time, location, tools, mapWarm, openMap } : undefined" />
    <div v-else class="sky-tools handheld-tools" role="group" aria-label="舞台显示控制">
      <svg class="sky-tools-art" viewBox="0 0 390 52" preserveAspectRatio="none" aria-hidden="true">
        <path v-if="celestial" d="M0 44 24 3H390V46H18L11 52Z" fill="#081126" fill-opacity=".9" stroke="#e7c696" />
        <g v-else>
          <path d="M0 49 31 9 362 0 390 5V51L119 48 82 52Z" fill="#040b22" />
          <path d="M37 5 390 1V44L15 47Z" fill="var(--tide-paper)" />
          <path d="M10 14 57 2 32 17 3 36ZM95 50 185 46 151 50Z" fill="#3c68ff" />
          <path d="M24 0 40 2 32 4 16 24Z" fill="#fff" />
          <path d="M383 6H390V29Z" fill="var(--tide-marker)" />
        </g>
      </svg>
      <button
        type="button"
        class="sky-mode"
        :aria-label="chat ? '切换到 GAL 模式' : '切换到气泡聊天模式'"
        :title="chat ? '切换到 GAL 模式' : '切换到气泡聊天模式'"
        :aria-pressed="chat"
        @click="emit('view')"
      >
        <svg class="sky-switch" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true">
          <path v-if="celestial" d="M15 37H110L62 39Z" fill="#ffdca3" />
          <g v-else>
            <path d="M5 5 120 1 102 38 14 40Z" fill="#070f32"/>
            <path d="M14 0 115 2 96 36 0 39Z" fill="var(--tide-marker)" />
          </g>
        </svg>
        <svg class="sky-chat-glyph" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 4h18v13H11l-5 4v-4H3zM7 9h10M7 13h6" />
        </svg>
        {{ chat ? '气泡' : 'GAL' }}
      </button>
      <button
        type="button"
        :aria-label="midnight ? '切换日间模式' : '切换午夜模式'"
        :title="midnight ? '切换日间模式' : '切换午夜模式'"
        :aria-pressed="midnight"
        @click="emit('theme')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <g v-if="midnight">
            <circle cx="12" cy="12" r="5" />
            <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2" />
          </g>
          <path v-else d="M11 3a9 9 0 1 0 10 11A8 8 0 0 1 11 3Zm6 0v5m-2.5-2.5h5" />
        </svg>
      </button>
      <NarrativeTextSettings />
      <button
        v-if="compact && workspace?.orientationMode !== 'native'"
        type="button"
        aria-label="翻转方向"
        @click="workspace?.flipVirtualLandscape()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 13a9 9 0 1 1 3 6m-3 2v-5h5" /></svg>
      </button>
      <button
        type="button"
        :aria-label="fullscreen ? '退出全屏模式' : mobile ? '横屏全屏' : '进入三分全屏模式'"
        :title="fullscreen ? '退出全屏模式' : '进入全屏模式'"
        @click="emit('fullscreen')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="fullscreen" d="M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5" />
          <path v-else d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" />
        </svg>
        <span>{{ fullscreen ? '退出' : '全屏' }}</span>
      </button>
    </div>
    <ReturnToBattleButton v-if="battle" @resume="emit('resume')" />
    <span v-if="streaming && !chat" class="sky-writing" role="status">续写中</span>
    <nav v-if="!chat || !$slots.desktopTools" class="sky-port" aria-label="剧情功能">
      <button
        v-for="tool in tools"
        :key="tool.id"
        type="button"
        :aria-label="tool.title"
        :title="tool.title"
        :class="'is-' + tool.id"
        @click="tool.open($event)"
        @pointerenter="tool.warm?.arm()"
        @pointerleave="tool.warm?.cancel()"
        @focus="tool.warm?.arm()"
        @blur="tool.warm?.cancel()"
      >
        <svg v-if="celestial" class="sky-facet" viewBox="0 0 52 52" aria-hidden="true">
          <circle cx="26" cy="26" r="23" fill="#030d24" fill-opacity=".84" stroke="#eccf97" />
          <circle cx="26" cy="26" r="19.5" fill="none" stroke="#d6c19a" stroke-opacity=".5" stroke-dasharray="21 4 1 4" />
          <path d="M26 0 29 3 26 7 23 3ZM26 45 29 49 26 52 23 49Z" fill="#ffe0a1" />
        </svg>
        <svg v-else class="sky-facet" viewBox="0 0 96 84" preserveAspectRatio="none" aria-hidden="true">
          <path d="M1 61 32 19 95 1 82 43 96 37 76 80 6 84 12 67Z" fill="#01081f" />
          <path d="M19 42 81 8 76 28 94 21 65 76 8 77Z" fill="var(--tide-marker)" />
          <circle cx="51" cy="35" r="32" fill="#071237" stroke="white" stroke-width="3.5" />
          <path d="M23 35A28 28 0 0 1 78 26M26 45Q50 81 78 38" stroke="var(--tide-marker)" stroke-width="2" fill="none" stroke-dasharray="43 5 2 4" />
          <path d="M8 56 94 46 73 76 0 80Z" fill="#040b20"/>
          <path d="M12 55 91 47 74 71 4 76Z" fill="var(--port-face)" />
          <path d="M12 30 19 5 24 8ZM4 41 1 28 11 26ZM78 79 89 67 86 76Z" fill="#ffec56"/>
        </svg>
        <svg class="sky-glyph" viewBox="0 0 28 28" aria-hidden="true"><path :d="tool.path" /></svg>
        <span>{{ tool.label }}</span
        ><sup v-if="tool.badge">{{ tool.badge }}</sup>
      </button>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, useId } from 'vue';
import ReturnToBattleButton from '../battle/ReturnToBattleButton.vue';
import { createHoverPrewarmer, prewarmCampusMap, prewarmTalentStar } from '../engine/prewarm';
import { FULLSCREEN_WORKSPACE_KEY } from '../fullscreen/fullscreen-controller';
import NarrativeTextSettings from '../modules/NarrativeTextSettings.vue';
import './sky.css';

const props = defineProps<{
  time: string;
  location: string;
  midnight: boolean;
  chat: boolean;
  fullscreen?: boolean;
  mobile?: boolean;
  thinking: boolean;
  streaming: boolean;
  battle?: boolean;
  count?: number;
  contacts?: number;
}>();
const emit = defineEmits<{
  view: [];
  theme: [];
  fullscreen: [];
  resume: [];
  map: [event: MouseEvent];
  talent: [event: MouseEvent];
  chest: [event: MouseEvent];
  trace: [event: MouseEvent];
  overview: [];
  phone: [];
}>();
const uid = 'sky-' + useId();
const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);
const compact = computed(() => workspace?.isCompactLandscape);
const celestial = computed(() => !props.chat && (props.mobile || compact.value));
const date = computed(() => props.time.match(/^(\d+)年(\d+)月(\d+)日(?:\s+(星期.))?(?:\s+(.+))?$/));
const dialAngle = computed(() => {
  const clock = props.time.match(/(\d{1,2}):(\d{2})/);
  return clock ? (+clock[1] % 12) * 30 + +clock[2] / 2 : 0;
});
const mapWarm = createHoverPrewarmer(prewarmCampusMap);
function openMap(event: MouseEvent) {
  emit('map', event);
}
export interface ChatTabletContext {
  date: RegExpMatchArray | null;
  time: string;
  location: string;
  tools: Tool[];
  mapWarm: typeof mapWarm;
  openMap: typeof openMap;
}
const talentWarm = createHoverPrewarmer(prewarmTalentStar);
onBeforeUnmount(() => {
  mapWarm.cancel();
  talentWarm.cancel();
});
interface Tool {
  id: string;
  title: string;
  label: string;
  path: string;
  open: (event: MouseEvent) => void;
  badge?: number;
  warm?: typeof mapWarm;
}
const tools = computed(() => {
  const items: Tool[] = [
    {
      id: 'chest',
      title: '打开什亭之匣',
      label: '什亭之匣',
      badge: props.contacts,
      path: 'm14 2 9 5v13l-9 6-9-6V7Zm0 10 9-5m-9 5L5 7m9 5v14m-4-16 9-5',
      open: e => emit('chest', e),
    },
  ];
  if (!props.fullscreen || props.thinking)
    items.push({
      id: 'trace',
      title: '打开思维链',
      label: '思维链',
      path: 'm11 5 2.5 7.5L21 15l-7.5 2.5L11 25l-2.5-7.5L1 15l7.5-2.5ZM21 2v8m-4-4h8m-3 13v6m-3-3h6',
      open: e => emit('trace', e),
    });
  if (!props.fullscreen)
    items.push(
      {
        id: 'star',
        title: '天赋星盘',
        label: props.mobile ? '天赋星盘' : '星盘',
        warm: talentWarm,
        path: 'm4 15 9-11 11 5-4 14-16-8Zm0 0L24 9M13 4l7 19M9 4a11 11 0 1 0 14 17M3 15h2m7-11h2m9 5h2m-6 14h2',
        open: e => emit('talent', e),
      },
      {
        id: 'map',
        title: props.mobile ? '校园地图' : '地图',
        label: props.mobile ? '校园地图' : '地图',
        warm: mapWarm,
        path: 'm2 7 8-3 8 3 8-3v17l-8 3-8-3-8 3Zm8-3v17m8-14v17',
        open: e => emit('map', e),
      },
    );
  if (compact.value || props.mobile)
    items.push({
      id: 'overview',
      title: props.mobile ? '随身速览' : '打开个人信息',
      label: props.mobile ? '随身速览' : '信息',
      badge: props.count,
      path: 'M2 5h24v18H2Zm14 6h6m-6 5h4M6 19q3-6 7 0M7 11a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0',
      open: () => emit('overview'),
    });
  if (compact.value)
    items.push({
      id: 'phone',
      title: '打开学园手机',
      label: '手机',
      path: 'M7 2h14v24H7Zm5 20h4m-5-16h6',
      open: () => emit('phone'),
    });
  return items;
});
</script>
