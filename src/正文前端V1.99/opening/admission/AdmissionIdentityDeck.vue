<template>
  <section
    class="am-identity-deck"
    :class="{ 'am-enter': !reducedMotion }"
    :data-motion="reducedMotion ? 'reduced' : 'full'"
    aria-labelledby="am-deck-roster"
  >
    <div class="am-deck__stage">
      <div class="am-deck__roster">
        <div class="am-deck__roster-head">
          <div class="am-deck__roster-title">
            <h2 id="am-deck-roster">选择身份</h2>
            <span class="am-deck__count am-num" aria-hidden="true">{{ pad(active.position) }}<small>/{{ pad(deck.length) }}</small></span>
          </div>

          <div class="am-chips am-deck__genders" role="group" aria-label="档案性别">
            <button
              v-for="option in genders"
              :key="option.gender"
              type="button"
              class="am-chip am-deck__gender"
              :aria-pressed="option.gender === gender"
              @click="gender = option.gender"
            >
              <AdmissionIcon :name="option.icon" :size="16" />
              <span>{{ option.label }}</span>
            </button>
          </div>
        </div>

        <ul
          :key="`${gender}-${page.index}`"
          class="am-deck__grid"
          :class="{ 'am-stagger': !reducedMotion }"
          aria-labelledby="am-deck-roster"
        >
          <li v-for="item in visibleCards" :key="item.card.key" :class="{ 'is-selected': active.key === item.card.key }">
            <button
              type="button"
              class="am-deck__card"
              :data-card-key="item.card.key"
              :aria-pressed="active.key === item.card.key"
              @click="activeKey = item.card.key"
            >
              <svg class="am-deck__ticket" viewBox="0 0 160 127" preserveAspectRatio="none" aria-hidden="true">
                <path d="M13 8 158 1 149 119 0 127Z" fill="var(--back)"/>
                <path d="M10 5 156 0 143 116 0 121Z" fill="var(--paper)"/>
                <path d="M10 5h40L7 62ZM99 115l47-54-4 55Z" fill="var(--wash)" />
                <path d="M5 76 149 70 141 114 1 120Z" fill="var(--ribbon)"/>
                <path d="M6 76 148 70l-1 5-142 4Z" fill="var(--lit)"/>
              </svg>
              <span class="am-deck__index am-num" aria-hidden="true">{{ pad(item.card.position) }}</span>
              <span v-if="active.key === item.card.key" class="am-btn__sheen am-deck__card-sheen" aria-hidden="true">
                <i class="am-amb"></i>
              </span>
              <span class="am-deck__portrait" :class="{ 'is-emblem': !item.art || failedArt.has(item.art) }">
                <img
                  v-if="item.art && !failedArt.has(item.art)"
                  :src="item.art"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                  @error="failedArt.add(item.art)"
                />
                <AdmissionIcon v-else :name="item.card.kind === 'custom' ? 'file' : 'id-card'" :size="26" />
              </span>
              <span class="am-deck__caption">
                <strong>{{ item.card.kind === 'custom' ? '空白档案' : item.profile.name }}</strong>
                <small>{{ item.card.kind === 'custom' ? '自定义' : item.profile.identityName }}</small>
              </span>
            </button>
          </li>
        </ul>

        <nav v-if="page.pageCount > 1" class="am-deck__pages" aria-label="角色卡片分页">
          <button
            type="button"
            class="am-btn am-btn--sm am-btn--ink"
            aria-label="上一页角色"
            :disabled="page.index === 0"
            @click="turnPage(-1)"
          >
            <AdmissionIcon name="chevron-left" :size="16" />
          </button>
          <span class="am-num" role="status">{{ pad(page.index + 1) }} / {{ pad(page.pageCount) }}</span>
          <button
            type="button"
            class="am-btn am-btn--sm am-btn--ink"
            aria-label="下一页角色"
            :disabled="page.index >= page.pageCount - 1"
            @click="turnPage(1)"
          >
            <AdmissionIcon name="chevron-right" :size="16" />
          </button>
        </nav>

        <div v-if="page.pageCount > 1" class="am-deck__track" aria-hidden="true">
          <span :style="{ width: `${((page.index + 1) / page.pageCount) * 100}%` }"></span>
        </div>
      </div>
      <div class="am-deck__main">
        <div :key="active.key" class="am-deck__visual">
          <div class="am-deck__art" :class="{ 'is-portrait': isTransparentStandee }" :style="artFrameStyle">
            <template v-if="hasFeatureArt">
              <img
                v-if="isTransparentStandee && !reducedMotion"
                class="am-deck__art-ghost"
                :src="featureArt"
                alt=""
                aria-hidden="true"
                decoding="async"
                draggable="false"
              />
              <img
                class="am-deck__art-img am-amb"
                :src="featureArt"
                alt=""
                decoding="async"
                draggable="false"
                @error="failedArt.add(featureArt)"
              />
            </template>
            <div v-else-if="isArtLoadError" class="am-deck__art-fallback">
              <AdmissionIcon name="image" :size="72" />
              <span>立绘暂未载入，仍可选择此身份</span>
            </div>
            <div v-else class="am-deck__blank">
              <svg viewBox="0 0 650 400" fill="none" aria-hidden="true">
                <ellipse cx="343" cy="209" rx="279" ry="121" transform="rotate(-16 343 209)" stroke="white" opacity=".64" stroke-dasharray="139 11 3 11"/>
                <circle cx="323" cy="190" r="160" stroke="#80fbff" stroke-width="2" stroke-dasharray="1 6"/>
                <g transform="rotate(10 346 200)">
                  <path d="M197 75H500L517 92V289H197Z" fill="#073997" />
                  <path d="M207 75H490L504 89V272H207Z" fill="#b6f7ff"/>
                </g>
                <g transform="rotate(-12 310 200)">
                  <path d="M145 84H462V270L450 282H145Z" fill="#0556c7"/>
                  <path d="M144 78H455V260L445 270H144Z" fill="#fff"/>
                  <path d="M144 78H455V126H144Z" fill="#1355ed"/>
                  <path d="M158 137H254V249H158Z" fill="#ccf5ff"/>
                  <path d="M177 241v-15q3-15 22-17v-7a19 19 0 1 1 14 0v7q19 2 22 17v15Z" fill="#4388f4"/>
                  <path d="M272 155H427M272 180H365M272 205H399" stroke="#7da5e9" stroke-width="8" />
                  <path d="M288 238H441" stroke="#0d3282" stroke-width="22" stroke-dasharray="2 4 4 6 2 3 5 2"/>
                  <path d="M166 95h65v16h-65z" fill="white"/>
                </g>
                <path d="m396 103 199-71-66 117-50-39-21 28-2-28Z" fill="white"/>
                <path d="m456 110 139-78-117 78-20 28Z" fill="#45f4ff"/>
                <path d="M499 171q2 30 37 32-33 5-37 32-4-30-36-32 32-5 36-32ZM112 91q1 16 20 17-18 2-20 18-2-15-20-18 19-3 20-17Z" fill="#fff399"/>
              </svg>
            </div>

          </div>

        </div>

        <svg class="am-deck__band" viewBox="0 0 960 104" fill="none" aria-hidden="true" preserveAspectRatio="none">
          <path d="M0 39Q619 140 960 3V104H0Z" fill="#4ceeff"/>
          <path d="M0 49Q590 142 960 11V104H0Z" fill="#081c64"/>
          <path d="M2 18Q435 134 1010 6" stroke="white" stroke-width="3" stroke-dasharray="106 8 2 9"/>
          <path d="M673 82Q721 91 915 50L960 22Q841 62 673 82Z" fill="#176aff"/>
        </svg>
        <div class="am-deck__bottom">
          <div :key="active.key" class="am-deck__lower">
            <div class="am-deck__plate">
              <span class="am-deck__plate-tag">{{ profile.identityName }}</span>
              <strong>{{ active.kind === 'custom' ? '空白档案' : profile.name }}</strong>
            </div>

            <div class="am-deck__dossier" aria-label="人物档案">
              <blockquote v-if="active.kind === 'identity' && profile.quote" class="am-deck__quote">
                <span>{{ profile.quote }}</span>
              </blockquote>

              <p class="am-deck__desc">{{ profile.description }}</p>

              <p v-if="profile.passiveName" class="am-deck__passive">
                <span class="am-tag am-tag--ink">身份效果</span>
                <strong>{{ profile.passiveName }}</strong>
                <em>{{ profile.passiveDescription }}</em>
              </p>

              <dl v-if="profile.bonuses.length" class="am-deck__facts">
                <div v-for="item in profile.bonuses" :key="item.key" :class="bonusTone(item.value)">
                  <dt>{{ item.label }}</dt>
                  <dd class="am-num">{{ item.value }}</dd>
                </div>
              </dl>
            </div>
          </div>

          <button type="button" class="am-deck__confirm" @click="selectCard(active, gender)">
            <svg class="am-deck__pass" viewBox="0 0 230 64" preserveAspectRatio="none" aria-hidden="true">
              <path d="M18 8 230 3 215 60 3 64Z" fill="#1d8bff"/>
              <path d="M15 4 227 0 210 54 0 57Z" fill="#5fffff"/>
              <path d="M39 3 175 1 162 55H17Z" fill="white" opacity=".6"/>
            </svg>
            <span>{{ active.kind === 'custom' ? '创建我的档案' : '选择此身份' }}</span>
            <AdmissionIcon name="arrow-right" :size="17" />
          </button>
        </div>
      </div>
    </div>

    <footer class="am-deck__foot">
      <button type="button" class="am-btn am-btn--quiet am-deck__return" @click="returnToProfile">
        <AdmissionIcon name="arrow-left" :size="17" />
        <span>返回</span>
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import type { PlayerPresetSummary } from '../../../性斗学园测试版/shared/playerPresetStore';
import { MAGIC_GIRL_ARCHETYPE_ID } from '../../../性斗学园测试版/开局/constants';
import { Gender } from '../../../性斗学园测试版/开局/types';
import {
  createAdmissionCharacterDeck,
  getAdmissionCharacterPage,
  type AdmissionCharacterCard,
  type AdmissionGender,
  type AdmissionIdentityChoice,
} from '../../../性斗学园测试版/开局/utils/admissionCharacterSelection';
import { describeAdmissionCard } from '../admission-character-profiles';
import { admissionIdentityArt } from '../admission-identity-art';
import AdmissionIcon from './AdmissionIcon.vue';

const props = defineProps<{
  presets: PlayerPresetSummary[];
  selectedGender: AdmissionGender;
  selectedArchetypeId?: string | null;
  reducedMotion: boolean;
}>();

const emit = defineEmits<{
  (e: 'select-custom', gender: AdmissionGender): void;
  (e: 'select-identity', choice: AdmissionIdentityChoice): void;
}>();

type SelectableCard = Exclude<AdmissionCharacterCard, { kind: 'empty' }>;
const PAGE_SIZE = 6;
const genders = [
  { gender: Gender.FEMALE, icon: 'venus', label: '女生' },
  { gender: Gender.MALE, icon: 'mars', label: '男生' },
] as const;
const pad = (value: number) => String(value).padStart(2, '0');
const gender = ref<AdmissionGender>(props.selectedGender);
const activeKey = ref('custom');
const requestedPage = ref(0);
const failedArt = reactive(new Set<string>());
const deck = computed(() => createAdmissionCharacterDeck(props.presets, gender.value).filter(isSelectable));
const page = computed(() => getAdmissionCharacterPage(deck.value, requestedPage.value, PAGE_SIZE));
const active = computed(() => deck.value.find(card => card.key === activeKey.value) ?? deck.value[0]);
const profile = computed(() => describeAdmissionCard(active.value, gender.value));

const featureArt = computed(() => profile.value.battleUrl || profile.value.fullbodyUrl);
const hasFeatureArt = computed(() => Boolean(featureArt.value && !failedArt.has(featureArt.value)));
const isArtLoadError = computed(() => Boolean(featureArt.value && failedArt.has(featureArt.value)));
const isTransparentStandee = computed(() => Boolean(!profile.value.battleUrl && profile.value.fullbodyUrl && hasFeatureArt.value));

const artFrameStyle = computed(() => {
  const focus = active.value.kind === 'identity' ? admissionIdentityArt[active.value.archetypeId]?.artFocus : undefined;
  return focus ? { '--art-focus': focus } : undefined;
});
const visibleCards = computed(() =>
  page.value.cards.filter(isSelectable).map(card => {
    const cardProfile = describeAdmissionCard(card, gender.value);
    const qAvatar = card.kind === 'identity' ? admissionIdentityArt[card.archetypeId]?.qAvatarUrl : undefined;
    return { card, profile: cardProfile, art: qAvatar ?? (cardProfile.fullbodyUrl || cardProfile.battleUrl) };
  }),
);

// 预解码当前页可见角色立绘，切角色时无白闪。
watch(
  visibleCards,
  items => {
    for (const item of items) {
      const url = item.profile.battleUrl || item.profile.fullbodyUrl;
      if (url && !failedArt.has(url)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        img.decode?.().catch(() => undefined);
      }
    }
  },
  { immediate: true },
);

watch(
  () => props.selectedGender,
  value => (gender.value = value),
);
watch(
  [gender, () => props.selectedArchetypeId],
  () => {
    const previous = deck.value.find(card => card.key === props.selectedArchetypeId);
    const featured = deck.value.find(card => card.key === MAGIC_GIRL_ARCHETYPE_ID);
    const card = previous ?? featured ?? deck.value[0];
    activeKey.value = card.key;
    requestedPage.value = Math.floor((card.position - 1) / PAGE_SIZE);
  },
  { immediate: true },
);

function isSelectable(card: AdmissionCharacterCard): card is SelectableCard {
  return card.kind !== 'empty';
}

function bonusTone(value: string) {
  const trimmed = value.trim();
  if (trimmed.startsWith('-') || trimmed.startsWith('−')) return 'is-neg';
  if (trimmed.includes('+')) return 'is-pos';
  return 'is-rank';
}

function turnPage(offset: number) {
  const next = getAdmissionCharacterPage(deck.value, page.value.index + offset, PAGE_SIZE);
  requestedPage.value = next.index;
  activeKey.value = next.cards[0].key;
}

function selectCard(card: SelectableCard, selectedGender: AdmissionGender) {
  if (card.kind === 'custom') {
    emit('select-custom', selectedGender);
  } else {
    emit('select-identity', {
      gender: selectedGender,
      archetypeId: card.archetypeId,
      presetName: card.preset?.name,
      characterName: admissionIdentityArt[card.archetypeId]?.name ?? card.characterName,
    });
  }
}

function returnToProfile() {
  const original =
    gender.value === props.selectedGender
      ? deck.value
      : createAdmissionCharacterDeck(props.presets, props.selectedGender).filter(isSelectable);
  selectCard(original.find(card => card.key === props.selectedArchetypeId) ?? original[0], props.selectedGender);
}
</script>

<style scoped lang="scss" src="./identity-deck.scss"></style>

