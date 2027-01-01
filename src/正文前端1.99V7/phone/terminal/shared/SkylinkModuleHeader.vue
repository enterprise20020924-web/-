<template>
  <header class="boarding" :data-app="currentPage">
    <svg class="route" viewBox="0 0 450 91" preserveAspectRatio="none" aria-hidden="true">
      <path d="M1 9 450 0 426 83 12 91Z" fill="var(--wash)"/>
      <path d="M0 0H449L424 76 0 88Z" fill="var(--bay)"/>
      <path d="M0 0H371L199 81 0 86Z" fill="var(--pier)"/>
      <path d="M69 0H312L137 33 157 21Z" fill="var(--sky)" opacity=".47" />
      <path d="M160 81C280 78 347 54 445 8L421 75Z" fill="var(--sky)" />
      <path d="M142 82C281 78 372 27 411 0H324L297 31Z" fill="var(--bay)" opacity=".71" />
      <path d="M15 89Q320 78 399 0M259 79Q377 57 449 17" fill="none" stroke="#fff" opacity=".76"/>
      <path d="M9 83 193 80 16 91H0ZM430 59 421 86H386Z" fill="var(--sky)"/>
      <path d="M0 0H55L0 17ZM440 0H448L427 62Z" fill="#fff"/>
      <path d="M0 0H28L0 10Z" fill="var(--sky)"/>
      <g transform="translate(268 19) skewX(-22)" stroke="#fff" opacity=".4">
        <path v-for="i in 10" :key="i" :d="`M${i*7} 0v${11+(i%3)*6}`" />
      </g>
    </svg>
    <div class="card-title">
      <h2>{{ title }}</h2>
      <span><slot /></span>
    </div>
    <ShittimHaloBanner :page="currentPage" />
  </header>
</template>

<script setup lang="ts">
import ShittimHaloBanner from '../性斗学园脚本/components/shittim-ui/ShittimHaloBanner.vue';
import { useShittimDockedContext } from '../性斗学园脚本/components/shittim-ui/shittimContext';
defineProps<{ title: string }>();
const { currentPage } = useShittimDockedContext();
</script>

<style scoped>
header.boarding {
  --pier: #08286e;
  --bay: #104def;
  --sky: #41fbff;
  --wash: #03134b;
  display: flex;
  position: relative;
  isolation: isolate;
  height: clamp(74px, 9.7dvh, 93px);
  align-items: center;
  flex: none;
  overflow: visible;
  color: #fff;
}
.boarding[data-app="relationship"] {
  --pier:#650f43;
  --bay:#dd2264;
  --sky:#ffb8d2;
  --wash:#470e40;
}
.boarding:is([data-app="shop"],[data-app="inventory"]) {
  --pier:#322576;
  --bay:#6341c4;
  --sky:#ffcd51;
  --wash:#160e47;
}
.boarding:is([data-app="map"],[data-app="quest"]) {
  --pier:#073d68;
  --bay:#05799b;
  --sky:#54ffcc;
}
.boarding:is([data-app="cg"],[data-app="skills"]) {
  --pier:#331577;
  --bay:#5d33de;
  --sky:#ffa3eb;
}
.route {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -1;
}
.card-title {
  min-width: 0;
  padding: 0 0 4px 5%;
  display: grid;
  gap: 5px;
  flex: 1;
  transform: rotate(-2deg);
}
.boarding .card-title h2 {
  margin: 0;
  color: white;
  text-shadow: 2px 3px var(--wash);
  font: 1000 clamp(22px, 5.9cqi, 32px)/1.08 var(--sk-body);
  letter-spacing: .035em;
  transform: skewX(-9deg);
  white-space: nowrap;
}
.card-title span {
  color: white;
  font: 750 12px/1.45 var(--sk-body);
  text-overflow: ellipsis;
  overflow: hidden;
  white-space: nowrap;
  letter-spacing: .025em;
}
@media(prefers-reduced-motion:no-preference) {
  .card-title { animation: ink-in .39s var(--sk-ease) backwards; }
}
@keyframes ink-in {
  from { opacity: 0; translate: -18px 0; }
}
</style>
