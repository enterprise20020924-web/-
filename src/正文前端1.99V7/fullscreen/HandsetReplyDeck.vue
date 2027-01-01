<template>
  <footer v-show="!stageOverlayActive" class="hh-page action-desk" :class="{ writing: expanded }" aria-label="行动栏"
    @keydown.esc.stop.prevent="back">
    <div v-if="page" class="desk-scrim" @click.self="closePage">
      <section class="desk-sheet" :class="'sheet-' + page" :aria-label="titles[page]" role="dialog" aria-modal="true">
        <FieldBar :title="titles[page]" :icon="page === 'routes' ? 'star' : 'trace'" :back="previous ? '返回' : '收起'" @back="back">
          <button v-if="page === 'routes' && choiceAnalysis?.trim()" type="button" class="hh-key desk-adviser" @click="show('analysis')">
            <AnalysisPortrait />阿洛娜分析
          </button>
        </FieldBar>
        <div class="desk-scroll" :key="page" data-panel-scroll @pointerdown="beginMousePan">
          <div v-if="page === 'routes'" class="route-slate route-track">
            <RouteChoice v-for="entry in choiceOptions" :key="entry.key" class="route-ticket"
              :entry="entry" :chosen="hasDraft && selectedChoiceOptionKey === entry.key" @click="choose(entry, $event)" />
            <RouteChoice v-if="sexBattleChoiceEntry" class="route-ticket" duel
              :entry="sexBattleChoiceEntry" :chosen="selectedChoiceOptionKey === sexBattleChoiceEntry.key"
              :pending="launchingSexBattle" @click="show('duel')" />
          </div>
          <section v-else-if="page === 'duel' && sexBattleChoiceEntry" class="duel-check">
            <svg viewBox="0 0 74 74" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round" aria-hidden="true">
              <circle cx="37" cy="37" r="34" stroke-dasharray="30 4 1 4"/>
              <circle cx="37" cy="37" r="30" stroke-dasharray="1 4"/>
              <path d="m17 17 9 2 27 30-4 4-30-27ZM57 17l-9 2-11 12m18-5L43 38M17 57l14-14M17 44l13 13m14 0 13-13m-6 7 6 6"/>
            </svg>
            <p>{{ sexBattleChoiceEntry.option.text }}</p>
            <button type="button" class="hh-main" :disabled="launchingSexBattle || !!sexBattleChoiceEntry.duelLock" @click="emit('select-sex-battle',sexBattleChoiceEntry)">
              {{ sexBattleChoiceEntry.duelLock || (launchingSexBattle ? '正在发起…' : '确认发起性斗') }}
            </button>
          </section>
          <div v-else-if="page === 'more'" class="desk-options">
            <div v-if="workspace.floors.length" class="desk-floors">
              <label>当前楼层
                <select :value="workspace.activeMessageId" @change="pickFloor" aria-label="切换楼层">
                  <option v-for="floor in workspace.floors" :key="floor.messageId" :value="floor.messageId">
                    第 {{ floor.floorNumber }} 楼{{ floor.isLatest ? ' · 最新' : '' }}
                  </option>
                </select>
              </label>
              <div v-if="activeFloor && activeFloor.swipeCount > 1" class="forks">
                <button type="button" class="hh-key" :disabled="activeFloor.swipeIndex <= 0 || workspace.isGenerating"
                  @click="workspace.switchSwipe(-1)">上个分支</button>
                <b>{{ activeFloor.swipeIndex + 1 }} / {{ activeFloor.swipeCount }}</b>
                <button type="button" class="hh-key" :disabled="activeFloor.swipeIndex >= activeFloor.swipeCount - 1 || workspace.isGenerating"
                  @click="workspace.switchSwipe(1)">下个分支</button>
              </div>
            </div>
            <div class="commands">
              <button type="button" @click="show('raw')">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3H19V21H5ZM9 8h6m-6 4h6m-6 4h4"/></svg>查看原文
              </button>
              <button v-if="choiceAnalysis?.trim()" type="button" @click="show('analysis')">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12 10 10 12 2 14 10 22 12 14 14 12 22 10 14ZM18 4h5m-2.5-2v5"/></svg>选项分析
              </button>
              <button type="button" :disabled="workspace.isGenerating" @click="continueStory">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4 16 12 5 20ZM19 4v16"/></svg>继续剧情
              </button>
              <button type="button" :disabled="workspace.isGenerating" @click="show('regenerate')">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2-5M19 2v6h-6"/></svg>重新生成
              </button>
            </div>
          </div>
          <article v-else-if="page === 'analysis'" class="desk-reading">{{ choiceAnalysis }}</article>
          <pre v-else-if="page === 'raw'" class="desk-reading">{{ workspace.rawMessageText }}</pre>
          <section v-else-if="page === 'regenerate'" class="regenerate">
            <strong>重新生成第 {{ activeFloor?.floorNumber }} 楼？</strong>
            <button type="button" class="hh-key" @click="back">取消</button>
            <button type="button" class="hh-main" :disabled="workspace.isGenerating" @click="regenerate">重新生成</button>
          </section>
        </div>
      </section>
    </div>
    <div v-if="!page && pendingInvitation && !expanded" class="desk-appointment" role="status">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3ZM3 6l9 7 9-7"/></svg>
      <strong>本楼邀约</strong>
      <span>{{ pendingInvitation.character }} · {{ pendingInvitation.title }} {{ pendingInvitation.replyTag }}</span>
      <button type="button" @click="emit('cancel-invite')">撤回</button>
    </div>
    <div class="desk-base" :inert="!!page">
      <button v-if="choices && !expanded" type="button" class="desk-routes" aria-label="选择行动路线" @click="show('routes')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 20V8m-4 4 4-4 4 4m-4 6q0-5 6-5t6-6V4m-4 4 4-4 4 4"/>
        </svg>
        路线 <small v-if="isAtEnd && !acknowledged">{{ choiceOptions.length + (sexBattleChoiceEntry ? 1 : 0) }}</small>
      </button>
      <div class="desk-inkwell">
        <textarea ref="input" class="desk-draft" aria-label="行动草稿" placeholder="输入行动…"
          :rows="expanded ? 4 : 1" @input="write" @keydown="keys"/>
        <button v-if="hasDraft && expanded" type="button" class="erase" @click="clearDraft">清空</button>
        <button type="button" class="desk-expand" :aria-expanded="expanded" @click="toggleWriter">{{ expanded ? '收起' : '展开' }}</button>
      </div>
      <button v-if="!expanded" type="button" @click="show('more')">更多</button>
      <button v-if="!expanded" type="button" class="desk-continue" :disabled="workspace.isGenerating" @click="continueStory">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4 16 12 5 20ZM19 4v16"/></svg>继续
      </button>
      <button v-if="workspace.isGenerating" type="button" class="halt" @click="workspace.stopGeneration()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14v14H5Z" fill="currentColor"/></svg>停止
      </button>
      <button v-else type="button" class="hh-main send" :disabled="!hasDraft" @click="submit">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11 22 3 14 22 11 14 2 11ZM11 14 22 3"/></svg>发送
      </button>
    </div>
  </footer>
</template>
<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import FieldBar from '../mobile/FieldBar.vue';
import RouteChoice from '../mobile/RouteChoice.vue';
import AnalysisPortrait from '../modules/AnalysisPortrait.vue';
import { beginMousePan } from '../mobile/reader-pan';
import type { ChoiceOptionEntry } from '../desktop/panel-runtime';
import type { PendingInvitationSummary } from './pending-invitation';
import { FULLSCREEN_WORKSPACE_KEY } from './fullscreen-controller';
import { useComposerDraft } from './use-composer-draft';

const props = defineProps<{
  choiceOptions: ChoiceOptionEntry[];
  sexBattleChoiceEntry: ChoiceOptionEntry | null;
  launchingSexBattle?: boolean;
  selectedChoiceOptionKey: string | null;
  choiceAnalysis?: string;
  isAtEnd?: boolean;
  stageOverlayActive: boolean;
  pendingInvitation: PendingInvitationSummary | null;
}>();
const emit = defineEmits<{
  'select-choice': [entry: ChoiceOptionEntry, event: MouseEvent];
  'select-sex-battle': [entry: ChoiceOptionEntry];
  'cancel-invite': [];
  'reading-source': [active: boolean];
}>();
const workspace = inject(FULLSCREEN_WORKSPACE_KEY)!;
const titles = { routes: '行动路线', duel: '性斗邀请', more: '楼层操作', analysis: '选项分析', raw: '当前楼层原文', regenerate: '重新生成' };
type DeskPage = keyof typeof titles;
const page = ref<DeskPage | null>(null);
const previous = ref<DeskPage | null>(null);
const { input, hasDraft } = useComposerDraft(() => workspace.composerDraft);
const acknowledged = ref(false);
const expanded = ref(false);
const choices = computed(() => props.choiceOptions.length || props.sexBattleChoiceEntry);
const activeFloor = computed(() => workspace.floors.find(floor => floor.messageId === workspace.activeMessageId));
function show(target: DeskPage) {
  if (target === 'routes') acknowledged.value = true;
  previous.value = page.value;
  page.value = target;
}
function back() {
  if (expanded.value) expanded.value = false;
  else {
    page.value = previous.value;
    previous.value = null;
  }
}
function closePage() {
  page.value = previous.value = null;
}
function pickFloor(event: Event) {
  closePage();
  workspace.selectFloor(Number((event.currentTarget as HTMLSelectElement).value));
}
function choose(entry: ChoiceOptionEntry, event: MouseEvent) {
  emit('select-choice', entry, event);
  closePage();
}
function write(event: Event) {
  workspace.setComposerDraft((event.currentTarget as HTMLTextAreaElement).value, 'replace');
}
function keys(event: KeyboardEvent) {
  if (!event.isComposing && (event.ctrlKey || event.metaKey) && event.key === 'Enter') {
    event.preventDefault();
    submit();
  }
}
function toggleWriter() {
  expanded.value = !expanded.value;
  if (expanded.value) void nextTick(() => input.value?.focus({ preventScroll: true }));
  else input.value?.blur();
}
function clearDraft() {
  workspace.setComposerDraft('', 'replace');
  input.value?.focus({ preventScroll: true });
}
function submit() {
  if (!hasDraft.value || workspace.isGenerating) return;
  expanded.value = false;
  input.value?.blur();
  workspace.sendComposer();
}
function continueStory() {
  closePage();
  workspace.triggerContinue();
}
function regenerate() {
  closePage();
  workspace.triggerRegenerate();
}
watch([() => props.stageOverlayActive, () => workspace.activeMessageId], ([active, floor], [, before]) => {
  if (active || floor !== before) {
    closePage();
    expanded.value = false;
  }
  if (floor !== before) acknowledged.value = false;
});
watch(() => !!page.value || expanded.value, active => emit('reading-source', active));
onBeforeUnmount(() => { if (expanded.value || page.value) emit('reading-source', false); });
</script>
<style scoped src="./handset-reply.css"></style>
