<template>
  <section
    class="hh-page field-book" :data-tab="tab"
    :class="{ 'is-night': isMidnightMode, wide: landscape }"
    role="dialog" aria-modal="true" aria-label="随身速览"
    @keydown.esc.stop.prevent="emit('close')"
  >
    <FieldBar icon="identity" title="随身速览" @back="emit('close')">
      <button v-if="landscape" type="button" class="hh-key" @click="emit('open-phone')">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 2h12v20H6ZM10 5h4m-3 14h2"/></svg>学园手机
      </button>
      <button type="button" class="book-phase" :aria-label="isMidnightMode ? '切换日间' : '切换午夜'" @click="toggleMidnightMode">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7">
          <g v-if="isMidnightMode"><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4M4 4l3 3m10 10 3 3M4 20l3-3M17 7l3-3"/></g>
          <path v-else d="M20 15A8.5 8.5 0 1 1 9 4q-3 12 11 11Z"/>
        </svg>
        <span>{{ isMidnightMode ? '日间' : '午夜' }}</span>
      </button>
    </FieldBar>
    <div class="book-binding">
      <div class="pass">
        <svg class="pass-engraving" viewBox="0 0 400 100" fill="none" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 0H142L76 100H0ZM222 0H266L200 100H156ZM242 100 316 0H360L292 100Z" fill="#c4ecff" opacity=".05"/>
          <path d="M89 -15Q130 118 418 84M-13 89Q212 116 355-14M88 128Q266 10 445 22" stroke="#bcdfff" stroke-opacity=".2" stroke-width=".8"/>
          <path d="M79 110Q235 3 417 15M224-8Q297 29 414 56" stroke="#dbcc9f" stroke-opacity=".55" stroke-dasharray="1 4"/>
          <path d="M0 3H95M0 97H155L163 94H244L252 97H400M321 4H383L396 17" stroke="#ffdf9a" stroke-width="1.2"/>
          <path d="M196 94l7-3 7 3-7 3ZM266 5l1.5 4.5L272 11l-4.5 1.5L266 17l-1.5-4.5L260 11l4.5-1.5ZM277 80l3 3-3 3-3-3Z" fill="#ffe29e"/>
        </svg>
        <FieldPortrait class="pass-portrait" prominent :name="hero.name" :source="heroAvatarUrl"/>
        <div class="pass-copy">
          <strong :title="hero.name" :class="{ 'long-name': hero.name.length > 5 }">{{ hero.name }}</strong>
          <small>{{ hero.identityLabel }}</small>
          <div class="pass-level"><b>{{ hero.level }} 级</b><span>{{ hero.rank }}</span></div>
        </div>
        <button type="button" class="pass-wallet" aria-label="查看如月银行" @click="emit('open-bank')">
          <span><FieldBookMark kind="credit"/>信用点</span>
          <b :class="{ large: Math.abs(hero.credits) > 999999 }">{{ formatInteger(hero.credits) }}</b>
          <FieldBookMark kind="next"/>
        </button>
      </div>
      <div ref="page" class="book-page" data-panel-scroll @pointerdown="beginMousePan">
        <section v-if="tab === 'stats'" class="ability-spread">
          <div class="ability-core">
            <FieldMeasurements :overview="overview"/>
            <button type="button" class="jump-link" @click="emit('open-talent', $event)">
              <span class="sky-art" aria-hidden="true"><TacticalBannerArt variant="talent"/></span>
              <svg class="lunar-seal" viewBox="-24 -24 48 48" fill="none" aria-hidden="true">
                <circle r="21" stroke="#9cc8ff" stroke-dasharray="13 4 1 4"/>
                <circle r="18.5" stroke="#ffda8f" stroke-width="1.3"/>
                <circle r="15.5" stroke="#e5f7ff" stroke-width="1.7" stroke-dasharray="1 3"/>
                <path d="M-1-11A11 11 0 1 0 10 5Q-4 7-1-11" fill="#fff6e0"/>
                <path d="M6-12 7.5-7 12-5.5 7.5-4 6 1 4.5-4 0-5.5 4.5-7Z" fill="#ffe294"/>
                <ellipse rx="23" ry="6.5" transform="rotate(32)" stroke="#d5ebff"/>
              </svg>
              <span class="jump-copy">天赋星盘<small v-if="hero.unspentPoints">{{ hero.unspentPoints }} 点待分配</small></span>
              <FieldBookMark kind="next"/>
            </button>
          </div>
          <div class="loadout">
            <h4>
              <FieldBookMark kind="pulse"/>当前状态<small class="corruption">堕落度 {{ hero.corruption }}</small>
              <span v-if="!overview.activeStatuses.length" class="vacant">无附加状态</span>
            </h4>
            <div v-if="overview.activeStatuses.length" class="buff-list">
              <span v-for="item in overview.activeStatuses" :key="item.key">
                {{ item.name }}<b v-if="item.turns !== null">{{ item.turns }} 回合</b>
              </span>
            </div>
            <h4>
              <FieldBookMark kind="skill"/>{{ overview.equippedSkills.length ? '已装备技能' : '技能' }}
              <small v-if="overview.equippedSkills.length" class="total">{{ overview.equippedSkills.length }}</small>
              <span v-else class="vacant">未装备</span>
            </h4>
            <details v-for="skill in overview.equippedSkills" :key="skill.key" class="leaf row">
              <summary><b class="grade" :data-grade="skill.rarity">{{ skill.rarity }}</b><span>{{ skill.name }}</span><small>{{ skill.level }} 级</small></summary>
              <div class="copy"><b v-if="skill.glyphType || skill.cost !== null">{{ skill.glyphType }} {{ skill.cost === null ? '' : '耐力 ' + skill.cost }}</b>{{ skill.description }}</div>
            </details>
            <h4>
              <FieldBookMark kind="gift"/>天赋
              <small v-if="overview.talents.length" class="total">{{ overview.talents.length }}</small>
              <span v-else class="vacant">尚未获得</span>
            </h4>
            <details v-for="talent in overview.talents" :key="talent.id" class="leaf row">
              <summary><b class="grade" :data-grade="talent.rarity">{{ talent.rarity }}</b><span>{{ talent.name }}</span></summary>
              <div class="copy">{{ talent.description || '暂无说明' }}</div>
            </details>
          </div>
        </section>
        <template v-else-if="tab === 'bag'">
          <h4>
            <FieldBookMark kind="pack"/>随身物品<small v-if="overview.bagItems.length" class="total">{{ overview.bagItems.length }} 种</small>
            <button v-if="overview.bagItems.length" type="button" class="hh-key" @click="emit('open-shop')">
              <FieldBookMark kind="shop"/>去辣妹24
            </button>
          </h4>
          <div v-if="overview.bagItems.length" class="inventory">
            <details v-for="item in overview.bagItems" :key="item.key" class="leaf row">
              <summary>
                <b v-if="item.rarity" class="grade" :data-grade="item.rarity">{{ item.rarity }}</b>
                <FieldBookMark v-else kind="parcel"/>
                <span>{{ item.name }}</span><small>× {{ item.count }}</small>
              </summary>
              <div class="copy">{{ item.desc }}
                <button type="button" class="hh-main" @click="fillBagItemAction(item.name)">填入行动</button>
              </div>
            </details>
          </div>
          <div v-else class="empty-bag">
            <p class="empty"><FieldBookMark kind="pack"/>背包为空</p>
            <button type="button" class="shop-link" @click="emit('open-shop')">
              <img :src="fullscreenGyaru24ArtworkUrl" alt="" decoding="async"/>
              <FieldBookMark kind="shop"/>去辣妹24<FieldBookMark kind="next"/>
            </button>
          </div>
        </template>
        <template v-else-if="tab === 'updates'">
          <h4><FieldBookMark kind="notice"/>本轮动态<small v-if="parallelEvents.length" class="total">{{ parallelEvents.length }}</small></h4>
          <div v-if="parallelEvents.length" class="timeline">
            <article v-for="(item, i) in parallelEvents" :key="i" class="dispatch">
              <FieldPortrait :name="item.character" :source="resolveParallelEventAvatarUrl(item.character)"/>
              <div class="leaf">
                <strong>{{ item.character }}</strong><small>{{ resolveParallelEventAffiliation(item.character) }}</small>
                <p>{{ item.description }}</p>
              </div>
            </article>
          </div>
          <p v-else class="empty" :class="{ compact: jsonPatchPanel }"><FieldBookMark kind="notice"/>本轮没有场外动态</p>
          <template v-if="jsonPatchPanel">
            <h4><FieldBookMark kind="pulse"/>变量变动<small class="total">{{ jsonPatchPanel.operations.length }}</small>
              <button class="hh-key" type="button" :disabled="jsonPatchAudit.status === 'checking'" @click="emit('audit-jsonpatch')">
                <FieldBookMark kind="check"/>{{ jsonPatchAudit.status === 'checking' ? '核对中' : '核对变量' }}
              </button>
            </h4>
            <p v-if="jsonPatchAudit.summary" role="status" class="audit-result" :class="{ problem: jsonPatchAudit.status === 'error' }">{{ jsonPatchAudit.summary }}</p>
            <details v-for="op in jsonPatchPanel.operations" :key="op.index" class="leaf row">
              <summary><b class="op-label" :data-op="op.op">{{ op.opLabel }}</b><span>{{ op.title }}</span></summary>
              <div class="copy">
                <b>{{ op.pathTrail }}</b><span>{{ op.valueText === null ? op.emptyValueText : op.valuePrefix + op.valueText }}</span>
                <span v-if="audit.has(op.index)">{{ audit.get(op.index)?.label }} · {{ audit.get(op.index)?.message }}</span>
              </div>
            </details>
            <pre v-if="!jsonPatchPanel.operations.length">{{ jsonPatchPanel.rawText }}</pre>
          </template>
        </template>
        <template v-else-if="tab === 'contacts'">
          <h4><FieldBookMark kind="contacts"/>在场角色<small class="total">{{ presentCount }} 人</small>
            <button type="button" class="hh-key" @click="emit('open-shittim', $event)"><FieldBookMark kind="shittim"/>什亭之匣</button>
          </h4>
          <div v-if="presentCount" class="contact-grid">
            <button v-for="contact in presentContacts" :key="contact.name" class="leaf person" type="button"
              @click="emit('open-contact-dossier', contact, $event)">
              <FieldPortrait class="face" :name="contact.name" :source="contact.avatarUrl"/>
              <span class="person-copy"><b>{{ contact.name }}</b><small>{{ contact.faction }} · {{ contact.relationType }}</small></span>
              <span class="bond"><FieldBookMark kind="pleasure"/>好感 {{ contact.affection }}</span>
              <FieldBookMark kind="next"/>
            </button>
          </div>
          <p v-else class="empty"><FieldBookMark kind="contacts"/>当前没有在场角色</p>
        </template>
        <section v-else class="routes">
          <button v-for="entry in routes" :key="entry.key" type="button" :class="entry.key" @click="entry.open($event)">
            <span class="route-art">
              <img v-if="entry.art" :src="entry.art" alt="" decoding="async"/>
              <TacticalBannerArt v-else-if="entry.key !== 'shop' && entry.key !== 'bank'" :variant="entry.key"/>
            </span>
            <span v-if="entry.key === 'map'" class="route-rose"><PocketChartMark kind="rose"/></span>
            <span class="route-title"><b>{{ entry.name }}</b><small>{{ entry.caption }}</small></span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m8 4 8 8-8 8"/></svg>
          </button>
        </section>
      </div>
      <nav aria-label="速览分栏">
        <button v-for="item in tabs" :key="item.id" type="button" :data-tab="item.id" :aria-pressed="tab === item.id" @click="selectPage(item.id)">
          <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path :d="item.d"/></svg>
          <span>{{ item.name }}</span>
          <b v-if="item.count">{{ item.count }}</b>
        </button>
      </nav>
    </div>
    <div v-if="toastMessage" role="status" class="notice">{{ toastMessage }}</div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { fullscreenBankArtworkUrl } from '../bank/loan';
import { fullscreenGyaru24ArtworkUrl } from '../shop/artwork';
import { formatInteger } from '../fullscreen/tactical-overview-data';
import { useWorkspacePersonalInfo, type WorkspaceOverviewProps, type WorkspaceOverviewEvents } from '../fullscreen/use-workspace-personal-info';
import TacticalBannerArt from '../fullscreen/TacticalBannerArt.vue';
import PocketChartMark from '../map/PocketChartMark.vue';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import FieldBar from './FieldBar.vue';
import FieldBookMark from './FieldBookMark.vue';
import FieldMeasurements from './FieldMeasurements.vue';
import FieldPortrait from './FieldPortrait.vue';
import { beginMousePan } from './reader-pan';

const props = defineProps<WorkspaceOverviewProps & { landscape?: boolean }>();
const emit = defineEmits<WorkspaceOverviewEvents & { 'open-phone': []; close: [] }>();
const { isMidnightMode, toggleMidnightMode } = useNarrativeChatTheme();
const { overview, presentContacts, presentCount, turnUpdateCount, fillBagItemAction, toastMessage } =
  useWorkspacePersonalInfo(props, emit, () => emit('close'), () => false);
const hero = computed(() => overview.value.heroStats);
const audit = computed(() => new Map(props.jsonPatchAudit.items.map(item => [item.index, item])));
const tabs = computed(() => [
  { id: 'stats', name: '属性', d: 'M12 2 22 9 18 21H6L2 9ZM12 2v10M2 9l10 3 10-3M6 21l6-9 6 9', count: 0 },
  { id: 'bag', name: '背包', d: 'M4 10Q4 5 9 5h6q5 0 5 5v11H4ZM9 5V2h6v3M8 10h8m-9 11v-7h10v7', count: overview.value.bagCount },
  { id: 'updates', name: '动态', d: 'M2 5h20v13H11l-5 4v-4H2ZM5 12h4l2-4 3 7 2-3h3', count: turnUpdateCount.value },
  { id: 'contacts', name: '关系', d: 'M12 2l9 5v10l-9 5-9-5V7ZM9 9a3 3 0 1 0 6 0 3 3 0 0 0-6 0M7 17q5-7 10 0', count: presentCount.value },
  { id: 'places', name: '前往', d: 'M12 2a10 10 0 1 0 .01 0ZM17 7l-3 7-7 3 3-7Z', count: 0 },
] as const);
const routes = computed(() => [
  { key: 'map', name: '校园地图', caption: props.stageLocationLabel, art: null, open: (event: MouseEvent) => emit('open-map', event) },
  { key: 'shittim', name: '什亭之匣', caption: '在场 ' + presentCount.value + ' 人', art: null, open: (event: MouseEvent) => emit('open-shittim', event) },
  { key: 'talent', name: '天赋星盘', caption: hero.value.unspentPoints + ' 点待分配', art: null, open: (event: MouseEvent) => emit('open-talent', event) },
  { key: 'bank', name: '如月银行', caption: formatInteger(hero.value.credits) + ' 信用点', art: fullscreenBankArtworkUrl, open: () => emit('open-bank') },
  { key: 'shop', name: '辣妹24', caption: '便利店补给', art: fullscreenGyaru24ArtworkUrl, open: () => emit('open-shop') },
] as const);
type Tab = typeof tabs.value[number]['id'];
const tab = ref<Tab>('stats');
const page = ref<HTMLDivElement>();
const positions = new Map<Tab, number>();
function selectPage(next: Tab) {
  if (!page.value) return;
  if (tab.value === next) {
    page.value.scrollTop = 0;
    return;
  }
  positions.set(tab.value, page.value.scrollTop);
  tab.value = next;
  void nextTick(() => { if (page.value) page.value.scrollTop = positions.get(next) || 0; });
}
</script>

<style scoped src="./field-overview.css"></style>
