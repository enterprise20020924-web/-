<template>
  <div
    ref="layer" class="stage-shortcuts"
    @click.stop="$event.target === $event.currentTarget && close()"
    @contextmenu.stop.prevent="reposition"
    @keydown.stop="keys"
  >
    <div ref="main" class="quick-sheet quick-main" role="menu" aria-label="快捷行动" :style="position" :class="{ reverse, folded: compact && branch }">
      <header>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M1 13 31 1 19 31 13 20 4 28 9 17Z" fill="var(--flash)"/>
          <path d="M10 17 27 6 14 20 4 28Z" fill="var(--shine)"/>
        </svg>
        <strong>快捷行动</strong><time>{{ clock }}</time>
      </header>
      <button
        v-for="item in actions"
        :key="item.id"
        type="button" role="menuitem"
        :aria-haspopup="item.page ? 'menu' : undefined"
        :aria-expanded="item.page ? branch === item.page : undefined"
        :class="{ 'opens-side': item.page, selected: branch && item.page === branch }"
        @pointerenter="hover(item, $event)"
        @click="run(item, $event)"
        @keydown.right.prevent="item.page && open(item.page, true)"
      >
        <svg class="quick-icon" viewBox="0 0 28 28" aria-hidden="true"><path :d="icons[item.id]"/></svg>
        <span>{{ item.label }}</span>
        <svg v-if="item.page" class="quick-arrow" viewBox="0 0 12 18" aria-hidden="true"><path d="m2 2 8 7-8 7"/></svg>
        <kbd v-else-if="item.id === 'water'">H</kbd>
      </button>
    </div>
    <section v-if="branch" ref="sub" class="quick-sheet quick-sub" :aria-label="pageTitle" :style="subPosition">
      <header>
        <button type="button" aria-label="返回快捷行动" @click="back">
          <svg viewBox="0 0 24 24" class="quick-icon" aria-hidden="true"><path d="M21 12H3m8-8-8 8 8 8"/></svg>
        </button>
        <strong>{{ pageTitle }}</strong>
      </header>
      <template v-if="branch === 'map'">
        <div class="quick-find">
          <svg viewBox="0 0 24 24" class="quick-icon" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>
          <input v-model.trim="search" aria-label="搜索地点" placeholder="搜索地点" autocomplete="off" @keydown.enter.prevent="!$event.isComposing && search && places.length && travel(places[0].id)" />
        </div>
        <div class="quick-list">
          <button v-for="place in places" :key="place.id" type="button" @click="travel(place.id)">
            <svg viewBox="0 0 24 24" class="quick-icon" aria-hidden="true">
              <path v-if="saved.has(place.id)" d="M5 3H19V21L12 16 5 21Z" fill="currentColor"/>
              <path v-else d="M12 22C9 18 4 13 4 9a8 8 0 0 1 16 0c0 4-5 9-8 13ZM15 9a3 3 0 1 0-6 0 3 3 0 0 0 6 0Z"/>
            </svg>
            <span>{{ place.name }}</span>
          </button>
          <p v-if="!places.length">没有匹配的地点</p>
        </div>
        <button class="quick-more" type="button" @click="finish('map', $event)">打开完整地图 <b>›</b></button>
      </template>
      <template v-else-if="opponent">
        <div class="quick-confirm">
          <strong>{{ opponent.name }}</strong>
          <textarea v-model="note" rows="2" maxlength="160" aria-label="战前喊话" placeholder="战前喊话（可选）"></textarea>
          <button class="quick-more" type="button" :disabled="streaming" @click="challenge">确认发起性斗 <b>›</b></button>
        </div>
      </template>
      <template v-else>
        <div class="quick-list">
          <button v-for="contact in contacts" :key="contact.name" type="button" :disabled="!!contact.duelLock" @click="select(contact)">
            <img v-if="contact.avatarUrl" :src="contact.avatarUrl" alt="" draggable="false" />
            <svg v-else viewBox="0 0 28 28" class="quick-icon" aria-hidden="true"><path :d="icons.battle"/></svg>
            <span>{{ contact.name }}</span>
            <small v-if="contact.duelLock"><DuelLock />{{ contact.duelLock }}</small>
            <small v-else-if="contact.level">Lv.{{ contact.level }}</small>
          </button>
          <p v-if="!contacts.length">当前没有在场对手</p>
        </div>
        <button class="quick-more" type="button" @click="finish('contacts', $event)">全部对手 <b>›</b></button>
      </template>
      <p v-if="error" class="quick-error" role="alert">{{ error }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { observeSvgSize } from '../vector/svg-size-observer';
import DuelLock from '../vector/DuelLock.vue';
import type { ContentRendererContext } from '../types/content-renderer';
import { readPresentRelationshipContacts, showTavernNotice, type RelationshipContact } from '../mobile/relationship-runtime';
import { writeTextToTavernInput } from '../fullscreen/host-input';
import { campusLocationById, campusLocations, resolveCampusLocation } from '../map/campus-map-data';
import { getCampusSchedulePeriod } from '../map/campus-character-schedule';
import { createCampusTravelDraft, getCampusTravelDestination } from '../map/campus-travel';
import { useQuickPlaces } from '../map/use-quick-places';

const props = defineProps<{
  point: MouseEvent; location: string; time: string;
  hasBattle: boolean; streaming: boolean; reading: boolean; clean: boolean;
}>();
const emit = defineEmits<{
  close: []; water: []; resume: []; review: [];
  contacts: [event: MouseEvent]; talent: [event: MouseEvent]; map: [event: MouseEvent];
  duel: [contact: RelationshipContact, note?: string];
}>();
const context = inject<ContentRendererContext>('content_renderer_context')!;
const icons = {
  map: 'M3 6 10 3 18 6 25 3V22L18 25 10 22 3 25ZM10 3V22M18 6V25',
  battle: 'M3 3 10 5 22 19 19 22 5 10ZM16 22 23 15M21 21 25 25M17 9 20 5 25 3 23 9 19 13M11 18 7 22M5 16 12 23M3 25 7 21',
  talent: 'M14 2 17 10 26 14 17 17 14 26 11 17 2 14 11 10ZM4 7 7 4M21 24 24 21M23 2V8M20 5H26',
  review: 'M3 13a11 11 0 1 1 3 9M3 5v8h8M14 7v8l5 3',
  water: 'M2 14Q14-4 26 14 14 32 2 14ZM18 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
};
type Branch = 'map' | 'battle';
interface Action { id: keyof typeof icons; label: string; page?: Branch }
const actions = computed<Action[]>(() => {
  const items: Action[] = [
    { id: 'map', label: '校园地图', page: 'map' },
    props.hasBattle ? { id: 'battle', label: '返回战斗' } : { id: 'battle', label: '发起性斗', page: 'battle' },
    { id: 'talent', label: '天赋星盘' },
  ];
  if (props.reading) {
    if (!props.clean) items.push({ id: 'review', label: '段落回看' });
    items.push({ id: 'water', label: props.clean ? '恢复对白' : '退潮看全景' });
  }
  return items;
});
const clock = computed(() => props.time.match(/\d{1,2}:\d{2}/)?.[0] ?? '');
const branch = ref<Branch>();
const opponent = shallowRef<RelationshipContact>();
const search = ref('');
const note = ref('');
const error = ref('');
const { ids } = useQuickPlaces();
const saved = computed(() => new Set(ids.value));
const here = computed(() => resolveCampusLocation(props.location)?.location?.id);
const places = computed(() => {
  if (search.value) return campusLocations.filter(p => p.name.includes(search.value) || p.region.name.includes(search.value));
  const keys = new Set([...ids.value, 36, 7, 37, 16, 39, 42]);
  keys.delete(here.value ?? -1);
  return [...keys].flatMap(id => campusLocationById.get(id) ?? []).slice(0, Math.max(5, ids.value.length));
});
const contacts = computed(() => readPresentRelationshipContacts(context.message_id, context.variable_revision));
const pageTitle = computed(() => branch.value === 'map' ? '前往 · 填入行动' : opponent.value ? '当面挑战' : '在场对手');

const layer = ref<HTMLElement>();
const main = ref<HTMLElement>();
const sub = ref<HTMLElement | null>(null);
const compact = ref(false);
const reverse = ref(false);
const position = ref({ left: '0px', top: '0px' });
const subPosition = ref({ left: '0px', top: '0px' });
const clamp = (n: number, max: number) => Math.max(7, Math.min(max - 7, n));
function locate(event: MouseEvent) {
  const root = layer.value!, box = root.getBoundingClientRect();
  const w = root.clientWidth, h = root.clientHeight, width = main.value!.offsetWidth;
  const x = (event.clientX - box.left) * w / box.width;
  const y = (event.clientY - box.top) * h / box.height;
  reverse.value = x > w / 2;
  const left = clamp(reverse.value ? x - width - 5 : x + 5, w - width);
  compact.value = Math.max(left, w - left - width) < width * 15.2 / 12.4 + 8;
  position.value = { left: left + 'px', top: clamp(y - 18, h - main.value!.offsetHeight) + 'px' };
}
function locateSub() {
  if (!sub.value || !main.value || !layer.value) return;
  const root = layer.value, menu = main.value, child = sub.value;
  const x = menu.offsetLeft, y = menu.offsetTop;
  const toLeft = x >= child.offsetWidth + 8;
  const toRight = x + menu.offsetWidth + child.offsetWidth + 8 <= root.clientWidth;
  const left = compact.value ? x : toLeft && (!toRight || reverse.value) ? x - child.offsetWidth : x + menu.offsetWidth;
  subPosition.value = {
    left: clamp(left, root.clientWidth - child.offsetWidth) + 'px',
    top: clamp(y, root.clientHeight - child.offsetHeight) + 'px',
  };
}
watch(observeSvgSize(sub).height, locateSub);
function close(restore = true) {
  if (restore) (props.point.target as HTMLElement).closest<HTMLElement>('button,[tabindex]')?.focus({ preventScroll: true });
  emit('close');
}
function reposition(event: MouseEvent) {
  if (event.target !== layer.value) return close();
  branch.value = undefined;
  locate(event);
  main.value?.querySelector('button')?.focus({ preventScroll: true });
}
function hover(item: Action, event: PointerEvent) {
  if (compact.value || event.pointerType === 'touch' || opponent.value) return;
  if (item.page) open(item.page, false);
  else branch.value = undefined;
}
async function open(page: Branch, focus: boolean) {
  if (branch.value !== page || opponent.value) {
    branch.value = page;
    opponent.value = undefined;
    error.value = note.value = search.value = '';
  }
  await nextTick();
  locateSub();
  if (focus) sub.value?.querySelector<HTMLElement>('input,.quick-list button:enabled,.quick-more')?.focus({ preventScroll: true });
}
function back() {
  if (opponent.value) {
    void open('battle', true);
    return;
  }
  const current = main.value?.querySelector<HTMLButtonElement>('.selected');
  branch.value = undefined;
  nextTick(() => current?.focus({ preventScroll: true }));
}
function run(action: Action, event: MouseEvent) {
  if (action.page) {
    void open(action.page, true);
    return;
  }
  close();
  if (action.id === 'battle') emit('resume');
  if (action.id === 'talent') emit('talent', event);
  if (action.id === 'water') emit('water');
  if (action.id === 'review') emit('review');
}
function finish(action: 'map' | 'contacts', event: MouseEvent) {
  close();
  if (action === 'map') emit('map', event);
  else emit('contacts', event);
}
function travel(id: number) {
  const destination = getCampusTravelDestination(id);
  if (!destination) return;
  const draft = createCampusTravelDraft(destination, getCampusSchedulePeriod(props.time), null);
  if (!writeTextToTavernInput(draft.text, 'append')) {
    error.value = '未找到酒馆输入框';
    return;
  }
  showTavernNotice('已填入前往「' + destination.name + '」的行动。', '校园地图', 'success');
  close(false);
}
function select(contact: RelationshipContact) {
  opponent.value = contact;
  nextTick(() => {
    locateSub();
    sub.value?.querySelector('textarea')?.focus({ preventScroll: true });
  });
}
function challenge() {
  if (!opponent.value || props.streaming) return;
  close();
  emit('duel', opponent.value, note.value.trim() || undefined);
}
function keys(event: KeyboardEvent) {
  if (event.key === 'Escape') { event.preventDefault(); close(); return; }
  const target = event.target as HTMLElement;
  if (target.matches('input,textarea') && event.key !== 'Tab' && !(target.matches('input') && event.key === 'ArrowDown')) return;
  if (event.key === 'ArrowLeft' && branch.value) { back(); return; }
  if (event.key.toLowerCase() === 'h' && props.reading) { close(); emit('water'); return; }
  if (!['ArrowDown','ArrowUp','Home','End','Tab'].includes(event.key)) return;
  event.preventDefault();
  const panel = sub.value?.contains(target) ? sub.value : main.value!;
  const buttons = Array.from(panel.querySelectorAll<HTMLElement>('button:not(:disabled),input,textarea'));
  const step = event.key === 'ArrowUp' || event.shiftKey ? -1 : 1;
  const index = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 :
    (buttons.indexOf(target) + step + buttons.length) % buttons.length;
  buttons[index]?.focus();
}
function dismiss() { close(false); }
onMounted(() => {
  locate(props.point);
  main.value!.querySelector('button')!.focus({ preventScroll: true });
  const view = layer.value!.ownerDocument.defaultView!;
  view.addEventListener('blur', dismiss);
  view.addEventListener('resize', dismiss);
});
onBeforeUnmount(() => {
  const view = layer.value!.ownerDocument.defaultView!;
  view.removeEventListener('blur', dismiss);
  view.removeEventListener('resize', dismiss);
});
</script>

<style scoped src="./stage-quick-menu.css"></style>
