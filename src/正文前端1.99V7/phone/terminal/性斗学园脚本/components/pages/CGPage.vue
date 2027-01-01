<template>
  <div class="cg-page">
    <svg v-if="isDocked" class="shittim-frame-defs" width="0" height="0" aria-hidden="true">
      <defs>
        <path :id="frameUid + '-corner'" d="M2 16V6l4-4h10M5 15V8l3-3h7" fill="none" stroke="currentColor" stroke-width="1.1" vector-effect="non-scaling-stroke" />
        <g :id="frameUid + '-lock'" fill="none" stroke="currentColor" stroke-linejoin="round">
          <path d="M8.5 11V8a5.5 5.5 0 0 1 11 0v3" stroke-width="1.6" />
          <path d="M6 11h16v10l-3 3H6Z" fill="#385781" stroke-width="1.2" />
          <path d="M14 15v5" stroke-width="2" stroke-linecap="round" /><circle cx="14" cy="15.5" r="1.6" fill="#d6faff" />
        </g>
      </defs>
    </svg>
    <template v-if="handheld">
      <HandsetSplit>
        <template #tools>
          <SkylinkModuleHeader title="记忆档案馆">
            已收藏 {{ getTotalUnlockedCount }} / {{ getTotalCGCount }}
          </SkylinkModuleHeader>
          <div class="hs-controls roll-filters">
            <label>分类
              <select v-model="currentCategory">
                <option v-for="tab in categories" :key="tab.key" :value="tab.key">{{ tab.label }} · {{ getCategoryCount(tab.key) }}</option>
              </select>
            </label>
            <button class="hs-key" type="button" :aria-pressed="showOnlyUnlocked" @click="showOnlyUnlocked = !showOnlyUnlocked">
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path v-if="showOnlyUnlocked" d="m5 10 3 3 7-7"/></svg>
              仅已解锁
            </button>
          </div>
          <TerminalSearch v-model="query" hint="搜索角色" :count="mobileRolls.length" />
        </template>
        <div class="roll-list">
          <details v-for="roll in mobileRolls" :key="roll.name" :open="mobileRolls.length === 1">
            <summary>
              <img :src="getAvatarUrl(roll.name)" alt="" loading="lazy" @error="handleImageError" />
              <b>{{ roll.name }}</b><span>{{ roll.unlocked }} / {{ roll.count }}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 8 7 8 7-8" fill="none" stroke="currentColor" stroke-width="2"/></svg>
            </summary>
            <div class="roll-prints">
              <button v-for="(cg,index) in roll.images" :key="getCGSlotKey(cg.genderKey,cg.resultKey,cg.id,cg.imageIndex)"
                type="button" :disabled="!isCGImageUnlocked(cg)" @click="handleCGImageClick(cg)">
                <span>
                  <img v-if="isCGImageUnlocked(cg)" :src="getCGImageUrl(cg)" alt="" loading="lazy" @error="handleCGImageError" />
                  <svg v-else viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                    <path d="M8 11V8a6 6 0 0 1 12 0v3M6 11h16v10l-3 3H6ZM14 16v4" />
                  </svg>
                  <small>{{ String(index + 1).padStart(2,'0') }}</small>
                </span>
                {{ isCGImageUnlocked(cg) ? cg.name : '未解锁' }}
              </button>
            </div>
          </details>
          <p v-if="!mobileRolls.length">{{ query ? '没有匹配的角色' : '暂无收藏' }}</p>
        </div>
        <details v-if="getTotalUnlockedCount" class="roll-manage" @toggle="confirmResetVisible = false">
          <summary>管理收藏</summary>
          <button v-if="!confirmResetVisible" type="button" class="hs-key hs-danger" @click="confirmResetVisible = true">清空全部解锁记录</button>
          <template v-else>
            <p>清空全部 {{ getTotalUnlockedCount }} 张的解锁记录？</p>
            <button class="hs-key" type="button" :disabled="resettingCGs" @click="confirmResetVisible = false">取消</button>
            <button class="hs-key hs-danger" type="button" :disabled="resettingCGs" @click="handleConfirmResetAllCGs">确认清空</button>
          </template>
        </details>
      </HandsetSplit>
      <section v-if="modalCG" class="photo-light" role="dialog" aria-modal="true" :aria-label="modalCG.name" :class="{ 'is-zoom': magnified }">
        <nav aria-label="查看收藏">
          <button type="button" class="hs-key" @click="closeModal">返回图库</button>
          <span>{{ detailCGIndex + 1 }} / {{ detailCGList.length }}</span>
          <button type="button" class="hs-key" @click="magnified = !magnified">{{ magnified ? '适应' : '放大' }}</button>
        </nav>
        <div :key="getModalImageUrl()" class="photo-paper" @pointerdown="startPhoto" @pointerup="finishPhoto" @pointercancel="photoStart = null">
          <img :src="getModalImageUrl()" :alt="modalCG.name" draggable="false" @error="handleModalImageError" />
        </div>
        <div class="photo-notes">
          <b>{{ modalCG.name }}</b> · {{ modalCG.characterName }}
          <p v-if="modalCG.description">{{ modalCG.description }}</p>
        </div>
        <footer>
          <button type="button" class="hs-key" :disabled="!canShowPreviousCG" @click="showPreviousCG">上一张</button>
          <button type="button" class="hs-key" :disabled="!canShowNextCG" @click="showNextCG">下一张</button>
        </footer>
      </section>
    </template>
    <template v-else>
    <SkylinkModuleHeader title="记忆档案馆">
      已收藏 {{ getTotalUnlockedCount }} / {{ getTotalCGCount }}
    </SkylinkModuleHeader>
    <div class="category-tabs">
      <button
        v-for="category in categories"
        :key="category.key"
        class="category-tab"
        :class="{ active: currentCategory === category.key }"
        @click="currentCategory = category.key"
      >
        <i :class="category.icon"></i>
        <span>{{ category.label }}</span>
        <span class="count-badge">{{ getCategoryCount(category.key) }}</span>
      </button>
    </div>
    <div v-if="!modalCG" class="cg-content">
      <div class="character-selector" v-if="currentCategory !== 'all'">
        <div class="section-header">
          <i class="fas fa-user"></i>
          <span>选择角色</span>
        </div>
        <div class="character-list">
          <button
            v-for="char in availableCharacters"
            :key="char"
            class="character-btn"
            :class="{ active: selectedCharacter === char }"
            @click="selectedCharacter = char"
          >
            <div class="char-avatar">
              <img :src="getAvatarUrl(char)" :alt="char" @error="handleImageError($event)" class="avatar-img" />
            </div>
            <span class="char-name">{{ char }}</span>
            <span class="unlock-badge" v-if="getCharacterUnlockCount(char) > 0">
              {{ getCharacterUnlockCount(char) }}
            </span>
          </button>
        </div>
      </div>
      <template v-if="currentCategory === 'all'">
        <TerminalSearch v-model="query" hint="按角色名查找" :count="filteredCharactersWithCGs.length" />
        <div class="cg-filter-toolbar">
          <label class="unlock-filter-checkbox">
            <input type="checkbox" v-model="showOnlyUnlocked" />
            <span class="checkbox-custom"></span>
            <span class="checkbox-label">仅显示已解锁</span>
          </label>
          <div v-if="getTotalUnlockedCount > 0" class="cg-reset-controls">
            <button
              v-if="!confirmResetVisible"
              type="button"
              class="cg-reset-btn"
              @click="confirmResetVisible = true"
            >
              <svg class="cg-reset-plate" viewBox="0 0 112 28" preserveAspectRatio="none" aria-hidden="true">
                <polygon
                  points="7,1 111,1 105,27 1,27"
                  fill="var(--cg-reset-fill)"
                  stroke="var(--cg-reset-stroke)"
                  stroke-width="1.2"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <svg class="cg-reset-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M2.5 4.2h11M5.8 4.2V2.9c0-.5.4-.9.9-.9h2.6c.5 0 .9.4.9.9v1.3M4.2 4.2l.7 9.1c.1.6.5 1 1.1 1h4c.6 0 1-.4 1.1-1l.7-9.1M6.8 6.8v4.6M9.2 6.8v4.6"
                  stroke="currentColor"
                  stroke-width="1.35"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              <span class="cg-reset-label">清空图鉴</span>
            </button>
            <div v-else class="cg-reset-confirm-bar">
              <svg class="cg-reset-plate" viewBox="0 0 280 34" preserveAspectRatio="none" aria-hidden="true">
                <polygon
                  points="8,1 279,1 272,33 1,33"
                  fill="var(--cg-reset-bar-fill)"
                  stroke="var(--cg-reset-stroke)"
                  stroke-width="1.2"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <svg class="cg-reset-alert-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 2.1 14.2 13a.8.8 0 0 1-.7 1.2H2.5a.8.8 0 0 1-.7-1.2L8 2.1Z"
                  stroke="currentColor"
                  stroke-width="1.35"
                  stroke-linejoin="round"
                />
                <path d="M8 6.1v3.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
                <circle cx="8" cy="11.6" r="0.85" fill="currentColor" />
              </svg>
              <span class="cg-reset-confirm-text">清空本角色卡全部 CG 记录？</span>
              <button
                type="button"
                class="cg-reset-confirm-btn"
                :disabled="resettingCGs"
                @click="handleConfirmResetAllCGs"
              >
                <svg class="cg-reset-plate" viewBox="0 0 76 24" preserveAspectRatio="none" aria-hidden="true">
                  <polygon
                    points="5,1 75,1 71,23 1,23"
                    fill="var(--cg-reset-danger-fill)"
                    stroke="var(--cg-reset-danger-stroke)"
                    stroke-width="1.1"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <span class="cg-reset-label">{{ resettingCGs ? '清空中...' : '确认清空' }}</span>
              </button>
              <button
                type="button"
                class="cg-reset-cancel-btn"
                :disabled="resettingCGs"
                @click="confirmResetVisible = false"
              >
                <svg class="cg-reset-plate" viewBox="0 0 56 24" preserveAspectRatio="none" aria-hidden="true">
                  <polygon
                    points="5,1 55,1 51,23 1,23"
                    fill="var(--cg-reset-cancel-fill)"
                    stroke="var(--cg-reset-cancel-stroke)"
                    stroke-width="1.1"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <span class="cg-reset-label">取消</span>
              </button>
            </div>
          </div>
        </div>

        <p v-if="!filteredCharactersWithCGs.length" class="album-empty">
          {{ query ? '没有匹配的角色' : '还没有收藏的画面' }}
        </p>
        <div v-for="char in filteredCharactersWithCGs" :key="char" class="character-section">
          <div class="character-section-header" role="button" tabindex="0" :aria-expanded="!isCharacterCollapsed(char)"
            @keydown.enter.prevent="toggleCharacterCollapse(char)" @keydown.space.prevent="toggleCharacterCollapse(char)"
            @click="toggleCharacterCollapse(char)">
            <div class="char-avatar-small">
              <img :src="getAvatarUrl(char)" :alt="char" @error="handleImageError($event)" class="avatar-img" />
            </div>
            <span class="char-section-name">{{ char }}</span>
            <span class="count-badge">{{ getCharacterUnlockCount(char) }} / {{ getCharacterCGCount(char) }}</span>
            <i class="fas collapse-icon" :class="isCharacterCollapsed(char) ? 'fa-chevron-down' : 'fa-chevron-up'"></i>
          </div>
          <div v-if="!isCharacterCollapsed(char)" class="cg-grid">
            <div
              v-for="cg in getCharacterCGs(char)"
              :key="getCGSlotKey(cg.genderKey, cg.resultKey, cg.id, cg.imageIndex)"
              class="cg-item"
              :class="{
                locked: !isCGImageUnlocked(cg),
                unlocked: isCGImageUnlocked(cg),
              }"
              @click="handleCGImageClick(cg)"
            >
              <div class="cg-thumbnail">
                <img
                  v-if="isCGImageUnlocked(cg)"
                  :src="getCGImageUrl(cg)"
                  :alt="cg.name"
                  @error="handleCGImageError($event)"
                  class="cg-img"
                />
                <div v-else class="locked-overlay">
                  <svg v-if="isDocked" class="shittim-photo-lock" viewBox="0 0 28 28" aria-hidden="true"><use :href="'#' + frameUid + '-lock'" /></svg>
                  <i v-else class="fas fa-lock"></i>
                </div>
                <template v-if="isDocked">
                  <svg v-for="corner in frameCorners" :key="corner" class="shittim-photo-corner" :class="corner" viewBox="0 0 18 18" aria-hidden="true">
                    <use :href="'#' + frameUid + '-corner'" />
                  </svg>
                </template>
              </div>
              <div class="cg-info">
                <span class="cg-name">{{
                  isCGImageUnlocked(cg) ? cg.name : '???'
                }}</span>
              </div>
            </div>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="section-header">
          <i class="fas fa-images"></i>
          <span>{{ getCategoryLabel(currentCategory) }}</span>
          <span class="count-badge">{{ getFilteredUnlockedCount }} / {{ getCategoryTotalCount }}</span>
        </div>
        <div class="cg-filter-toolbar">
          <label class="unlock-filter-checkbox">
            <input type="checkbox" v-model="showOnlyUnlocked" />
            <span class="checkbox-custom"></span>
            <span class="checkbox-label">仅显示已解锁</span>
          </label>
          <div v-if="getTotalUnlockedCount > 0" class="cg-reset-controls">
            <button
              v-if="!confirmResetVisible"
              type="button"
              class="cg-reset-btn"
              @click="confirmResetVisible = true"
            >
              <svg class="cg-reset-plate" viewBox="0 0 112 28" preserveAspectRatio="none" aria-hidden="true">
                <polygon
                  points="7,1 111,1 105,27 1,27"
                  fill="var(--cg-reset-fill)"
                  stroke="var(--cg-reset-stroke)"
                  stroke-width="1.2"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <svg class="cg-reset-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M2.5 4.2h11M5.8 4.2V2.9c0-.5.4-.9.9-.9h2.6c.5 0 .9.4.9.9v1.3M4.2 4.2l.7 9.1c.1.6.5 1 1.1 1h4c.6 0 1-.4 1.1-1l.7-9.1M6.8 6.8v4.6M9.2 6.8v4.6"
                  stroke="currentColor"
                  stroke-width="1.35"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              <span class="cg-reset-label">清空图鉴</span>
            </button>
            <div v-else class="cg-reset-confirm-bar">
              <svg class="cg-reset-plate" viewBox="0 0 280 34" preserveAspectRatio="none" aria-hidden="true">
                <polygon
                  points="8,1 279,1 272,33 1,33"
                  fill="var(--cg-reset-bar-fill)"
                  stroke="var(--cg-reset-stroke)"
                  stroke-width="1.2"
                  vector-effect="non-scaling-stroke"
                />
              </svg>
              <svg class="cg-reset-alert-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M8 2.1 14.2 13a.8.8 0 0 1-.7 1.2H2.5a.8.8 0 0 1-.7-1.2L8 2.1Z"
                  stroke="currentColor"
                  stroke-width="1.35"
                  stroke-linejoin="round"
                />
                <path d="M8 6.1v3.3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
                <circle cx="8" cy="11.6" r="0.85" fill="currentColor" />
              </svg>
              <span class="cg-reset-confirm-text">清空本角色卡全部 CG 记录？</span>
              <button
                type="button"
                class="cg-reset-confirm-btn"
                :disabled="resettingCGs"
                @click="handleConfirmResetAllCGs"
              >
                <svg class="cg-reset-plate" viewBox="0 0 76 24" preserveAspectRatio="none" aria-hidden="true">
                  <polygon
                    points="5,1 75,1 71,23 1,23"
                    fill="var(--cg-reset-danger-fill)"
                    stroke="var(--cg-reset-danger-stroke)"
                    stroke-width="1.1"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <span class="cg-reset-label">{{ resettingCGs ? '清空中...' : '确认清空' }}</span>
              </button>
              <button
                type="button"
                class="cg-reset-cancel-btn"
                :disabled="resettingCGs"
                @click="confirmResetVisible = false"
              >
                <svg class="cg-reset-plate" viewBox="0 0 56 24" preserveAspectRatio="none" aria-hidden="true">
                  <polygon
                    points="5,1 55,1 51,23 1,23"
                    fill="var(--cg-reset-cancel-fill)"
                    stroke="var(--cg-reset-cancel-stroke)"
                    stroke-width="1.1"
                    vector-effect="non-scaling-stroke"
                  />
                </svg>
                <span class="cg-reset-label">取消</span>
              </button>
            </div>
          </div>
        </div>

        <div class="section" v-if="filteredCGImages.length > 0">
          <div class="cg-grid">
            <div
              v-for="cg in filteredCGImages"
              :key="getCGSlotKey(cg.genderKey, cg.resultKey, cg.id, cg.imageIndex)"
              class="cg-item"
              :class="{
                locked: !isCGImageUnlocked(cg),
                unlocked: isCGImageUnlocked(cg),
              }"
              @click="handleCGImageClick(cg)"
            >
              <div class="cg-thumbnail">
                <img
                  v-if="isCGImageUnlocked(cg)"
                  :src="getCGImageUrl(cg)"
                  :alt="cg.name"
                  @error="handleCGImageError($event)"
                  class="cg-img"
                />
                <div v-else class="locked-overlay">
                  <svg v-if="isDocked" class="shittim-photo-lock" viewBox="0 0 28 28" aria-hidden="true"><use :href="'#' + frameUid + '-lock'" /></svg>
                  <i v-else class="fas fa-lock"></i>
                </div>
                <template v-if="isDocked">
                  <svg v-for="corner in frameCorners" :key="corner" class="shittim-photo-corner" :class="corner" viewBox="0 0 18 18" aria-hidden="true">
                    <use :href="'#' + frameUid + '-corner'" />
                  </svg>
                </template>
              </div>
              <div class="cg-info">
                <span class="cg-name">{{
                  isCGImageUnlocked(cg) ? cg.name : '???'
                }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="empty-state" v-else-if="getCategoryTotalCount > 0">
          <div class="empty-icon">
            <i class="fas fa-images"></i>
          </div>
          <p class="empty-title">暂无CG数据</p>
          <p class="empty-desc">
            {{ selectedCharacter ? `${selectedCharacter}的CG尚未解锁` : '请选择一个角色查看CG' }}
          </p>
        </div>
      </template>
    </div>

    <div v-else class="cg-detail-view">
      <div class="detail-page-header">
        <button class="detail-back-btn" @click="closeModal">
          <i class="fas fa-arrow-left"></i>
          <span>返回图库</span>
        </button>
        <span class="detail-counter">{{ detailCGIndex + 1 }} / {{ detailCGList.length }}</span>
      </div>

      <div class="modal-content cg-detail-card">
        <div class="modal-header">
          <h3>{{ modalCG?.name }}</h3>
          <span class="modal-character">{{ modalCG?.characterName }}</span>
        </div>
        <div class="modal-body">
          <div class="image-container">
            <img class="modal-cg-img" :src="getModalImageUrl()" :alt="modalCG?.name" @error="handleModalImageError" />
          </div>
          <div class="modal-description" v-if="modalCG">
            <p>{{ modalCG.description }}</p>
          </div>
        </div>
        <div class="cg-detail-footer">
          <button class="detail-nav-btn" :disabled="!canShowPreviousCG" @click="showPreviousCG">
            <i class="fas fa-chevron-left"></i>
            上一张
          </button>
          <button class="detail-nav-btn primary" :disabled="!canShowNextCG" @click="showNextCG">
            下一张
            <i class="fas fa-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useHandset } from '../handset';
import HandsetSplit from '../HandsetSplit.vue';
import { useShittimDockedContext } from '../shittim-ui/shittimContext';
import SkylinkModuleHeader from '../../../shared/SkylinkModuleHeader.vue';
import TerminalSearch from '../TerminalSearch.vue';
import { computed, onMounted, onUnmounted, ref, useId, watch } from 'vue';
import {
  clearAllCGUnlockRecords,
  getAllUnlockedCGKeysByCharacter,
  getCGCharacterName,
  getCGSlotKey,
  isCGSlotUnlocked,
  unlockCharacterCGKey,
  type CGGenderKey,
  type CGResultKey,
} from '../../../shared/cgUnlockStore';
import { CG_CONFIGS, type CGEvent } from '../../../战斗界面/data/cgConfig';
import { getNormalAvatarUrl } from '../../phone/backstreetAvatarSettings';

const { isDocked, triggerPulse } = useShittimDockedContext();
const frameUid = 'shittim-frame-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
const frameCorners = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const unlockedCGsByCharacter = ref<Record<string, Set<string>>>({});

const collapsedCharacters = ref<Set<string>>(new Set());

const showOnlyUnlocked = ref(false);
const confirmResetVisible = ref(false);
const resettingCGs = ref(false);

function isCharacterCollapsed(characterName: string): boolean {
  return collapsedCharacters.value.has(characterName);
}

function toggleCharacterCollapse(characterName: string) {
  if (collapsedCharacters.value.has(characterName)) {
    collapsedCharacters.value.delete(characterName);
  } else {
    collapsedCharacters.value.add(characterName);
  }
}

const categories = [
  { key: 'all', label: '全部', icon: 'fas fa-th' },
  { key: 'male_defeat', label: '男U战败', icon: 'fas fa-mars' },
  { key: 'male_victory', label: '男U战胜', icon: 'fas fa-trophy' },
  { key: 'female_defeat', label: '女U战败', icon: 'fas fa-venus' },
  { key: 'female_victory', label: '女U战胜', icon: 'fas fa-crown' },
];

const currentCategory = ref('all');
watch(currentCategory, () => triggerPulse('cyan'));
const selectedCharacter = ref<string | null>(null);
const modalCG = ref<FlattenedCGImage | null>(null);
const { handheld } = useHandset();
const magnified = ref(false);
let photoStart: { x: number; y: number } | null = null;
watch(modalCG, () => { magnified.value = false; });
function startPhoto(e: PointerEvent) {
  if (!magnified.value && e.isPrimary) photoStart = { x: e.clientX, y: e.clientY };
}
function finishPhoto(e: PointerEvent) {
  if (!photoStart || !e.isPrimary) return;
  const dx = e.clientX - photoStart.x;
  const dy = e.clientY - photoStart.y;
  photoStart = null;
  if (Math.abs(dx) > Math.max(41,Math.abs(dy) * 1.4)) dx > 0 ? showPreviousCG() : showNextCG();
}

interface FlattenedCGImage {
  id: string;
  name: string;
  description: string;
  imageName: string;
  imageIndex: number;
  characterName: string;
  genderKey: 'male' | 'female';
  resultKey: 'defeat' | 'victory';
}

const allCGImages = computed<FlattenedCGImage[]>(() => {
  const result: FlattenedCGImage[] = [];

  for (const config of CG_CONFIGS) {
    const processEvents = (events: CGEvent[], genderKey: 'male' | 'female', resultKey: 'defeat' | 'victory') => {
      for (const event of events) {
        for (let i = 0; i < event.images.length; i++) {
          result.push({
            id: event.id,
            name: event.name,
            description: event.description,
            imageName: event.images[i],
            imageIndex: i,
            characterName: config.characterName,
            genderKey,
            resultKey,
          });
        }
      }
    };

    processEvents(config.male.defeat, 'male', 'defeat');
    processEvents(config.male.victory, 'male', 'victory');
    processEvents(config.female.defeat, 'female', 'defeat');
    processEvents(config.female.victory, 'female', 'victory');
  }

  return result;
});

const availableCharacters = computed(() => {
  const chars = new Set<string>();
  for (const cg of allCGImages.value) {
    chars.add(cg.characterName);
  }
  return Array.from(chars).sort();
});

const query = ref('');
const mobileRolls = computed(() => {
  const entries = new Map<string, { name: string; images: FlattenedCGImage[]; unlocked: number; count: number }>();
  const match = query.value.trim().toLowerCase();
  for (const cg of allCGImages.value) {
    if (currentCategory.value !== 'all' && currentCategory.value !== cg.genderKey + '_' + cg.resultKey) continue;
    const name = cg.characterName;
    if (match && !name.toLowerCase().includes(match)) continue;
    let entry = entries.get(name);
    if (!entry) {
      entry = { name, images: [], unlocked: 0, count: 0 };
      entries.set(name, entry);
    }
    const unlocked = isCGImageUnlocked(cg);
    entry.count++;
    if (unlocked) entry.unlocked++;
    if (unlocked || !showOnlyUnlocked.value) entry.images.push(cg);
  }
  return [...entries.values()].filter(entry => entry.images.length).sort((a,b) => a.name.localeCompare(b.name,'zh-CN'));
});
const filteredCharactersWithCGs = computed(() => {
  const name = query.value.trim().toLowerCase();
  return availableCharacters.value.filter(char => char.toLowerCase().includes(name) && (
    !showOnlyUnlocked.value || allCGImages.value.some(cg => cg.characterName === char && isCGImageUnlocked(cg))
  ));
});

function getCharacterCGs(characterName: string): FlattenedCGImage[] {
  let cgs = allCGImages.value.filter(cg => cg.characterName === characterName);
  if (showOnlyUnlocked.value) {
    cgs = cgs.filter(cg => isCGImageUnlocked(cg));
  }
  return cgs;
}

function getCharacterCGCount(characterName: string): number {
  return getCharacterCGs(characterName).length;
}

const getCategoryTotalCount = computed(() => {
  let result = allCGImages.value;

  if (currentCategory.value !== 'all') {
    const [gender, outcome] = currentCategory.value.split('_');
    result = result.filter(cg => cg.genderKey === gender && cg.resultKey === outcome);
  }

  if (selectedCharacter.value) {
    result = result.filter(cg => cg.characterName === selectedCharacter.value);
  }

  return result.length;
});

const getTotalCGCount = computed(() => allCGImages.value.length);

const getTotalUnlockedCount = computed(() => {
  return allCGImages.value.filter(cg => isCGImageUnlocked(cg)).length;
});

const filteredCGImages = computed(() => {
  let result = allCGImages.value;

  if (currentCategory.value !== 'all') {
    const [gender, outcome] = currentCategory.value.split('_');
    result = result.filter(cg => cg.genderKey === gender && cg.resultKey === outcome);
  }

  if (selectedCharacter.value) {
    result = result.filter(cg => cg.characterName === selectedCharacter.value);
  }

  if (showOnlyUnlocked.value) {
    result = result.filter(cg => isCGImageUnlocked(cg));
  }

  return result;
});

const getFilteredUnlockedCount = computed(() => {
  return filteredCGImages.value.filter(cg => isCGImageUnlocked(cg)).length;
});

const detailCGList = computed<FlattenedCGImage[]>(() => {
  if (!modalCG.value) return [];

  const sourceList =
    currentCategory.value === 'all'
      ? allCGImages.value.filter(cg => cg.characterName === modalCG.value?.characterName)
      : filteredCGImages.value;

  return sourceList.filter(cg => isCGImageUnlocked(cg));
});

const detailCGIndex = computed(() => {
  if (!modalCG.value) return -1;
  return detailCGList.value.findIndex(
    cg =>
      cg.characterName === modalCG.value?.characterName &&
      cg.genderKey === modalCG.value?.genderKey &&
      cg.resultKey === modalCG.value?.resultKey &&
      cg.id === modalCG.value?.id &&
      cg.imageIndex === modalCG.value?.imageIndex,
  );
});

const canShowPreviousCG = computed(() => detailCGIndex.value > 0);
const canShowNextCG = computed(() => detailCGIndex.value >= 0 && detailCGIndex.value < detailCGList.value.length - 1);

async function loadUnlockedCGs() {
  const unlockMap = await getAllUnlockedCGKeysByCharacter();
  unlockedCGsByCharacter.value = Object.fromEntries(
    Object.entries(unlockMap).map(([characterName, cgKeys]) => [characterName, new Set(cgKeys)]),
  );
  console.info('[CG页面] 加载已解锁CG数量:', getTotalUnlockedCount.value);
}

async function handleConfirmResetAllCGs() {
  if (resettingCGs.value) return;
  resettingCGs.value = true;
  try {
    await clearAllCGUnlockRecords();
    unlockedCGsByCharacter.value = {};
    modalCG.value = null;
    confirmResetVisible.value = false;
    triggerPulse('cyan');
    if (typeof toastr !== 'undefined') {
      toastr.success('已清空全部 CG 解锁记录');
    }
  } finally {
    resettingCGs.value = false;
  }
}

async function unlockCGImage(cg: FlattenedCGImage) {
  const key = getCGSlotKey(cg.genderKey, cg.resultKey, cg.id, cg.imageIndex);
  const currentKeys = new Set(unlockedCGsByCharacter.value[cg.characterName] ?? []);

  if (!currentKeys.has(key)) {
    currentKeys.add(key);
    unlockedCGsByCharacter.value = {
      ...unlockedCGsByCharacter.value,
      [cg.characterName]: currentKeys,
    };
  }

  const unlockedNew = await unlockCharacterCGKey(cg.characterName, key);
  if (unlockedNew) {
    console.info('[CG页面] 解锁CG图片:', cg.characterName, key);
  }
}

function isCGImageUnlocked(cg: FlattenedCGImage): boolean {
  return isCGSlotUnlocked(
    unlockedCGsByCharacter.value[cg.characterName],
    cg.genderKey,
    cg.resultKey,
    cg.id,
    cg.imageIndex,
  );
}

function getCategoryCount(category: string): number {
  if (category === 'all') {
    return allCGImages.value.length;
  }
  const [gender, outcome] = category.split('_');
  return allCGImages.value.filter(cg => cg.genderKey === gender && cg.resultKey === outcome).length;
}

function getCategoryLabel(category: string): string {
  const cat = categories.find(c => c.key === category);
  return cat?.label || category;
}

function getCharacterUnlockCount(characterName: string): number {
  return allCGImages.value.filter(cg => cg.characterName === characterName && isCGImageUnlocked(cg)).length;
}

function getAvatarUrl(name: string): string {
  return getNormalAvatarUrl(name);
}

function getCGImageUrl(cg: FlattenedCGImage): string {
  const genderFolder = cg.genderKey === 'male' ? '男u' : '女u';
  const resultFolder = cg.resultKey === 'victory' ? '战胜事件' : '战败事件';
  return `https://img.vinsimage.org/性斗学园/cg/${cg.characterName}/${genderFolder}/${resultFolder}/${cg.imageName}`;
}

function getModalImageUrl(): string {
  if (!modalCG.value) return '';
  return getCGImageUrl(modalCG.value);
}

function handleImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  img.style.display = 'none';
  const parent = img.parentElement;
  if (parent && !parent.querySelector('.fallback-icon')) {
    const icon = document.createElement('i');
    icon.className = 'fas fa-user fallback-icon';
    parent.appendChild(icon);
  }
}

function handleCGImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  img.style.display = 'none';
  const parent = img.parentElement;
  if (parent && !parent.querySelector('.fallback-icon')) {
    const icon = document.createElement('i');
    icon.className = 'fas fa-image fallback-icon';
    parent.appendChild(icon);
  }
}

function handleModalImageError(event: Event) {
  const img = event.target as HTMLImageElement;
  img.style.display = 'none';
  const parent = img.parentElement;
  if (parent && !parent.querySelector('.modal-fallback')) {
    const fallback = document.createElement('div');
    fallback.className = 'modal-fallback';
    fallback.innerHTML = '<i class="fas fa-image"></i><p>图片加载失败</p>';
    parent.appendChild(fallback);
  }
}

function handleCGImageClick(cg: FlattenedCGImage) {
  if (!isCGImageUnlocked(cg)) {
    if (typeof toastr !== 'undefined') {
      toastr.info('该 CG 尚未解锁，请先在战斗中触发对应事件。');
    }
    return;
  }

  modalCG.value = cg;
}

function showPreviousCG() {
  if (!canShowPreviousCG.value) return;
  modalCG.value = detailCGList.value[detailCGIndex.value - 1] ?? modalCG.value;
}

function showNextCG() {
  if (!canShowNextCG.value) return;
  modalCG.value = detailCGList.value[detailCGIndex.value + 1] ?? modalCG.value;
}

function closeModal() {
  modalCG.value = null;
}

async function unlockCGImagesByLookup(
  cgId: string,
  imageIndex?: number,
  characterName?: string,
  genderKey?: CGGenderKey,
  resultKey?: CGResultKey,
) {
  const targetCharacterName = characterName ? (getCGCharacterName(characterName) ?? characterName) : undefined;
  const eventCGs = allCGImages.value.filter(cg => {
    if (cg.id !== cgId) {
      return false;
    }
    if (imageIndex !== undefined && cg.imageIndex !== imageIndex) {
      return false;
    }
    if (targetCharacterName && cg.characterName !== targetCharacterName) {
      return false;
    }
    if (genderKey && cg.genderKey !== genderKey) {
      return false;
    }
    if (resultKey && cg.resultKey !== resultKey) {
      return false;
    }
    return true;
  });

  for (const cg of eventCGs) {
    await unlockCGImage(cg);
  }
}

async function handleCGUnlockEvent(event: CustomEvent) {
  const cgId = event.detail?.cgId;
  const imageIndex = event.detail?.imageIndex;
  const characterName = event.detail?.characterName;
  const genderKey = event.detail?.genderKey as CGGenderKey | undefined;
  const resultKey = event.detail?.resultKey as CGResultKey | undefined;

  if (cgId !== undefined) {
    await unlockCGImagesByLookup(cgId, imageIndex, characterName, genderKey, resultKey);
  }
}

function handleCGUnlockRecordsUpdated() {
  void loadUnlockedCGs();
}

watch(
  availableCharacters,
  chars => {
    if (chars.length > 0 && !selectedCharacter.value) {
      selectedCharacter.value = chars[0];
    }
    if (chars.length > 0 && collapsedCharacters.value.size === 0) {
      chars.forEach(char => collapsedCharacters.value.add(char));
    }
  },
  { immediate: true },
);

onMounted(() => {
  void loadUnlockedCGs();

  window.addEventListener('cg-unlocked', handleCGUnlockEvent as unknown as EventListener);
  window.addEventListener('cg-unlock-records-updated', handleCGUnlockRecordsUpdated);

  const globalAny = window as any;
  globalAny.__cgUnlockImage = (
    cgId: string,
    imageIndex?: number,
    characterName?: string,
    genderKey?: CGGenderKey,
    resultKey?: CGResultKey,
  ) => unlockCGImagesByLookup(cgId, imageIndex, characterName, genderKey, resultKey);
});

onUnmounted(() => {
  window.removeEventListener('cg-unlocked', handleCGUnlockEvent as unknown as EventListener);
  window.removeEventListener('cg-unlock-records-updated', handleCGUnlockRecordsUpdated);
});
</script>

<style scoped lang="scss">
.cg-page {
  --cg-reset-fill: rgba(244, 50, 82, 0.09);
  --cg-reset-hover-fill: rgba(244, 50, 82, 0.18);
  --cg-reset-bar-fill: rgba(244, 50, 82, 0.1);
  --cg-reset-stroke: rgba(244, 50, 82, 0.45);
  --cg-reset-ink: #c71f3f;
  --cg-reset-danger-fill: #e12647;
  --cg-reset-danger-stroke: #ff6982;
  --cg-reset-cancel-fill: rgba(22, 56, 232, 0.08);
  --cg-reset-cancel-stroke: rgba(128, 150, 180, 0.42);
  padding: 12px 16px;
  overflow-y: auto;
  flex: 1;
  position: relative;
  padding-bottom: 80px; // 为底部导航栏留出空间
}

.category-tabs {
  display: flex;
  gap: 6px;
  overflow-x: auto;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);

  &::-webkit-scrollbar {
    height: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--sk-soft);
    border-radius: 2px;
  }
}

.category-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  color: var(--sk-muted);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;

  &:hover {
    background: var(--sk-soft);
    color: var(--sk-ink);
  }

  &.active {
    background: linear-gradient(135deg, rgba(236, 72, 153, 0.3), rgba(168, 85, 247, 0.3));
    border-color: rgba(236, 72, 153, 0.5);
    color: var(--sk-ink);
  }

  i {
    font-size: 11px;
  }

  .count-badge {
    padding: 2px 6px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 10px;
    font-size: 10px;
  }
}

.character-selector {
  margin-bottom: 16px;
}

.character-list {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 8px 0;

  &::-webkit-scrollbar {
    height: 4px;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--sk-soft);
    border-radius: 2px;
  }
}

.character-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 8px;
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  min-width: 70px;
  position: relative;

  &:hover {
    background: var(--sk-soft);
    transform: translateY(-2px);
  }

  &.active {
    background: linear-gradient(135deg, rgba(102, 126, 234, 0.2), rgba(102, 126, 234, 0.1));
    border-color: rgba(102, 126, 234, 0.4);
  }

  .char-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: rgba(102, 126, 234, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;

    .avatar-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .fallback-icon {
      font-size: 16px;
      color: var(--sk-violet);
    }
  }

  .char-name {
    font-size: 10px;
    color: var(--sk-ink);
    text-align: center;
    max-width: 60px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .unlock-badge {
    position: absolute;
    top: 4px;
    right: 4px;
    padding: 2px 5px;
    background: linear-gradient(135deg, #ec4899, #a855f7);
    border-radius: 8px;
    font-size: 9px;
    color: var(--sk-ink);
    font-weight: 600;
  }
}

.cg-content {
  flex: 1;
}

.section {
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--sk-ink);
  margin-bottom: 12px;

  i:first-child {
    color: var(--sk-pink);
  }

  .count-badge {
    margin-left: auto;
    padding: 2px 8px;
    background: var(--sk-soft);
    border-radius: 10px;
    font-size: 11px;
    font-weight: 500;
    color: var(--sk-muted);
  }
}

.main-header {
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  margin-bottom: 16px;
}

.character-section {
  margin-bottom: 24px;

  &:last-child {
    margin-bottom: 0;
  }
}

.character-section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  background: var(--sk-soft);
  border-radius: 12px;
  margin-bottom: 12px;
  cursor: pointer;
  transition: background 0.2s ease;

  &:hover {
    background: var(--sk-soft);
  }

  &:active {
    background: var(--sk-soft);
  }

  .char-avatar-small {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: rgba(102, 126, 234, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    flex-shrink: 0;

    .avatar-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  .char-section-name {
    font-size: 14px;
    font-weight: 600;
    color: var(--sk-ink);
  }

  .count-badge {
    margin-left: auto;
    padding: 3px 10px;
    background: rgba(236, 72, 153, 0.2);
    border-radius: 12px;
    font-size: 11px;
    color: var(--sk-ink);
  }

  .collapse-icon {
    color: var(--sk-muted);
    font-size: 12px;
    margin-left: 8px;
    transition: transform 0.2s ease;
    flex-shrink: 0;
  }
}

.cg-filter-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.unlock-filter-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 0;
  cursor: pointer;
  user-select: none;

  input[type='checkbox'] {
    display: none;
  }

  .checkbox-custom {
    width: 18px;
    height: 18px;
    border: 2px solid rgba(236, 72, 153, 0.5);
    border-radius: 4px;
    background: var(--sk-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s ease;
    flex-shrink: 0;

    &::after {
      content: '';
      width: 10px;
      height: 6px;
      border: 2px solid transparent;
      border-width: 0 0 2px 2px;
      transform: rotate(-45deg) translateY(-1px);
      opacity: 0;
      transition: opacity 0.2s ease;
    }
  }

  input[type='checkbox']:checked + .checkbox-custom {
    background: linear-gradient(135deg, rgba(236, 72, 153, 0.6), rgba(168, 85, 247, 0.6));
    border-color: rgba(236, 72, 153, 0.8);

    &::after {
      border-color: white;
      opacity: 1;
    }
  }

  .checkbox-label {
    font-size: 12px;
    color: var(--sk-ink);
  }

  &:hover {
    .checkbox-custom {
      border-color: rgba(236, 72, 153, 0.8);
      background: var(--sk-soft);
    }

    .checkbox-label {
      color: var(--sk-ink);
    }
  }
}

.cg-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.cg-item {
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }

  &.unlocked {
    border-color: rgba(236, 72, 153, 0.3);

    &:hover {
      border-color: rgba(236, 72, 153, 0.5);
    }
  }

  &.locked {
    opacity: 0.6;

    &:hover {
      opacity: 0.8;
    }
  }

  .cg-thumbnail {
    width: 100%;
    aspect-ratio: 1;
    background: rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;

    .cg-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .locked-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(0, 0, 0, 0.6);

      i {
        font-size: 24px;
        color: var(--sk-muted);
      }
    }

    .fallback-icon {
      font-size: 24px;
      color: var(--sk-muted);
    }
  }

  .cg-info {
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;

    .cg-name {
      font-size: 10px;
      color: var(--sk-ink);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .cg-rarity {
      font-size: 9px;
      color: var(--sk-warning);
      display: flex;
      align-items: center;
      gap: 2px;

      i {
        font-size: 8px;
      }
    }
  }
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  text-align: center;

  .empty-icon {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    background: var(--sk-soft);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;

    i {
      font-size: 24px;
      color: var(--sk-muted);
    }
  }

  .empty-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sk-muted);
    margin: 0 0 8px;
  }

  .empty-desc {
    font-size: 12px;
    color: var(--sk-muted);
    margin: 0;
  }
}

.cg-detail-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.detail-page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.detail-back-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  background: var(--sk-soft);
  color: var(--sk-ink);
  cursor: pointer;
}

.detail-counter {
  font-size: 12px;
  color: var(--sk-muted);
}

.modal-content {
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  background: linear-gradient(135deg, rgba(30, 30, 40, 0.98), rgba(20, 20, 30, 0.98));
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35);
  overflow: hidden;
}

.cg-detail-card {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
}

.modal-header {
  padding: 14px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  flex-shrink: 0;

  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--sk-ink);
  }

  .modal-character {
    display: block;
    margin-top: 4px;
    font-size: 12px;
    color: var(--sk-muted);
  }
}

.modal-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.image-container {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 280px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 14px;
  overflow: hidden;

  .modal-cg-img {
    width: 100%;
    max-height: min(68vh, 720px);
    object-fit: contain;
  }

  .modal-fallback {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 40px;
    color: var(--sk-muted);

    i {
      font-size: 32px;
    }

    p {
      margin: 0;
      font-size: 13px;
    }
  }
}

.modal-description {
  padding: 12px;
  background: var(--sk-soft);
  border-radius: 12px;

  p {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--sk-ink);
  }
}

.cg-detail-footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 0 16px 16px;
}

.detail-nav-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 120px;
  padding: 10px 14px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  background: var(--sk-soft);
  color: var(--sk-ink);
  cursor: pointer;
  transition: all 0.2s ease;

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  &.primary {
    margin-left: auto;
    background: linear-gradient(135deg, rgba(236, 72, 153, 0.28), rgba(168, 85, 247, 0.28));
    border-color: rgba(236, 72, 153, 0.32);
  }
}

.cg-reset-controls {
  display: flex;
  align-items: center;
  margin-left: auto;
}

.cg-reset-plate {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.cg-reset-label {
  position: relative;
  z-index: 1;
}

.cg-reset-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 13px;
  border: 0;
  background: transparent;
  color: var(--cg-reset-ink);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.18s ease, transform 0.16s ease;

  &:hover {
    --cg-reset-fill: var(--cg-reset-hover-fill);
    transform: translateY(-1px);
  }
}

.cg-reset-icon,
.cg-reset-alert-icon {
  position: relative;
  z-index: 1;
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.cg-reset-confirm-bar {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  padding: 6px 12px;
  color: var(--sk-ink);
  font-size: 12px;
}

.cg-reset-alert-icon {
  color: var(--cg-reset-ink);
}

.cg-reset-confirm-text {
  position: relative;
  z-index: 1;
  font-weight: 600;
}

.cg-reset-confirm-btn,
.cg-reset-cancel-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 4px 11px;
  border: 0;
  background: transparent;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: opacity 0.16s ease;

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.cg-reset-confirm-btn {
  color: #ffffff;
}

.cg-reset-cancel-btn {
  color: var(--sk-ink);
}

:global(.theme-midnight .cg-page) {
  --cg-reset-fill: rgba(244, 50, 82, 0.18);
  --cg-reset-hover-fill: rgba(244, 50, 82, 0.3);
  --cg-reset-bar-fill: rgba(244, 50, 82, 0.22);
  --cg-reset-stroke: rgba(255, 108, 134, 0.56);
  --cg-reset-ink: #ff9cb0;
  --cg-reset-cancel-fill: rgba(255, 255, 255, 0.1);
  --cg-reset-cancel-stroke: rgba(152, 200, 255, 0.38);
}

@media (max-width: 640px) {
  .detail-page-header {
    flex-direction: column;
    align-items: stretch;
  }

  .detail-counter {
    text-align: right;
  }

  .cg-detail-footer {
    flex-direction: column;
  }

  .detail-nav-btn,
  .detail-nav-btn.primary {
    width: 100%;
    margin-left: 0;
  }
}
</style>
<style lang="scss">
.status-bar-overlay.skylink-phone.sda-phone-ui.is-handset .phone-frame .status-content .cg-page {
  .roll-filters {
    label { min-width: 150px; }
    .hs-key[aria-pressed=true] { background: var(--hs-rail); color: var(--hs-gold); box-shadow: none; }
  }
  .roll-list {
    display: grid; align-items: start; grid-template-columns: repeat(auto-fit,minmax(min(100%,305px),1fr)); gap: 8px;
    details { min-width: 0; border: 1px solid var(--hs-rule); background: var(--hs-paper); border-radius: 5px 14px 5px 5px; }
    summary {
      display: flex; align-items: center; gap: 11px; list-style: none; padding: 7px 11px;
      font: 600 16px/1.4 var(--hs-ui); color: var(--hs-ink);
      &::-webkit-details-marker { display: none; }
      img { width: 46px; height: 46px; border-radius: 50%; border: 1px solid var(--hs-foil); object-fit: cover; }
      span { margin-left: auto; font-size: 14px; color: var(--hs-key); white-space: nowrap; }
      svg { flex: none; width: 18px; height: 18px; }
    }
    details[open] { grid-column: 1/-1; border-color: var(--hs-foil); }
    details[open] summary svg { transform: rotate(180deg); }
  }
  .roll-prints {
    padding: 10px; display: grid; gap: 11px; grid-template-columns: repeat(auto-fill,minmax(min(100%,127px),1fr));
    border-top: 1px dashed var(--hs-rule);
    button {
      border: none; background: none; color: var(--hs-ink); display: grid; align-content: start;
      font: 600 14px/1.4 var(--hs-ui); gap: 6px; padding: 0; margin: 0; min-width: 0; width: 100%;
    }
    button:disabled { opacity: .86; color: var(--hs-hint); }
    span {
      position: relative; display: grid; place-items: center; overflow: hidden; border-radius: 3px;
      aspect-ratio: 4/3; background: repeating-linear-gradient(142deg,#ffffff09 0 2px,transparent 2px 9px),#203350;
      box-shadow: var(--hs-soft); color: var(--hs-gold);
    }
    svg { width: 29px; height: 29px; }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    small { position: absolute; left: 0; top: 0; padding: 3px 6px; color: var(--hs-gold); background: #101e36cc; font-size: 12px; }
  }
  .roll-manage {
    justify-self: end; align-self: end; text-align: end;
    summary { min-height: 42px; padding: 9px; color: var(--hs-hint); }
    button + button { margin-left: 12px; }
  }
  .photo-light {
    position: fixed; inset: 0; z-index: 80; background: #101a2d; color: #f6f5f0;
    display: grid; grid-template: 'nav' auto 'photo' minmax(0,1fr) 'notes' auto 'foot' auto / minmax(0,1fr);
    nav, footer { display: flex; padding: 8px; gap: 10px; align-items: center; justify-content: space-between; }
    nav { grid-area: nav; }
    footer { grid-area: foot; }
    .hs-key { color: var(--hs-cream); background: #20324e; box-shadow: none; border-color: var(--hs-foil); }
    footer button { flex: 1; }
    .photo-paper { grid-area: photo; height: 100%; min-height: 0; touch-action: pan-y; background: #0a101f; user-select: none; }
    img { display: block; width: 100%; height: 100%; object-fit: contain; }
    &.is-zoom .photo-paper { overflow: auto; touch-action: pan-x pan-y; overscroll-behavior: contain; }
    &.is-zoom img { width: 200%; height: auto; max-width: none; max-height: none; }
    .photo-notes { grid-area: notes; max-height: 24cqh; overflow: auto; padding: 10px 15px; line-height: 1.62; font-size: 14px; }
    b { font-size: 16px; color: var(--hs-gold); }
    p { margin: 4px 0; }
  }
  @container skylink (orientation: landscape) and (min-width: 580px) {
    .roll-filters { flex-direction: column; align-items: stretch; }
    .photo-light {
      grid-template: 'photo nav' auto 'photo notes' minmax(0,1fr) 'photo foot' auto / minmax(0,1fr) 253px;
      .photo-notes { max-height: 100%; }
    }
  }
}
</style>
