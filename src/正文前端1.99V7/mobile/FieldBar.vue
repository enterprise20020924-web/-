<template>
  <header class="field-bar">
    <svg class="field-engraving" viewBox="0 0 460 56" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path d="M0 0H460V51H209L201 55H0Z" fill="#13213a"/>
      <path d="M0 0H231L157 56H0ZM460 0H382L310 51H460Z" fill="#95bffc" opacity=".085"/>
      <path d="M34-5Q169 90 380-7M164-7Q176 67 464 20M71 53Q191 33 276-8" stroke="#e6c78a" stroke-opacity=".27"/>
      <path d="M0 55H200L209 51H460M0 52H130M257 54H418" stroke="#ddb77a"/>
      <path d="M222 51 231 48 240 51 231 54ZM266 8 268 14 274 16 268 18 266 24 264 18 258 16 264 14Z" fill="#ffe4a7"/>
      <path d="M152 51H194M301 47H357" stroke="#ffe3ac" stroke-dasharray="1 4"/>
    </svg>
    <svg class="field-mark" viewBox="0 0 44 44" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="22" cy="22" r="18" stroke-dasharray="19 4 1 4"/>
      <circle cx="22" cy="22" r="15.5" stroke-width="2" stroke-dasharray=".7 3.35" opacity=".72"/>
      <path d="M22 0 25 4 22 9 19 4ZM22 35 25 40 22 44 19 40Z" fill="currentColor" stroke="none"/>
      <g transform="translate(10 10)" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
        <path v-if="icon === 'trace'" d="M2 11 22 3 14 22 11 14 2 11ZM11 14 22 3M2 20l4-4"/>
        <path v-else-if="icon === 'identity'" d="M2 5H22V19H2ZM14 10h5m-5 4h3M5 16q3-5 6 0M6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/>
        <path v-else-if="icon === 'phone'" d="M7 2H17Q19 2 19 5V19Q19 22 17 22H7Q5 22 5 19V5Q5 2 7 2ZM10 5h4m-3 14h2"/>
        <path v-else-if="icon === 'contacts'" d="M12 2 21 7v11l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v11M8 5l9 4"/>
        <path v-else d="M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z" fill="currentColor"/>
      </g>
    </svg>
    <h3 :id="titleId">{{ title }}</h3>
    <small v-if="caption">{{ caption }}</small>
    <div class="field-tools"><slot /></div>
    <button type="button" class="field-back" :aria-label="closeLabel || '关闭' + title" @click="emit('back')">
      <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M11 4 3 12l8 8M3 12h18"/></svg>
      {{ back || '返回' }}
    </button>
  </header>
</template>
<script setup lang="ts">
defineProps<{
  title: string; titleId?: string; caption?: string; back?: string; closeLabel?: string;
  icon?: 'trace' | 'identity' | 'contacts' | 'phone' | 'star';
}>();
const emit = defineEmits<{ back: [] }>();
</script>
<style scoped>
.field-bar {
  display: flex;
  align-items: center;
  flex: none;
  gap: 8px;
  position: relative;
  isolation: isolate;
  height: 56px;
  width: 100%;
  min-width: 0;
  padding: 0 max(11px, var(--bp-safe-right, 0px)) 4px max(9px, var(--bp-safe-left, 0px));
  color: #ffe3a9;
  font: 700 15px/1.2 var(--hh-face, sans-serif);
}
.field-engraving { position:absolute; inset:0; width:100%; height:100%; z-index:-1; pointer-events:none; }
.field-mark { width: 38px; height: 38px; flex: none; }
.field-bar h3 {
  font: inherit; font-size: 18px; color: #fff2d3; margin: 0; padding: 0;
  min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  letter-spacing: .075em; background: none; border: 0;
}
.field-bar small { font-size: 12px; font-weight: 600; white-space: nowrap; }
.field-tools { display: flex; align-items: center; gap: 7px; margin-left: auto; }
.field-bar button.field-back {
  min-height: 38px; color: #fff5dc; display: inline-flex; align-items: center; justify-content: center;
  gap: 4px; padding: 0 13px; border-radius: 23px; border: 1px solid #d5bc89a6;
  font: 650 13px/1 var(--hh-face, sans-serif); white-space: nowrap;
  background: linear-gradient(#334463, #17253f); box-shadow: inset 0 0 0 2px #16233b;
}
.field-bar button.field-back:is(:active,:focus-visible) { background: #ffe6b1; color: #1c263d; }
.field-back svg { width: 16px; height: 16px; }
@container (max-height: 435px) {
  .field-bar { height: 47px; }
  .field-mark { width: 33px; height: 33px; }
  .field-bar h3 { font-size: 16px; }
  .field-bar button.field-back { min-height: 35px; }
}
</style>
