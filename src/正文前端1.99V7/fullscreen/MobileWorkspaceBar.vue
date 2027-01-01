<template>
  <header class="bp-fs-mobile-bar bp-fs-sidebar-header">
    <MobileTacticalFrame variant="drawer" />
    <div class="bp-fs-mobile-title">
      <AmamiMark v-phone-mark-name="true" class="bp-fs-amami-emblem" aria-hidden="true" />
      <strong>{{ phone ? '学园手机' : '个人信息' }}</strong>
      <b v-if="!phone && updateCount" class="bp-fs-mini-count" :aria-label="`本轮动态 ${updateCount} 条`">
        <svg viewBox="0 0 20 16" preserveAspectRatio="none" aria-hidden="true"><path d="M4 1h15l-2 14H1Z" fill="#c82350" stroke="#ff91b2" /></svg>
        <span>{{ updateCount }}</span>
      </b>
    </div>
    <button v-if="phone" type="button" class="bp-fs-mini-key bp-schale-control" @click="emit('switch')">
      <SchaleKeycapPlate variant="sky-steel" shape="pill" /><span>个人信息</span>
    </button>
    <button type="button" class="bp-fs-mini-key bp-schale-control" :aria-label="isMidnightMode ? '切换日间模式' : '切换午夜模式'"
      :aria-pressed="isMidnightMode" @click="toggleMidnightMode">
      <SchaleKeycapPlate variant="steel" shape="pill" />
      <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <g v-if="isMidnightMode"><circle cx="10" cy="10" r="3.5"/><path d="M10 1v3m0 12v3M1 10h3m12 0h3M3.6 3.6l2 2m8.8 8.8 2 2M16.4 3.6l-2 2m-8.8 8.8-2 2"/></g>
        <path v-else d="M16.5 12.4A6.8 6.8 0 1 1 7.6 3.5a5.6 5.6 0 0 0 8.9 8.9Z"/>
      </svg>
    </button>
    <button v-if="!phone" type="button" class="bp-fs-mini-key bp-schale-control" @click="emit('switch')">
      <SchaleKeycapPlate variant="arona" shape="pill" /><span>打开手机</span>
    </button>
    <button type="button" class="bp-fs-mini-key bp-schale-control" @click="emit('close')">
      <SchaleKeycapPlate variant="crimson" shape="pill" /><span>返回剧情</span>
    </button>
  </header>
</template>

<script setup lang="ts">
import MobileTacticalFrame from '../mobile/MobileTacticalFrame.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import AmamiMark from '../vector/AmamiMark.vue';
import { vPhoneMarkName } from './fullscreen-controller';
import SchaleKeycapPlate from './SchaleKeycapPlate.vue';

defineProps<{ phone?: boolean; updateCount?: number }>();
const emit = defineEmits<{ switch: []; close: [] }>();
const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
</script>
