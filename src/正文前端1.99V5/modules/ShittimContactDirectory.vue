<template>
  <section class="shittim-dir" :aria-labelledby="titleId">
    <div class="shittim-dir-chassis" aria-hidden="true"><i v-for="corner in 4" :key="corner"></i></div>
    <header class="shittim-dir-header">
      <h1 :id="titleId" class="shittim-dir-brand"><AmamiMark v-phone-mark-name="phonePresentation" aria-hidden="true" />什亭之匣</h1>
      <nav class="shittim-dir-tabs" aria-label="什亭之匣标签页">
        <button
          v-for="(label, i) in tabs"
          :key="i"
          type="button"
          :aria-pressed="activeTab === i"
          @click="selectTab(i)"
        >
          <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path
              :d="
                i === 0
                  ? 'm12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z'
                  : phonePresentation
                    ? i === 1 ? 'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21v-2a8 8 0 0 1 16 0v2' : 'M5 21V3m0 1h14l-3 4 3 4H5'
                    : 'M7.8 10V7.5a4.2 4.2 0 0 1 8.4 0V10M5.5 10h13v10h-13zM12 14v2.5'
              "
            /></svg
          >{{ label }}
        </button>
      </nav>
      <button class="shittim-dir-back" type="button" @click="emit('close')">
        <i class="shittim-dir-sheen" aria-hidden="true"></i>
        <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>返回
      </button>
    </header>
    <div v-if="phonePresentation || activeTab === 0" ref="panes" class="shittim-dir-panes">
      <div class="shittim-dir-list" role="region" aria-label="人物名单">
        <section v-for="section in visibleSections" :key="section.title">
          <header class="shittim-dir-section-head">
            <h2>{{ section.title }}</h2>
            <span class="shittim-dir-count">{{ formatNumber(section.count) }}</span>
          </header>
          <nav v-if="section.known && contactFactions.length && (!phonePresentation || activeTab === 2)" class="shittim-dir-factions" aria-label="联系人阵营">
            <button
              v-for="group in contactFactions"
              :key="group.name"
              type="button"
              :aria-pressed="group.name === selectedFactionName"
              @click="selectFaction(group)"
            >
              {{ group.name }}<b>{{ formatNumber(group.contacts.length) }}</b>
            </button>
          </nav>
          <div v-if="section.rows.length" class="shittim-dir-rows">
            <button
              v-for="row in section.rows"
              :key="row.contact.name"
              type="button"
              class="shittim-dir-contact"
              :aria-pressed="focusedName === row.contact.name"
              @pointerover="onPointerOver($event, row.contact)"
              @focus="onFocus($event, row.contact)"
              @click="selectRow(row.contact)"
            >
              <span class="shittim-dir-faceplate" aria-hidden="true"></span>
              <span class="shittim-dir-avatar" aria-hidden="true">
                <img
                  v-if="row.contact.avatarUrl"
                  :key="row.contact.avatarUrl"
                  :src="row.contact.avatarUrl"
                  alt=""
                  decoding="async"
                  loading="lazy"
                  draggable="false"
                  @error="hideImage"
                />
                <span>{{ initial(row.contact.name) }}</span>
              </span>
              <span class="shittim-dir-copy"
                ><strong>{{ row.contact.name }}</strong>
                <span class="shittim-dir-meta"
                  ><span>{{ row.affiliation }}</span
                  ><span>{{ row.contact.relationType }}</span></span
                >
              </span>
              <span v-if="Number.isFinite(row.level)" class="shittim-dir-row-level"
                >Lv <b>{{ formatNumber(row.level) }}</b></span
              >
              <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
            </button>
          </div>
          <p v-else-if="section.known" class="shittim-dir-known-empty">暂无可显示的已知联系人。</p>
          <div v-else class="shittim-dir-standby">
            <p>当前楼层没有同步在场人物。</p>
            <svg class="shittim-dir-seal" viewBox="0 0 216 128" fill="none" aria-hidden="true">
              <g stroke="#678ac6" opacity=".38" transform="rotate(-13 108 64)">
                <ellipse cx="108" cy="64" rx="91" ry="43" stroke-dasharray="140 22 48 18" />
                <ellipse cx="108" cy="64" rx="84" ry="38" stroke-dasharray="1 7" stroke-width="3" />
              </g>
              <AmamiMark v-phone-mark-name="phonePresentation" class="shittim-dir-seal-shadow" x="50" y="31" width="116" height="70" />
              <AmamiMark v-phone-mark-name="phonePresentation" class="shittim-dir-seal-ink" x="49" y="29" width="116" height="70" />
            </svg>
          </div>
        </section>
      </div>
      <aside class="shittim-dir-profile" aria-label="聚焦人物">
        <div class="shittim-dir-stage" aria-hidden="true">
          <div class="shittim-dir-facets">
            <svg class="shittim-dir-crystals" viewBox="0 0 120 270" fill="none">
              <g fill="#32e9ff">
                <path d="m69 24 8-17 10 23-9 7Z" />
                <path d="m77 7 1 30 9-7Z" fill="#fff" opacity=".48" />
              </g>
              <g fill="#ff538e">
                <path d="m81 110 7-14 8 18-8 5Z" />
                <path d="m88 96 0 23 8-5Z" fill="#fff" opacity=".4" />
              </g>
              <g fill="#668afe">
                <path d="m22 207 16-15-5 26-14 7Z" />
                <path d="m38 192-19 33 14-7Z" fill="#bcd9ff" />
              </g>
            </svg>
          </div>
          <svg class="shittim-dir-ring" viewBox="0 0 400 400" fill="none" stroke="currentColor">
            <circle cx="200" cy="200" r="158" />
            <circle cx="200" cy="200" r="145" stroke-width="5" stroke-dasharray="1 8.11" />
            <path d="M200 34v25m0 282v25M34 200h25m282 0h25M84 84l14 14m204 204 14 14M84 316l14-14M302 98l14-14" />
            <circle cx="200" cy="200" r="171" stroke-dasharray="139 10 20 99" />
            <circle cx="200" cy="200" r="123" stroke-dasharray="44 342" stroke-width="3" />
            <path d="M25 151v-18l24-34h31m271 201h-28l-16 16M70 235h12m-6-6v12m244-79h12m-6-6v12" />
          </svg>
          <span class="shittim-dir-floor"></span>
          <div v-if="focused" :key="focused.contact.name" class="shittim-dir-portrait">
            <img
              v-if="focused.portraitUrl"
              :key="focused.portraitUrl"
              :src="focused.portraitUrl"
              alt=""
              decoding="async"
              draggable="false"
              @error="hideImage"
            />
            <span>{{ initial(focused.contact.name) }}</span>
          </div>
        </div>
        <template v-if="focused">
          <div class="shittim-dir-level">
            <span>Lv</span><b>{{ formatNumber(focused.level) }}</b>
          </div>
          <div class="shittim-dir-identity">
            <div :key="focused.contact.name" class="shittim-dir-bio">
              <p class="shittim-dir-affiliation">
                <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 5 8-2 8 2v7c0 4-5 8-8 10-3-2-8-6-8-10zM8 8l4 3 4-3m-4 3v5" />
                </svg>
                {{ focused.affiliation }}
              </p>
              <h2>{{ focused.contact.name }}</h2>
              <p v-if="focused.note" class="shittim-dir-note">{{ focused.note }}</p>
              <div class="shittim-dir-relations">
                <span>{{ focused.contact.relationType }}</span>
                <span
                  ><svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 20 4.4 12.5C-1 6.4 6.9.8 12 7c5.1-6.2 13-.6 7.6 5.5Z" />
                  </svg>
                  好感 <b>{{ formatNumber(focused.contact.affection) }}</b></span
                >
              </div>
            </div>
            <div class="shittim-dir-profile-end">
              <dl>
                <div v-for="meter in meters" :key="meter.key">
                  <dt>{{ meter.label }}</dt>
                  <dd>{{ formatNumber(focused[meter.key]) }}</dd>
                  <dd
                    class="shittim-dir-meter"
                    :class="{ 'shittim-dir-pleasure': meter.key === 'pleasure' }"
                    aria-hidden="true"
                  >
                    <i :style="{ transform: 'scaleX(' + meterRatio(focused[meter.key]) + ')' }"></i>
                  </dd>
                </div>
              </dl>
              <button class="shittim-dir-details" type="button" @click="emit('select', focused.contact)">
                <i class="shittim-dir-sheen" aria-hidden="true"></i>查看情报
                <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 4 7.5 8L4 20m8-16 7.5 8-7.5 8" />
                </svg>
              </button>
            </div>
          </div>
        </template>
        <div v-else class="shittim-dir-idle">
          <AmamiMark v-phone-mark-name="phonePresentation" aria-hidden="true" />
          <p>暂未收录联系人档案。</p>
        </div>
      </aside>
    </div>
    <p v-else class="shittim-dir-pending">该标签页暂未开放。</p>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import {
  resolveRelationshipBattleStats,
  resolveRelationshipProfile,
  type ContactFaction,
  type RelationshipContact,
} from '../mobile/relationship-runtime';
import AmamiMark from '../vector/AmamiMark.vue';
import { usePhonePresentation, vPhoneMarkName } from '../fullscreen/fullscreen-controller';

const props = defineProps<{ presentContacts: RelationshipContact[]; contactFactions: ContactFaction[] }>();
const emit = defineEmits<{ close: []; select: [contact: RelationshipContact] }>();
const titleId = `shittim-dir-${useId()}`;
const phonePresentation = usePhonePresentation();
const tabs = computed(() => phonePresentation.value ? ['在场', '联系人', '阵营'] : ['手动性斗', '敬请期待', '敬请期待']);
const meters = [
  { key: 'endurance', label: '耐力上限' },
  { key: 'pleasure', label: '快感上限' },
] as const;
const activeTab = ref(0);
const activeFaction = ref<string | null>(null);
const focusedName = ref<string | null>(null);
const panes = ref<HTMLElement | null>(null);
function resolveRow(contact: RelationshipContact) {
  const profile = resolveRelationshipProfile(contact.name);
  const stats = resolveRelationshipBattleStats(contact.name, profile);
  return {
    contact,
    level: stats?.level ?? contact.level,
    affiliation:
      profile?.affiliation || (contact.faction !== '未分组' ? contact.faction : '') || stats?.faction || '所属未登记',
    note: stats?.note?.trim() || (contact.skillFamily ? '擅长技能系：' + contact.skillFamily : ''),
    endurance: stats?.endurance,
    pleasure: stats?.pleasure,
    portraitUrl: profile?.portraitUrl ?? null,
  };
}
const directory = computed(() => {
  type Row = ReturnType<typeof resolveRow>;
  const byName = new Map<string, Row>();
  const byContact = new Map<RelationshipContact, Row>();
  function index(contact: RelationshipContact) {
    let row = byContact.get(contact);
    if (!row) {
      row = resolveRow(contact);
      byContact.set(contact, row);
      if (!byName.has(contact.name)) byName.set(contact.name, row);
    }
    return row;
  }
  const present = props.presentContacts.map(index);
  const archive: Row[] = [];
  const factions = new Map<string, Row[]>();
  for (const group of props.contactFactions) {
    const rows = group.contacts.map(index);
    if (!factions.has(group.name)) factions.set(group.name, rows);
    archive.push(...rows);
  }
  return { present, archive, byName, factions };
});
const selectedFactionName = computed(() => {
  const name = activeFaction.value;
  return name !== null && directory.value.factions.has(name) ? name : props.contactFactions[0]?.name;
});
const factionRows = computed(() => directory.value.factions.get(selectedFactionName.value ?? '') ?? []);
const defaultContact = computed(() => (directory.value.present[0] ?? factionRows.value[0] ?? directory.value.archive[0])?.contact);
watch(directory, ({ byName }) => {
  if (!byName.has(focusedName.value ?? '')) focusedName.value = defaultContact.value?.name ?? null;
}, { immediate: true });
const visibleSections = computed(() => {
  const { present, archive } = directory.value;
  const here = { title: '当前在场', known: false, count: present.length, rows: present };
  const known = { title: '已知联系人', known: true, count: archive.length, rows: factionRows.value };
  if (!phonePresentation.value) return [here, known];
  if (activeTab.value === 0) return [here];
  return [activeTab.value === 2 ? known : { ...known, rows: archive }];
});
function selectTab(index: number) {
  activeTab.value = index;
  if (!phonePresentation.value) return;
  const rows = visibleSections.value[0].rows;
  if (!rows.some(row => row.contact.name === focusedName.value)) focusedName.value = rows[0]?.contact.name ?? null;
  panes.value?.querySelector('.shittim-dir-list')?.scrollTo(0, 0);
}
const focused = computed(() => directory.value.byName.get(focusedName.value ?? ''));

function selectFaction(group: ContactFaction) {
  activeFaction.value = group.name;
  focusedName.value = group.contacts[0]?.name ?? defaultContact.value?.name ?? null;
}
function onPointerOver(event: PointerEvent, contact: RelationshipContact) {
  if (event.pointerType === 'mouse') focusedName.value = contact.name;
}
function onFocus(event: FocusEvent, contact: RelationshipContact) {
  if ((event.currentTarget as HTMLElement).matches(':focus-visible')) focusedName.value = contact.name;
}
function selectRow(contact: RelationshipContact) {
  if (focusedName.value === contact.name) {
    emit('select', contact);
    return;
  }
  focusedName.value = contact.name;
  if (panes.value && getComputedStyle(panes.value).flexDirection === 'column') {
    panes.value.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
}
function hideImage(event: Event) {
  (event.currentTarget as HTMLImageElement).hidden = true;
}
function initial(name: string) {
  return Array.from(name)[0];
}
function formatNumber(value: number | undefined) {
  return value !== undefined && Number.isFinite(value) ? value.toLocaleString('zh-CN') : '—';
}
function meterRatio(value: number | undefined) {
  return Math.min(1, Math.max(0, (value ?? 0) / 650));
}
</script>

<style scoped src="./shittim-contact-directory.css"></style>
