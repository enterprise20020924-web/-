<template>
  <svg class="bp-schale-plate" :class="['is-'+variant,'is-'+shape,{'is-active':active}]" viewBox="0 0 140 44" preserveAspectRatio="none" fill="none" aria-hidden="true">
    <path class="bp-schale-key-base" d="M9 6 140 4 130 43 0 44Z" fill="var(--schale-base)"/>
    <path d="M9 2 139 0 131 38 0 40Z" fill="var(--schale-top)"/>
    <path v-if="shape==='keycap'" d="M14 39Q98 39 135 15L131 38Z" fill="var(--schale-mark)" opacity=".18"/>
    <path v-if="active" d="M11 37 100 37 55 42 5 43Z" fill="var(--schale-mark)"/>
    <path v-if="variant==='azure'||variant==='arona'||variant==='cobalt'" d="M9 2H15L5 40H0Z" fill="var(--schale-mark)"/>
  </svg>
</template>
<script setup lang="ts">
withDefaults(defineProps<{
  variant?:'steel'|'sky-steel'|'azure'|'gold'|'gold-standby'|'cobalt'|'cobalt-standby'|'arona'|'crimson';
  shape?:'keycap'|'dock'|'pill'; active?:boolean;
}>(),{variant:'steel',shape:'keycap',active:false});
</script>
<style>
.bp-schale-plate {position:absolute;inset:0;z-index:0;display:block;width:100%;height:100%;pointer-events:none}
:where(.bp-schale-plate,.bp-schale-control) {
  --schale-top:#fff;--schale-base:#91b9ea;--schale-ink:#081d59;--schale-mark:#16cdec;--schale-icon:#164ae4;
}
:where(.bp-schale-plate.is-sky-steel,.bp-schale-control:has(>.bp-schale-plate.is-sky-steel)){
  --schale-top:#c4eeff;--schale-base:#448dee;--schale-ink:#082271;
}
:where(.bp-schale-plate:is(.is-cobalt-standby,.is-gold-standby),.bp-schale-control:has(>.bp-schale-plate:is(.is-cobalt-standby,.is-gold-standby))){
  --schale-top:#dfecfb;--schale-base:#91add8;--schale-ink:#415984;--schale-icon:#3e6392;
}
:where(.bp-schale-plate.is-arona,.bp-schale-control:has(>.bp-schale-plate.is-arona)){
  --schale-top:#75f6ff;--schale-base:#287cd9;--schale-ink:#041b60;--schale-mark:#0c64ee;--schale-icon:#142c81;
}
:where(.bp-schale-plate:is(.is-azure,.is-cobalt),.bp-schale-control:has(>.bp-schale-plate:is(.is-azure,.is-cobalt))){
  --schale-top:#1443e4;--schale-base:#071c6b;--schale-ink:#fff;--schale-mark:#58fbff;--schale-icon:#8bffff;
}
:where(.bp-schale-plate.is-crimson,.bp-schale-control:has(>.bp-schale-plate.is-crimson)){
  --schale-top:#bf133c;--schale-base:#65062b;--schale-ink:white;--schale-icon:white;--schale-mark:#ffbdca;
}
:where(.bp-schale-plate.is-gold,.bp-schale-control:has(>.bp-schale-plate.is-gold)){
  --schale-top:#ffea72;--schale-base:#ed9f10;--schale-ink:#041134;--schale-icon:#041134;
}
.is-midnight-ui :where(.bp-schale-plate:is(.is-steel,.is-sky-steel,.is-cobalt-standby,.is-gold-standby),.bp-schale-control:has(>.bp-schale-plate:is(.is-steel,.is-sky-steel,.is-cobalt-standby,.is-gold-standby))){
  --schale-top:#1d3673;--schale-base:#0a1841;--schale-icon:#77ecff;--schale-ink:#e7f7ff;
}
.is-midnight-ui :where(.bp-schale-control:has(>.bp-schale-plate.is-cobalt),.bp-schale-plate.is-cobalt){
  --schale-top:#2756ee;--schale-base:#4c90d7;
}
</style>
