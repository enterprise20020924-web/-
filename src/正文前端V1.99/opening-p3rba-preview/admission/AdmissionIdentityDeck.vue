<template>
  <section
    class="am-identity-deck"
    :class="{ 'am-enter': !reducedMotion }"
    :data-motion="reducedMotion ? 'reduced' : 'full'"
    aria-labelledby="am-deck-roster"
  >
    <div class="am-deck__stage">
      <!-- 左：水光竖排选角名册，当前激活项弹出 P3R 纯白锋刃配绯红 Δ 锁标与水青硬影 -->
      <div class="am-deck__roster">
        <div class="am-deck__roster-head">
          <div class="am-deck__roster-title">
            <h3 id="am-deck-roster" class="am-section">选择身份 <small>SELECT</small></h3>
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
          <li
            v-for="(item, idx) in visibleCards"
            :key="item.card.key"
            :class="{ 'is-selected': active.key === item.card.key }"
            :style="{ '--blade-i': idx }"
          >
            <button
              type="button"
              class="am-deck__card"
              :data-card-key="item.card.key"
              :aria-pressed="active.key === item.card.key"
              @click="activeKey = item.card.key"
            >
              <span class="am-deck__index am-num" aria-hidden="true">
                <i v-if="active.key === item.card.key" class="am-deck__delta"></i>
                {{ pad(item.card.position) }}
              </span>
              <span v-if="active.key === item.card.key" class="am-btn__sheen am-deck__card-sheen" aria-hidden="true">
                <i class="am-amb"></i>
              </span>
              <span class="am-deck__portrait" :class="{ 'is-emblem': !item.artSrc }">
                <img
                  v-if="item.artSrc"
                  :src="item.artSrc"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable="false"
                  @error="onArtError(item.rawArt, item.artSrc)"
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
            class="am-btn am-btn--sm am-btn--quiet"
            aria-label="上一页角色"
            :disabled="page.index === 0"
            @click="turnPage(-1)"
          >
            <AdmissionIcon name="chevron-left" :size="16" />
          </button>
          <span class="am-num" role="status">{{ pad(page.index + 1) }} / {{ pad(page.pageCount) }}</span>
          <button
            type="button"
            class="am-btn am-btn--sm am-btn--quiet"
            aria-label="下一页角色"
            :disabled="page.index >= page.pageCount - 1"
            @click="turnPage(1)"
          >
            <AdmissionIcon name="chevron-right" :size="16" />
          </button>
        </nav>

        <div v-if="page.pageCount > 1" class="am-deck__track" aria-hidden="true">
          <span :style="{ transform: `scaleX(${(page.index + 1) / page.pageCount})` }"></span>
        </div>
      </div>

      <!-- 右：纯净一体高画幅主舞台（保留立绘自然渐隐与破框白刃姓名牌，不叠画中画贴纸） -->
      <div class="am-deck__main">
        <div :key="active.key" class="am-deck__visual">
          <div class="am-deck__art" :style="artFrameStyle">
            <!-- 状态 1：拥有角色 CG 或全身立绘 -->
            <template v-if="hasFeatureArt">
              <img
                v-if="isTransparentStandee && !reducedMotion"
                class="am-deck__art-ghost"
                :src="featureArtSrc"
                alt=""
                aria-hidden="true"
                decoding="async"
                draggable="false"
              />
              <img
                class="am-deck__art-img am-amb"
                :src="featureArtSrc"
                alt=""
                decoding="async"
                draggable="false"
                @error="onArtError(rawFeatureArt, featureArtSrc)"
              />
            </template>

            <!-- 状态 2：配置了图片地址但双源均载入失败 -->
            <div v-else-if="isArtLoadError" class="am-deck__art-fallback">
              <AdmissionIcon name="image" :size="72" />
              <span>立绘资源暂未就绪 · 不影响身份数值与入学登记</span>
            </div>

            <!-- 状态 3：空白档案与 17 个纯校园身份专用水光星环塔罗剪影海报 -->
            <svg
              v-else
              class="am-deck__poster"
              viewBox="0 0 840 720"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="am-poster-bg" x1="0.2" y1="0" x2="0.85" y2="1">
                  <stop offset="0" stop-color="#2286f7" />
                  <stop offset="0.48" stop-color="#1352d8" />
                  <stop offset="1" stop-color="#09278e" />
                </linearGradient>
                <radialGradient id="am-poster-core" cx="0.54" cy="0.38" r="0.5">
                  <stop offset="0" stop-color="#dcfeff" stop-opacity=".55" />
                  <stop offset="0.48" stop-color="#2ee8ff" stop-opacity=".22" />
                  <stop offset="1" stop-color="#1352d8" stop-opacity="0" />
                </radialGradient>
                <linearGradient id="am-poster-crystal" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#1c66ec" />
                  <stop offset="0.55" stop-color="#0d37ab" />
                  <stop offset="1" stop-color="#071f76" />
                </linearGradient>
                <pattern id="am-poster-grid" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
                  <path d="M24 0H0v24" fill="none" stroke="#c8fdff" stroke-opacity=".16" stroke-width="1" />
                </pattern>
              </defs>

              <rect width="840" height="720" fill="url(#am-poster-bg)" />
              <rect width="840" height="720" fill="url(#am-poster-grid)" />

              <!-- 水面折射斜光束 -->
              <polygon points="150,0 480,0 320,720 0,720" fill="#c4feff" fill-opacity=".12" />
              <polygon points="510,0 600,0 440,720 350,720" fill="#f43252" fill-opacity=".14" />
              <polygon points="620,0 840,0 680,720 460,720" fill="#64f2ff" fill-opacity=".16" />
              <circle cx="468" cy="252" r="248" fill="url(#am-poster-core)" />

              <!-- 左上斜体描边水印 -->
              <text
                x="112"
                y="206"
                text-anchor="start"
                font-size="62"
                font-weight="900"
                font-style="italic"
                fill="none"
                stroke="#e0ffff"
                stroke-opacity=".32"
                stroke-width="1.6"
                letter-spacing="3"
              >
                {{ active.kind === 'custom' ? 'UNREGISTERED' : 'ARCHETYPE' }}
              </text>

              <!-- 随身份序号动态倾斜的水光星环与折面水晶人物剪影 -->
              <g :transform="`translate(468 248) rotate(${posterOrbitAngle})`" opacity=".85">
                <ellipse rx="236" ry="68" fill="none" stroke="#dcfeff" stroke-opacity=".62" stroke-width="1.8" />
                <ellipse rx="212" ry="56" fill="none" stroke="#7ef6ff" stroke-opacity=".42" stroke-dasharray="12 7" />
                <polygon points="236,0 243,-5 250,0 243,5" fill="#ffffff" />
                <polygon points="-236,0 -229,-5 -222,0 -229,5" fill="#f43252" />
              </g>

              <g transform="translate(468 248) scale(0.9)">
                <circle r="188" fill="none" stroke="#dcfeff" stroke-opacity=".5" stroke-width="4.5" stroke-dasharray="1.6 8.2" />
                <circle r="168" fill="none" stroke="#8ef8ff" stroke-opacity=".42" stroke-width="1.4" />
                <circle r="146" fill="none" stroke="#ffffff" stroke-opacity=".68" stroke-width="1.8" stroke-dasharray="18 8 3 8" />
                <polygon points="-172,-34 -144,-54 -144,44 -172,24" fill="#32a8ff" fill-opacity=".48" stroke="#e4ffff" />
                <polygon points="172,-34 144,-54 144,44 172,24" fill="#32a8ff" fill-opacity=".48" stroke="#f43252" />
                <path d="M-206 0h44M162 0h44M0-206v44M0 162v44" stroke="#e4ffff" stroke-opacity=".85" stroke-width="2" />

                <!-- 水青错位光影 + 宝石蓝水晶折面剪影 -->
                <g transform="translate(7 7)" fill="#4ceeff" fill-opacity=".48">
                  <polygon points="0,-118 44,-88 36,-24 0,2 -36,-24 -44,-88" />
                  <polygon points="-128,154 -94,38 -34,14 0,38 34,14 94,38 128,154" />
                </g>
                <g fill="url(#am-poster-crystal)" stroke="#ffffff" stroke-width="2">
                  <polygon points="0,-118 44,-88 36,-24 0,2 -36,-24 -44,-88" />
                  <polygon points="-128,154 -94,38 -34,14 0,38 34,14 94,38 128,154" />
                </g>
                <polygon points="0,-118 44,-88 36,-24 0,2" fill="#9efaff" fill-opacity=".22" />
                <path d="M-34 14 0 78 34 14" fill="none" stroke="#b0faff" stroke-width="1.8" />
                <polygon points="0,54 11,65 0,76 -11,65" fill="#f43252" />
              </g>

              <text
                x="468"
                y="436"
                text-anchor="middle"
                fill="#e4ffff"
                fill-opacity=".92"
                font-size="13"
                font-weight="800"
                letter-spacing="4.5"
              >
                {{ active.kind === 'custom' ? 'BLANK DOSSIER // FREE CREATION' : `CAMPUS ARCHETYPE // NO.${pad(active.position)}` }}
              </text>
            </svg>
          </div>

          <!-- 战术取景角标 -->
          <svg class="am-deck__hud" viewBox="0 0 800 600" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M18 16h44M18 16v36M782 16h-44M782 16v36"
              fill="none"
              stroke="#e4ffff"
              stroke-opacity=".82"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
            />
            <path
              d="M68 16h10M18 60v8M732 16h-10"
              fill="none"
              stroke="#f43252"
              stroke-opacity=".9"
              stroke-width="2"
              vector-effect="non-scaling-stroke"
            />
            <path
              d="M24 28h120"
              fill="none"
              stroke="#9efaff"
              stroke-opacity=".46"
              stroke-dasharray="2 5"
              stroke-width="3"
              vector-effect="non-scaling-stroke"
            />
          </svg>
          <span class="am-deck__hud-tag am-num" aria-hidden="true"
            >ARCHIVE // {{ active.kind === 'custom' ? 'CUSTOM' : `NO.${pad(active.position)}` }}</span
          >

          <span class="am-deck__numeral am-numeral" aria-hidden="true">{{ pad(active.position) }}</span>
          <span class="am-deck__glint am-amb" aria-hidden="true"></span>
          <div v-if="!reducedMotion" class="am-deck__slash" aria-hidden="true">
            <span class="am-deck__speed"></span>
            <span class="am-deck__slash-beam am-deck__slash-beam--cyan"></span>
            <span class="am-deck__slash-beam am-deck__slash-beam--white"></span>
          </div>
        </div>

        <div class="am-deck__band" aria-hidden="true"></div>

        <!-- 底部一体破框舞台区：纯白斜切大姓名牌直接压在立绘渐隐下沿 -->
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

          <button type="button" class="am-btn am-btn--primary am-deck__confirm" @click="selectCard(active, gender)">
            <span class="am-btn__mark" aria-hidden="true"></span>
            <span class="am-btn__sheen" aria-hidden="true"><i class="am-amb"></i></span>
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
      <span class="am-deck__hint">浏览人物与校园身份 · 确认后进入个人档案定制</span>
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
import { admissionIdentityArt, resolveFallbackArtUrl, resolveFastArtUrl } from '../admission-identity-art';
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
const mirrorFallbacks = reactive(new Set<string>());
const failedArt = reactive(new Set<string>());

function resolveDisplaySrc(rawUrl: string): string {
  if (!rawUrl || failedArt.has(rawUrl)) return '';
  if (mirrorFallbacks.has(rawUrl)) return rawUrl;
  return resolveFastArtUrl(rawUrl);
}

function onArtError(rawUrl: string, currentSrc: string) {
  if (!rawUrl) return;
  const fallback = resolveFallbackArtUrl(currentSrc, rawUrl);
  if (fallback && !mirrorFallbacks.has(rawUrl)) {
    mirrorFallbacks.add(rawUrl);
    return;
  }
  failedArt.add(rawUrl);
}

const deck = computed(() => createAdmissionCharacterDeck(props.presets, gender.value).filter(isSelectable));
const page = computed(() => getAdmissionCharacterPage(deck.value, requestedPage.value, PAGE_SIZE));
const active = computed(() => deck.value.find(card => card.key === activeKey.value) ?? deck.value[0]);
const profile = computed(() => describeAdmissionCard(active.value, gender.value));

const rawFeatureArt = computed(() => profile.value.battleUrl || profile.value.fullbodyUrl);
const featureArtSrc = computed(() => resolveDisplaySrc(rawFeatureArt.value));
const hasFeatureArt = computed(() => Boolean(featureArtSrc.value));
const isArtLoadError = computed(() => Boolean(rawFeatureArt.value && failedArt.has(rawFeatureArt.value)));
const isTransparentStandee = computed(() => Boolean(!profile.value.battleUrl && profile.value.fullbodyUrl && hasFeatureArt.value));
const posterOrbitAngle = computed(() => -18 + ((active.value.position * 11) % 32));

const artFrameStyle = computed(() => {
  const focus = active.value.kind === 'identity' ? admissionIdentityArt[active.value.archetypeId]?.artFocus : undefined;
  return focus ? { '--art-focus': focus } : undefined;
});
const visibleCards = computed(() =>
  page.value.cards.filter(isSelectable).map(card => {
    const cardProfile = describeAdmissionCard(card, gender.value);
    const qAvatar = card.kind === 'identity' ? admissionIdentityArt[card.archetypeId]?.qAvatarUrl : undefined;
    const rawArt = qAvatar ?? (cardProfile.fullbodyUrl || cardProfile.battleUrl);
    return { card, profile: cardProfile, rawArt, artSrc: resolveDisplaySrc(rawArt) };
  }),
);

watch(
  visibleCards,
  items => {
    for (const item of items) {
      const rawUrl = item.profile.battleUrl || item.profile.fullbodyUrl;
      const src = resolveDisplaySrc(rawUrl);
      if (src) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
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

<style scoped lang="scss">
:global(.am-root .am-main:has(.am-identity-deck)) {
  grid-template-columns: minmax(0, 1fr);
}

.am-identity-deck {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  gap: 10px;
  padding: 0 20px 6px;
  overflow: visible;
}

.am-deck__stage {
  position: relative;
  display: grid;
  grid-template-columns: 356px minmax(0, 1fr);
  align-items: stretch;
  min-height: 678px;
}

/* ── 左：无外框束缚的 P3R 阶梯错位突刺刀锋名册 ── */
.am-deck__roster {
  position: relative;
  z-index: 4;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  gap: 12px;
  min-width: 0;
  padding: 10px 0 12px 4px;
  background: none;
  box-shadow: none;
}

.am-deck__roster-head {
  display: grid;
  gap: 10px;
  padding-right: 22px;

  .am-section {
    margin: 0;
  }
}

.am-deck__roster-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.am-deck__count {
  padding: 2px 9px;
  background: rgba(7, 30, 110, 0.58);
  box-shadow:
    inset 0 1px 0 rgba(214, 252, 255, 0.36),
    inset 0 0 0 1px rgba(158, 240, 255, 0.5);
  color: #ffffff;
  font-size: var(--am-fs-13);
  line-height: 1.2;
  transform: skewX(var(--am-skew));

  small {
    color: var(--am-cyan-2);
    font-size: var(--am-fs-11);
  }
}

.am-deck__genders {
  gap: 10px;
}

.am-deck__gender {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 15px;
}

.am-deck__grid {
  display: grid;
  align-content: start;
  gap: 7px;
  margin: 0 -44px 0 0;
  padding: 0;
  list-style: none;

  li {
    min-width: 0;
    transform: translateX(calc(var(--blade-i, 0) * 7px));
  }

  li:has(:focus-visible) {
    outline: 2px solid #ffffff;
    outline-offset: -2px;
  }
}

.am-deck__card {
  position: relative;
  display: grid;
  grid-template-columns: 36px 56px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  width: calc(100% - 42px);
  height: 70px;
  padding: 0 28px 0 12px;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  isolation: isolate;
  transition: transform 180ms var(--am-ease-out);

  &::before {
    content: '';
    position: absolute;
    inset: 1px 0 3px;
    z-index: -2;
    background: linear-gradient(
      102deg,
      rgba(10, 44, 152, 0.9) 0%,
      rgba(22, 96, 232, 0.8) 64%,
      rgba(56, 184, 255, 0.58) 100%
    );
    box-shadow: inset 0 1px 0 rgba(224, 254, 255, 0.48);
    clip-path: polygon(14px 0, 100% 0, calc(100% - 22px) 100%, 0 100%);
    filter: drop-shadow(4px 5px 0 rgba(4, 18, 82, 0.44));
    transition:
      background 160ms var(--am-ease-out),
      transform 160ms var(--am-ease-out);
  }

  /* 与 14px 左斜边严格平行的抗锯齿前缘刀脊 */
  &::after {
    content: '';
    position: absolute;
    top: 1px;
    bottom: 3px;
    left: 0;
    z-index: -1;
    width: 19px;
    background: rgba(196, 252, 255, 0.78);
    clip-path: polygon(14px 0, 19px 0, 5px 100%, 0 100%);
    pointer-events: none;
  }

  &:active {
    transform: scale(0.98);
  }

  /* P3R 破框突刺纯白刀锋：选中项向右刺入右侧立绘主舞台，纯多边形平行绯红脊零锯齿 */
  .is-selected & {
    transform: translateX(30px) scale(1.02);

    &::before {
      background: var(--am-paper-2);
      clip-path: polygon(14px 0, 100% 0, calc(100% - 24px) 100%, 0 100%);
      filter: drop-shadow(5px 5px 0 var(--am-cyan)) drop-shadow(7px 8px 0 rgba(4, 18, 84, 0.52));
    }

    &::after {
      width: 21px;
      background: var(--am-red);
      clip-path: polygon(14px 0, 21px 0, 7px 100%, 0 100%);
    }
  }
}

@media (hover: hover) and (pointer: fine) {
  .am-deck__card:hover:not([aria-pressed='true'])::before {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0, transparent 46%),
      repeating-linear-gradient(90deg, rgba(224, 254, 255, 0.5) 0 1px, transparent 1px 5px) right 12px bottom 6px /
        36px 4px no-repeat,
      linear-gradient(90deg, rgba(96, 192, 255, 0.48) 0%, rgba(28, 102, 236, 0.64) 65%, rgba(13, 54, 174, 0.76) 100%);
    box-shadow:
      inset 0 1px 0 #ffffff,
      inset 0 0 0 1px var(--am-cyan-2),
      5px 6px 0 rgba(5, 22, 94, 0.4);
  }
}

.am-deck__index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: var(--am-cyan-2);
  font-size: var(--am-fs-15);
  text-align: center;

  .is-selected & {
    color: var(--am-red);
  }
}

.am-deck__delta {
  display: inline-block;
  width: 6px;
  height: 8px;
  background: var(--am-red);
  clip-path: polygon(0 0, 100% 50%, 0 100%);
}

.am-deck__portrait {
  position: relative;
  display: grid;
  place-items: center;
  width: 58px;
  height: 58px;
  overflow: hidden;
  background: rgba(14, 62, 186, 0.78);
  box-shadow:
    inset 0 1px 0 rgba(214, 252, 255, 0.55),
    inset 0 0 0 1px rgba(164, 242, 255, 0.65),
    3px 3px 0 rgba(5, 22, 94, 0.38);
  color: var(--am-cyan-2);
  clip-path: polygon(0 0, calc(100% - 11px) 0, 100% 11px, 100% 100%, 0 100%);

  &.is-emblem {
    background: linear-gradient(145deg, #2178f2 0%, #0d3db4 100%);
    color: #ffffff;
  }

  .is-selected & {
    box-shadow:
      inset 0 0 0 2px var(--am-cobalt),
      3px 3px 0 var(--am-cyan);
  }

  img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 12%;
  }
}

.am-deck__caption {
  display: grid;
  gap: 2px;
  min-width: 0;

  strong {
    overflow: hidden;
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-15);
    font-weight: 900;
    letter-spacing: 0.02em;
    line-height: 1.2;
    text-overflow: ellipsis;
    text-shadow: var(--am-text-halo-sm);
    white-space: nowrap;
  }

  small {
    overflow: hidden;
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 700;
    text-overflow: ellipsis;
    text-shadow: var(--am-text-halo-sm);
    white-space: nowrap;
  }

  .is-selected & {
    strong {
      color: var(--am-ink);
      text-shadow: none;
    }

    small {
      color: var(--am-ink-2);
      text-shadow: none;
    }
  }
}

.am-deck__pages {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-right: 22px;
  color: #ffffff;
  font-size: var(--am-fs-13);

  > .am-num {
    padding: 4px 12px;
    background: rgba(7, 30, 110, 0.56);
    box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.48);
  }

  .am-btn {
    min-height: 34px;
    padding: 0 10px;
  }
}

.am-deck__track {
  position: relative;
  height: 5px;
  margin-right: 22px;
  background: rgba(7, 30, 110, 0.56);
  box-shadow: inset 0 0 0 1px rgba(158, 240, 255, 0.42);
  transform: skewX(var(--am-skew));
  overflow: hidden;

  span {
    display: block;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, var(--am-cyan), #ffffff);
    transform-origin: left center;
    transition: transform 240ms var(--am-ease-out);
  }
}

/* ── 右：一体高画幅立绘舞台 ─────────────────────── */
.am-deck__main {
  position: relative;
  min-width: 0;
  overflow: hidden;
}

.am-deck__visual {
  position: absolute;
  inset: 0;
}

.am-deck__art {
  position: absolute;
  top: -108px;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  background: radial-gradient(120% 90% at 62% 26%, #2484f6 0%, #134fd4 48%, #0a2890 88%);
  clip-path: polygon(0 0, 100% 0, 100% 100%, 144px 100%);

  /* 下半皇家深海蓝护航渐隐（不压黑，同时确保亮色立绘下台词与简介高可读） */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      180deg,
      rgba(14, 70, 200, 0) 34%,
      rgba(9, 38, 136, 0.74) 68%,
      rgba(7, 28, 106, 0.94) 100%
    );
    pointer-events: none;
  }
}

.am-deck__art-img,
.am-deck__art-ghost,
.am-deck__poster {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.am-deck__art-img,
.am-deck__art-ghost {
  object-fit: cover;
  object-position: var(--art-focus, 50% 30%);
}

.am-deck__art-ghost {
  opacity: 0;
  filter: brightness(0) invert(86%) sepia(42%) saturate(1800%) hue-rotate(152deg);
  pointer-events: none;
}

.am-identity-deck[data-motion='full'] {
  .am-deck__art-img {
    animation:
      am-deck-cutin 260ms var(--am-ease-out) both,
      am-deck-drift 18s ease-in-out 260ms infinite alternate;
  }

  .am-deck__poster {
    animation: am-deck-cutin 260ms var(--am-ease-out) both;
  }

  .am-deck__plate-tag {
    animation: am-deck-tag-in 240ms var(--am-ease-out) 50ms backwards;
  }

  .am-deck__plate strong {
    animation: am-deck-plate-in 280ms var(--am-ease-out) 80ms backwards;
  }

  .am-deck__dossier > * {
    animation: am-deck-rise 260ms var(--am-ease-out) backwards;
    animation-delay: 130ms;
  }

  .am-deck__dossier > :nth-child(2) {
    animation-delay: 170ms;
  }

  .am-deck__dossier > :nth-child(3) {
    animation-delay: 210ms;
  }

  .am-deck__dossier > :nth-child(4) {
    animation-delay: 250ms;
  }

  .am-deck__art-ghost {
    animation: am-deck-ghost 240ms var(--am-ease-out) both;
  }

  .am-deck__numeral {
    animation: am-deck-num-in 320ms var(--am-ease-out) both;
  }
}

@keyframes am-deck-drift {
  from {
    transform: scale(1);
  }
  to {
    transform: scale(1.05) translate(-1%, 0.6%);
  }
}

@keyframes am-deck-tag-in {
  from {
    opacity: 0;
    transform: skewX(var(--am-skew)) translateY(-12px);
  }
}

@keyframes am-deck-plate-in {
  from {
    opacity: 0;
    transform: skewX(var(--am-skew)) translateX(-42px);
  }
}

@keyframes am-deck-rise {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

@keyframes am-deck-cutin {
  from {
    opacity: 0.35;
    transform: translateX(22px) scale(1.02);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes am-deck-ghost {
  0% {
    opacity: 0.68;
    transform: translate(18px, -6px) scale(1.02);
  }
  100% {
    opacity: 0;
    transform: none;
  }
}

@keyframes am-deck-num-in {
  from {
    opacity: 0;
    transform: translateX(24px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.am-deck__card-sheen {
  inset: 4px 0;

  i {
    background: linear-gradient(90deg, transparent, rgba(31, 229, 247, 0.34) 50%, transparent);
    animation-duration: 3.4s;
    animation-delay: 0.3s;
  }
}

.am-deck__glint {
  position: absolute;
  top: -10%;
  bottom: 20%;
  left: 0;
  z-index: 1;
  width: 22%;
  background: linear-gradient(90deg, transparent, rgba(214, 252, 255, 0.22) 50%, transparent);
  transform: translateX(-120%) skewX(-24deg);
  pointer-events: none;
  animation: am-deck-glint 6.5s cubic-bezier(0.5, 0, 0.3, 1) 1.2s infinite;
}

@keyframes am-deck-glint {
  0% {
    transform: translateX(-120%) skewX(-24deg);
  }
  35%,
  100% {
    transform: translateX(560%) skewX(-24deg);
  }
}

.am-deck__speed {
  position: absolute;
  inset: 0 -30% 0 0;
  background: repeating-linear-gradient(-66deg, transparent 0 34px, rgba(224, 254, 255, 0.46) 34px 36px, transparent 36px 90px);
  opacity: 0;
  animation: am-deck-speed 420ms var(--am-ease-out) both;
}

@keyframes am-deck-speed {
  0% {
    opacity: 0.88;
    transform: translateX(-10%);
  }
  100% {
    opacity: 0;
    transform: translateX(8%);
  }
}

.am-deck__numeral {
  position: absolute;
  top: 12px;
  right: 22px;
  z-index: 1;
  font-size: var(--am-fs-180);
  -webkit-text-stroke: 2px rgba(214, 252, 255, 0.45);
  pointer-events: none;
}

.am-deck__hud {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.am-deck__hud-tag {
  position: absolute;
  top: 14px;
  left: 28px;
  z-index: 1;
  padding: 2px 10px;
  background: rgba(10, 44, 152, 0.72);
  box-shadow:
    inset 0 1px 0 rgba(224, 254, 255, 0.45),
    inset 0 0 0 1px rgba(164, 242, 255, 0.6);
  color: #ffffff;
  font-size: var(--am-fs-10);
  letter-spacing: 0.2em;
  pointer-events: none;
  transform: skewX(var(--am-skew));
}

.am-deck__slash {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  pointer-events: none;
}

.am-deck__slash-beam {
  position: absolute;
  top: -10%;
  bottom: -10%;
  left: 0;
  width: 24%;
  clip-path: polygon(42% 0, 56% 0, 14% 100%, 0 100%);
  transform: translateX(-140%);
  animation: am-deck-slash-sweep 300ms var(--am-ease-out) both;
}

.am-deck__slash-beam--cyan {
  background: linear-gradient(180deg, #dcfeff, var(--am-cyan));
}

.am-deck__slash-beam--white {
  width: 14%;
  background: #ffffff;
  animation-delay: 35ms;
}

@keyframes am-deck-slash-sweep {
  0% {
    opacity: 0.92;
    transform: translateX(-80%);
  }
  80% {
    opacity: 0.65;
  }
  100% {
    opacity: 0;
    transform: translateX(520%);
  }
}

.am-deck__art-fallback {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 14px;
  padding: 24px 24px 28%;
  color: #ffffff;
  text-align: center;

  span {
    font-size: var(--am-fs-14);
    font-weight: 800;
    letter-spacing: 0.08em;
  }
}

/* 底部深海蔚蓝斜切舞台托带：不拆成白卡片，与原画光影融为一体 */
.am-deck__band {
  position: absolute;
  inset: auto 0 0 0;
  z-index: 2;
  height: 304px;
  background:
    repeating-linear-gradient(-14deg, rgba(196, 252, 255, 0.06) 0 1px, transparent 1px 9px),
    linear-gradient(180deg, rgba(16, 70, 198, 0.84) 0%, rgba(10, 44, 150, 0.94) 42%, rgba(7, 28, 108, 0.98) 100%);
  clip-path: polygon(0 6%, 100% 24%, 100% 100%, 42px 100%, 0 calc(100% - 42px));

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, var(--am-red) 0 16%, #ffffff 16% 36%, var(--am-cyan) 36% 82%, rgba(196, 252, 255, 0.45) 100%);
    clip-path: polygon(0 6%, 100% 24%, 100% calc(24% + 3.5px), 0 calc(6% + 3.5px));
  }
}

.am-deck__bottom {
  position: absolute;
  inset: auto 26px 22px 26px;
  z-index: 3;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: end;
  gap: 18px;
}

.am-deck__lower {
  display: grid;
  gap: 10px;
  min-width: 0;
}

.am-deck__plate {
  display: grid;
  justify-items: start;
  gap: 7px;
  padding-bottom: 8px;
  pointer-events: none;

  strong {
    max-width: 100%;
    padding: 0 42px 0 28px;
    overflow: hidden;
    background:
      linear-gradient(90deg, var(--am-cobalt) 0 5px, transparent 5px) 8px 0 / 100% 100% no-repeat,
      var(--am-paper-2);
    color: var(--am-ink);
    font-family: var(--am-font-display);
    font-size: var(--am-fs-76);
    font-style: italic;
    font-weight: 900;
    line-height: 1.1;
    letter-spacing: 0.01em;
    text-overflow: ellipsis;
    white-space: nowrap;
    transform: skewX(var(--am-skew));
    box-shadow:
      8px 8px 0 var(--am-red),
      14px 14px 0 rgba(5, 22, 94, 0.56);
  }
}

.am-deck__plate-tag {
  padding: 4px 20px 4px 22px;
  background: linear-gradient(90deg, var(--am-red) 0 6px, var(--am-cyan) 6px);
  box-shadow: 4px 4px 0 rgba(5, 22, 94, 0.48);
  color: var(--am-ink);
  font-family: var(--am-font-display);
  font-size: var(--am-fs-14);
  font-weight: 900;
  letter-spacing: 0.12em;
  transform: skewX(var(--am-skew));
}

.am-deck__dossier {
  display: grid;
  gap: 8px;
  min-width: 0;
}

.am-deck__quote {
  margin: 0;
  padding: 8px 16px 8px 14px;
  background:
    linear-gradient(90deg, #ffffff 0 4px, transparent 4px),
    linear-gradient(90deg, rgba(7, 30, 112, 0.88) 0%, rgba(12, 52, 166, 0.72) 78%, transparent 100%);
  box-shadow: inset 0 1px 0 rgba(196, 252, 255, 0.34);
  color: #ffffff;
  font-family: var(--am-font-display);
  font-size: var(--am-fs-15);
  font-weight: 900;
  line-height: 1.45;
  text-shadow: var(--am-text-halo-sm);

  > span {
    display: block;
  }
}

.am-deck__desc {
  margin: 0;
  color: #ffffff;
  font-size: var(--am-fs-13);
  font-weight: 600;
  line-height: 1.6;
  text-shadow: 0 1.5px 3px rgba(4, 16, 74, 0.82);
}

.am-deck__passive {
  position: relative;
  isolation: isolate;
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  justify-self: start;
  gap: 4px 10px;
  margin: 0;
  padding: 6px 15px 6px 12px;
  filter: drop-shadow(3px 4px 0 rgba(5, 22, 94, 0.42));

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border: 1px solid rgba(164, 242, 255, 0.66);
    border-left: 3.5px solid var(--am-cyan);
    background:
      linear-gradient(
          to top right,
          transparent calc(50% - 1px),
          rgba(164, 242, 255, 0.66) calc(50% - 1px) calc(50% + 0.5px),
          transparent calc(50% + 0.5px)
        )
        right 0 top 0 / 10px 10px no-repeat,
      linear-gradient(90deg, rgba(24, 98, 232, 0.86) 0%, rgba(11, 48, 160, 0.9) 100%);
    background-origin: border-box;
    box-shadow: inset 0 1px 0 rgba(224, 254, 255, 0.42);
    clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
    pointer-events: none;
  }

  strong {
    color: #ffffff;
    font-family: var(--am-font-display);
    font-size: var(--am-fs-15);
    font-weight: 900;
    text-shadow: var(--am-text-halo-sm);
  }

  em {
    color: var(--am-text-2);
    font-size: var(--am-fs-12);
    font-style: normal;
  }
}

.am-deck__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 8px;
  margin: 0;

  div {
    display: inline-flex;
    align-items: baseline;
    gap: 6px;
    min-width: 0;
    padding: 3px 10px;
    background: rgba(12, 54, 174, 0.78);
    box-shadow:
      inset 0 1px 0 rgba(214, 252, 255, 0.4),
      inset 0 0 0 1px rgba(158, 240, 255, 0.5),
      3px 3px 0 rgba(5, 22, 94, 0.38);
    transform: skewX(var(--am-skew-soft));
  }

  div.is-pos {
    background: rgba(16, 74, 206, 0.84);
    box-shadow:
      inset 0 1px 0 rgba(232, 254, 255, 0.58),
      inset 0 0 0 1px rgba(176, 250, 255, 0.68),
      3px 3px 0 rgba(5, 22, 94, 0.4);

    dd {
      color: var(--am-cyan-2);
    }
  }

  div.is-neg {
    background: rgba(136, 20, 68, 0.78);
    box-shadow:
      inset 0 1px 0 rgba(255, 198, 210, 0.42),
      inset 0 0 0 1px rgba(255, 152, 174, 0.7),
      3px 3px 0 rgba(5, 22, 94, 0.4);

    dd {
      color: #ffc8d4;
    }
  }

  div.is-rank {
    box-shadow:
      inset 0 1px 0 rgba(236, 251, 104, 0.55),
      inset 0 0 0 1px rgba(236, 251, 104, 0.68),
      3px 3px 0 rgba(5, 22, 94, 0.4);

    dd {
      color: var(--am-lime);
    }
  }

  dt {
    color: var(--am-text-2);
    font-size: var(--am-fs-11);
    font-weight: 700;
    letter-spacing: 0.04em;
  }

  dd {
    margin: 0;
    color: #ffffff;
    font-size: var(--am-fs-14);
    line-height: 1.15;
  }
}

.am-deck__confirm {
  min-height: 48px;
  padding-inline: 30px;
}

.am-deck__foot {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 8px 4px 4px;
  border-top: 0;
  background: none;
}

.am-deck__hint {
  position: relative;
  isolation: isolate;
  padding: 6px 18px 6px 24px;
  color: var(--am-text-2);
  font-size: var(--am-fs-12);
  font-weight: 700;
  letter-spacing: 0.08em;
  filter: drop-shadow(3px 3px 0 rgba(4, 18, 82, 0.4));

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    border: 1px solid rgba(164, 242, 255, 0.58);
    background:
      linear-gradient(
          to bottom right,
          transparent calc(50% - 1px),
          rgba(164, 242, 255, 0.58) calc(50% - 1px) calc(50% + 0.5px),
          transparent calc(50% + 0.5px)
        )
        left 0 top 0 / 16px 100% no-repeat,
      linear-gradient(135deg, rgba(8, 34, 124, 0.86) 0%, rgba(16, 74, 206, 0.78) 100%);
    background-origin: border-box;
    box-shadow: inset 0 1px 0 rgba(210, 252, 255, 0.36);
    clip-path: polygon(16px 0, 100% 0, 100% 100%, 0 100%);
    pointer-events: none;
  }
}

.am-identity-deck[data-motion='reduced'] {
  .am-btn::before,
  .am-chip::before,
  .am-deck__card,
  .am-deck__card::before {
    transition: none;
  }
}

@media (max-width: 1220px) {
  .am-deck__plate strong {
    font-size: var(--am-fs-56);
  }
}

@media (max-width: 1040px) {
  .am-deck__stage {
    grid-template-columns: minmax(0, 1fr);
    min-height: 0;
  }

  .am-deck__roster {
    padding: 8px 4px 12px;
    box-shadow: none;
  }

  .am-deck__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 12px;
    margin-right: 0;

    li {
      transform: none;
    }
  }

  .am-deck__card {
    width: 100%;
    padding-right: 12px;

    .is-selected & {
      transform: translateX(3px);
    }
  }

  .am-deck__main {
    min-height: 500px;
  }

  .am-deck__art {
    left: 0;
    top: 0;
    clip-path: none;
  }

  .am-deck__hud-tag {
    left: 16px;
  }

  .am-deck__plate strong {
    font-size: var(--am-fs-46);
  }

  .am-deck__bottom {
    inset: auto 20px 20px 20px;
  }

  .am-deck__roster-head,
  .am-deck__pages,
  .am-deck__track {
    padding-right: 0;
    margin-right: 0;
  }
}

@media (max-width: 640px) {
  .am-deck__roster {
    gap: 9px;
    padding: 12px 14px;
  }

  .am-deck__roster-head {
    gap: 8px;
  }

  .am-deck__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 5px 8px;
  }

  .am-deck__card {
    grid-template-columns: 24px 40px minmax(0, 1fr);
    gap: 6px;
    height: 56px;
    padding: 0 8px 0 4px;

    .is-selected & {
      transform: translateX(2px);
    }
  }

  .am-deck__index {
    font-size: var(--am-fs-12);
  }

  .am-deck__portrait {
    width: 40px;
    height: 40px;
    clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
  }

  .am-deck__caption {
    gap: 1px;

    strong {
      font-size: var(--am-fs-13);
    }

    small {
      font-size: var(--am-fs-10);
    }
  }

  .am-deck__main {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    min-height: 0;
    padding: 216px 14px 14px;
    background: #082486;
  }

  .am-deck__art {
    bottom: auto;
    height: 332px;
  }

  .am-deck__band {
    top: 236px;
    height: auto;
  }

  .am-deck__bottom {
    position: relative;
    inset: auto;
    grid-template-columns: minmax(0, 1fr);
    justify-items: stretch;
    gap: 8px;
  }

  .am-deck__lower {
    gap: 7px;
  }

  .am-deck__confirm {
    justify-self: end;
    min-height: 42px;
    padding-inline: 22px;
  }

  .am-deck__plate {
    padding-bottom: 6px;

    strong {
      font-size: var(--am-fs-34);
      padding: 0 26px 0 18px;
      box-shadow:
        6px 6px 0 var(--am-red),
        10px 10px 0 rgba(5, 22, 94, 0.56);
    }
  }

  .am-deck__quote {
    font-size: var(--am-fs-14);
  }

  .am-deck__numeral {
    font-size: var(--am-fs-140);
  }

  .am-deck__gender {
    min-height: 32px;
    padding: 0 11px;
  }

  .am-deck__foot {
    padding: 12px 14px 16px;
  }
}
</style>
