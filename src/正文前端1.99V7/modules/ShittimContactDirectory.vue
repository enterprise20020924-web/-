<template>
  <section v-if="phonePresentation" class="hh-page pocket-roster" :aria-labelledby="titleId">
    <PocketRosterVault/>
    <FieldBar icon="contacts" :title-id="titleId" title="什亭之匣" @back="emit('close')">
      <span class="roster-count" role="status">{{ visibleSections[0].title }}<b>{{ rows.length }}</b></span>
    </FieldBar>
    <div class="roster-body">
      <div class="roster-search" role="search">
        <div class="roster-box">
          <svg viewBox="0 0 24 24" class="roster-stroke" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg>
          <input ref="phoneQuery" v-model="query" type="search" placeholder="姓名、关系或阵营" aria-label="查找人物" autocomplete="off"
            enterkeyhint="search" @keydown.esc.stop.prevent="clearOrClose" @keydown.enter.stop.prevent="openFirst"/>
          <button v-if="query" type="button" class="roster-clear" aria-label="清空搜索" @click="query = ''; phoneQuery?.focus()">
            <svg viewBox="0 0 24 24" class="roster-stroke" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
          </button>
        </div>
        <button v-if="canShowPasses" class="roster-layout" type="button" @click="compact = !compact; list?.scrollTo(0, 0)">
          <svg class="roster-stroke" viewBox="0 0 24 24" aria-hidden="true">
            <path v-if="compact" d="M2 4h20v16H2Zm12 5h5m-5 5h4m-13 2q3-5 6 0M6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0"/>
            <path v-else d="M3 5h1m-1 7h1m-1 7h1M9 5h12M9 12h12M9 19h12"/>
          </svg>
          {{ compact ? '卡片' : '列表' }}
        </button>
        <div v-if="activeTab === 2 && !searchText && contactFactions.length" class="roster-filter">
          <div ref="factionRail" class="faction-rail" role="group" aria-label="联系人阵营">
            <button v-for="group in contactFactions" :key="group.name" type="button"
              :aria-pressed="group.name === selectedFactionName" @click="chooseFaction(group.name)">
              {{ group.name }} <b>{{ group.contacts.length }}</b>
            </button>
          </div>
          <label v-if="contactFactions.length > 1" class="faction-index">
            <svg class="roster-stroke" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18M3 11h18M7 16l5 5 5-5"/></svg>
            <select :value="selectedFactionName" aria-label="选择阵营" @change="chooseFaction(($event.target as HTMLSelectElement).value)">
              <option v-for="group in contactFactions" :key="group.name" :value="group.name">{{ group.name }} ({{ group.contacts.length }})</option>
            </select>
          </label>
        </div>
      </div>
      <div ref="list" class="roster-list" data-panel-scroll @pointerdown="beginMousePan" role="region" aria-label="人物名单">
        <div v-if="rows.length" class="roster-grid" :class="{ passes: showPasses }" :data-size="rows.length">
          <button v-for="row in rows" :key="row.contact.name" type="button" class="roster-id"
            :class="{ marked: row.contact.name === lastViewed }" :style="pocketBadge(row.affiliation)"
            @click="openPhoneContact(row.contact)">
            <span class="roster-plate" aria-hidden="true">
              <svg v-if="showPasses" class="pass-orbit" viewBox="0 0 220 220" fill="none">
                <circle cx="110" cy="110" r="103" stroke="currentColor" stroke-width="1.3"/>
                <circle cx="110" cy="110" r="99" stroke="currentColor" stroke-width="4" stroke-dasharray="1 5.9"/>
                <path d="M15 108A95 95 0 0 1 90 17M132 18a95 95 0 0 1 73 79M144 199a95 95 0 0 1-124-57"
                  stroke="currentColor" stroke-width="3"/>
                <path d="M111 3 202 56V164L111 217 18 164V56ZM5 110H215M110 5V215" stroke="currentColor" stroke-opacity=".65"/>
                <path d="m28 39 3 10 10 3-10 3-3 10-3-10-10-3 10-3Zm147 103 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="currentColor"/>
              </svg>
              <PocketRosterPortrait v-if="showPasses && row.portraitUrl && !failed.has(row.portraitUrl)"
                :src="row.portraitUrl" :name="row.contact.name" @unavailable="failed.add($event)"/>
              <span v-else class="roster-face hh-chibi">
                <img v-if="row.contact.avatarUrl && !failed.has(row.contact.avatarUrl)" :key="row.contact.avatarUrl"
                  :src="row.contact.avatarUrl" decoding="async" loading="lazy" draggable="false" alt=""
                  @load="reveal" @error="failed.add(row.contact.avatarUrl!)"/>
                <CrowdPortrait v-else/>
              </span>
              <i v-if="!showPasses && directory.present.includes(row)" class="roster-here"></i>
            </span>
            <span class="roster-copy">
              <strong :class="{ long: row.contact.name.length > 7 }">
                {{ row.contact.name }}<DuelLock v-if="row.contact.duelLock" :label="row.contact.duelLock" />
              </strong>
              <span v-if="Number.isFinite(row.level)" class="roster-level"><b>{{ formatNumber(row.level) }}</b> 级</span>
              <span class="roster-meta">
                <small>{{ row.affiliation }}</small>
                <span>{{ row.contact.relationType }}</span>
              </span>
              <span v-if="showPasses" class="roster-affection">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 22 3.7 14C-3 7.3 5-1.4 12 5.6 19-1.4 27 7.3 20.3 14Z"/>
                </svg>
                好感 <b>{{ formatNumber(row.contact.affection) }}</b>
              </span>
              <span class="roster-next">
                <span v-if="showPasses">情报</span>
                <svg class="roster-stroke" viewBox="0 0 16 24" aria-hidden="true"><path d="m4 5 7 7-7 7"/></svg>
              </span>
            </span>
          </button>
        </div>
        <div v-else class="roster-empty">
          <PocketFileGlyph :kind="searchText ? 'contacts' : tabGlyphs[activeTab]"/>
          <p>{{ searchText ? '没有找到匹配的人物' : visibleSections[0].empty }}</p>
          <button v-if="searchText || activeTab !== 1" type="button" class="hh-main" @click="selectTab(1)">查看联系人</button>
        </div>
      </div>
      <nav class="roster-dock" aria-label="人物范围">
        <button v-for="(label, i) in tabs" :key="i" type="button"
          :aria-pressed="!searchText && activeTab === i" @click="selectTab(i)">
          <PocketFileGlyph :kind="tabGlyphs[i]"/>
          <span>{{ label }}</span>
        </button>
      </nav>
    </div>
  </section>
  <section v-else class="shittim-dir" :aria-labelledby="titleId" @keydown="onKey">
    <header class="shittim-dir-header">
      <h1 :id="titleId" class="shittim-dir-brand" aria-label="什亭之匣">
        <svg viewBox="0 0 321 87" fill="currentColor" aria-hidden="true">
          <path d="M0 72 249 44 318 55 189 79 208 71 67 87Z" fill="#0056ea" />
          <path d="M7 75 137 74 68 82 84 77ZM206 81 320 62 313 70Z" fill="#4fffff" />
          <g transform="translate(17 11) skewX(-10)">
            <path d="M0 27 15 1H28L15 24V61H4V32H0ZM19 18H38V1H50V18H68V29H50V62H38V29H19Z" />
            <path fill-rule="evenodd" d="M74 6H100L97 0H112L115 6H141V14H74ZM83 16H132V32H83ZM94 22V26H121V22ZM74 34H141V48H131V41H84V48H74ZM86 43H129V50H115V62H95L93 55H103V50H86Z"/>
            <path d="M171 0 189 7 184 14 165 7ZM150 16H207L203 27 169 46Q181 51 209 49L205 61Q170 62 157 51L147 61 142 52 157 38 161 40 184 26H147Z" />
            <path fill-rule="evenodd" d="M217 2H283L280 12H229V52H283L280 62H217ZM234 15H277V44H261V50H250V44H234ZM242 22V26H250V22ZM261 22V26H269V22ZM242 33V37H250V33ZM261 33V37H269V33Z" />
          </g>
          <path d="M287 16 319 2 307 23 299 18 293 27 295 18Z" fill="#61ffff"/>
          <path d="M287 16 319 2 295 18Z" fill="white"/>
          <path d="M21 6 23 12 30 14 23 16 21 23 19 16 12 14 19 12Z" fill="white"/>
        </svg>
      </h1>
      <nav class="shittim-dir-tabs" aria-label="人物范围">
        <button v-for="(label, i) in tabs" :key="i" type="button" :aria-pressed="activeTab === i" @click="selectTab(i)">
          <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path :d="tabIcons[i]" />
          </svg>
          {{ label }}
        </button>
      </nav>
      <label class="directory-find">
        <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.6" /><path d="M15 15 22 22"/></svg>
        <input v-model="query" type="search" placeholder="姓名或阵营" aria-label="查找姓名、关系或阵营" autocomplete="off"
          @keydown.esc.stop.prevent="clearOrClose" @keydown.enter.stop.prevent="openFirst" />
      </label>
      <button class="shittim-dir-back" type="button" @click="emit('close')">
        <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7" /></svg>返回
      </button>
    </header>

    <div class="shittim-dir-panes">
      <div ref="list" class="shittim-dir-list" role="region" aria-label="人物名单">
        <section v-for="section in visibleSections" :key="section.title">
          <header class="shittim-dir-section-head">
            <h2>{{ section.title }}</h2>
            <span class="shittim-dir-count">{{ formatNumber(section.rows.length) }}</span>
          </header>
          <nav v-if="section.grouped && contactFactions.length" class="shittim-dir-factions" aria-label="联系人阵营">
            <button v-for="group in contactFactions" :key="group.name" type="button"
              :aria-pressed="group.name === selectedFactionName" @click="activeFaction = group.name">
              {{ group.name }} <b>{{ formatNumber(group.contacts.length) }}</b>
            </button>
          </nav>
          <div v-if="section.rows.length" class="shittim-dir-rows">
            <button v-for="row in section.rows" :key="row.contact.name" type="button"
              class="shittim-dir-contact" :aria-pressed="focusedName === row.contact.name"
              @pointerenter="hover($event, row.contact)" @focus="onFocus($event, row.contact)" @click="selectRow(row.contact)">
              <svg class="shittim-dir-faceplate" viewBox="0 0 456 92" preserveAspectRatio="none" aria-hidden="true">
                <path d="M10 15 448 2 437 84 4 92Z" class="row-shadow"/>
                <path d="M20 0H455L431 78 0 86 2 23Z" class="row-surface" />
                <path d="M12 10 21 0H116L73 85H0Z" fill="#51dfff" opacity=".14" />
                <path d="M0 85 2 24 21 0 8 24 6 77 233 82Z" class="row-rim" />
                <path d="M425 3 451 0 434 57 411 78H389Z" fill="#39faff" opacity=".23"/>
                <path d="M431 78 452 0H456L440 72 425 86Z" class="row-tip"/>
              </svg>
              <span class="shittim-dir-avatar" aria-hidden="true">
                <img
                  v-if="row.contact.avatarUrl && !failed.has(row.contact.avatarUrl)" :key="row.contact.avatarUrl" :src="row.contact.avatarUrl" alt=""
                  decoding="async" loading="lazy" draggable="false" @load="reveal" @error="failed.add(row.contact.avatarUrl!)" />
                <CrowdPortrait v-else />
              </span>
              <span class="shittim-dir-copy">
                <strong>
                  {{ row.contact.name }}<DuelLock v-if="row.contact.duelLock" :label="row.contact.duelLock" />
                </strong>
                <span class="shittim-dir-meta">{{ row.affiliation }} · {{ row.contact.relationType }}</span>
              </span>
              <span v-if="Number.isFinite(row.level)" class="shittim-dir-row-level">Lv <b>{{ formatNumber(row.level) }}</b></span>
              <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 5 7 7-7 7m8-14 7 7-7 7"/></svg>
            </button>
          </div>
          <p v-else class="shittim-dir-standby">{{ searchText ? '没有找到匹配的人物' : section.empty }}</p>
        </section>
      </div>

      <aside class="shittim-dir-profile" aria-label="聚焦人物">
        <div class="shittim-dir-stage" aria-hidden="true">
          <div class="shittim-dir-portrait" :class="{ 'is-loading': portrait && portrait.label !== focusedName }">
            <img v-for="layer in layers" :key="layer.key" :src="layer.src" :class="{ 'is-visible': layer.src === portrait?.src }"
              alt="" decoding="async" draggable="false" @load="layer.load" @error="layer.error" />
            <CrowdPortrait v-if="focused && (!focused.portraitUrl || unavailable)" />
          </div>
        </div>
        <template v-if="focused">
          <div class="shittim-dir-level">
            <span>Lv</span><b>{{ formatNumber(focused.level) }}</b>
          </div>
          <nav v-if="rows.length > 1" class="photo-turn" aria-label="浏览人物">
            <button type="button" aria-label="上一位" @click="step(-1)">
              <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3 6 12 16 21" /></svg>
            </button>
            <span>{{ String(rowIndex + 1).padStart(2, '0') }} <small>/ {{ rows.length }}</small></span>
            <button type="button" aria-label="下一位" @click="step(1)">
              <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3 18 12 8 21" /></svg>
            </button>
          </nav>
          <div class="shittim-dir-identity">
            <svg class="photo-paper" viewBox="0 0 680 230" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 47 680 21 658 203 62 228Z" fill="#07165a" />
              <path d="M0 22 609 2 618 11 680 0 661 212 44 222Z" fill="var(--card)" />
              <path d="M0 22 355 10 11 45 35 153Z" fill="#37f3ff" />
              <path d="M0 22 302 11 0 29ZM202 221 627 212 639 217 88 228Z" fill="#ff305d"/>
              <path d="M414 3 472 8 603 1 389 213 310 216ZM478 220 661 8 678 23 535 219Z" fill="#2ac5ff" opacity=".11" />
              <path d="M600 216 680 9 663 209 522 217Z" fill="#135cff" opacity=".18"/>
              <path d="M59 204 29 94 34 164Z" fill="#163bf3" />
              <path d="M600 46 655 18 633 53 624 40Z" fill="#1460ff"/>
              <path d="M613 41 655 18 624 40 616 57Z" fill="#2cdcf5"/>
              <path d="M609 43Q588 96 508 75" fill="none" stroke="#2376fe" stroke-width="1.4" stroke-dasharray="4 5" />
            </svg>
            <div :key="focused.contact.name" class="shittim-dir-bio">
              <p class="shittim-dir-affiliation">{{ focused.affiliation }}</p>
              <h2 :class="{ 'is-long': focused.contact.name.length > 7 }">{{ focused.contact.name }}</h2>
              <div class="shittim-dir-relations">
                <span>{{ focused.contact.relationType }}</span>
                <b>
                  <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d="M12 21 4 13C-2 6 7 0 12 7 17 0 26 6 20 13Z"/>
                  </svg>
                  好感 {{ formatNumber(focused.contact.affection) }}
                </b>
              </div>
              <p v-if="focused.note" class="shittim-dir-note" :title="focused.note">{{ focused.note }}</p>
            </div>
            <div class="shittim-dir-profile-end">
              <dl>
                <div v-for="meter in meters" :key="meter.key">
                  <dt>{{ meter.label }}</dt><dd>{{ formatNumber(focused[meter.key]) }}</dd>
                  <dd class="shittim-dir-meter" :class="{ 'is-pink': meter.key === 'pleasure' }" aria-hidden="true">
                    <i :key="focused.contact.name" :style="{ '--progress': meterRatio(focused[meter.key]) }"></i>
                  </dd>
                </div>
              </dl>
              <button class="shittim-dir-details" type="button" @click="emit('select', focused.contact)">
                查看情报
                <svg class="shittim-dir-icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m4 4 7.5 8L4 20m8-16 7.5 8-7.5 8" />
                </svg>
              </button>
            </div>
          </div>
        </template>
        <div v-else class="shittim-dir-idle">
          <AmamiMark v-phone-mark-name="phonePresentation" aria-hidden="true" />
          <p v-if="searchText">试试另一个名字</p>
          <p v-else>暂无人物档案</p>
        </div>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import { CrowdPortrait } from '../vector/crowd-portrait';
import DuelLock from '../vector/DuelLock.vue';
import FieldBar from '../mobile/FieldBar.vue';
import { beginMousePan } from '../mobile/reader-pan';
import { createPortraitSwitch } from '../engine/portrait-switch';
import {
  resolveRelationshipBattleStats,
  resolveRelationshipProfile,
  type ContactFaction,
  type RelationshipContact,
} from '../mobile/relationship-runtime';
import AmamiMark from '../vector/AmamiMark.vue';
import { usePhonePresentation, vPhoneMarkName } from '../fullscreen/fullscreen-controller';
import PocketRosterVault from './PocketRosterVault.vue';
import PocketRosterPortrait from './PocketRosterPortrait.vue';
import PocketFileGlyph from './PocketFileGlyph.vue';
import { pocketBadge } from './pocket-badge';
import './pocket-index-font.css';

const props = defineProps<{ presentContacts: RelationshipContact[]; contactFactions: ContactFaction[] }>();
const emit = defineEmits<{ close: []; select: [contact: RelationshipContact] }>();
const titleId = `shittim-dir-${useId()}`;
const phonePresentation = usePhonePresentation();
const tabs = computed(() => [phonePresentation.value ? '在场' : '总览', '联系人', '阵营']);
const tabGlyphs = ['here', 'contacts', 'factions'] as const;
const tabIcons = [
  'M2 12C2 7 7 2 12 2s10 5 10 10-5 10-10 10S2 17 2 12Zm6 0 4-4 4 4-4 4Z',
  'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21v-2a8 8 0 0 1 16 0v2',
  'M5 21V3m0 1h14l-3 4 3 4H5',
];
const meters = [
  { key: 'endurance', label: '耐力上限' },
  { key: 'pleasure', label: '快感上限' },
] as const;
const activeTab = ref(0);
const activeFaction = ref<string | null>(null);
const focusedName = ref<string | null>(null);
const query = ref('');
const list = ref<HTMLElement>();
const phoneQuery = ref<HTMLInputElement>();
const factionRail = ref<HTMLElement>();
const compact = ref(false);
const lastViewed = ref('');
const searchText = computed(() => query.value.trim().toLowerCase());
watch(searchText, () => {
  if (phonePresentation.value) list.value?.scrollTo(0, 0);
});
function chooseFaction(name: string) {
  activeFaction.value = name;
  list.value?.scrollTo(0, 0);
}
function openPhoneContact(contact: RelationshipContact) {
  phoneQuery.value?.blur();
  lastViewed.value = contact.name;
  emit('select', contact);
}

function resolveRow(contact: RelationshipContact) {
  const profile = resolveRelationshipProfile(contact.name);
  const stats = resolveRelationshipBattleStats(contact.name, profile);
  return {
    contact,
    level: stats?.level ?? contact.level,
    affiliation:
      profile?.affiliation || (contact.faction !== '未分组' ? contact.faction : '') || stats?.faction || '所属未登记',
    note: stats?.note?.trim() || (contact.skillFamily ? '擅长技能系 ' + contact.skillFamily : ''),
    endurance: stats?.endurance,
    pleasure: stats?.pleasure,
    portraitUrl: profile?.portraitUrl ?? null,
  };
}
type Row = ReturnType<typeof resolveRow>;
const directory = computed(() => {
  const byName = new Map<string, Row>();
  function index(contact: RelationshipContact) {
    let row = byName.get(contact.name);
    if (!row) {
      row = resolveRow(contact);
      byName.set(contact.name, row);
    }
    return row;
  }
  const present = props.presentContacts.map(index);
  const archive: Row[] = [];
  const factions = new Map<string, Row[]>();
  for (const group of props.contactFactions) {
    const rows = group.contacts.map(index);
    factions.set(group.name, rows);
    archive.push(...rows);
  }
  return { present, archive, all: [...byName.values()], factions };
});
const selectedFactionName = computed(() => {
  const name = activeFaction.value;
  return name !== null && directory.value.factions.has(name) ? name : props.contactFactions[0]?.name;
});
const visibleSections = computed(() => {
  const { present, archive, all, factions } = directory.value;
  const contacts = { title: '已知联系人', grouped: false, rows: archive, empty: '暂无联系人' };
  if (searchText.value) {
    const rows = all.filter(({ contact, affiliation }) => [contact.name, affiliation, contact.faction, contact.relationType]
      .some(text => text.toLowerCase().includes(searchText.value)));
    return [{ ...contacts, title: '查找结果', rows }];
  }
  if (activeTab.value === 1) return [contacts];
  if (activeTab.value === 2) return [{
    ...contacts, title: '阵营名册', grouped: true, rows: factions.get(selectedFactionName.value ?? '') ?? [],
  }];
  const here = { title: '当前在场', grouped: false, rows: present, empty: '这里暂时没有在场人物' };
  return phonePresentation.value ? [here] : [here, contacts];
});
const rows = computed(() => visibleSections.value.flatMap(section => section.rows));
const canShowPasses = computed(() => !searchText.value && activeTab.value === 0 && rows.value.length > 0 && rows.value.length <= 3);
const showPasses = computed(() => canShowPasses.value && !compact.value);
watch([factionRail, selectedFactionName], ([rail]) => {
  const item = rail?.querySelector<HTMLElement>('[aria-pressed=true]');
  if (rail && item) rail.scrollLeft = item.offsetLeft - (rail.clientWidth - item.offsetWidth) / 2;
}, { flush: 'post' });
watch(rows, next => {
  if (!next.some(row => row.contact.name === focusedName.value)) focusedName.value = next[0]?.contact.name ?? null;
}, { immediate: true });
const rowIndex = computed(() => rows.value.findIndex(row => row.contact.name === focusedName.value));
const focused = computed(() => rows.value[rowIndex.value]);
function portraitOf(row: Row | undefined) {
  if (phonePresentation.value) return null;
  return row?.portraitUrl ? { src: row.portraitUrl, label: row.contact.name } : null;
}
const { layers, visible: portrait, unavailable } = createPortraitSwitch(
  () => portraitOf(focused.value),
  () => portraitOf(rows.value[rowIndex.value + 1]),
);

function selectTab(index: number) {
  query.value = '';
  activeTab.value = index;
  list.value?.scrollTo(0, 0);
}
function step(delta: number) {
  const count = rows.value.length;
  if (count < 2) return;
  focusedName.value = rows.value[(rowIndex.value + delta + count) % count].contact.name;
  void nextTick(() => {
    const panel = list.value!;
    const button = panel.querySelector<HTMLElement>('.shittim-dir-contact[aria-pressed=true]')!;
    const a = panel.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    if (b.top < a.top) panel.scrollTop += b.top - a.top - 8;
    if (b.bottom > a.bottom) panel.scrollTop += b.bottom - a.bottom + 8;
  });
}
function onKey(event: KeyboardEvent) {
  if (event.isComposing || (event.target as Element).tagName === 'INPUT') return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    event.stopPropagation();
    step(event.key === 'ArrowUp' ? -1 : 1);
    if ((event.target as Element).closest('.shittim-dir-contact')) {
      void nextTick(() => list.value?.querySelector<HTMLButtonElement>('.shittim-dir-contact[aria-pressed=true]')?.focus({ preventScroll: true }));
    }
  }
}
function openFirst(event: KeyboardEvent) {
  if (event.isComposing || !focused.value) return;
  if (phonePresentation.value) openPhoneContact(focused.value.contact);
  else emit('select', focused.value.contact);
}
function clearOrClose() {
  if (query.value) query.value = '';
  else emit('close');
}
function hover(event: PointerEvent, contact: RelationshipContact) {
  if (event.pointerType === 'mouse') focusedName.value = contact.name;
}
function onFocus(event: FocusEvent, contact: RelationshipContact) {
  if ((event.currentTarget as HTMLElement).matches(':focus-visible')) focusedName.value = contact.name;
}
function selectRow(contact: RelationshipContact) {
  if (focusedName.value === contact.name) emit('select', contact);
  else focusedName.value = contact.name;
}
function reveal(event: Event) {
  (event.currentTarget as HTMLImageElement).classList.add('is-loaded');
}
const failed = ref(new Set<string>());
function formatNumber(value: number | undefined) {
  return value !== undefined && Number.isFinite(value) ? value.toLocaleString('zh-CN') : '—';
}
function meterRatio(value: number | undefined) {
  return Math.min(1, Math.max(0, (value ?? 0) / 650));
}
</script>

<style scoped src="./shittim-contact-directory.css"></style>
<style scoped src="./pocket-roster.css"></style>
<style scoped src="./pocket-contact-pass.css"></style>
