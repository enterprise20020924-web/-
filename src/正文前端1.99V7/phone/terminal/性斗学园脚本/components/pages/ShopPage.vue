<template>
  <slot
    v-if="$slots.storefront"
    name="storefront"
    :catalog="storefrontCatalog"
    :selected-item="selectedItem"
    :quantity="purchaseQuantity"
    :busy="isPurchasing"
    :select-item="selectItem"
    :set-quantity="(value: number) => (purchaseQuantity = value)"
    :purchase="purchaseItem"
    :price-for="getDiscountedPrice"
  />
  <div v-else class="shop-page">
    <HandsetSplit>
    <template #tools>
    <SkylinkModuleHeader v-if="!selectedItem" title="学园补给站">
      {{ activeCategory === 'wheel' ? currentWheelConfig.name : `装备 ${allEquipments.length} 种 · 消耗品 ${consumableCount} 种` }}
    </SkylinkModuleHeader>
    <!-- 天海信用点显示 -->
    <div class="shop-header">
      <component :is="isDocked ? ShittimCreditBanner : 'div'"
        :class="{ 'gold-card': !isDocked }" v-bind="isDocked ? { amount: goldCoins } : {}">
        <i v-if="!isDocked" class="fas fa-coins"></i>
        <div v-if="!isDocked" class="gold-info">
          <span class="gold-label">天海信用点</span>
          <span class="gold-value">{{ goldCoins }}</span>
        </div>
        <button
          v-if="!isSpecialBattleUnlocked"
          class="special-battle-unlock"
          type="button"
          @click="unlockSpecialBattle"
        ></button>
      </component>
      <div v-if="hasAllPass" class="allpass-banner">
        <svg class="allpass-banner-frame" viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M10 1H352L359 8V32L350 39H1V10Z" fill="#0f253c" fill-opacity=".92" stroke="#45c9ec" stroke-width="1.4" />
          <path d="M1 10 10 1h42l-5 4H5v26H1Z" fill="#f2cf4e" />
        </svg>
        <svg class="allpass-banner-icon" viewBox="0 0 24 18" fill="none" aria-hidden="true">
          <rect x="1" y="1" width="22" height="16" rx="2.5" stroke="#f2cf4e" stroke-width="1.6" />
          <path d="M1 6h22M5 11.5h5.5M14.5 11.5h4.5" stroke="#45c9ec" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <span class="allpass-banner-text">天海一卡通生效中 · 全场商品与转盘刷卡免单</span>
      </div>
    </div>

    <!-- 分类标签 -->
    <div v-if="handheld && selectedItem" class="supply-ticket">
      <ProductGlyph :item="selectedItem"/>
      <strong>{{ selectedItem.name }}</strong>
      <span>{{ hasAllPass ? '一卡通免单' : '单价 ' + getDiscountedPrice(selectedItem).toLocaleString() }}</span>
    </div>
    <HandsetTabs v-if="handheld && !selectedItem && !fetishDecisionModalVisible" v-model="supplyPane" label="补给分类" :options="['装备','消耗品','转盘']" />
    <div v-if="!selectedItem && !handheld" class="category-tabs">
      <button
        v-for="cat in categories"
        :key="cat.id"
        class="category-tab"
        :class="{ active: activeCategory === cat.id }"
        @click="activeCategory = cat.id"
      >
        <i :class="cat.icon"></i>
        <span>{{ cat.name }}</span>
      </button>
    </div>

    <div v-if="activeCategory !== 'wheel' && !selectedItem" ref="shelfTools" class="shelf-tools">
      <TerminalSearch
        v-model="query"
        :hint="activeCategory === 'equipment' ? '按装备名查找' : '按名称或效果查找'"
        :count="activeCategory === 'equipment' ? filteredEquipments.length : matchedConsumableCount"
        @update:model-value="returnToSearch"
      >
        <button v-if="activeCategory === 'equipment'" type="button" :aria-expanded="filtersOpen" @click="toggleFilters">
          <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor">
            <path d="M1 2H19V5L12 11V17L8 19V11L1 5Z" />
          </svg>
          筛选{{ activeFilterCount || '' }}
        </button>
        <button v-if="query || (activeCategory === 'equipment' && activeFilterCount)" type="button" @click="clearSearch">重置</button>
      </TerminalSearch>
    </div>
    <div class="supply-options" v-if="handheld && activeCategory === 'equipment' && filtersOpen && !selectedItem">
      <select v-model="selectedGrade" aria-label="筛选品级">
        <option value="">全部品级</option><option v-for="value in gradeFilters" :key="value">{{ value }}</option>
      </select>
      <select v-model="selectedSlot" aria-label="筛选部位">
        <option value="">全部部位</option><option v-for="value in slotFilters" :key="value">{{ value }}</option>
      </select>
      <select v-model="selectedGender" aria-label="筛选性别">
        <option value="">全部性别</option><option v-for="value in genderFilters" :key="value">{{ value }}</option>
      </select>
      <select v-model="selectedAttr" aria-label="筛选属性">
        <option value="">全部属性</option><option v-for="value in attrFilters" :key="value">{{ value }}</option>
      </select>
      <button class="hs-key hs-main" type="button" @click="toggleFilters">查看 {{ filteredEquipments.length }} 件装备</button>
    </div>
    <div class="filter-bar" v-if="!handheld && activeCategory === 'equipment' && filtersOpen && !selectedItem">
      <div class="filter-group">
        <span class="filter-label">等级</span>
        <div class="filter-options">
          <button
            v-for="grade in gradeFilters"
            :key="grade"
            class="filter-btn"
            :class="{ active: selectedGrade === grade, ['grade-' + grade.toLowerCase()]: true }"
            @click="selectedGrade = selectedGrade === grade ? '' : grade"
          >
            {{ grade }}
          </button>
        </div>
      </div>
      <div class="filter-group">
        <span class="filter-label">部位</span>
        <div class="filter-options">
          <button
            v-for="slot in slotFilters"
            :key="slot"
            class="filter-btn slot-btn"
            :class="{ active: selectedSlot === slot }"
            @click="selectedSlot = selectedSlot === slot ? '' : slot"
          >
            {{ slot }}
          </button>
        </div>
      </div>
      <div class="filter-group">
        <span class="filter-label">性别</span>
        <div class="filter-options">
          <button
            v-for="gender in genderFilters"
            :key="gender"
            class="filter-btn gender-btn"
            :class="{ active: selectedGender === gender }"
            @click="selectedGender = selectedGender === gender ? '' : gender"
          >
            {{ gender }}
          </button>
        </div>
      </div>
      <div class="filter-group">
        <span class="filter-label">属性</span>
        <div class="filter-options">
          <button
            v-for="attr in attrFilters"
            :key="attr"
            class="filter-btn attr-btn"
            :class="{ active: selectedAttr === attr }"
            @click="selectedAttr = selectedAttr === attr ? '' : attr"
          >
            {{ attr }}
          </button>
        </div>
      </div>
    </div>

    <!-- 商品列表 -->
    </template>
    <div ref="stockView" v-if="!selectedItem && !(fetishDecisionModalVisible && pendingFetishDecision)" class="shop-content">
      <svg width="0" height="0" class="merch-stamp" aria-hidden="true">
        <defs>
          <g :id="stamp">
            <path d="M8 0H64L46 39 0 49Z" fill="currentColor" opacity=".15"/>
            <path d="M26 6 50 13 44 44 15 39Z" fill="currentColor" opacity=".35"/>
            <path d="M4 8H40L48 16V43H4Z" fill="none" stroke="currentColor" opacity=".64"/>
            <path d="M1 1H16L1 16ZM54 23 60 33 54 43Z" fill="currentColor"/>
            <path d="M7 44H30L23 50H4Z" fill="currentColor" opacity=".84"/>
          </g>
        </defs>
      </svg>
      <!-- 装备类 -->
      <div v-if="activeCategory === 'equipment'" class="item-section">
        <div class="item-grid">
          <div
            v-for="item in filteredEquipments"
            :key="item.name"
            class="shop-item"
            :class="'grade-' + item.grade.toLowerCase()"
            tabindex="0"
            role="button"
            @keydown.enter.prevent="selectItem(item)"
            @keydown.space.prevent="selectItem(item)"
            @click="selectItem(item)"
          >
            <div class="item-icon">
              <svg class="stock-frame" viewBox="0 0 64 50" aria-hidden="true"><use :href="'#' + stamp" /></svg>
              <ProductGlyph :item="item"/>
            </div>
            <div class="item-info">
              <span class="item-name">{{ item.name }}</span>
              <div class="item-meta">
                <span class="item-grade" :class="'grade-' + item.grade.toLowerCase()">{{ item.grade }}</span>
                <span class="item-type">{{ item.slot }}</span>
              </div>
            </div>
            <div class="item-price">
              <i class="fas fa-coins"></i>
              <template v-if="hasAllPass">
                <span class="original-price">{{ item.price }}</span>
                <span class="discounted-price">免费</span>
              </template>
              <template v-else-if="getItemDiscount(item) > 0">
                <span class="original-price">{{ item.price }}</span>
                <span class="discounted-price">{{ getDiscountedPrice(item) }}</span>
              </template>
              <template v-else>
                {{ item.price }}
              </template>
            </div>
          </div>
        </div>
        <div v-if="filteredEquipments.length === 0" class="empty-filter">
          <i class="fas fa-filter-circle-xmark"></i>
          <span>没有符合筛选条件的装备</span>
        </div>
      </div>

      <!-- 消耗品 -->
      <div v-if="activeCategory === 'consumables'" class="item-section">
        <div v-if="!matchedConsumableCount" class="empty-filter">没有符合条件的消耗品</div>
        <div class="sub-category" v-for="subCat in matchedConsumables" :key="subCat.type">
          <h4 class="sub-title consumable-title">
            <i :class="subCat.icon"></i>
            {{ subCat.name }}
          </h4>
          <div class="item-grid">
            <div
              v-for="item in subCat.items"
              :key="item.id"
              class="shop-item consumable-item"
              :class="[{ 'combat-only': item.combatOnly }, isDocked ? 'grade-' + (item.grade || 'C').toLowerCase() : '']"
              tabindex="0"
              role="button"
              @keydown.enter.prevent="selectItem(item)"
              @keydown.space.prevent="selectItem(item)"
              @click="selectItem(item)"
            >
              <div class="item-icon">
                <svg class="stock-frame" viewBox="0 0 64 50" aria-hidden="true"><use :href="'#' + stamp" /></svg>
                <ProductGlyph :item="item"/>
              </div>
              <div class="item-info">
                <span class="item-name">{{ item.name }}</span>
                <span class="item-grade" v-if="isDocked">{{ item.grade || 'C' }}</span>
                <span class="item-effect">{{ item.effectText }}</span>
              </div>
              <div class="item-price">
                <i class="fas fa-coins"></i>
                <template v-if="hasAllPass">
                  <span class="original-price">{{ item.price }}</span>
                  <span class="discounted-price">免费</span>
                </template>
                <template v-else-if="getItemDiscount(item) > 0">
                  <span class="original-price">{{ item.price }}</span>
                  <span class="discounted-price">{{ getDiscountedPrice(item) }}</span>
                </template>
                <template v-else>
                  {{ item.price }}
                </template>
              </div>
              <span v-if="item.combatOnly" class="combat-tag">战斗用</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 转盘 -->
      <div v-if="activeCategory === 'wheel'" class="wheel-section">
        <div class="wheel-type-tabs">
          <button
            v-for="wheel in wheelTypes"
            :key="wheel.id"
            class="wheel-type-btn"
            :disabled="handheld && isWheelDrawing"
            :class="{ active: activeWheelType === wheel.id }"
            @click="activeWheelType = wheel.id"
          >
            <i :class="wheel.icon"></i>
            <span>{{ wheel.name }}</span>
          </button>
        </div>

        <div class="wheel-cost-bar">
          <div class="wheel-cost-main">
            <span class="wheel-name">{{ currentWheelConfig.name }}</span>
            <span class="wheel-cost">单抽 {{ singleDrawCostLabel }} / 十连 {{ tenDrawCostLabel }}</span>
          </div>
          <div class="wheel-cost-extra">
            <span>幸运稀有倍率 x{{ luckyRareMultiplier.toFixed(2) }}</span>
            <span v-if="currentWheelConfig.currency === 'ticket'">抽奖卷 {{ totalLotteryTickets }}</span>
          </div>
        </div>

        <div class="wheel-stage">
          <svg v-if="isDocked" class="shittim-wheel-orbit" viewBox="0 0 220 220" fill="none" aria-hidden="true">
            <g class="shittim-orbit-spin">
              <circle cx="110" cy="110" r="106" stroke="#45c9ec" stroke-dasharray="32 5 4 5" vector-effect="non-scaling-stroke" />
              <path d="m110 1 2.5 4-2.5 4-2.5-4Z M110 211l2.5 4-2.5 4-2.5-4Z" fill="#e9b528" />
            </g>
            <circle cx="110" cy="110" r="101" stroke="#9ce6f6" stroke-width=".7" vector-effect="non-scaling-stroke" />
          </svg>
          <div class="wheel-pointer">
            <i class="fas fa-caret-down"></i>
          </div>
          <div class="wheel-disc" :style="wheelDiscStyle">
            <svg class="wheel-svg" viewBox="0 0 200 200" aria-hidden="true">
              <defs>
                <radialGradient :id="wheelLightId" cx="34%" cy="28%" r="68%">
                  <stop offset="0%" stop-color="rgba(255,255,255,0.22)" />
                  <stop offset="46%" stop-color="rgba(255,255,255,0.06)" />
                  <stop offset="100%" stop-color="rgba(0,0,0,0.16)" />
                </radialGradient>
              </defs>
              <path
                v-for="segment in wheelSegmentPaths"
                :key="segment.id"
                class="wheel-segment-path"
                :class="{ rare: segment.rare }"
                :d="segment.d"
                :fill="segment.color"
              />
              <line
                v-for="line in wheelSeparatorLines"
                :key="line.id"
                class="wheel-separator-line"
                x1="100"
                y1="100"
                :x2="line.x"
                :y2="line.y"
              />
              <circle class="wheel-surface-light" cx="100" cy="100" r="95" :fill="'url(#' + wheelLightId + ')'" />
              <circle class="wheel-outer-ring" cx="100" cy="100" r="96" />
              <circle class="wheel-inner-ring" cx="100" cy="100" r="31" />
            </svg>
            <div
              v-for="(segment, index) in currentWheelConfig.segments"
              :key="segment.id"
              class="wheel-segment-label"
              :class="{ rare: segment.rare }"
              :style="getWheelSegmentLabelStyle(index, currentWheelConfig.segments.length)"
            >
              {{ segment.label }}
            </div>
          </div>
          <div class="wheel-center">
            <i :class="currentWheelConfig.icon"></i>
          </div>
          <div v-if="wheelSssEffect" class="wheel-sss-burst" aria-live="polite">
            <div class="wheel-sss-ring"></div>
            <i class="fas fa-crown"></i>
            <span class="wheel-sss-title">{{ wheelSssEffect.title }}</span>
            <span class="wheel-sss-name">{{ wheelSssEffect.itemText }}</span>
          </div>
        </div>

        <div class="wheel-action-row">
          <button class="wheel-draw-btn" :disabled="!canDrawSingle" @click="drawWheel(1)">
            <span>单抽</span>
            <small>{{ singleDrawCostLabel }}</small>
          </button>
          <button class="wheel-draw-btn ten" :disabled="!canDrawTen" @click="drawWheel(10)">
            <span>十连</span>
            <small>{{ tenDrawCostLabel }}</small>
          </button>
        </div>

        <div class="wheel-last-result" v-if="wheelLastResultText">
          <i class="fas fa-gift"></i>
          <span>{{ wheelLastResultText }}</span>
        </div>

        <div class="wheel-prob-panel">
          <div class="wheel-prob-header">实时概率（已计入幸运）</div>
          <div class="wheel-prob-grid">
            <div
              v-for="row in wheelProbabilityRows"
              :key="row.segment.id"
              class="wheel-prob-item"
              :class="{ rare: row.segment.rare }"
            >
              <span class="prob-name">{{ row.segment.label }}</span>
              <span class="prob-value">{{ row.probabilityText }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 性癖奖励选择弹窗 -->

    <div v-else-if="fetishDecisionModalVisible && pendingFetishDecision" class="shop-detail-view">
      <div class="detail-page-header fetish-detail-header">
        <div class="detail-title-block">
          <span class="detail-page-title">性癖奖励</span>
          <span class="detail-page-subtitle">转盘抽取结果</span>
        </div>
      </div>

      <div class="modal-content shop-detail-card fetish-detail-card">
        <div class="modal-header">
          <h3>{{ pendingFetishDecision.name }}</h3>
          <span class="modal-character">{{ pendingFetishAlignmentLabel }}</span>
        </div>
        <div class="modal-body shop-detail-body">
          <div class="fetish-name-row">
            <span class="fetish-name">{{ pendingFetishDecision.name }}</span>
            <span
              class="fetish-align-tag"
              :class="pendingFetishDecision.alignment ? 'align-' + pendingFetishDecision.alignment.toLowerCase() : ''"
            >
              {{ pendingFetishAlignmentLabel }}
            </span>
          </div>
          <div class="fetish-desc">
            {{ pendingFetishDecision.description }}
          </div>
          <div class="item-details">
            <div class="detail-title">永久加成</div>
            <div class="bonus-list">
              <div v-for="row in pendingFetishBonusRows" :key="row.key" class="bonus-item">
                <span class="bonus-name">{{ row.key }}</span>
                <span class="bonus-value" :class="row.value > 0 ? 'positive' : 'negative'">
                  {{ row.value > 0 ? '+' : '' }}{{ row.value }}
                </span>
              </div>
            </div>
          </div>
          <div class="fetish-reroll-tip">重抽不会消耗额外次数，你可以反复重抽，直到决定保留或舍弃。</div>
        </div>
        <div class="modal-footer shop-detail-footer fetish-footer">
          <button class="cancel-btn" @click="handleFetishDecision('discard')">舍弃</button>
          <button class="reroll-btn" @click="handleFetishDecision('reroll')">重抽</button>
          <button class="confirm-btn" @click="handleFetishDecision('keep')">保留</button>
        </div>
      </div>
    </div>

    <div v-else-if="selectedItem" ref="purchaseView" class="shop-detail-view supply-receipt">
      <div class="detail-page-header">
        <button class="detail-back-btn" :disabled="isPurchasing" @click="selectedItem = null">
          <i class="fas fa-arrow-left"></i>
          <span>返回商店</span>
        </button>
      </div>

      <div class="modal-content shop-detail-card">
        <div class="modal-header">
          <h3>确认购买</h3>
          <svg viewBox="0 0 100 18" class="receipt-bars" fill="currentColor" aria-hidden="true">
            <path d="M0 0h3v18H0zm6 0h2v18H6zm5 0h5v18h-5zm8 0h1v18h-1zm4 0h4v18h-4zm7 0h2v18h-2zm5 0h5v18h-5zm8 0h1v18h-1zm4 0h3v18h-3zm7 0h5v18h-5zm8 0h2v18h-2zm5 0h4v18h-4zm7 0h5v18h-5zm8 0h1v18h-1zm5 0h3v18h-3zm6 0h1v18h-1zm4 0h3v18h-3z"/>
          </svg>
        </div>
        <div class="modal-body shop-detail-body">
          <div class="selected-item-preview detail-preview">
            <div class="preview-icon" :class="selectedItem ? getItemGradeClass(selectedItem) : ''">
              <ProductGlyph :item="selectedItem"/>
            </div>
            <div class="preview-info">
              <span class="preview-name">{{ selectedItem?.name }}</span>
              <span class="preview-desc">{{ selectedItem?.description }}</span>
              <strong v-if="selectedItem.effectText && selectedItem.effectText !== selectedItem.description" class="supply-effect">{{ selectedItem.effectText }}</strong>
            </div>
          </div>

          <div class="item-details" v-if="selectedItem?.bonuses">
            <div class="detail-title">属性加成</div>
            <div class="bonus-list">
              <div v-for="(value, key) in selectedItem?.bonuses" :key="key" class="bonus-item">
                <span class="bonus-name">{{ key }}</span>
                <span class="bonus-value" :class="value > 0 ? 'positive' : 'negative'">
                  {{ value > 0 ? '+' : '' }}{{ value }}
                </span>
              </div>
            </div>
          </div>

          <div class="quantity-selector" v-if="selectedItem?.category !== 'equipment'">
            <span class="qty-label">数量</span>
            <div class="quantity-control">
              <button
                class="qty-btn"
                aria-label="减少购买数量"
                :disabled="isGoldInsufficient || purchaseQuantity <= 1"
                @click="purchaseQuantity = Math.max(1, purchaseQuantity - 1)"
              >
                -
              </button>
              <input
                v-model.number="purchaseQuantity"
                inputmode="numeric"
                aria-label="购买数量"
                type="number"
                min="1"
                :max="maxPurchaseQuantity || 1"
                :disabled="isGoldInsufficient"
                @blur="validatePurchaseQuantity"
              />
              <button
                class="qty-btn"
                aria-label="增加购买数量"
                :disabled="isGoldInsufficient || purchaseQuantity >= maxPurchaseQuantity"
                @click="purchaseQuantity = Math.min(maxPurchaseQuantity, purchaseQuantity + 1)"
              >
                +
              </button>
              <button v-if="handheld && maxPurchaseQuantity > 5" type="button" class="hs-key"
                :disabled="purchaseQuantity >= maxPurchaseQuantity"
                @click="purchaseQuantity = Math.min(maxPurchaseQuantity, Number(purchaseQuantity) + 5)">+5</button>
            </div>
            <span class="max-hint" :class="{ insufficient: isGoldInsufficient }">
              {{ isGoldInsufficient ? '天海信用点不足' : '最多可购买 ' + maxPurchaseQuantity + ' 个' }}
            </span>
          </div>

          <div class="price-summary detail-price-summary">
            <span>总价</span>
            <span class="total-price">
              <i class="fas fa-coins"></i>
              <template v-if="selectedItem && hasAllPass">
                <span class="original-price">{{ (selectedItem?.price || 0) * purchaseQuantity }}</span>
                <span class="discounted-price">0</span>
                <span class="discount-tag">一卡通免单</span>
              </template>
              <template v-else-if="selectedItem && getItemDiscount(selectedItem) > 0">
                <span class="original-price">{{ (selectedItem?.price || 0) * purchaseQuantity }}</span>
                <span class="discounted-price">{{
                  selectedItem ? getDiscountedPrice(selectedItem) * purchaseQuantity : 0
                }}</span>
                <span class="discount-tag">-{{ selectedItem ? getItemDiscount(selectedItem) : 0 }}%</span>
              </template>
              <template v-else>
                {{ (selectedItem?.price || 0) * purchaseQuantity }}
              </template>
            </span>
          </div>
        </div>
        <div class="modal-footer shop-detail-footer">
          <button class="cancel-btn" :disabled="isPurchasing" @click="selectedItem = null">{{ handheld ? '返回商店' : '取消' }}</button>
          <button
            class="confirm-btn"
            :disabled="isPurchasing || !selectedItem || (!hasAllPass && goldCoins < getDiscountedPrice(selectedItem) * purchaseQuantity) ||
              (handheld && (!Number.isInteger(purchaseQuantity) || purchaseQuantity < 1 || purchaseQuantity > maxPurchaseQuantity))"
            @click="purchaseItem"
          >
            <i class="fas fa-shopping-cart"></i>
            {{ hasAllPass ? '刷一卡通领取' : handheld ? '购买 · ' + (getDiscountedPrice(selectedItem) * purchaseQuantity).toLocaleString() : '购买' }}
          </button>
        </div>
      </div>
    </div>
    </HandsetSplit>
  </div>
</template>

<script setup lang="ts">
import HandsetSplit from '../HandsetSplit.vue';
import HandsetTabs from '../HandsetTabs.vue';
import { useShittimDockedContext } from '../shittim-ui/shittimContext';
import ShittimCreditBanner from '../shittim-ui/ShittimCreditBanner.vue';
import SkylinkModuleHeader from '../../../shared/SkylinkModuleHeader.vue';
import TerminalSearch from '../TerminalSearch.vue';
import ProductGlyph from '../../../../../shop/ProductGlyph.vue';
import { computed, onMounted, onUnmounted, ref, useId, watch } from 'vue';
import {
  isSpecialBattleUnlocked as getSpecialBattleUnlocked,
  saveSpecialBattleUnlocked,
} from '../../../shared/localPreferences';
import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction } from '../../../shared/mvuStore';
import { hasAmamiAllPass } from '../../../../../money/allowance';
import { creditMoney, debitMoney } from '../../../../../money/ledger';
import { grantExperience } from '../../../shared/experience';
import { getPlayerDerivedStats } from '../../../shared/playerStatSelectors';
import { GRAND_WHEEL_SSS_EQUIPMENT_ITEMS } from '../../../shared/legendaryEquipment';
import { grandWheelFetishPool, type FetishEntry } from '../../data/fetishPool';
import { allEquipments, consumableSubCategories } from '../../shop/storefrontCatalog';
import {
  BONUS_KEYS,
  addConsumableToBackpack,
  addEquipmentToBackpack,
  addPermanentBonus,
  buildStorefrontCatalog,
  getCurrentTalentId,
  getShopDiscountedPrice,
  getShopItemDiscount,
  purchaseStorefrontItem,
  type BonusKey,
} from '../../shop/storefrontCore';
const { isDocked, triggerPulse } = useShittimDockedContext();
const props = defineProps<{
  characterData: any;
  handheld?: boolean;
}>();

const wheelLightId = 'shittim-wheel-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');

type ShopCategory = 'equipment' | 'consumables' | 'wheel';
type WheelType = 'basic' | 'advanced' | 'grand';
type WheelCurrency = 'gold' | 'ticket';
type WheelSegmentId =
  | 'basic_exp'
  | 'basic_gold'
  | 'basic_recovery'
  | 'basic_temp'
  | 'basic_exp_rare'
  | 'basic_gold_rare'
  | 'advanced_a_equipment'
  | 'advanced_s_equipment'
  | 'advanced_bonus'
  | 'advanced_gold'
  | 'advanced_skill'
  | 'advanced_ticket'
  | 'grand_s_equipment'
  | 'grand_ss_equipment'
  | 'grand_sss_equipment'
  | 'grand_attr'
  | 'grand_potential'
  | 'grand_fetish';

interface WheelSegment {
  id: WheelSegmentId;
  label: string;
  color: string;
  weight: number;
  rare?: boolean;
  rewardDesc: string;
}

interface WheelConfig {
  id: WheelType;
  name: string;
  icon: string;
  currency: WheelCurrency;
  singleCost: number;
  tenCost: number;
  segments: WheelSegment[];
}

interface ShopCategoryItem {
  id: ShopCategory;
  name: string;
  icon: string;
}

interface WheelProbabilityRow {
  segment: WheelSegment;
  probability: number;
  probabilityText: string;
}

interface WheelRewardResult {
  text: string;
  pendingFetish?: FetishEntry;
  specialEffect?: 'sssEquipment';
  itemName?: string;
}

interface WheelSssEffectState {
  title: string;
  itemText: string;
}

type FetishDecision = 'keep' | 'reroll' | 'discard';
const RARE_WEIGHT_FACTOR = 0.5;
const GRAND_WHEEL_SSS_BASE_WEIGHT = 3.285714285714286;

function createEmptyBonusStats(): Record<BonusKey, number> {
  return Object.fromEntries(BONUS_KEYS.map(key => [key, 0])) as Record<BonusKey, number>;
}

function normalizeBonusStats(input: Record<string, any> | undefined | null): Partial<Record<BonusKey, number>> {
  const bonus: Partial<Record<BonusKey, number>> = {};
  for (const key of BONUS_KEYS) {
    const value = Number(input?.[key] ?? 0);
    if (Number.isFinite(value) && value !== 0) bonus[key] = value;
  }
  return bonus;
}

function ensurePermanentStatusContainer(statData: any): Record<string, any> {
  if (!statData.永久状态) statData.永久状态 = {};
  if (!statData.永久状态.状态列表 || Array.isArray(statData.永久状态.状态列表)) {
    statData.永久状态.状态列表 = {};
  }
  return statData.永久状态.状态列表;
}

// 获取当前天赋ID
const currentTalentId = computed(() => getCurrentTalentId(props.characterData));
const hasAllPass = computed(() => hasAmamiAllPass(props.characterData));

function getItemDiscount(item: any): number {
  return getShopItemDiscount(item, currentTalentId.value, hasAllPass.value);
}

function getDiscountedPrice(item: any): number {
  return getShopDiscountedPrice(item, currentTalentId.value, hasAllPass.value);
}

// 天海信用点
const goldCoins = computed(() => {
  return props.characterData.物品系统?._天海信用点 || 0;
});

// 当前分类
const activeCategory = ref<ShopCategory>('equipment');
const supplyPane = computed({
  get: (): string => activeCategory.value === 'equipment' ? '装备' : activeCategory.value === 'consumables' ? '消耗品' : '转盘',
  set(label: string) { activeCategory.value = label === '装备' ? 'equipment' : label === '消耗品' ? 'consumables' : 'wheel'; },
});
const stamp = 'stock-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');

// 选中的物品
const selectedItem = ref<any>(null);
const purchaseView = ref<HTMLElement|null>(null);
const stockView = ref<HTMLElement|null>(null);
function shelfScrollPanel() {
  const anchor = purchaseView.value ?? stockView.value ?? shelfTools.value;
  const sheets = anchor?.closest<HTMLElement>('.hs-sheets');
  return sheets?.clientHeight ? sheets : anchor?.closest<HTMLElement>('.status-content');
}
let shelfPosition = 0;
watch(selectedItem,(selected,previous)=>{
  const panel = shelfScrollPanel();
  if(panel && selected && !previous) shelfPosition=panel.scrollTop;
});
watch(selectedItem,selected=>{
  const panel = shelfScrollPanel();
  if(panel) panel.scrollTop=selected?0:shelfPosition;
},{flush:'post'});
const purchaseQuantity = ref(1);

type ShopModalDragTarget = 'purchase' | 'fetish';

const purchaseModalContentRef = ref<HTMLElement | null>(null);
const fetishModalContentRef = ref<HTMLElement | null>(null);

const purchaseModalOffset = ref({ x: 0, y: 0 });
const fetishModalOffset = ref({ x: 0, y: 0 });

const purchaseModalZIndex = ref(1);
const fetishModalZIndex = ref(1);

type ShopDragMode = 'none' | 'pointer' | 'mouse' | 'touch';
const activeDragTarget = ref<ShopModalDragTarget | null>(null);
const activeDragMode = ref<ShopDragMode>('none');
const activeDragPointerId = ref<number | null>(null);
const activeDragTouchId = ref<number | null>(null);
const dragStartPoint = ref({ x: 0, y: 0 });
const dragCaptureElement = ref<HTMLElement | null>(null);

const purchaseModalStyle = computed(() => ({
  transform: `translate(${purchaseModalOffset.value.x}px, ${purchaseModalOffset.value.y}px)`,
  zIndex: purchaseModalZIndex.value,
}));

const fetishModalStyle = computed(() => ({
  transform: `translate(${fetishModalOffset.value.x}px, ${fetishModalOffset.value.y}px)`,
  zIndex: fetishModalZIndex.value,
}));

function getNextModalLayer(): number {
  const globalAny = window as any;
  const key = '__fatria_modal_layer';
  const next = Math.max(Number(globalAny[key] || 120000), 120000) + 1;
  globalAny[key] = next;
  return next;
}

function bringPurchaseModalToFront() {
  purchaseModalZIndex.value = getNextModalLayer();
}

function bringFetishModalToFront() {
  fetishModalZIndex.value = getNextModalLayer();
}

function getDragOffset(target: ShopModalDragTarget) {
  return target === 'purchase' ? purchaseModalOffset.value : fetishModalOffset.value;
}

function setDragOffset(target: ShopModalDragTarget, x: number, y: number) {
  if (target === 'purchase') {
    purchaseModalOffset.value = { x, y };
  } else {
    fetishModalOffset.value = { x, y };
  }
}

function getModalElement(target: ShopModalDragTarget): HTMLElement | null {
  return target === 'purchase' ? purchaseModalContentRef.value : fetishModalContentRef.value;
}

function clampOffsetToViewport(x: number, y: number, modalEl: HTMLElement): { x: number; y: number } {
  const rect = modalEl.getBoundingClientRect();
  const minVisible = 56;
  const viewport = modalEl.ownerDocument.defaultView!;
  const viewportWidth = viewport.innerWidth;
  const viewportHeight = viewport.innerHeight;

  const minX = -(viewportWidth + rect.width) / 2 + minVisible;
  const maxX = (viewportWidth + rect.width) / 2 - minVisible;
  const minY = -(viewportHeight + rect.height) / 2 + minVisible;
  const maxY = (viewportHeight + rect.height) / 2 - minVisible;

  const clampedX = Math.min(maxX, Math.max(minX, x));
  const clampedY = Math.min(maxY, Math.max(minY, y));
  return { x: clampedX, y: clampedY };
}

function getTouchFromList(touchList: TouchList, id: number | null): Touch | null {
  if (touchList.length <= 0) return null;
  if (id === null) return touchList[0];
  for (let i = 0; i < touchList.length; i++) {
    if (touchList[i].identifier === id) return touchList[i];
  }
  return null;
}

function isPointerEvent(event: Event): event is PointerEvent {
  return 'pointerId' in (event as PointerEvent);
}

function isTouchEvent(event: Event): event is TouchEvent {
  return 'touches' in (event as TouchEvent) || 'changedTouches' in (event as TouchEvent);
}

function getDragPoint(event: MouseEvent | TouchEvent | PointerEvent): { x: number; y: number } | null {
  if (isTouchEvent(event)) {
    const activeTouch =
      getTouchFromList(event.touches, activeDragTouchId.value) ??
      getTouchFromList(event.changedTouches, activeDragTouchId.value);
    if (!activeTouch) return null;
    return { x: activeTouch.clientX, y: activeTouch.clientY };
  }

  if ('clientX' in event && 'clientY' in event) {
    return { x: event.clientX, y: event.clientY };
  }

  return null;
}

function startModalDrag(target: ShopModalDragTarget, event: MouseEvent | TouchEvent | PointerEvent) {
  if (activeDragMode.value !== 'none') {
    stopModalDrag();
  }
  if (!isTouchEvent(event) && 'button' in event && event.button !== 0) return;

  const rawTarget = event.target;
  const targetEl =
    (rawTarget as Node | null)?.nodeType === 1 ? (rawTarget as Element) : (rawTarget as Node | null)?.parentElement;
  if (targetEl?.closest('button, input, textarea, select, a, label')) return;

  const modalEl = getModalElement(target);
  if (!modalEl) return;

  if (target === 'purchase') {
    bringPurchaseModalToFront();
  } else {
    bringFetishModalToFront();
  }

  const point = getDragPoint(event);
  if (!point) return;

  const offset = getDragOffset(target);
  activeDragTarget.value = target;
  dragStartPoint.value = {
    x: point.x - offset.x,
    y: point.y - offset.y,
  };

  if (isPointerEvent(event)) {
    activeDragMode.value = 'pointer';
    activeDragPointerId.value = event.pointerId;
    const captureEl = event.currentTarget as HTMLElement | null;
    if (captureEl?.setPointerCapture) {
      captureEl.setPointerCapture(event.pointerId);
      dragCaptureElement.value = captureEl;
    }
  } else if (isTouchEvent(event)) {
    activeDragMode.value = 'touch';
    activeDragTouchId.value = event.changedTouches[0]?.identifier ?? event.touches[0]?.identifier ?? null;
  } else {
    activeDragMode.value = 'mouse';
  }

  if (event.cancelable) event.preventDefault();
}

function startPurchaseModalDrag(event: MouseEvent | TouchEvent | PointerEvent) {
  startModalDrag('purchase', event);
}

function startFetishModalDrag(event: MouseEvent | TouchEvent | PointerEvent) {
  startModalDrag('fetish', event);
}

function handleModalDragMove(event: MouseEvent | TouchEvent | PointerEvent) {
  if (!activeDragTarget.value || activeDragMode.value === 'none') return;
  if (activeDragMode.value === 'pointer') {
    if (isTouchEvent(event)) {
      activeDragMode.value = 'touch';
      activeDragTouchId.value = event.changedTouches[0]?.identifier ?? event.touches[0]?.identifier ?? null;
    } else if (!isPointerEvent(event) || event.pointerId !== activeDragPointerId.value) {
      return;
    }
  } else if (activeDragMode.value === 'touch') {
    if (!isTouchEvent(event)) return;
  } else if (activeDragMode.value === 'mouse') {
    if (isTouchEvent(event)) {
      activeDragMode.value = 'touch';
      activeDragTouchId.value = event.changedTouches[0]?.identifier ?? event.touches[0]?.identifier ?? null;
    } else if (isPointerEvent(event)) {
      activeDragMode.value = 'pointer';
      activeDragPointerId.value = event.pointerId;
    }
  }

  const target = activeDragTarget.value;
  const modalEl = getModalElement(target);
  if (!modalEl) return;

  const point = getDragPoint(event);
  if (!point) return;

  const nextX = point.x - dragStartPoint.value.x;
  const nextY = point.y - dragStartPoint.value.y;
  const clamped = clampOffsetToViewport(nextX, nextY, modalEl);
  setDragOffset(target, clamped.x, clamped.y);

  if (event.cancelable) event.preventDefault();
}

function stopModalDrag(event?: MouseEvent | TouchEvent | PointerEvent) {
  if (activeDragMode.value === 'pointer' && event && isPointerEvent(event)) {
    if (activeDragPointerId.value !== null && event.pointerId !== activeDragPointerId.value) return;
  }
  if (
    dragCaptureElement.value &&
    activeDragPointerId.value !== null &&
    dragCaptureElement.value.releasePointerCapture
  ) {
    dragCaptureElement.value.releasePointerCapture(activeDragPointerId.value);
  }
  dragCaptureElement.value = null;
  activeDragMode.value = 'none';
  activeDragTarget.value = null;
  activeDragPointerId.value = null;
  activeDragTouchId.value = null;
}

function clampStoredModalOffsets() {
  if (purchaseModalContentRef.value) {
    const clamped = clampOffsetToViewport(
      purchaseModalOffset.value.x,
      purchaseModalOffset.value.y,
      purchaseModalContentRef.value,
    );
    purchaseModalOffset.value = clamped;
  }
  if (fetishModalContentRef.value) {
    const clamped = clampOffsetToViewport(
      fetishModalOffset.value.x,
      fetishModalOffset.value.y,
      fetishModalContentRef.value,
    );
    fetishModalOffset.value = clamped;
  }
}

// 计算最大可购买数量（基于天海信用点）
const maxPurchaseQuantity = computed(() => {
  if (!selectedItem.value) return 99;
  const unitPrice = getDiscountedPrice(selectedItem.value);
  if (unitPrice <= 0) return 99;
  const maxByGold = Math.floor(goldCoins.value / unitPrice);
  return Math.min(99, Math.max(0, maxByGold));
});

// 是否天海信用点不足
const isGoldInsufficient = computed(() => {
  if (!selectedItem.value) return false;
  const unitPrice = getDiscountedPrice(selectedItem.value);
  return goldCoins.value < unitPrice;
});

// 验证购买数量
function validatePurchaseQuantity() {
  if (!purchaseQuantity.value || purchaseQuantity.value < 1) {
    purchaseQuantity.value = 1;
  } else if (purchaseQuantity.value > maxPurchaseQuantity.value) {
    purchaseQuantity.value = maxPurchaseQuantity.value;
  }
  purchaseQuantity.value = Math.floor(purchaseQuantity.value);
}

const isSpecialBattleUnlocked = ref(false);
const shopHostWindow = window.parent;

onMounted(() => {
  isSpecialBattleUnlocked.value = getSpecialBattleUnlocked();
  if (props.handheld) return;
  shopHostWindow.addEventListener('pointermove', handleModalDragMove);
  shopHostWindow.addEventListener('pointerup', stopModalDrag);
  shopHostWindow.addEventListener('pointercancel', stopModalDrag);
  shopHostWindow.addEventListener('mousemove', handleModalDragMove);
  shopHostWindow.addEventListener('mouseup', stopModalDrag);
  shopHostWindow.addEventListener('touchmove', handleModalDragMove, { passive: false });
  shopHostWindow.addEventListener('touchend', stopModalDrag);
  shopHostWindow.addEventListener('touchcancel', stopModalDrag);
  shopHostWindow.addEventListener('resize', clampStoredModalOffsets);
});

onUnmounted(() => {
  shopHostWindow.removeEventListener('pointermove', handleModalDragMove);
  shopHostWindow.removeEventListener('pointerup', stopModalDrag);
  shopHostWindow.removeEventListener('pointercancel', stopModalDrag);
  shopHostWindow.removeEventListener('mousemove', handleModalDragMove);
  shopHostWindow.removeEventListener('mouseup', stopModalDrag);
  shopHostWindow.removeEventListener('touchmove', handleModalDragMove);
  shopHostWindow.removeEventListener('touchend', stopModalDrag);
  shopHostWindow.removeEventListener('touchcancel', stopModalDrag);
  shopHostWindow.removeEventListener('resize', clampStoredModalOffsets);
  clearWheelSssEffectTimer();
});

function unlockSpecialBattle() {
  isSpecialBattleUnlocked.value = true;
  saveSpecialBattleUnlocked();
}

// 分类列表（移除礼物）
const categories: ShopCategoryItem[] = [
  { id: 'equipment', name: '装备', icon: 'fas fa-shield-halved' },
  { id: 'consumables', name: '消耗品', icon: 'fas fa-flask' },
  { id: 'wheel', name: '转盘', icon: 'fas fa-compact-disc' },
];

// 筛选状态
const selectedGrade = ref('');
const selectedSlot = ref('');
const selectedGender = ref('');
const selectedAttr = ref('');
const filtersOpen = ref(false);
const activeFilterCount = computed(() =>
  [selectedGrade.value, selectedSlot.value, selectedGender.value, selectedAttr.value].filter(Boolean).length,
);
const query = ref('');
const matchText = computed(() => query.value.trim().toLowerCase());

function clearSearch() {
  query.value = '';
  returnToSearch();
  if (activeCategory.value !== 'equipment') return;
  selectedGrade.value = selectedSlot.value = selectedGender.value = selectedAttr.value = '';
}

const shelfTools = ref<HTMLElement>();
function returnToSearch() {
  const bar = shelfTools.value!;
  const sheets = stockView.value?.closest<HTMLElement>('.hs-sheets');
  if (sheets?.clientHeight) {
    sheets.scrollTop = 0;
    return;
  }
  const panel = bar.closest<HTMLElement>('.status-content')!;
  const offset = bar.previousElementSibling!.getBoundingClientRect().bottom - panel.getBoundingClientRect().top;
  if (offset < 0) panel.scrollTop += offset;
}

watch([selectedGrade, selectedSlot, selectedGender, selectedAttr], () => {
  if (props.handheld && shelfTools.value) returnToSearch();
});

function toggleFilters() {
  filtersOpen.value = !filtersOpen.value;
  if (filtersOpen.value) returnToSearch();
}

watch(activeCategory, () => {
  query.value = '';
  shelfPosition=0;
});
const gradeFilters = ['C', 'B', 'A', 'S', 'SS'];
const slotFilters = ['主装备', '副装备', '饰品', '特殊装备'];
const genderFilters = ['男', '女'];
const attrFilters = ['性斗力', '忍耐力', '魅力', '幸运', '特殊'];

// 装备与消耗品目录统一由 ../../shop/storefrontCatalog 维护。

// 筛选后的装备列表
const filteredEquipments = computed(() => {
  return allEquipments.filter(item => {
    if (!item.name.toLowerCase().includes(matchText.value)) return false;
    if (selectedGrade.value && item.grade !== selectedGrade.value) return false;
    if (selectedSlot.value && item.slot !== selectedSlot.value) return false;
    if (selectedGender.value && item.gender !== selectedGender.value) return false;
    if (selectedAttr.value && item.attrFocus !== selectedAttr.value) return false;
    return true;
  });
});

const visibleConsumableSubCategories = computed(() => {
  if (isSpecialBattleUnlocked.value) return consumableSubCategories;
  return consumableSubCategories.filter(sc => sc.type !== 'special_battle');
});
const consumableCount = computed(() => visibleConsumableSubCategories.value.reduce((n, group) => n + group.items.length, 0));
const matchedConsumables = computed(() => {
  if (!matchText.value) return visibleConsumableSubCategories.value;
  return visibleConsumableSubCategories.value.map(group => ({
    ...group,
    items: group.items.filter((item: { name: string; effectText: string }) =>
      `${item.name} ${item.effectText}`.toLowerCase().includes(matchText.value),
    ),
  })).filter(group => group.items.length);
});
const matchedConsumableCount = computed(() => matchedConsumables.value.reduce((n, group) => n + group.items.length, 0));
// 地图店面与手机补给站使用同一份商品、折扣和购买处理。
const storefrontCatalog = computed(() => buildStorefrontCatalog(isSpecialBattleUnlocked.value));

const wheelAEquipmentPool = allEquipments.filter(item => item.grade === 'A');
const wheelSEquipmentPool = allEquipments.filter(item => item.grade === 'S');
const wheelSSEquipmentPool = allEquipments.filter(item => item.grade === 'SS');
const wheelSSSEquipmentPool = GRAND_WHEEL_SSS_EQUIPMENT_ITEMS.map(item => ({
  name: item.name,
  slot: item.slot,
  icon: item.icon,
  price: 0,
  category: 'equipment',
  grade: item.grade,
  gender: '通用',
  attrFocus: item.attrFocus,
  description: item.description,
  bonuses: item.bonuses,
}));
const wheelItemPool: any[] = consumableSubCategories
  .filter(subCat => ['recovery', 'combat_debuff'].includes(subCat.type))
  .flatMap(subCat => subCat.items as any[]);
const wheelTempBuffPool: any[] = (consumableSubCategories.find(subCat => subCat.type === 'temp_buff')?.items ??
  []) as any[];

const wheelTypes = [
  { id: 'basic' as WheelType, name: '基础转盘', icon: 'fas fa-dice-one' },
  { id: 'advanced' as WheelType, name: '进阶转盘', icon: 'fas fa-dice-three' },
  { id: 'grand' as WheelType, name: '大转盘', icon: 'fas fa-crown' },
];

const wheelConfigs: Record<WheelType, WheelConfig> = {
  basic: {
    id: 'basic',
    name: '基础转盘',
    icon: 'fas fa-dice-one',
    currency: 'gold',
    singleCost: 1000,
    tenCost: 9000,
    segments: [
      { id: 'basic_exp', label: '经验', color: '#3b82f6', weight: 30, rewardDesc: '随机经验值' },
      { id: 'basic_gold', label: '天海信用点', color: '#f59e0b', weight: 38, rewardDesc: '随机天海信用点' },
      {
        id: 'basic_recovery',
        label: '道具',
        color: '#14b8a6',
        weight: 12,
        rewardDesc: '恢复或战斗干扰道具随机一件',
      },
      {
        id: 'basic_temp',
        label: '临时强化',
        color: '#8b5cf6',
        weight: 12,
        rewardDesc: '临时状态提升用品随机一件',
      },
      { id: 'basic_exp_rare', label: '大量经验', color: '#ec4899', weight: 5, rare: true, rewardDesc: '高额经验值' },
      { id: 'basic_gold_rare', label: '天海信用点暴击', color: '#f97316', weight: 3, rare: true, rewardDesc: '高额天海信用点' },
    ],
  },
  advanced: {
    id: 'advanced',
    name: '进阶转盘',
    icon: 'fas fa-dice-three',
    currency: 'gold',
    singleCost: 5000,
    tenCost: 45000,
    segments: [
      {
        id: 'advanced_a_equipment',
        label: 'A级装备',
        color: '#8b5cf6',
        weight: 26,
        rewardDesc: '随机A级装备',
      },
      {
        id: 'advanced_s_equipment',
        label: 'S级装备',
        color: '#f59e0b',
        weight: 11,
        rewardDesc: '随机S级装备',
      },
      {
        id: 'advanced_bonus',
        label: '永久加算',
        color: '#0ea5e9',
        weight: 20,
        rewardDesc: '随机魅力/幸运/基础性斗力/基础忍耐力加算',
      },
      {
        id: 'advanced_gold',
        label: '天海信用点奖励',
        color: '#f97316',
        weight: 19,
        rewardDesc: '随机天海信用点',
      },
      {
        id: 'advanced_skill',
        label: '技能点',
        color: '#22c55e',
        weight: 15,
        rewardDesc: '随机技能点',
      },
      {
        id: 'advanced_ticket',
        label: '抽奖卷',
        color: '#ec4899',
        weight: 9,
        rare: true,
        rewardDesc: '随机抽奖卷',
      },
    ],
  },
  grand: {
    id: 'grand',
    name: '大转盘',
    icon: 'fas fa-crown',
    currency: 'ticket',
    singleCost: 1,
    tenCost: 10,
    segments: [
      {
        id: 'grand_s_equipment',
        label: 'S级装备',
        color: '#f59e0b',
        weight: 25,
        rewardDesc: '随机S级装备',
      },
      {
        id: 'grand_ss_equipment',
        label: 'SS级装备',
        color: '#ec4899',
        weight: 13,
        rare: true,
        rewardDesc: '随机SS级装备',
      },
      {
        id: 'grand_sss_equipment',
        label: 'SSS装备',
        color: '#d4af37',
        weight: GRAND_WHEEL_SSS_BASE_WEIGHT,
        rare: true,
        rewardDesc: '随机SSS装备',
      },
      {
        id: 'grand_attr',
        label: '属性点',
        color: '#3b82f6',
        weight: 21,
        rewardDesc: '随机属性点',
      },
      {
        id: 'grand_potential',
        label: '潜力提升',
        color: '#14b8a6',
        weight: 18,
        rewardDesc: '随机潜力提升',
      },
      {
        id: 'grand_fetish',
        label: '色情性癖',
        color: '#8b5cf6',
        weight: 20,
        rare: true,
        rewardDesc: '随机色情性癖永久状态',
      },
    ],
  },
};

const activeWheelType = ref<WheelType>('basic');
watch([activeCategory, activeWheelType], () => triggerPulse('cyan'));
const wheelRotation = ref(0);
const wheelLastResultText = ref('');
const wheelSssEffect = ref<WheelSssEffectState | null>(null);
const isWheelDrawing = ref(false);
const isPurchasing = ref(false);
const fetishDecisionModalVisible = ref(false);
const pendingFetishDecision = ref<FetishEntry | null>(null);
const fetishDecisionResolver = ref<((choice: FetishDecision) => void) | null>(null);
let wheelSssEffectTimer: ReturnType<typeof setTimeout> | null = null;

const currentWheelConfig = computed(() => wheelConfigs[activeWheelType.value]);
const luckyRareMultiplier = computed(() => {
  const luck = getPlayerDerivedStats(props.characterData || {}).luck;
  return getRareMultiplierByLuck(luck);
});
const totalLotteryTickets = computed(() => {
  return getTicketCountFromBackpack(props.characterData.物品系统?.背包 || {});
});
const singleDrawCostLabel = computed(() => {
  if (hasAllPass.value) return '一卡通免单';
  const config = currentWheelConfig.value;
  return config.currency === 'gold' ? `${config.singleCost} 天海信用点` : `${config.singleCost} 抽奖卷`;
});
const tenDrawCostLabel = computed(() => {
  if (hasAllPass.value) return '一卡通免单';
  const config = currentWheelConfig.value;
  return config.currency === 'gold' ? `${config.tenCost} 天海信用点` : `${config.tenCost} 抽奖卷`;
});
const canDrawSingle = computed(() => {
  if (isWheelDrawing.value || isPurchasing.value) return false;
  if (hasAllPass.value) return true;
  const config = currentWheelConfig.value;
  if (config.currency === 'gold') return goldCoins.value >= config.singleCost;
  return totalLotteryTickets.value >= config.singleCost;
});
const canDrawTen = computed(() => {
  if (isWheelDrawing.value || isPurchasing.value) return false;
  if (hasAllPass.value) return true;
  const config = currentWheelConfig.value;
  if (config.currency === 'gold') return goldCoins.value >= config.tenCost;
  return totalLotteryTickets.value >= config.tenCost;
});
const wheelProbabilityRows = computed(() =>
  buildWheelSegmentProbabilities(currentWheelConfig.value.segments, luckyRareMultiplier.value),
);
const wheelDiscStyle = computed(() => {
  return {
    transform: `rotate(${wheelRotation.value}deg)`,
  };
});
const wheelSegmentPaths = computed(() => {
  const segments = currentWheelConfig.value.segments;
  const segmentAngle = 360 / segments.length;
  return segments.map((segment, index) => {
    const startAngle = index * segmentAngle;
    const endAngle = (index + 1) * segmentAngle;
    return {
      id: segment.id,
      color: segment.color,
      rare: segment.rare,
      d: describeWheelSegment(100, 100, 96, startAngle, endAngle),
    };
  });
});
const wheelSeparatorLines = computed(() => {
  const segments = currentWheelConfig.value.segments;
  const segmentAngle = 360 / segments.length;
  return segments.map((segment, index) => {
    const point = polarToPoint(100, 100, 96, index * segmentAngle);
    return {
      id: `${segment.id}_separator`,
      x: point.x.toFixed(3),
      y: point.y.toFixed(3),
    };
  });
});
const pendingFetishBonusRows = computed(() => {
  if (!pendingFetishDecision.value) return [];
  return Object.entries(pendingFetishDecision.value.bonuses).map(([key, value]) => ({
    key,
    value: Number(value) || 0,
  }));
});
const pendingFetishAlignmentLabel = computed(() => {
  const align = pendingFetishDecision.value?.alignment;
  if (align === 'M') return '抖M';
  if (align === 'S') return '抖S';
  return '可切换';
});

function getWheelSegmentLabelStyle(index: number, segmentCount: number) {
  const segmentAngle = 360 / segmentCount;
  const centerAngle = ((index * segmentAngle + segmentAngle / 2) * Math.PI) / 180;
  return {
    left: `${50 + Math.sin(centerAngle) * 32}%`,
    top: `${50 - Math.cos(centerAngle) * 32}%`,
    transform: 'translate(-50%, -50%)',
  };
}

function polarToPoint(cx: number, cy: number, radius: number, angleDeg: number) {
  const angle = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angle),
    y: cy + radius * Math.sin(angle),
  };
}

function describeWheelSegment(cx: number, cy: number, radius: number, startAngle: number, endAngle: number): string {
  const start = polarToPoint(cx, cy, radius, startAngle);
  const end = polarToPoint(cx, cy, radius, endAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(3)} ${start.y.toFixed(3)}`,
    `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`,
    'Z',
  ].join(' ');
}

function getBaseSegmentWeight(segment: WheelSegment): number {
  const rawWeight = Number(segment.weight) || 0;
  if (rawWeight <= 0) return 0;
  return segment.rare ? rawWeight * RARE_WEIGHT_FACTOR : rawWeight;
}

function getDrawSegmentWeight(segment: WheelSegment, rareMultiplier: number): number {
  const baseWeight = getBaseSegmentWeight(segment);
  if (baseWeight <= 0) return 0;
  return segment.rare ? baseWeight * rareMultiplier : baseWeight;
}

function buildWheelSegmentProbabilities(segments: WheelSegment[], rareMultiplier: number): WheelProbabilityRow[] {
  const weightRows = segments.map(segment => ({
    segment,
    weight: getDrawSegmentWeight(segment, rareMultiplier),
  }));
  const totalWeight = weightRows.reduce((sum, row) => sum + row.weight, 0);

  return weightRows.map(row => {
    const probability = totalWeight > 0 ? (row.weight / totalWeight) * 100 : 0;
    return {
      segment: row.segment,
      probability,
      probabilityText: `${probability.toFixed(2)}%`,
    };
  });
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function pickRandomFetish(previousName?: string): FetishEntry {
  if (!previousName) return pickRandom(grandWheelFetishPool);
  const candidates = grandWheelFetishPool.filter(fetish => fetish.name !== previousName);
  if (candidates.length <= 0) return pickRandom(grandWheelFetishPool);
  return pickRandom(candidates);
}

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function clearWheelSssEffectTimer() {
  if (!wheelSssEffectTimer) return;
  clearTimeout(wheelSssEffectTimer);
  wheelSssEffectTimer = null;
}

function triggerWheelSssEffect(itemNames: string[]) {
  clearWheelSssEffectTimer();
  wheelSssEffect.value = {
    title: itemNames.length > 1 ? `SSS装备命中 x${itemNames.length}` : 'SSS装备命中',
    itemText: itemNames.join('、'),
  };
  wheelSssEffectTimer = setTimeout(() => {
    wheelSssEffect.value = null;
    wheelSssEffectTimer = null;
  }, 3600);
}

function openFetishDecisionModal(fetish: FetishEntry): Promise<FetishDecision> {
  pendingFetishDecision.value = fetish;
  fetishDecisionModalVisible.value = true;
  return new Promise(resolve => {
    fetishDecisionResolver.value = resolve;
  });
}

function handleFetishDecision(choice: FetishDecision) {
  const resolver = fetishDecisionResolver.value;
  fetishDecisionResolver.value = null;
  fetishDecisionModalVisible.value = false;
  if (resolver) resolver(choice);
}

function ensureShopStatData(statData: any) {
  if (!statData.角色基础) statData.角色基础 = {};
  if (!statData.核心状态) statData.核心状态 = {};
  if (!statData.基础属性) statData.基础属性 = {};
  ensurePermanentStatusContainer(statData);
  if (!statData.物品系统) statData.物品系统 = {};
  if (!statData.物品系统.背包) statData.物品系统.背包 = {};
  if (typeof statData.物品系统._天海信用点 !== 'number') {
    statData.物品系统._天海信用点 = Number(statData.物品系统._天海信用点 || 0);
  }
}

function isLotteryTicket(itemName: string): boolean {
  return itemName.includes('抽奖卷') || itemName.includes('抽奖券');
}

function getTicketCountFromBackpack(backpack: Record<string, any>): number {
  return Object.entries(backpack).reduce((total, [itemName, itemData]) => {
    if (!isLotteryTicket(itemName)) return total;
    return total + Math.max(0, Number(itemData?.数量 || 0));
  }, 0);
}

function consumeLotteryTickets(backpack: Record<string, any>, needed: number): boolean {
  const available = getTicketCountFromBackpack(backpack);
  if (available < needed) return false;

  let remain = needed;
  const ticketKeys = Object.keys(backpack)
    .filter(isLotteryTicket)
    .sort((a, b) => a.localeCompare(b));
  for (const key of ticketKeys) {
    if (remain <= 0) break;
    const item = backpack[key];
    const quantity = Math.max(0, Number(item?.数量 || 0));
    if (quantity <= 0) continue;

    const consume = Math.min(quantity, remain);
    item.数量 = quantity - consume;
    if (item.数量 <= 0) {
      delete backpack[key];
    }
    remain -= consume;
  }

  return remain <= 0;
}

function addLotteryTickets(backpack: Record<string, any>, quantity: number) {
  const ticketKey = '幸运抽奖卷';
  const existing = backpack[ticketKey];
  if (existing) {
    existing.数量 = (existing.数量 || 0) + quantity;
    return;
  }
  backpack[ticketKey] = {
    类型: '其他',
    等级: 'A',
    描述: '可用于商店大转盘抽奖',
    数量: quantity,
  };
}

// 装备/消耗品背包与永久加成写入由 ../../shop/storefrontCore 共享提供。

function isOwnedInventoryEntry(entry: any): boolean {
  if (!entry) return false;
  if (typeof entry !== 'object') return true;
  const quantity = Number(entry.数量 ?? 1);
  return !Number.isFinite(quantity) || quantity > 0;
}

function isEquipmentOwned(statData: any, equipmentName: string): boolean {
  const backpack = statData?.物品系统?.背包;
  if (backpack && typeof backpack === 'object') {
    const directEntry = backpack[equipmentName];
    if (isOwnedInventoryEntry(directEntry)) return true;

    const hasNamedEntry = Object.values(backpack).some((entry: any) => {
      if (!isOwnedInventoryEntry(entry)) return false;
      return String(entry?.名称 || entry?.name || '') === equipmentName;
    });
    if (hasNamedEntry) return true;
  }

  const equipmentSlots = statData?.物品系统?._装备栏;
  if (equipmentSlots && typeof equipmentSlots === 'object') {
    return Object.values(equipmentSlots).some((slot: any) => String(slot?.名称 || slot?.name || '') === equipmentName);
  }

  return false;
}

function pickWheelSSSEquipmentReward(statData: any) {
  const missingPool = wheelSSSEquipmentPool.filter(equipment => !isEquipmentOwned(statData, equipment.name));
  return pickRandom(missingPool.length > 0 ? missingPool : wheelSSSEquipmentPool);
}



function addPermanentState(statData: any, stateName: string, bonus: Record<string, any> = {}, description = '') {
  const statusList = ensurePermanentStatusContainer(statData);
  const current = statusList[stateName] || { 加成: createEmptyBonusStats(), 描述: description };
  statusList[stateName] = {
    加成: {
      ...createEmptyBonusStats(),
      ...normalizeBonusStats(current.加成),
      ...normalizeBonusStats(bonus),
    },
    描述: description || current.描述 || '',
  };
}

async function resolveFetishReward(initialFetish: FetishEntry): Promise<{ text: string; keptFetish?: FetishEntry }> {
  let current = initialFetish;
  while (true) {
    const choice = await openFetishDecisionModal(current);
    if (choice === 'discard') {
      pendingFetishDecision.value = null;
      return { text: `放弃永久状态「${current.name}」` };
    }
    if (choice === 'keep') {
      pendingFetishDecision.value = null;
      return { text: `永久状态「${current.name}」`, keptFetish: current };
    }
    current = pickRandomFetish(current.name);
    if (typeof toastr !== 'undefined') {
      toastr.info(`已重roll：${current.name}`, '性癖重roll');
    }
  }
}

function getRareMultiplierByLuck(luck: number): number {
  const normalizedLuck = Math.max(0, Math.min(200, Number(luck) || 0));
  return 1 + normalizedLuck / 200;
}

function rollWheelSegment(segments: WheelSegment[], rareMultiplier: number): WheelSegment {
  const weightedList = segments.map(segment => ({
    ...segment,
    adjustedWeight: getDrawSegmentWeight(segment, rareMultiplier),
  }));
  const totalWeight = weightedList.reduce((sum, segment) => sum + segment.adjustedWeight, 0);
  let random = Math.random() * totalWeight;

  for (const segment of weightedList) {
    random -= segment.adjustedWeight;
    if (random <= 0) return segment;
  }

  return weightedList[weightedList.length - 1];
}

function spinWheelToSegment(segmentId: WheelSegmentId, segments: WheelSegment[], isTenDraw: boolean) {
  const segmentIndex = segments.findIndex(segment => segment.id === segmentId);
  if (segmentIndex < 0) return;

  const segmentAngle = 360 / segments.length;
  const centerAngle = segmentIndex * segmentAngle + segmentAngle / 2;
  const normalizedCurrent = ((wheelRotation.value % 360) + 360) % 360;
  const normalizedTarget = (360 - centerAngle) % 360;
  const rounds = isTenDraw ? 9 : 6;
  const delta = ((normalizedTarget - normalizedCurrent + 360) % 360) + rounds * 360;
  wheelRotation.value += delta;
}

function applyWheelReward(segmentId: WheelSegmentId, mvuData: Mvu.MvuData): WheelRewardResult {
  const statData = mvuData.stat_data;
  switch (segmentId) {
    case 'basic_exp': {
      const exp = randomInt(25, 50);
      grantExperience(mvuData, exp);
      return { text: `经验值 +${exp}` };
    }
    case 'basic_gold': {
      const gold = randomInt(800, 1800);
      creditMoney(mvuData, gold, 'lottery');
      return { text: `天海信用点 +${gold}` };
    }
    case 'basic_recovery': {
      if (wheelItemPool.length <= 0) return { text: '道具池为空' };
      const reward = pickRandom(wheelItemPool);
      addConsumableToBackpack(statData, reward, 1);
      return { text: `道具「${reward.name}」 x1` };
    }
    case 'basic_temp': {
      if (wheelTempBuffPool.length <= 0) return { text: '临时状态提升池为空' };
      const reward = pickRandom(wheelTempBuffPool);
      addConsumableToBackpack(statData, reward, 1);
      return { text: `临时强化「${reward.name}」 x1` };
    }
    case 'basic_exp_rare': {
      const exp = randomInt(75, 175);
      grantExperience(mvuData, exp);
      return { text: `大量经验 +${exp}` };
    }
    case 'basic_gold_rare': {
      const gold = randomInt(2000, 5000);
      creditMoney(mvuData, gold, 'lottery');
      return { text: `天海信用点暴击 +${gold}` };
    }
    case 'advanced_a_equipment': {
      if (wheelAEquipmentPool.length <= 0) return { text: 'A级装备池为空' };
      const reward = pickRandom(wheelAEquipmentPool);
      addEquipmentToBackpack(statData, reward);
      return { text: `A级装备「${reward.name}」` };
    }
    case 'advanced_s_equipment': {
      if (wheelSEquipmentPool.length <= 0) return { text: 'S级装备池为空' };
      const reward = pickRandom(wheelSEquipmentPool);
      addEquipmentToBackpack(statData, reward);
      return { text: `S级装备「${reward.name}」` };
    }
    case 'advanced_bonus': {
      const bonusPool = [
        { key: '魅力加成', label: '魅力加成' },
        { key: '幸运加成', label: '幸运加成' },
        { key: '基础性斗力加成', label: '基础性斗力加成' },
        { key: '基础忍耐力加成', label: '基础忍耐力加成' },
      ];
      const reward = pickRandom(bonusPool);
      const value = randomInt(1, 5);
      addPermanentBonus(statData, reward.key, value);
      return { text: `${reward.label} +${value}` };
    }
    case 'advanced_gold': {
      const gold = randomInt(4000, 10000);
      creditMoney(mvuData, gold, 'lottery');
      return { text: `天海信用点 +${gold}` };
    }
    case 'advanced_skill': {
      const skillPoint = randomInt(1, 3);
      statData.核心状态.$技能点 = (statData.核心状态.$技能点 || 0) + skillPoint;
      return { text: `技能点 +${skillPoint}` };
    }
    case 'advanced_ticket': {
      const ticketCount = randomInt(1, 2);
      addLotteryTickets(statData.物品系统.背包, ticketCount);
      return { text: `抽奖卷 +${ticketCount}` };
    }
    case 'grand_s_equipment': {
      if (wheelSEquipmentPool.length <= 0) return { text: 'S级装备池为空' };
      const reward = pickRandom(wheelSEquipmentPool);
      addEquipmentToBackpack(statData, reward);
      return { text: `S级装备「${reward.name}」` };
    }
    case 'grand_ss_equipment': {
      if (wheelSSEquipmentPool.length <= 0) return { text: 'SS级装备池为空' };
      const reward = pickRandom(wheelSSEquipmentPool);
      addEquipmentToBackpack(statData, reward);
      return { text: `SS级装备「${reward.name}」` };
    }
    case 'grand_sss_equipment': {
      if (wheelSSSEquipmentPool.length <= 0) return { text: 'SSS装备池为空' };
      const reward = pickWheelSSSEquipmentReward(statData);
      addEquipmentToBackpack(statData, reward);
      return { text: `SSS装备「${reward.name}」`, specialEffect: 'sssEquipment', itemName: reward.name };
    }
    case 'grand_attr': {
      const attrPoint = randomInt(1, 3);
      statData.核心状态.$属性点 = (statData.核心状态.$属性点 || 0) + attrPoint;
      return { text: `属性点 +${attrPoint}` };
    }
    case 'grand_potential': {
      const increaseOptions = [0.1, 0.2, 0.3];
      const increase = pickRandom(increaseOptions);
      const current = Number(statData.核心状态._潜力 || 5);
      const next = Math.min(10, Number((current + increase).toFixed(2)));
      const actualIncrease = Number((next - current).toFixed(2));
      statData.核心状态._潜力 = next;
      if (actualIncrease <= 0) return { text: '潜力已达上限' };
      return { text: `潜力 +${actualIncrease.toFixed(2)}` };
    }
    case 'grand_fetish': {
      const fetish = pickRandomFetish();
      return {
        text: `性癖候选「${fetish.name}」`,
        pendingFetish: fetish,
      };
    }
    default:
      return { text: '未命中奖励' };
  }
}

async function drawWheel(times: 1 | 10) {
  if (isWheelDrawing.value || isPurchasing.value) return;

  const isTenDraw = times === 10;

  isWheelDrawing.value = true;
  clearWheelSssEffectTimer();
  wheelSssEffect.value = null;
  try {
    const drawResults: Array<{ segment: WheelSegment } & WheelRewardResult> = [];
    const pendingFetishRewards: Array<{ resultIndex: number; fetish: FetishEntry }> = [];
    let drawnSegments: WheelSegment[] = [];

    await runLatestMvuTransaction('商店转盘抽取', async () => {
      const mvuData = await getLatestMvuData();
      if (!mvuData || !mvuData.stat_data) return;

      ensureShopStatData(mvuData.stat_data);
      const config = currentWheelConfig.value;
      const cost = isTenDraw ? config.tenCost : config.singleCost;
      const freeByAllPass = hasAmamiAllPass(mvuData.stat_data);
      drawnSegments = config.segments;

      if (!freeByAllPass) {
        if (config.currency === 'gold') {
          if ((mvuData.stat_data.物品系统._天海信用点 || 0) < cost) {
            if (typeof toastr !== 'undefined') toastr.error('天海信用点不足，无法抽奖', '抽奖失败');
            return;
          }
          debitMoney(mvuData, cost, 'lottery');
        } else if (!consumeLotteryTickets(mvuData.stat_data.物品系统.背包, cost)) {
          if (typeof toastr !== 'undefined') toastr.error('抽奖卷不足，无法抽奖', '抽奖失败');
          return;
        }
      }

      const luck = getPlayerDerivedStats(mvuData.stat_data || {}).luck;
      const rareMultiplier = getRareMultiplierByLuck(luck);

      for (let i = 0; i < times; i++) {
        const hitSegment = rollWheelSegment(config.segments, rareMultiplier);
        const rewardResult = applyWheelReward(hitSegment.id, mvuData);
        drawResults.push({ segment: hitSegment, ...rewardResult });
        if (rewardResult.pendingFetish) {
          pendingFetishRewards.push({ resultIndex: i, fetish: rewardResult.pendingFetish });
        }
      }

      // 先提交扣费和不依赖用户选择的奖励，避免动画阻塞其他 MVU 操作。
      await replaceLatestMvuData(mvuData);
    });

    if (drawResults.length === 0 || drawnSegments.length === 0) return;

    triggerPulse('gold');
    spinWheelToSegment(drawResults[0].segment.id, drawnSegments, isTenDraw);
    await delay(isTenDraw ? 2600 : 2200);

    const keptFetishes: FetishEntry[] = [];
    for (const pending of pendingFetishRewards) {
      const resolved = await resolveFetishReward(pending.fetish);
      drawResults[pending.resultIndex].text = resolved.text;
      if (resolved.keptFetish) {
        keptFetishes.push(resolved.keptFetish);
      }
    }

    if (keptFetishes.length > 0) {
      await runLatestMvuTransaction('保存转盘性癖奖励', async () => {
        const mvuData = await getLatestMvuData();
        if (!mvuData?.stat_data) return;

        ensureShopStatData(mvuData.stat_data);
        for (const fetish of keptFetishes) {
          addPermanentState(mvuData.stat_data, fetish.name, fetish.bonuses, '商店大转盘获得的永久状态');
        }
        await replaceLatestMvuData(mvuData);
      });
    }

    const previewText = drawResults.map(result => result.text).join('、');
    wheelLastResultText.value = isTenDraw ? `十连结果：${previewText}` : `获得：${drawResults[0].text}`;
    const sssRewardNames = drawResults
      .filter(result => result.specialEffect === 'sssEquipment' && result.itemName)
      .map(result => result.itemName as string);
    if (sssRewardNames.length > 0) {
      triggerWheelSssEffect(sssRewardNames);
    }

    const rareCount = drawResults.filter(result => result.segment.rare).length;
    if (typeof toastr !== 'undefined') {
      const summary =
        drawResults.length <= 5
          ? previewText
          : `${drawResults
              .slice(0, 5)
              .map(result => result.text)
              .join('、')}...`;
      toastr.success(`${summary}${rareCount > 0 ? `（稀有命中 ${rareCount} 次）` : ''}`, '抽奖完成');
    }
  } catch (error) {
    console.error('[商店] 抽奖失败:', error);
    if (typeof toastr !== 'undefined') toastr.error('抽奖失败，请重试', '错误');
  } finally {
    fetishDecisionModalVisible.value = false;
    pendingFetishDecision.value = null;
    fetishDecisionResolver.value = null;
    isWheelDrawing.value = false;
  }
}

// 选择物品
function selectItem(item: any) {
  selectedItem.value = item;
  purchaseQuantity.value = 1;
}

// 获取物品等级样式
function getItemGradeClass(item: any) {
  if (item.grade) return 'grade-' + item.grade.toLowerCase();
  if (item.tier) return 'tier-' + item.tier;
  return '';
}

// 购买物品
async function purchaseItem() {
  if (isPurchasing.value || isWheelDrawing.value || !selectedItem.value) return;

  const item = selectedItem.value;
  isPurchasing.value = true;

  try {
    const purchased = await purchaseStorefrontItem({
      item,
      quantity: purchaseQuantity.value,
      getDiscountedPrice,
    });
    if (purchased) {
      triggerPulse('gold');
      selectedItem.value = null;
    }
  } catch (error) {
    console.error('[商店] 购买失败:', error);
    if (typeof toastr !== 'undefined') {
      toastr.error('购买失败，请重试', '错误');
    }
  } finally {
    isPurchasing.value = false;
  }
}
</script>

<style scoped lang="scss">
.shelf-tools {
  position: sticky;
  top: 0;
  z-index: 8;
}
.merch-stamp { position: absolute; pointer-events: none; }
.shop-page .supply-receipt {
  gap: 9px;
  .shop-detail-card {
    width:100%;
    max-width:none;
    max-height:none;
    border-top:3px solid var(--sk-blue);
  }
  .modal-header {padding:12px 16px}
  .receipt-bars {width:78px; color:var(--sk-muted);}
  .shop-detail-body {gap:10px; overflow:visible; padding:12px;}
  .detail-preview {margin:0;padding:10px 12px;gap:12px;}
  .preview-icon {flex:none; width:27%;height:auto;aspect-ratio:1;max-width:102px;}
  .preview-info {min-width:0;}
  .supply-effect {display:block;font-size:12px; color:var(--sk-blue);margin-top:4px;}
  .preview-name {font-weight:900;}
  .quantity-selector {gap:8px;padding-block:0;margin:0;display:grid;grid-template-columns:1fr auto;}
  .quantity-control {justify-self:end;}
  .qty-btn {height:38px;width:38px;}
  .qty-btn:disabled {opacity:.5;}
  .max-hint{grid-column:1/-1;justify-self:end;}
  .detail-price-summary {margin:0; padding:10px 12px;}
  .item-details {margin:0;}
  .shop-detail-footer{gap:10px;padding:12px;position:static;backdrop-filter:none;}
}
.shop-page .gyaru24-product-glyph {
  display:block;
  width:100%;
  height:100%;
  pointer-events:none;
}
.shop-page .shop-item .item-icon {
  position: relative;
  isolation: isolate;
  .stock-frame {
    position: absolute;
    inset: 0 -20% 0 0;
    height: 100%;
    width: 120%;
    z-index: -1;
    color: inherit;
    pointer-events: none;
  }
}
.shop-page {
  position: relative;
  padding: 16px 20px;
  overflow: visible;
  flex: 1;
}

.shop-header {
  margin-bottom: 16px;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.allpass-banner {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  color: #f4fbff;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.03em;
}

.allpass-banner-frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.allpass-banner-icon,
.allpass-banner-text {
  position: relative;
  z-index: 1;
}

.allpass-banner-icon {
  width: 20px;
  height: 15px;
  flex-shrink: 0;
}

.special-battle-unlock {
  position: absolute;
  top: 0;
  right: 0;
  width: 20px;
  height: 20px;
  border: none;
  background: transparent;
  opacity: 0.08;
  cursor: pointer;
  transition: opacity 0.2s;
}

.special-battle-unlock:hover {
  opacity: 0.2;
}

.gold-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  background: linear-gradient(135deg, rgba(251, 191, 36, 0.25), rgba(251, 191, 36, 0.08));
  border: 1px solid rgba(251, 191, 36, 0.4);
  border-radius: 16px;
  position: relative;
  backdrop-filter: blur(10px);

  > i {
    font-size: 28px;
    color: var(--sk-warning);
  }

  .gold-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .gold-label {
    font-size: 12px;
    color: var(--sk-muted);
  }

  .gold-value {
    font-size: 26px;
    font-weight: 700;
    color: var(--sk-warning);
  }
}

.shop-detail-view {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.detail-page-header {
  display: flex;
  align-items: center;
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

.detail-title-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-page-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--sk-ink);
}

.detail-page-subtitle {
  font-size: 12px;
  color: var(--sk-muted);
}

.fetish-detail-header {
  justify-content: space-between;
}

.fetish-detail-card {
  max-width: 760px;
}

.shop-detail-card {
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #1e1e2e, #151520);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  overflow: hidden;
}

.detail-preview {
  margin: 16px;
  margin-bottom: 0;
}

.shop-detail-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-price-summary {
  margin-bottom: 0;
}

.shop-detail-footer {
  position: sticky;
  bottom: 0;
  background: linear-gradient(180deg, rgba(30, 30, 46, 0.98), rgba(21, 21, 32, 0.98));
  backdrop-filter: blur(10px);
}

.category-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  overflow-x: auto;
  padding-bottom: 4px;

  &::-webkit-scrollbar {
    height: 3px;
  }
}

.category-tab {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: var(--sk-muted);
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;

  i {
    font-size: 14px;
  }

  &:hover {
    background: var(--sk-soft);
    color: var(--sk-ink);
  }

  &.active {
    background: linear-gradient(135deg, #667eea, #764ba2);
    border-color: transparent;
    color: var(--sk-ink);
  }
}

.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  background: var(--sk-soft);
  border-radius: 12px;
  margin-bottom: 16px;
}

.filter-group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.filter-label {
  font-size: 11px;
  color: var(--sk-muted);
  min-width: 36px;
}

.filter-options {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.filter-btn {
  padding: 4px 10px;
  font-size: 11px;
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  color: var(--sk-muted);
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--sk-soft);
    color: var(--sk-ink);
  }

  &.active {
    color: var(--sk-ink);

    &.grade-c {
      background: rgba(156, 163, 175, 0.4);
      border-color: #9ca3af;
    }
    &.grade-b {
      background: rgba(96, 165, 250, 0.4);
      border-color: #60a5fa;
    }
    &.grade-a {
      background: rgba(167, 139, 250, 0.4);
      border-color: #a78bfa;
    }
    &.grade-s {
      background: rgba(251, 191, 36, 0.4);
      border-color: #fbbf24;
    }
    &.grade-ss {
      background: rgba(244, 114, 182, 0.4);
      border-color: #f472b6;
    }
  }

  &.slot-btn.active {
    background: rgba(102, 126, 234, 0.4);
    border-color: #667eea;
  }
}

.empty-filter {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 30px;
  color: var(--sk-muted);

  i {
    font-size: 24px;
  }
  span {
    font-size: 13px;
  }
}

.shop-content {
  min-height: 200px;
}

.item-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sub-category {
  margin-bottom: 8px;
}

.item-meta {
  display: flex;
  align-items: center;
  gap: 6px;
}

.item-grade {
  font-size: 10px;
  padding: 1px 5px;
  border-radius: 3px;
  font-weight: 600;

  &.grade-c {
    background: rgba(156, 163, 175, 0.3);
    color: var(--sk-muted);
  }
  &.grade-b {
    background: rgba(96, 165, 250, 0.3);
    color: var(--sk-blue);
  }
  &.grade-a {
    background: rgba(167, 139, 250, 0.3);
    color: var(--sk-violet);
  }
  &.grade-s {
    background: rgba(251, 191, 36, 0.3);
    color: var(--sk-warning);
  }
  &.grade-ss {
    background: rgba(244, 114, 182, 0.3);
    color: var(--sk-pink);
  }
}

.sub-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: var(--sk-ink);
  margin-bottom: 12px;

  i {
    font-size: 14px;
  }
}

.grade-badge,
.tier-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 600;
}

.grade-c .grade-badge {
  background: rgba(156, 163, 175, 0.3);
  color: var(--sk-muted);
}
.grade-b .grade-badge {
  background: rgba(96, 165, 250, 0.3);
  color: var(--sk-blue);
}
.grade-a .grade-badge {
  background: rgba(167, 139, 250, 0.3);
  color: var(--sk-violet);
}
.grade-s .grade-badge {
  background: rgba(251, 191, 36, 0.3);
  color: var(--sk-warning);
}
.grade-ss .grade-badge {
  background: rgba(244, 114, 182, 0.3);
  color: var(--sk-pink);
}

.tier-basic .tier-badge {
  background: rgba(156, 163, 175, 0.3);
  color: var(--sk-muted);
}
.tier-fine .tier-badge {
  background: rgba(96, 165, 250, 0.3);
  color: var(--sk-blue);
}
.tier-precious .tier-badge {
  background: rgba(167, 139, 250, 0.3);
  color: var(--sk-violet);
}
.tier-special .tier-badge {
  background: rgba(251, 191, 36, 0.3);
  color: var(--sk-warning);
}

.item-grid {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.shop-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: var(--sk-soft);
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition: all 0.2s;
  position: relative;

  &:hover {
    background: var(--sk-soft);
    transform: translateX(4px);
  }

  &.grade-c {
    border: 1px solid #9ca3af;
  }
  &.grade-b {
    border: 1px solid #60a5fa;
  }
  &.grade-a {
    border: 1px solid #a78bfa;
  }
  &.grade-s {
    border: 1px solid #fbbf24;
  }
  &.grade-ss {
    border: 1px solid #f472b6;
  }

  &.tier-basic {
    border: 1px solid #9ca3af;
  }
  &.tier-fine {
    border: 1px solid #60a5fa;
  }
  &.tier-precious {
    border: 1px solid #a78bfa;
  }
  &.tier-special {
    border: 1px solid #fbbf24;
  }
}

.item-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--sk-soft);
  border-radius: 10px;

  i {
    font-size: 18px;
    color: var(--sk-ink);
  }
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.item-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--sk-ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-type,
.item-effect {
  font-size: 11px;
  color: var(--sk-muted);
}

.item-price {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;
  color: var(--sk-warning);

  i {
    font-size: 11px;
  }

  .original-price {
    text-decoration: line-through;
    opacity: 0.5;
    font-size: 11px;
    color: var(--sk-muted);
  }

  .discounted-price {
    color: var(--sk-success);
    font-weight: 700;
  }

  .discount-tag {
    background: linear-gradient(135deg, #22c55e, #16a34a);
    color: var(--sk-ink);
    font-size: 9px;
    padding: 2px 5px;
    border-radius: 4px;
    font-weight: 700;
    margin-left: 4px;
  }
}

.combat-tag {
  position: absolute;
  top: 6px;
  right: 6px;
  font-size: 9px;
  padding: 2px 6px;
  background: rgba(239, 68, 68, 0.3);
  color: var(--sk-danger);
  border-radius: 4px;
}

/* 购买弹窗 */
.purchase-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 120000;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding: max(20px, env(safe-area-inset-top)) max(20px, env(safe-area-inset-right))
    max(20px, env(safe-area-inset-bottom)) max(20px, env(safe-area-inset-left));
}

.modal-content {
  width: 100%;
  max-width: 340px;
  max-height: calc(100dvh - 20px);
  background: linear-gradient(180deg, #1e1e2e, #151520);
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  will-change: transform;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);

  h3 {
    font-size: 16px;
    font-weight: 600;
    color: var(--sk-ink);
    margin: 0;
  }

  .close-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--sk-soft);
    border: none;
    border-radius: 8px;
    color: var(--sk-muted);
    cursor: pointer;

    &:hover {
      background: var(--sk-soft);
      color: var(--sk-ink);
    }
  }
}

.modal-body {
  padding: 20px;
  min-height: 0;
  overflow-y: auto;
}

.modal-drag-handle {
  cursor: grab;
  user-select: none;
  touch-action: none;

  &:active {
    cursor: grabbing;
  }
}

.selected-item-preview {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  background: var(--sk-soft);
  border-radius: 12px;
  margin-bottom: 16px;
}

.preview-icon {
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--sk-soft);
  border-radius: 12px;

  i {
    font-size: 22px;
    color: var(--sk-ink);
  }

  &.grade-c {
    border: 2px solid #9ca3af;
  }
  &.grade-b {
    border: 2px solid #60a5fa;
  }
  &.grade-a {
    border: 2px solid #a78bfa;
  }
  &.grade-s {
    border: 2px solid #fbbf24;
  }
  &.grade-ss {
    border: 2px solid #f472b6;
  }
}

.preview-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.preview-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--sk-ink);
}

.preview-desc {
  font-size: 12px;
  color: var(--sk-muted);
  line-height: 1.4;
}

.item-details {
  margin-bottom: 16px;
  padding: 12px;
  background: var(--sk-soft);
  border-radius: 10px;
}

.detail-title {
  font-size: 12px;
  color: var(--sk-muted);
  margin-bottom: 8px;
}

.bonus-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.bonus-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  padding: 4px 8px;
  background: var(--sk-soft);
  border-radius: 6px;
}

.bonus-name {
  color: var(--sk-muted);
}

.bonus-value {
  font-weight: 600;

  &.positive {
    color: var(--sk-success);
  }
  &.negative {
    color: var(--sk-danger);
  }
}

.quantity-selector {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;

  .qty-label {
    color: var(--sk-ink);
    font-size: 13px;
  }

  .quantity-control {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;

    input {
      width: 80px;
      padding: 10px;
      background: var(--sk-soft);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 8px;
      color: var(--sk-ink);
      font-size: 16px;
      font-weight: 600;
      text-align: center;

      &:focus {
        outline: none;
        border-color: rgba(139, 92, 246, 0.5);
      }

      /* 隐藏数字输入框的spin按钮 */
      &::-webkit-outer-spin-button,
      &::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      appearance: textfield;
      -moz-appearance: textfield;
    }
  }

  .qty-btn {
    width: 36px;
    height: 36px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--sk-soft);
    border: 1px solid rgba(255, 255, 255, 0.15);
    border-radius: 8px;
    color: var(--sk-ink);
    font-size: 18px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover {
      background: var(--sk-soft);
    }
  }

  .max-hint {
    font-size: 11px;
    color: var(--sk-muted);

    &.insufficient {
      color: var(--sk-danger);
      font-weight: 500;
    }
  }

  .qty-btn:disabled,
  input:disabled {
    opacity: 0.3;
    cursor: not-allowed;
  }
}

.price-summary {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  background: rgba(251, 191, 36, 0.1);
  border-radius: 10px;

  span {
    color: var(--sk-ink);
    font-size: 14px;
  }

  .total-price {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 20px;
    font-weight: 700;
    color: var(--sk-warning);

    i {
      font-size: 16px;
    }
  }
}

.modal-footer {
  display: flex;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.cancel-btn,
.confirm-btn {
  flex: 1;
  padding: 12px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.cancel-btn {
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: var(--sk-ink);

  &:hover {
    background: var(--sk-soft);
    color: var(--sk-ink);
  }
}

.confirm-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  border: none;
  color: var(--sk-ink);

  &:hover:not(:disabled) {
    transform: scale(1.02);
    box-shadow: 0 4px 16px rgba(102, 126, 234, 0.4);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

.fetish-modal-content {
  max-width: 420px;
}

.fetish-name-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.fetish-name {
  color: var(--sk-ink);
  font-size: 16px;
  font-weight: 700;
}

.fetish-align-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 58px;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;

  &.align-m {
    color: var(--sk-pink);
    background: rgba(236, 72, 153, 0.2);
    border: 1px solid rgba(236, 72, 153, 0.35);
  }

  &.align-s {
    color: var(--sk-blue);
    background: rgba(59, 130, 246, 0.2);
    border: 1px solid rgba(59, 130, 246, 0.35);
  }

  &.align-switch {
    color: var(--sk-warning);
    background: rgba(245, 158, 11, 0.2);
    border: 1px solid rgba(245, 158, 11, 0.35);
  }
}

.fetish-desc {
  color: var(--sk-ink);
  font-size: 12px;
  line-height: 1.6;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: 10px;
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.fetish-reroll-tip {
  color: rgba(191, 219, 254, 0.88);
  background: rgba(59, 130, 246, 0.16);
  border: 1px solid rgba(96, 165, 250, 0.28);
  border-radius: 8px;
  font-size: 11px;
  line-height: 1.45;
  padding: 8px 10px;
  margin-top: 10px;
}

.fetish-footer {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.reroll-btn {
  border: none;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--sk-ink);
  background: linear-gradient(135deg, #0ea5e9, #2563eb);
}

.reroll-btn:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 16px rgba(37, 99, 235, 0.35);
}

.wheel-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 12px;
  background: var(--sk-soft);
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.wheel-type-tabs {
  display: flex;
  gap: 8px;
}

.wheel-type-btn {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  background: var(--sk-soft);
  color: var(--sk-ink);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    background: var(--sk-soft);
    color: var(--sk-ink);
  }

  &.active {
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
    border-color: transparent;
    color: var(--sk-ink);
  }
}

.wheel-cost-bar {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(2, 132, 199, 0.15);
  border: 1px solid rgba(14, 165, 233, 0.3);
}

.wheel-cost-main,
.wheel-cost-extra {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.wheel-name {
  color: var(--sk-ink);
  font-size: 13px;
  font-weight: 700;
}

.wheel-cost,
.wheel-cost-extra span {
  color: var(--sk-ink);
  font-size: 11px;
}

.wheel-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 320px;
  isolation: isolate;
}

.wheel-disc {
  position: relative;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  overflow: hidden;
  background: #07111f;
  border: 7px solid rgba(226, 232, 240, 0.42);
  box-shadow:
    0 18px 38px rgba(0, 0, 0, 0.42),
    0 0 0 1px rgba(250, 204, 21, 0.12),
    inset 0 0 0 2px rgba(255, 255, 255, 0.16),
    inset 0 0 36px rgba(2, 6, 23, 0.46);
  transition: transform 2.2s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.wheel-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

.wheel-segment-path {
  stroke: none;
  stroke-linejoin: round;

  &.rare {
    filter: saturate(1.12) brightness(1.04);
  }
}

.wheel-surface-light {
  opacity: 0.74;
  mix-blend-mode: screen;
  pointer-events: none;
}

.wheel-separator-line {
  stroke: rgba(2, 6, 23, 0.8);
  stroke-width: 1.45;
  stroke-linecap: round;
  vector-effect: non-scaling-stroke;
  pointer-events: none;
}

.wheel-outer-ring,
.wheel-inner-ring {
  fill: none;
  pointer-events: none;
  vector-effect: non-scaling-stroke;
}

.wheel-outer-ring {
  stroke: rgba(248, 250, 252, 0.72);
  stroke-width: 2.2;
}

.wheel-inner-ring {
  stroke: rgba(2, 6, 23, 0.72);
  stroke-width: 2.6;
  pointer-events: none;
}

.wheel-segment-label {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 76px;
  text-align: center;
  font-size: 10px;
  font-weight: 700;
  color: var(--sk-ink);
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.35);
  pointer-events: none;
  line-height: 1.2;

  &.rare {
    color: var(--sk-warning);
  }
}

.wheel-pointer {
  position: absolute;
  top: 2px;
  z-index: 3;
  color: var(--sk-warning);
  font-size: 34px;
  text-shadow:
    0 3px 8px rgba(0, 0, 0, 0.58),
    0 0 12px rgba(250, 204, 21, 0.42);
}

.wheel-center {
  position: absolute;
  width: 62px;
  height: 62px;
  border-radius: 50%;
  background:
    radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.24), transparent 30%),
    linear-gradient(135deg, #334155, #020617);
  border: 3px solid rgba(248, 250, 252, 0.34);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #f8fafc;
  font-size: 18px;
  z-index: 2;
  box-shadow:
    0 10px 20px rgba(0, 0, 0, 0.34),
    0 0 0 4px rgba(2, 6, 23, 0.28),
    inset 0 0 0 1px rgba(255, 255, 255, 0.12);
}

.wheel-sss-burst {
  position: absolute;
  inset: 18px;
  z-index: 5;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  text-align: center;
  pointer-events: none;
  color: #fffbeb;
  animation: wheel-sss-burst-fade 3.6s ease forwards;

  &::before {
    content: '';
    position: absolute;
    inset: 24px;
    border-radius: 50%;
    background:
      radial-gradient(circle, rgba(254, 243, 199, 0.26) 0%, rgba(250, 204, 21, 0.14) 36%, transparent 68%),
      conic-gradient(
        from 20deg,
        rgba(56, 189, 248, 0.04),
        rgba(250, 204, 21, 0.72),
        rgba(236, 72, 153, 0.42),
        rgba(56, 189, 248, 0.28),
        rgba(250, 204, 21, 0.72),
        rgba(56, 189, 248, 0.04)
      );
    filter: blur(0.2px);
    opacity: 0.94;
    animation: wheel-sss-halo-spin 1.45s linear infinite;
  }

  i,
  span {
    position: relative;
    z-index: 1;
  }

  i {
    font-size: 44px;
    color: var(--sk-warning);
    text-shadow:
      0 0 10px rgba(250, 204, 21, 0.9),
      0 0 22px rgba(236, 72, 153, 0.38),
      0 2px 6px rgba(0, 0, 0, 0.45);
    animation: wheel-sss-crown-pop 0.72s cubic-bezier(0.2, 1.4, 0.4, 1) both;
  }
}

.wheel-sss-ring {
  position: absolute;
  width: 210px;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid rgba(254, 243, 199, 0.76);
  box-shadow:
    0 0 0 8px rgba(250, 204, 21, 0.08),
    0 0 34px rgba(250, 204, 21, 0.58),
    inset 0 0 28px rgba(56, 189, 248, 0.2);
  animation: wheel-sss-ring-pulse 1.15s ease-out infinite;
}

.wheel-sss-title {
  font-size: 18px;
  font-weight: 800;
  color: #fff7ed;
  text-shadow:
    0 0 9px rgba(250, 204, 21, 0.82),
    0 2px 7px rgba(0, 0, 0, 0.48);
}

.wheel-sss-name {
  max-width: 230px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(254, 243, 199, 0.56);
  background: rgba(15, 23, 42, 0.72);
  color: var(--sk-warning);
  font-size: 12px;
  font-weight: 700;
  line-height: 1.25;
  overflow-wrap: anywhere;
  box-shadow: 0 8px 18px rgba(2, 6, 23, 0.28);
}

.wheel-action-row {
  display: flex;
  gap: 10px;
}

.wheel-draw-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  border: none;
  border-radius: 10px;
  padding: 10px;
  color: var(--sk-ink);
  background: linear-gradient(135deg, #f59e0b, #f97316);
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 0.2s,
    opacity 0.2s;

  small {
    font-size: 10px;
    color: var(--sk-ink);
    font-weight: 500;
  }

  &:hover:not(:disabled) {
    transform: translateY(-1px);
  }

  &.ten {
    background: linear-gradient(135deg, #d946ef, #8b5cf6);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

.wheel-last-result {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(34, 197, 94, 0.12);
  border: 1px solid rgba(74, 222, 128, 0.25);
  color: var(--sk-success);
  font-size: 12px;
  line-height: 1.35;

  i {
    margin-top: 1px;
  }
}

.wheel-prob-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(59, 130, 246, 0.12);
  border: 1px solid rgba(96, 165, 250, 0.25);
}

.wheel-prob-header {
  font-size: 11px;
  color: var(--sk-blue);
  font-weight: 700;
}

.wheel-prob-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}

.wheel-prob-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 6px;
  background: var(--sk-soft);
  border: 1px solid rgba(255, 255, 255, 0.08);

  &.rare {
    border-color: rgba(251, 191, 36, 0.45);
    background: rgba(251, 191, 36, 0.12);
  }
}

.prob-name {
  font-size: 10px;
  color: var(--sk-ink);
}

.prob-value {
  font-size: 11px;
  color: var(--sk-blue);
  font-weight: 700;
}

@keyframes wheel-sss-burst-fade {
  0% {
    opacity: 0;
    transform: scale(0.86);
  }
  12%,
  78% {
    opacity: 1;
    transform: scale(1);
  }
  100% {
    opacity: 0;
    transform: scale(1.08);
  }
}

@keyframes wheel-sss-halo-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes wheel-sss-crown-pop {
  0% {
    opacity: 0;
    transform: translateY(8px) scale(0.72);
  }
  70% {
    opacity: 1;
    transform: translateY(-2px) scale(1.08);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes wheel-sss-ring-pulse {
  0% {
    opacity: 0.82;
    transform: scale(0.82);
  }
  100% {
    opacity: 0;
    transform: scale(1.18);
  }
}

@media (max-width: 768px) {
  .wheel-stage {
    height: 290px;
  }

  .wheel-disc {
    width: 250px;
    height: 250px;
  }

  .wheel-segment-label {
    width: 66px;
    font-size: 9px;
  }

  .wheel-sss-burst {
    inset: 12px;

    i {
      font-size: 38px;
    }
  }

  .wheel-sss-ring {
    width: 184px;
  }

  .wheel-sss-title {
    font-size: 16px;
  }

  .wheel-sss-name {
    max-width: 204px;
  }
}

.consumable-title {
  color: var(--sk-success);

  i {
    color: var(--sk-success);
  }
}
</style>
<style lang="scss">
.status-bar-overlay.skylink-phone.sda-phone-ui.is-handset .phone-frame .status-content .shop-page {
  .shop-header { padding: 0; min-width: 0; margin: 0; height: auto; position: static; gap: 6px; }
  .allpass-banner { height: auto; min-height: 40px; }
  .allpass-banner-text { white-space: normal; font-size: 13px; }
  .shelf-tools { position: static; padding: 0; }
  .supply-options { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; padding: 9px; background: var(--hs-paper); }
  .supply-options button { grid-column: 1/-1; }
  .supply-ticket { display: none; }
  .shop-content, .item-section, .sub-category {
    height: auto; min-height: 0; max-height: none; overflow: visible; padding: 0; border: 0;
    display: block; margin: 0; background: none; box-shadow: none; clip-path: none;
  }
  .sub-title { font: 700 15px/1.4 var(--hs-ui); margin: 12px 0 8px; }
  .item-grid {
    display: grid; grid-template-columns: repeat(auto-fill,minmax(min(100%,137px),1fr)); gap: 9px;
    padding: 0; overflow: visible; max-height: none;
  }
  .shop-item {
    position: relative; display: flex; flex-direction: column; align-items: stretch; gap: 8px;
    margin: 0; padding: 9px; min-width: 0; height: auto; border-radius: 5px 15px 5px 5px;
    background: var(--hs-paper); color: var(--hs-ink); border: 1px solid var(--hs-rule);
    border-top: 3px solid var(--sh-gem,var(--hs-foil)); box-shadow: var(--hs-shadow);
    &:active { background: var(--hs-glint); }
    &:hover { transform: none; }
    .item-icon { width: 62px; height: 53px; flex: none; align-self: center; }
    .item-info { display: flex; align-items: flex-start; flex-direction: column; gap: 5px; min-width: 0; }
    .item-name { white-space: normal; word-break: break-word; color: var(--hs-ink); font: 700 15px/1.4 var(--hs-ui); }
    .item-effect { font: 500 13px/1.45 var(--hs-ui); color: var(--hs-hint); white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
    .item-price {
      position: static; margin-top: auto; padding: 5px 6px; display: flex; gap: 4px; justify-content: center; flex-wrap: wrap;
      background: var(--hs-rail); color: var(--hs-gold); border-radius: 3px; font: 750 14px/1.4 var(--hs-ui); min-width: 0;
    }
    .discounted-price { color: var(--hs-gold); }
    .original-price { color: #c7d5ed; font-size: 12px; }
    .item-grade, .item-type { font-size: 13px; }
    .combat-tag { position: absolute; top: 3px; left: 3px; right: auto; font-size: 12px; }
  }
  .shop-detail-view {
    display: flex; flex-direction: column; padding: 0; gap: 6px; height: auto;
    overflow: visible; max-height: none; min-height: 0; margin: 0;
  }
  .supply-receipt .detail-page-header { display: none; }
  .shop-detail-card {
    position: relative; inset: auto; width: 100%; max-width: 100%; min-width: 0; height: auto;
    border: 1px solid var(--hs-foil); background: var(--hs-paper); color: var(--hs-ink); box-shadow: var(--hs-shadow);
    overflow: visible; max-height: none; padding: 0; clip-path: none; border-radius: 5px 17px 5px 5px;
    .modal-header { padding: 12px; margin: 0; min-height: 47px; }
    .modal-header h3 { font-size: 17px; }
    .shop-detail-body { height: auto; max-height: none; overflow: visible; padding: 12px; }
    .detail-preview { min-width: 0; padding: 10px; align-items: flex-start; gap: 10px; }
    .preview-info { min-width: 0; }
    .preview-name { font-size: 17px; white-space: normal; }
    .preview-desc, .supply-effect, .fetish-desc { font-size: 14px; display: block; white-space: normal; line-height: 1.65; max-height: none; }
    .bonus-list { display: grid; grid-template-columns: repeat(auto-fit,minmax(115px,1fr)); gap: 7px; }
    .bonus-item { font-size: 14px; }
    .quantity-selector { flex-wrap: wrap; gap: 9px; align-items: center; }
    .quantity-control { display: flex; gap: 6px; flex: 1; min-width: 0; justify-content: flex-end; }
    .quantity-control .qty-btn { min-width: 42px; height: 42px; font-size: 20px; }
    .quantity-control input { min-width: 0; width: 62px; text-align: center; padding-inline: 4px; }
    .max-hint { flex-basis: 100%; font-size: 13px; }
    .detail-price-summary { display: flex; flex-wrap: wrap; margin-top: 9px; align-items: center; }
    .total-price { gap: 5px; flex-wrap: wrap; font-size: 17px; }
    .shop-detail-footer {
      position: sticky; bottom: -14px; z-index: 3; display: flex; margin: 0; padding: 9px; gap: 8px;
      border-top: 1px solid var(--hs-foil); background: var(--hs-rail); flex-wrap: wrap;
      button { flex: 1 0 auto; color: #172841; background: #f4f6fb; min-height: 44px; border-radius: 22px; font-size: 15px; padding: 8px 13px; }
      .confirm-btn { flex-grow: 2; background: #ffe0a5; }
    }
  }
  &:has(.shop-detail-card) {
    height: 100%; overflow: hidden; min-height: 0;
    .hs-sheets { padding-bottom: 0; overflow: hidden; }
    .shop-header { flex: none; }
    .shop-detail-view { flex: 1 1 0; height: 100%; min-height: 0; overflow: hidden; }
    .shop-detail-card { display: grid; grid-template: auto minmax(0,1fr) auto / minmax(0,1fr); min-height: 0; max-height: 100%; overflow: hidden; }
    .shop-detail-body { min-height: 0; height: auto; overflow: hidden auto; overscroll-behavior: contain; touch-action: pan-y; }
    .shop-detail-body > * { flex: none; min-width: 0; }
    .shop-detail-footer { position: static; }
    .shop-detail-card .modal-header { min-height: 41px; padding-block: 8px; }
  }
  .wheel-section {
    display: grid; grid-template-columns: minmax(0,1fr); gap: 10px; height: auto; padding: 10px; min-width: 0; overflow: visible;
    .wheel-cost-bar { display: flex; gap: 6px; flex-wrap: wrap; }
    .wheel-cost-main, .wheel-cost-extra { white-space: normal; flex-wrap: wrap; font-size: 13px; }
    .wheel-stage { width: min(100%,301px); height: auto; aspect-ratio: 1; margin: 0 auto; }
    .wheel-disc { width: 89%; height: 89%; }
    .shittim-wheel-orbit { width: 99%; height: 99%; }
    .wheel-segment-label { font-size: 11px; max-width: 28%; line-height: 1.15; }
    .wheel-type-tabs, .wheel-action-row { display: flex; align-items: stretch; gap: 6px; }
    button { flex: 1; min-height: 44px; height: auto; padding: 8px 5px; font-size: 14px; white-space: normal; }
    .wheel-prob-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(125px,1fr)); }
  }
  @container skylink (orientation: landscape) and (min-width: 580px) {
    .supply-ticket {
      display: grid; justify-items: center; gap: 5px; padding: 12px; border: 1px solid var(--hs-rule);
      background: var(--hs-paper); color: var(--hs-ink); border-radius: 5px 16px 5px 5px;
      svg { width: 69px; height: 69px; }
    }
    .hs-spine .hs-tabs button { flex: 1 0 auto; padding: 0 6px; }
    .hs-spine .find-box { flex-wrap: wrap; }
    .hs-spine .find-box label { flex-basis: 100%; }
    .hs-spine .find-box button { flex: 1; }
    .hs-spine .supply-options { padding: 0; gap: 5px; }
    .hs-spine .supply-options select { padding-inline: 5px; font-size: 14px; }
    .shop-detail-card .shop-detail-footer { bottom: 0; }
    .shop-detail-card .preview-icon { display: none; }
  }
  @container skylink (orientation: landscape) and (min-width: 760px) {
    .wheel-section {
      grid-template-columns: minmax(0,1fr) minmax(0,1fr); align-items: center;
      .wheel-stage { grid-area: 1/1/4/2; }
      .wheel-action-row,.wheel-type-tabs,.wheel-cost-bar { grid-column: 2; }
      .wheel-prob-panel,.wheel-last-result { grid-column: 1/-1; }
    }
  }
}
</style>
