<template>
  <button class="airmail" type="button">
    <svg class="airmail-paper" viewBox="0 0 400 52" preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 8 398 4 374 52H0Z" fill="#163291" />
      <path d="M6 1H400L386 46 0 50Z" fill="var(--mail-paper)" />
      <path d="M0 50 6 1H79L44 50Z" fill="#ff558a" />
      <path d="M1 50 6 1H47L12 50Z" fill="#fb316e" />
      <path d="M304 1H400L386 46 331 47 378 2Z" fill="#87e4ff" opacity=".28" />
      <path d="M67 1H72L37 50H32Z" fill="white" opacity=".58" />
      <path d="M373 2H400L397 11H364ZM0 50H72L91 45H1Z" fill="#42ecff" />
      <path d="M79 1 44 50M365 0 317 47" fill="none" stroke="var(--mail-line)" opacity=".65" />
    </svg>
    <svg viewBox="0 0 46 42" class="airmail-letter" aria-hidden="true">
      <g transform="translate(3 4) rotate(-9 19 17)">
        <path d="M3 10 20 0 36 10V32H1V10Z" fill="#9f2256" />
        <path d="m6 1 26 2 1 22H6Z" fill="#82ebff" />
        <path d="M9 0H34V23H9Z" fill="#fff" />
        <path d="m14 7 14-1m-14 5 12-1" stroke="#1355c7" stroke-width="1.4" />
        <path d="M1 10 19 22 36 10V32H1Z" fill="#ffe0f3" />
        <path d="M1 31 19 17 36 31Z" fill="white" />
        <path d="M19 16c-4-5-10 1 0 7 9-7 4-11 0-7" fill="#fa3273" />
      </g>
      <path d="m39 0 1.7 5.3L46 7l-5.3 1.7L39 14l-1.7-5.3L32 7l5.3-1.7Z" fill="#fff" />
    </svg>
    <span class="airmail-copy">
      <span class="airmail-meta">
        <strong>MomoTalk</strong>
        <b v-if="preview.sender !== 'MomoTalk'">{{ preview.sender }}</b>
        <time v-if="preview.time">{{ preview.time }}</time>
      </span>
      <span>{{ preview.text }}</span>
    </span>
    <b v-if="preview.count" class="airmail-count">{{ preview.count }}</b>
    <svg class="airmail-open" viewBox="0 0 25 20" fill="none" aria-hidden="true">
      <path d="M1 10H21L12 2M21 10 12 18" stroke="currentColor" stroke-width="3" />
    </svg>
  </button>
</template>

<script setup lang="ts">
import type { ShittimBackstreetPreview } from './ShittimDockedScreen.vue';
defineProps<{ preview: ShittimBackstreetPreview }>();
</script>

<style scoped>
button.airmail {
  --mail-paper: #fcfeff;
  --mail-line: #8bbcec;
  --mail-blue: #0643bd;
  --mail-text: #092052;
  display: flex;
  width: 100%;
  min-width: 0;
  height: var(--airmail-height, 56px);
  position: relative;
  isolation: isolate;
  align-items: center;
  flex: none;
  gap: 8px;
  padding: 0 4.5% 3px 2.6%;
  text-align: left;
  border: none;
  border-radius: 0;
  color: var(--mail-text);
  background: transparent;
  cursor: pointer;
  filter: drop-shadow(0 3px 4px #00095535);
  transition: transform .23s var(--sk-ease);
  font: 700 12px/1.22 var(--sk-body);
}
.airmail-paper {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.airmail-letter {
  width: 11%;
  height: 80%;
  margin-right: 4%;
  transform: rotate(-5deg);
  transition: transform .32s var(--sk-ease);
}
.airmail-copy {
  display: grid;
  gap: 2px;
  flex: 1;
  min-width: 0;
}
.airmail-meta {
  display: flex;
  align-items: baseline;
  gap: 9px;
  font-size: 12px;
  min-width: 0;
}
.airmail-meta strong {
  color: var(--mail-blue);
  font: italic 900 16px/.98 var(--sk-display);
  letter-spacing: -.02em;
}
.airmail-meta time {
  margin-inline-start: auto;
  flex: none;
  font-size: 11px;
  color: var(--mail-blue);
}
.airmail-copy > span:last-child,
.airmail-meta b {
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}
.airmail-count {
  display: grid;
  place-content: center;
  flex: none;
  padding: 0 6px;
  min-width: 23px;
  height: 21px;
  font: 900 14px/1 var(--sk-display);
  background: #df1654;
  color: #fff;
  transform: skewX(-12deg);
}
.airmail-open {
  width: 18px;
  color: var(--mail-blue);
  flex: none;
  transition: translate .24s;
}
.airmail:hover, .airmail:focus-visible { transform: translateY(-2px); }
.airmail:hover .airmail-letter { transform: rotate(5deg) translateY(-3px); }
.airmail:hover .airmail-open { translate: 3px; }
.airmail:active { transform: scale(.973); }
:global(.theme-midnight button.airmail) {
  --mail-paper: #0c235b;
  --mail-line: #38a5e2;
  --mail-text: #f0faff;
  --mail-blue: #65f0ff;
}
</style>
