<template>
  <section class="kisaragi-note" :class="{'is-single':single}" aria-label="还款明细">
    <BankPanelArt/>
    <header>
      <strong>{{ contract ? '合同计划' : '还款试算' }}</strong>
      <span v-if="!single" class="kisaragi-ruler-caption">每期利息</span>
      <span>{{ mode === 'maturity' && terms > 1 ? '到期还清' : terms === 1 ? '单期' : '等额本金' }}</span>
      <button type="button" class="kisaragi-note-close" aria-label="收起明细" @click="$emit('close')">
        <MapIcon name="close"/>
      </button>
    </header>
    <div v-if="!single" class="kisaragi-ruler" role="group" aria-label="按期查看本金与利息">
      <button v-for="(item,i) in rows" :key="item.period" type="button" :aria-pressed="index === i"
        :aria-label="'查看第' + item.period + '期'" :title="'第' + item.period + '期利息 ' + format(item.interest) + ' CP'" @click="index = i" @focus="index = i">
        <svg viewBox="0 0 40 32" preserveAspectRatio="none" aria-hidden="true">
          <path d="M1 1H39V31H1Z" fill="currentColor" opacity=".18"/>
          <path :d="'M1 31V' + bars[i] + 'H39V31Z'" fill="currentColor"/>
        </svg>
        <span>{{ item.period }}</span>
      </button>
    </div>
    <div class="kisaragi-stub">
      <MoonCoin v-if="single"/>
      <div class="kisaragi-note-body" aria-live="polite">
        <div><span>第 {{ row.period }} 期</span><b>{{ format(row.total) }} <small>CP</small></b></div>
        <p><span>本金 {{ format(row.principal) }}</span><span>利息 {{ format(row.interest) }}</span></p>
      </div>
    </div>
    <footer>
      <span>本息合计</span>
      <strong>{{ format(total) }} <small>CP</small></strong>
    </footer>
  </section>
</template>
<script setup lang="ts">
import {computed,ref,watch} from 'vue';
import type {BankRepaymentMode,quoteLoan} from './loan';
import BankPanelArt from './BankPanelArt.vue';
import MapIcon from '../map/MapIcon.vue';
import MoonCoin from './MoonCoin.vue';
const props=defineProps<{
  rows:ReturnType<typeof quoteLoan>['rows'];
  total:number;
  terms:number;
  mode:BankRepaymentMode;
  contract?:boolean;
  format:(value:number)=>string;
}>();
defineEmits<{close:[]}>();
const single=computed(()=>props.rows.length === 1);
const index=ref(0);
watch(()=>[props.terms,props.mode,props.contract],()=>{index.value=0;});
const row=computed(()=>props.rows[index.value]);
const bars=computed(()=>{
  const max = Math.max(...props.rows.map(item=>item.interest));
  return props.rows.map(item=>max === 0 ? 31 : 31 - 30 * item.interest / max);
});
</script>
