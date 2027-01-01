<template>
  <HandsetTabs v-if="options.length > 1" v-model="pane" :options="options" label="任务分类" />
  <div v-if="pane === '归档'" class="mission-log">
    <label v-if="completed.length > 5" class="hs-controls">
      <input v-model.trim="query" type="search" placeholder="搜索完成记录" aria-label="搜索完成记录" />
    </label>
    <div v-for="(name,i) in records" :key="i">
      <svg aria-hidden="true" viewBox="0 0 20 20"><path d="M2 10 8 16 18 5"/></svg>
      {{ name }}
    </div>
    <p v-if="!records.length">没有匹配的记录</p>
  </div>
  <div v-else class="mission-book">
    <details v-for="(task,i) in shown" :key="task.group + task.key" :open="i === 0" :class="{ featured: task.group === 'main' }">
      <summary>
        <small>{{ names[task.group] }}<template v-if="task.value.类型 && task.value.类型 !== names[task.group]"> · {{ task.value.类型 }}</template></small>
        <b>{{ task.name }}</b>
        <span :class="{ done: taskIsComplete(task.value) }">{{ task.value.状态 || '进行中' }}</span>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 7 6 6 6-6"/></svg>
      </summary>
      <div class="mission-notes">
        <strong v-if="task.value.期限 && task.value.期限 !== '无'">期限　{{ task.value.期限 }}</strong>
        <p v-if="task.value.描述">{{ task.value.描述 }}</p>
        <div v-for="(value, key) in task.value.目标" :key="key" class="mission-target">
          <span>{{ key }}</span><b>{{ typeof value === 'boolean' ? (value ? '完成' : '待完成') : value }}</b>
        </div>
        <footer v-if="formatTaskReward(task.value)"><b>奖励</b>{{ formatTaskReward(task.value) }}</footer>
      </div>
    </details>
  </div>
</template>
<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { type MoneyTask, completedTaskName, formatTaskReward, taskIsComplete } from '../../../../../money/tasks';
import HandsetTabs from '../HandsetTabs.vue';

const props = defineProps<{ tasks: MoneyTask[]; completed: (string | { 名称?: unknown })[] }>();
const names = { main: '主线', free: '自由', side: '支线' };
const groups = ['main','side','free'] as const;
const options = computed(() => {
  const result = groups.filter(k => props.tasks.some(t => t.group === k)).map(k => names[k]);
  if (props.completed.length) result.push('归档');
  return result;
});
const pane = ref(options.value[0]);
watch(options, choices => { if (!choices.includes(pane.value)) pane.value = choices[0]; });
const query = ref('');
const shown = computed(() => props.tasks.filter(task => names[task.group] === pane.value));
const records = computed(() => props.completed.map(completedTaskName).filter(name => name.includes(query.value)));
</script>
<style scoped lang="scss">
.mission-book, .mission-log {
  display: grid; grid-template-columns: repeat(auto-fit,minmax(min(100%,310px),1fr)); gap: 9px;
  align-items: start; font: 500 14px/1.6 var(--hs-ui); color: var(--hs-ink);
  svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; flex: none; }
}
.mission-book {
  details { min-width: 0; border-radius: 5px 15px 5px 5px; overflow: hidden; background: var(--hs-paper); border: 1px solid var(--hs-rule); }
  details[open] { border-color: var(--hs-foil); }
  summary {
    list-style: none; display: grid; grid-template: auto auto / minmax(0,1fr) auto 20px; gap: 2px 7px;
    align-items: center; padding: 10px 13px; color: var(--hs-ink); background: var(--hs-frost); border-inline-start: 4px solid var(--hs-rule);
    &::-webkit-details-marker { display: none; }
    small { grid-column: 1/3; color: var(--hs-hint); font-size: 12px; letter-spacing: .1em; }
    b { grid-area: 2/1; font-size: 16px; }
    span { grid-area: 2/2; font-size: 13px; padding-inline: 8px; color: var(--hs-key); }
    svg { grid-area: 1/3/3/4; transition: transform .16s; }
  }
  details[open] summary { border-color: var(--hs-foil); svg { transform: rotate(180deg); } }
  .featured summary {
    color: var(--hs-cream); background: linear-gradient(117deg,#17253f,#355575); border-color: var(--hs-foil);
    span,small { color: var(--hs-gold); }
  }
  .mission-notes { padding: 12px 15px; display: grid; gap: 9px; }
  .mission-notes:empty { display: none; }
  .mission-notes strong { color: var(--hs-danger); font-size: 13px; }
  p { margin: 0; white-space: pre-line; line-height: 1.72; }
  .mission-target, footer { display: flex; gap: 10px; justify-content: space-between; align-items: center; }
  .mission-target b { color: var(--hs-key); }
  footer { justify-content: flex-start; padding-top: 9px; border-top: 1px dashed var(--hs-rule); color: var(--hs-accent); }
  footer b { flex: none; }
}
.mission-log {
  label { grid-column: 1/-1; }
  div { display: flex; align-items: center; gap: 12px; background: var(--hs-paper); padding: 11px 14px; }
  svg { color: var(--hs-accent); }
}
</style>
