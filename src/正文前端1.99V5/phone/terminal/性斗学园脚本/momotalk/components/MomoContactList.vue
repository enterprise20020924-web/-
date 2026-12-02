<template>
  <div class="mt-dir">
    <div class="mt-dir-bar">
      <div class="mt-search-box">
        <MomoIcon name="search" :size="14" />
        <input v-model="search" type="text" placeholder="搜索学生姓名或关系" />
      </div>
      <div class="mt-sort-row">
        <button type="button" class="mt-sort-chip" :class="{ active: sortBy === 'affection' }" @click="sortBy = 'affection'">
          好感排序
        </button>
        <button type="button" class="mt-sort-chip" :class="{ active: sortBy === 'invite' }" @click="sortBy = 'invite'">
          可邀约优先
        </button>
        <button type="button" class="mt-sort-chip" :class="{ active: sortBy === 'present' }" @click="sortBy = 'present'">
          在场优先
        </button>
      </div>
    </div>

    <div ref="directoryViewport" class="mt-dir-list">
      <div v-if="filteredEntries.length" :style="directoryCanvas">
        <div
          v-for="{ item: entry, start } in directoryRows"
          :key="entry.name"
          v-measure-row
          :data-momo-key="entry.name"
          :style="rowStyle(start)"
          class="mt-student-card"
          :class="{ 'is-expanded': expandedName === entry.name }"
        >
          <div class="mt-student-main" @click="toggleExpand(entry.name)">
            <button
              type="button"
              class="mt-student-av"
              title="切换头像差分"
              @click.stop="emit('pickAvatar', entry.name)"
            >
              <img loading="lazy" decoding="async"
                v-if="getAvatarUrl(entry.name)"
                :src="getAvatarUrl(entry.name)"
                :class="{ 'is-chibi': isChibiAvatar(entry.name) }"
                :alt="entry.name"
                @error="markAvatarFailed(entry.name)"
              />
              <span v-else>{{ contactInitial(entry.name) }}</span>
              <i v-if="entry.isPresent" class="mt-present-dot" title="当前在场"></i>
            </button>

            <div class="mt-student-info">
              <div class="mt-student-line1">
                <strong>{{ entry.name }}</strong>
                <span class="mt-rel-tag">{{ entry.relationType }}</span>
                <span v-if="entry.availableCount > 0" class="mt-avail-pill">
                  <MomoIcon name="invite" :size="11" />
                  {{ entry.availableCount }}
                </span>
              </div>

              <div class="mt-aff-row">
                <MomoIcon name="heart" :size="12" filled class="mt-heart-ic" />
                <svg class="mt-aff-track" viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true">
                  <rect width="120" height="8" rx="4" fill="var(--mt-line)" />
                  <rect :width="Math.max(0, Math.min(120, entry.affection * 1.2))" height="8" rx="4" fill="var(--mt-pink-deep)" />
                </svg>
                <span class="mt-aff-num">{{ entry.affection }}</span>
              </div>
            </div>

            <button
              type="button"
              class="mt-quick-chat-btn"
              title="发消息"
              @click.stop="emit('openChat', entry.name)"
            >
              <MomoIcon name="chat" :size="15" />
            </button>
          </div>

          <!-- 展开：显示该角色的邀约路线进度 -->
          <div v-if="expandedName === entry.name" class="mt-student-roadmap">
            <div class="mt-roadmap-head">
              <span>邀约进度（{{ entry.completedCount }}/{{ entry.events.length }}）</span>
              <button type="button" class="mt-roadmap-chat" @click="emit('openChat', entry.name)">进入私聊</button>
            </div>

            <div v-if="entry.events.length === 0" class="mt-roadmap-empty">
              该角色暂未登记专属邀约节点，可直接通过消息页日常畅聊。
            </div>
            <div v-else class="mt-roadmap-nodes">
              <button
                v-for="ev in entry.events"
                :key="ev.event.id"
                type="button"
                class="mt-node"
                :class="`is-${ev.status}`"
                @click="handleNodeClick(ev)"
              >
                <span class="mt-node-step">EP.{{ ev.event.seq }}</span>
                <span class="mt-node-copy">
                  <strong>{{ ev.event.title }}</strong>
                  <small v-if="ev.status === 'available'">已解锁 · 点击查看连续邀约</small>
                  <small v-else-if="ev.status === 'active'">进行中 · 点击查看</small>
                  <small v-else-if="ev.status === 'completed'">
                    已完结{{ ev.completedRecord?.branch ? `（分支 ${ev.completedRecord.branch}）` : '' }}
                  </small>
                  <small v-else-if="ev.status === 'rejected'">已直接回绝 · 后续事件线已关闭</small>
                  <small v-else-if="ev.status === 'closed'">前置已回绝 · 本事件已关闭</small>
                  <small v-else>{{ ev.unmetReasons.slice(0, 2).join(' · ') }}</small>
                </span>
                <MomoIcon
                  :name="
                    ev.status === 'completed'
                      ? 'check'
                      : ev.status === 'rejected' || ev.status === 'closed'
                        ? 'ban'
                        : ev.status === 'locked'
                          ? 'lock'
                          : 'sparkle'
                  "
                  :size="13"
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="filteredEntries.length === 0" class="mt-empty">
        <MomoIcon name="contacts" :size="26" />
        <strong>暂无已结识的学生</strong>
        <p>在正文中结识新角色，或在消息页添加联系人后，会按好感与邀约进度展示于此。</p>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import { computed, nextTick, onScopeDispose, ref, shallowReactive, watch, type Directive, type Ref } from 'vue';

export function useMomoListWindow<T>(items: Readonly<Ref<T[]>>, keyOf: (item: T) => string, estimate: number, gap: number) {
  const viewport = ref<HTMLElement | null>(null);
  const scroll = ref(0);
  const height = ref(0);
  const focusKey = ref('');
  const measured = shallowReactive(new Map<string, number>());
  let observer: ResizeObserver | undefined;

  const layout = computed(() => {
    let top = 0;
    return items.value.map(item => {
      const key = keyOf(item);
      const start = top;
      const end = start + (measured.get(key) ?? estimate);
      top = end + gap;
      return { item, key, start, end };
    });
  });
  const total = computed(() => layout.value.at(-1)?.end || 0);
  const canvas = computed(() => ({ position: 'relative' as const, flex: 'none', height: total.value + 'px' }));
  const rows = computed(() => {
    const start = Math.min(scroll.value, Math.max(0, total.value - height.value));
    const overscan = estimate * 3;
    return layout.value.filter(row =>
      row.key === focusKey.value || (row.end >= start - overscan && row.start <= start + height.value + overscan),
    );
  });

  const measure: Directive<HTMLElement> = {
    mounted(el) {
      observer ??= new ResizeObserver(entries => {
        for (const entry of entries) {
          const row = entry.target as HTMLElement;
          const size = entry.borderBoxSize?.[0]?.blockSize ?? row.offsetHeight;
          if (size) measured.set(row.dataset.momoKey!, size);
        }
      });
      observer.observe(el);
    },
    unmounted(el) { observer?.unobserve(el); },
  };
  function rowStyle(top: number) {
    return { position: 'absolute' as const, top: top + 'px', left: 0, width: '100%', boxSizing: 'border-box' as const };
  }

  watch(viewport, (el, _, cleanup) => {
    if (!el) return;
    const onScroll = () => { scroll.value = el.scrollTop; };
    let width = el.clientWidth;
    const resize = new ResizeObserver(() => {
      if (width !== el.clientWidth) {
        width = el.clientWidth;
        measured.clear();
        el.querySelectorAll<HTMLElement>('[data-momo-key]').forEach(row => {
          if (row.offsetHeight) measured.set(row.dataset.momoKey!, row.offsetHeight);
        });
      }
      height.value = el.clientHeight;
    });
    const onFocus = (e: FocusEvent) => {
      const target = (e.type === 'focusin' ? e.target : e.relatedTarget) as HTMLElement | null;
      focusKey.value = target && el.contains(target) ? target.closest<HTMLElement>('[data-momo-key]')?.dataset.momoKey || '' : '';
    };
    const buttons = (row: HTMLElement) => row.matches('button') ? [row] : Array.from(row.querySelectorAll<HTMLElement>('button:enabled, [tabindex="0"]'));
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const target = e.target as HTMLElement;
      const row = target.closest<HTMLElement>('[data-momo-key]');
      if (!row || target !== buttons(row).at(e.shiftKey ? 0 : -1)) return;
      const index = layout.value.findIndex(item => item.key === row.dataset.momoKey);
      const next = layout.value[index + (e.shiftKey ? -1 : 1)];
      if (!next || rows.value.some(item => item.key === next.key)) return;
      e.preventDefault();
      el.scrollTop = next.start;
      onScroll();
      void nextTick(() => {
        const adjacent = el.querySelector<HTMLElement>(`[data-momo-key="${CSS.escape(next.key)}"]`);
        if (adjacent) buttons(adjacent).at(e.shiftKey ? -1 : 0)?.focus();
      });
    };
    onScroll();
    height.value = el.clientHeight;
    resize.observe(el);
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('focusin', onFocus);
    el.addEventListener('focusout', onFocus);
    el.addEventListener('keydown', onTab);
    cleanup(() => {
      resize.disconnect();
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('focusin', onFocus);
      el.removeEventListener('focusout', onFocus);
      el.removeEventListener('keydown', onTab);
      focusKey.value = '';
    });
  }, { flush: 'post' });
  onScopeDispose(() => observer?.disconnect());
  return { viewport, rows, canvas, measure, rowStyle, resetHeight: (key: string) => measured.delete(key) };
}
</script>

<script setup lang="ts">
import type { MomoCatalogView } from '../store/invitationStore';
import type { MomoContact, MomoInvitationRuntimeItem } from '../types';
import { contactInitial } from '../composables/useMomoAvatars';
import MomoIcon from './MomoIcon.vue';

const props = defineProps<{
  contacts: MomoContact[];
  characterData: any;
  invitations: MomoCatalogView;
  getAvatarUrl: (name: string) => string;
  isChibiAvatar: (name: string) => boolean;
  markAvatarFailed: (name: string) => void;
}>();

const emit = defineEmits<{
  (event: 'openChat', character: string): void;
  (event: 'openInvitation', eventId: string): void;
  (event: 'pickAvatar', character: string): void;
}>();

const search = ref('');
const sortBy = ref<'affection' | 'invite' | 'present'>('affection');
const expandedName = ref('');

const presentSet = computed(() => {
  const list = props.characterData?.关系系统?.在场人物;
  return new Set(Array.isArray(list) ? list.map(String) : []);
});

const studentEntries = computed(() => {
  const relSystem = props.characterData?.关系系统 || {};
  const privates = props.contacts.filter(c => c.type !== 'group');

  return privates.map(contact => {
    const rel = relSystem[contact.name] || {};
    const group = props.invitations.byCharacter.get(contact.name);
    const relationType = String(rel.关系类型 || '相识');
    return {
      name: contact.name,
      affection: Number(rel.好感度 || 0),
      relationType,
      searchName: contact.name.toLowerCase(),
      searchRelation: relationType.toLowerCase(),
      isPresent: presentSet.value.has(contact.name),
      events: group?.episodes || [],
      availableCount: group?.actionable.length || 0,
      completedCount: group?.completedCount || 0,
    };
  });
});

const sortedEntries = computed(() => {
  const list = [...studentEntries.value];

  list.sort((a, b) => {
    if (sortBy.value === 'invite') {
      if (b.availableCount !== a.availableCount) return b.availableCount - a.availableCount;
      return b.affection - a.affection;
    }
    if (sortBy.value === 'present') {
      if (Number(b.isPresent) !== Number(a.isPresent)) return Number(b.isPresent) - Number(a.isPresent);
      return b.affection - a.affection;
    }
    if (b.affection !== a.affection) return b.affection - a.affection;
    return b.availableCount - a.availableCount;
  });

  return list;
});

const filteredEntries = computed(() => {
  const q = search.value.trim().toLowerCase();
  return q ? sortedEntries.value.filter(e => e.searchName.includes(q) || e.searchRelation.includes(q)) : sortedEntries.value;
});
const { viewport: directoryViewport, rows: directoryRows, canvas: directoryCanvas, measure: vMeasureRow, rowStyle, resetHeight } =
  useMomoListWindow(filteredEntries, entry => entry.name, 78, 9);

function toggleExpand(name: string) {
  resetHeight(expandedName.value);
  expandedName.value = expandedName.value === name ? '' : name;
}

function handleNodeClick(ev: MomoInvitationRuntimeItem) {
  if (ev.status === 'locked' || ev.status === 'closed') return;
  emit('openInvitation', ev.event.id);
}
</script>

<style scoped>
.mt-dir {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}
.mt-dir-bar {
  flex: none;
  padding: 8px 10px;
  border-bottom: 1px solid var(--mt-line);
  background: var(--mt-surface-alt);
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.mt-search-box {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-muted);
}
.mt-search-box input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: none;
  background: transparent;
  color: var(--mt-ink);
  font-size: 12px;
}
.mt-sort-row {
  display: flex;
  gap: 6px;
}
.mt-sort-chip {
  height: 24px;
  padding: 0 9px;
  border-radius: 999px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-muted);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}
.mt-sort-chip.active {
  border-color: var(--mt-pink-deep);
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
}
.mt-dir-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 10px 12px 20px;
  display: flex;
  flex-direction: column;
  gap: 9px;
}
.mt-student-card {
  flex: none;
  border: 1px solid var(--mt-line);
  border-radius: 15px;
  background: var(--mt-surface);
  overflow: hidden;
}
.mt-student-card.is-expanded {
  border-color: var(--mt-pink-line);
}
.mt-student-main {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 13px;
  cursor: pointer;
}
.mt-student-av {
  position: relative;
  width: 54px;
  height: 54px;
  padding: 0;
  border-radius: 14px;
  overflow: hidden;
  border: 1.5px solid var(--mt-pink-line);
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  font-weight: 800;
  font-size: 16px;
  display: grid;
  place-items: center;
  flex: none;
  cursor: pointer;
}
.mt-student-av img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}
.mt-student-av img.is-chibi {
  object-fit: cover;
  object-position: 50% 8%;
  transform: scale(1.52);
  transform-origin: 50% 7%;
}
.mt-present-dot {
  position: absolute;
  bottom: 3px;
  right: 3px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #23c17a;
  border: 2px solid var(--mt-surface);
}
.mt-student-info {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.mt-student-line1 {
  display: flex;
  align-items: center;
  gap: 7px;
}
.mt-student-line1 strong {
  font-size: 14.5px;
  color: var(--mt-ink);
}
.mt-rel-tag {
  font-size: 12px;
  color: var(--mt-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-avail-pill {
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 8px;
  border-radius: 999px;
  background: var(--mt-pink-deep);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
}
.mt-aff-row {
  display: flex;
  align-items: center;
  gap: 7px;
}
.mt-heart-ic {
  color: var(--mt-pink-deep);
}
.mt-aff-track {
  flex: 1;
  height: 8px;
}
.mt-aff-num {
  font-size: 12.5px;
  font-weight: 800;
  color: var(--mt-pink-ink);
  min-width: 28px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.mt-quick-chat-btn {
  width: 38px;
  height: 38px;
  border-radius: 11px;
  border: 1px solid var(--mt-pink-line);
  background: var(--mt-pink-soft);
  color: var(--mt-pink-ink);
  display: grid;
  place-items: center;
  flex: none;
  cursor: pointer;
}
.mt-student-roadmap {
  padding: 8px 10px 10px;
  border-top: 1px dashed var(--mt-line);
  background: var(--mt-surface-alt);
}
.mt-roadmap-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  font-weight: 700;
  color: var(--mt-muted);
  margin-bottom: 7px;
}
.mt-roadmap-chat {
  border: 0;
  background: transparent;
  color: var(--mt-pink-ink);
  font-size: 11.5px;
  font-weight: 800;
  cursor: pointer;
}
.mt-roadmap-empty {
  font-size: 11.5px;
  color: var(--mt-muted);
}
.mt-roadmap-nodes {
  display: grid;
  gap: 5px;
}
.mt-node {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 9px;
  border: 1px solid var(--mt-line);
  background: var(--mt-surface);
  color: var(--mt-ink);
  text-align: left;
  cursor: pointer;
}
.mt-node.is-available {
  border-color: var(--mt-pink-deep);
  background: var(--mt-pink-tint);
}
.mt-node.is-locked,
.mt-node.is-closed {
  opacity: 0.68;
  cursor: default;
}
.mt-node.is-rejected {
  border-color: var(--mt-opt-decline-stroke-active);
  background: var(--mt-opt-decline-bg);
}
.mt-node-step {
  font-size: 10px;
  font-weight: 800;
  padding: 2px 5px;
  border-radius: 6px;
  background: var(--mt-surface-alt);
  color: var(--mt-pink-ink);
  flex: none;
}
.mt-node-copy {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
}
.mt-node-copy strong {
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mt-node-copy small {
  font-size: 10.5px;
  color: var(--mt-muted);
}
.mt-empty {
  margin: auto;
  padding: 36px 20px;
  text-align: center;
  color: var(--mt-muted);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}
.mt-empty strong {
  font-size: 13.5px;
  color: var(--mt-ink);
}
.mt-empty p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  max-width: 240px;
}
</style>
