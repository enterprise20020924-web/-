<template>
  <section
    ref="root"
    class="gyaru24-store"
    :class="{ 'is-reviewing': reviewing, 'hh-page pocket-store': phonePresentation, 'is-night': phonePresentation && isMidnightMode }"
    aria-label="辣妹24便利店"
    @keydown.esc.stop.prevent="goBack"
  >
    <img v-if="!phonePresentation" class="gyaru24-background" :src="artworkUrl" alt="便利店的店员正从收银台后招手" draggable="false" />
    <header class="gyaru24-header">
      <svg class="gyaru24-canopy" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true">
        <path fill="#160e43" d="M0 0h1440v69L804 57 0 85Z" />
        <path fill="#fff" d="M322 4h914l-97 44-786 17Z" />
        <path fill="#17ecef" d="m277 0 971 1-339 37-511 38Z" />
        <path fill="#ff2e74" d="M0 0h1217L531 53 0 77Z" />
        <path fill="#e30057" d="M0 0h383L74 72 0 76ZM222 73 655 0h274Z" />
        <path fill="#ffea45" d="m314 85 134-39-48 17L675 38ZM952 10 1237 0h203v7l-203-2-190 17 69-15Z" />
        <path fill="#ff4c90" d="M852 53 1440 71v9Z" />
      </svg>
      <button
        type="button"
        class="gyaru24-back"
        :aria-label="phonePresentation ? '返回' : '返回校园地图'"
        @click="goBack"
      >
        <MapIcon name="back" /><span v-if="phonePresentation">返回</span>
      </button>
      <StoreSign />
      <span v-if="hasAllPass" class="gyaru24-allpass">一卡通免单</span>
      <div class="gyaru24-wallet" aria-label="持有天海信用点">
        <MoonCoin /><strong :key="wallet">{{ format(wallet) }}</strong
        ><b>CP</b>
      </div>
    </header>

    <div class="gyaru24-layout">
      <section class="gyaru24-catalog" aria-label="商品货架">
        <svg v-if="!phonePresentation" class="gyaru24-board" viewBox="0 0 800 800" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern :id="uid + 'pop'" width="10" height="10" patternUnits="userSpaceOnUse">
              <circle fill="var(--print)" cx="3" cy="3" r="1.3" />
            </pattern>
          </defs>
          <path fill="#160e43" d="M0 0h800l-48 800H0Z" />
          <path fill="#ff2669" d="M0 0h794l-49 800H0Z" />
          <path fill="var(--panel)" d="M0 0h785l-48 800H0Z" />
          <path :fill="'url(#' + uid + 'pop)'" d="M0 0h785l-48 800H0Z" />
          <path fill="#ffeb49" d="M759 595 796 91l-11 259 6-60-38 409ZM0 800v-34l421 34Z" />
          <path fill="#e21367" d="m0 800 350-4L0 782Z" />
        </svg>
        <div class="gyaru24-catalog-tools">
          <nav class="gyaru24-categories" aria-label="商品分类">
            <button
              v-for="category in categories"
              :key="category.id"
              type="button"
              :aria-pressed="activeCategory === category.id"
              :class="{ active: activeCategory === category.id }"
              @click="chooseAisle(category.id)"
            >
              {{ category.name }}
            </button>
          </nav>
          <div class="gyaru24-filters">
            <label class="gyaru24-search">
              <MapIcon name="search" />
              <input v-model.trim="query" type="search" placeholder="商品名或效果" aria-label="搜索商品"
                enterkeyhint="search" @keydown.enter="finishSearch" />
              <span aria-live="polite">{{ productRows.length }} 件</span>
            </label>
            <div v-if="activeCategory === 'equipment'" class="gyaru24-equipment">
              <select v-model="grade" aria-label="装备等级">
                <option value="">全部等级</option>
                <option v-for="value in ['C', 'B', 'A', 'S', 'SS']" :key="value">{{ value }}</option>
              </select>
              <select v-model="slot" aria-label="装备部位">
                <option value="">全部部位</option>
                <option v-for="value in slots" :key="value">{{ value }}</option>
              </select>
            </div>
            <button
              class="gyaru24-sort"
              type="button"
              :aria-label="sortLabel"
              :title="sortLabel"
              @click="sortOrder = sortOrder === 0 ? 1 : sortOrder === 1 ? -1 : 0"
            >
              {{ phonePresentation && sortOrder ? sortOrder === 1 ? '低价优先' : '高价优先' : '价格' }}
              <svg viewBox="0 0 18 18" aria-hidden="true">
                <path d="M4 8 9 2l5 6Z" :opacity="sortOrder < 0 ? 0.28 : 1" />
                <path d="m4 10 5 6 5-6Z" :opacity="sortOrder > 0 ? 0.28 : 1" />
              </svg>
            </button>
          </div>
        </div>
        <div ref="shelf" class="gyaru24-product-scroll" :data-panel-scroll="phonePresentation ? '' : null" @pointerdown="panShelf">
          <div v-if="phonePresentation" class="store-welcome">
            <img :src="artworkUrl" alt="" draggable="false"/>
            <StoreBasket class="gyaru24-basket"/>
            <strong>今天想买些什么？</strong>
          </div>
          <div v-if="productRows.length" :key="activeCategory" class="gyaru24-product-grid">
            <button
              v-for="({ item, price }, i) in productRows"
              :key="item.key"
              type="button"
              class="gyaru24-product"
              :style="i < 12 ? { '--order': i } : undefined"
              :class="{ selected: selectedItem?.key === item.key }"
              :aria-pressed="selectedItem?.key === item.key"
              :disabled="busy"
              @click="selectProduct(item, $event)"
            >
              <span class="gyaru24-product-picture">
                <span v-if="item.grade" class="gyaru24-grade" :data-grade="item.grade">{{ item.grade }}</span>
                <ProductGlyph :item="item" />
                <span v-if="ownedFor(item)" class="gyaru24-owned">持有 {{ ownedFor(item) }}</span>
                <span v-if="selectedItem?.key === item.key" class="gyaru24-selected-mark"
                  ><MapIcon name="check"
                /></span>
              </span>
              <strong class="gyaru24-product-name">{{ item.name }}</strong>
              <span class="gyaru24-product-effect">{{ item.effectText ?? item.slot }}</span>
              <span class="gyaru24-product-price">
                <small v-if="!hasAllPass">CP</small><strong>{{ hasAllPass ? '免费' : format(price) }}</strong>
                <del v-if="price < item.price && !hasAllPass">{{ format(item.price) }}</del>
                <MapIcon name="plus" />
              </span>
            </button>
          </div>
          <div v-else class="gyaru24-no-products">
            <MapIcon name="search" /><strong>没找到符合条件的商品</strong>
            <button v-if="phonePresentation && query && activeCategory !== 'all'" class="hh-main" type="button" @click="activeCategory = 'all'">在全部商品中查找</button>
            <button type="button" @click="clearFilters">清除筛选</button>
          </div>
        </div>
      </section>

      <aside class="gyaru24-checkout" :class="{ 'is-idle': !selectedItem && !receipt }" aria-label="收银台">
        <template v-if="selectedItem || receipt">
          <svg v-if="!phonePresentation" class="gyaru24-ticket" viewBox="0 0 600 320" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#130e38" d="M6 11 600 5l-14 307-565 8Z" />
            <path fill="#ff236d" d="M0 6 591 0l-11 306-565 9Z" />
            <path
              fill="var(--paper)"
              d="M9 13 587 4l-11 289L565 302l-10-8 L544 302l-10-8 L523 302l-10-8 L502 302l-10-8 L481 303l-10-8 L460 303l-10-8 L439 303l-10-8 L418 303l-10-8 L397 304l-10-8 L376 304l-10-8 L355 304l-10-8 L334 304l-10-8 L313 305l-10-8 L292 305l-10-8 L271 305l-10-8 L250 305l-10-8 L229 306l-10-8 L208 306l-10-8 L187 306l-10-8 L166 306l-10-8 L145 307l-10-8 L124 307l-10-8 L103 307l-10-8 L82 307l-10-8 L61 308l-10-8 L40 308l-10-8L22 307Z"
            />
          </svg>
          <header class="gyaru24-checkout-heading">
            <h2><MapIcon name="basket" />{{ selectedItem ? '收银台' : '购物小票' }}</h2>
            <svg class="gyaru24-barcode" viewBox="0 0 122 20" fill="currentColor" aria-hidden="true">
              <path
                d="M0 0h3v20H0zM5 0h1v20H5zM8 0h6v20H8zM16 0h2v20h-2zM20 0h1v20h-1zM23 0h4v20h-4zM29 0h1v20h-1zM32 0h2v20h-2zM36 0h5v20h-5zM44 0h2v20h-2zM48 0h1v20h-1zM52 0h6v20h-6zM60 0h3v20h-3zM65 0h2v20h-2zM70 0h5v20h-5zM77 0h1v20h-1zM80 0h2v20h-2zM84 0h6v20h-6zM94 0h1v20h-1zM98 0h3v20h-3zM103 0h6v20h-6zM111 0h2v20h-2zM115 0h2v20h-2zM119 0h3v20h-3z"
              />
              <path :key="selectedItem?.key" class="gyaru24-scan" d="M0 0h3v20H0Z" fill="#f21d5d" />
            </svg>
            <button ref="browseButton" type="button" class="gyaru24-browse" :disabled="phonePresentation && busy" @click="returnToProducts">
              <MapIcon name="back" />继续选购
            </button>
          </header>
          <template v-if="selectedItem">
            <div :key="selectedItem.key" class="gyaru24-selection" :data-panel-scroll="phonePresentation ? '' : null" @pointerdown="panShelf">
              <div class="gyaru24-selection-art"><ProductGlyph :item="selectedItem" /></div>
              <div class="gyaru24-selection-copy">
                <strong>{{ selectedItem.name }}</strong>
                <small v-if="phonePresentation">单价 {{ format(priceFor(selectedItem)) }} CP</small>
                <b v-if="selectedItem.grade">{{ selectedItem.grade }} 级 · {{ selectedItem.slot }}</b>
                <p>{{ selectedItem.description }}</p>
                <b v-if="selectedItem.effectText && selectedItem.effectText !== selectedItem.description">{{
                  selectedItem.effectText
                }}</b>
                <div v-if="selectedItem.bonuses" class="gyaru24-bonuses">
                  <span v-for="(value, key) in selectedItem.bonuses" :key="key"
                    >{{ key }} <b>{{ value > 0 ? '+' : '' }}{{ value }}</b></span
                  >
                </div>
              </div>
            </div>
            <div class="gyaru24-units">
              <span v-if="selectedItem.shelf === 'permanent'">购买后自动使用</span>
              <span v-else>已持有 {{ ownedFor(selectedItem) }} 件</span>
              <div v-if="selectedItem.category !== 'equipment'" class="gyaru24-quantity">
                <button
                  type="button"
                  aria-label="减少购买数量"
                  :disabled="quantity <= 1 || busy"
                  @click="$emit('quantity', quantity - 1)"
                >
                  <MapIcon name="minus" />
                </button>
                <span>{{ quantity }}</span>
                <button
                  type="button"
                  aria-label="增加购买数量"
                  :disabled="busy"
                  @click="$emit('quantity', quantity + 1)"
                >
                  <MapIcon name="plus" />
                </button>
                <button v-if="phonePresentation && selectedItem.shelf !== 'permanent'" type="button"
                  aria-label="增加五件" :disabled="busy" @click="$emit('quantity', quantity + 5)">+5</button>
              </div>
              <b v-else>单次购买 1 件</b>
            </div>
            <footer class="gyaru24-checkout-footer">
              <div>
                <span>合计</span>
                <strong :key="total">{{ format(total) }}<small> CP</small></strong>
              </div>
              <button
                type="button"
                class="gyaru24-buy"
                :disabled="busy || (!hasAllPass && wallet < total)"
                @click="$emit('purchase')"
              >
                {{ busy ? '结账中…' : hasAllPass ? '一卡通免单' : wallet < total ? '信用点不足' : '确认购买' }}
                <MapIcon name="chevron" />
              </button>
            </footer>
          </template>
          <div v-else-if="receipt" class="gyaru24-purchased" role="status">
            <ProductGlyph :item="receipt" />
            <div>
              <strong>{{ receipt.name }}</strong>
              <b>{{ receipt.shelf === 'permanent' ? '已自动使用' : '现持有 ' + ownedFor(receipt) + ' 件' }}</b>
              <span>余额 {{ format(wallet) }} CP</span>
            </div>
            <svg class="gyaru24-stamp" viewBox="0 0 98 98" role="img" aria-label="已结账">
              <g stroke="currentColor" fill="none">
                <circle cx="49" cy="49" r="45" stroke-width="5" />
                <circle cx="49" cy="49" r="38.5" stroke-width="1.5" />
                <path d="M39 25l7 7 13-14M26 66h46" stroke-width="4" />
                <path d="M49 69v11m-5-5h10" stroke-width="2" />
              </g>
              <text x="49" y="58" text-anchor="middle" fill="currentColor" font-size="22" font-weight="1000">
                已结账
              </text>
            </svg>
          </div>
        </template>
        <div v-else-if="!phonePresentation" class="gyaru24-empty-selection">
          <svg viewBox="0 0 540 153" preserveAspectRatio="none" aria-hidden="true">
            <path d="M14 45 323 19 389 0l-20 14 168-5-21 116L34 151Z" fill="#160f47" />
            <path d="M3 31 329 12 294 26 526 8l-16 110L28 142Z" fill="#ff276a" />
            <path d="M23 33 326 17 388 0l-15 13 151-7-21 105L39 136Z" fill="var(--paper)" />
            <path d="m333 119 167-13 26-58-12 48 21-23-20 39Z" fill="#ffe844" />
          </svg>
          <StoreBasket class="gyaru24-basket" />
          <div><strong>今天想买些什么？</strong><span>选一件商品，看看详情吧。</span></div>
        </div>
      </aside>
    </div>
  </section>
</template>

<script lang="ts">
const format = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format;
const categoryNames: Record<string, string> = {
  all: '全部',
  recovery: '恢复',
  equipment: '装备',
  combat_debuff: '战斗',
  temp_buff: '强化',
  permanent: '成长',
  special_battle: '特殊',
};
</script>
<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef, useId, watch } from 'vue';
import { useWorkspaceArtwork, usePhonePresentation } from '../fullscreen/fullscreen-controller';
import { useNarrativeChatTheme } from '../modules/narrative-chat-theme';
import { beginMousePan } from '../mobile/reader-pan';
import MapIcon from '../map/MapIcon.vue';
import MoonCoin from '../bank/MoonCoin.vue';
import ProductGlyph from './ProductGlyph.vue';
import StoreSign from './StoreSign.vue';
import StoreBasket from './StoreBasket.vue';
import { fullscreenGyaru24ArtworkUrl, gyaru24ArtworkUrl } from './artwork';
import type { StoreItem } from './types';

const props = defineProps<{
  catalog: StoreItem[];
  selectedItem: StoreItem | null;
  quantity: number;
  busy: boolean;
  wallet: number;
  hasAllPass?: boolean;
  priceFor: (item: StoreItem) => number;
  ownedFor: (item: StoreItem) => number;
}>();
const emit = defineEmits<{ back: []; select: [item: StoreItem]; quantity: [value: number]; purchase: [] }>();
const uid = 'gyaru-' + useId();
const phonePresentation = usePhonePresentation();
const { isMidnightMode } = useNarrativeChatTheme();
const artworkUrl = useWorkspaceArtwork(gyaru24ArtworkUrl, fullscreenGyaru24ArtworkUrl);
const root = ref<HTMLElement | null>(null);
const shelf = ref<HTMLElement | null>(null);
const browseButton = ref<HTMLButtonElement | null>(null);
const reviewing = ref(false);
const receipt = shallowRef<StoreItem | null>(null);
let selectedButton: HTMLButtonElement | null = null;
let catalogScroll = 0;

async function selectProduct(item: StoreItem, event: MouseEvent) {
  selectedButton = event.currentTarget as HTMLButtonElement;
  catalogScroll = shelf.value?.scrollTop ?? 0;
  receipt.value = null;
  emit('select', item);
  reviewing.value = true;
  await nextTick();
  if (browseButton.value?.offsetWidth) browseButton.value.focus({ preventScroll: true });
}

watch(
  () => props.selectedItem,
  (next, item) => {
    if (item && !next) receipt.value = item;
  },
);

async function returnToProducts() {
  reviewing.value = false;
  await nextTick();
  if (shelf.value) shelf.value.scrollTop = catalogScroll;
  selectedButton?.focus({ preventScroll: true });
}
function goBack() {
  if (phonePresentation.value && reviewing.value && props.busy) return;
  if (reviewing.value && browseButton.value?.offsetWidth) void returnToProducts();
  else emit('back');
}
function panShelf(event: PointerEvent) {
  if (phonePresentation.value) beginMousePan(event);
}
function finishSearch(event: KeyboardEvent) {
  if (phonePresentation.value && !event.isComposing) (event.currentTarget as HTMLInputElement).blur();
}
function chooseAisle(id: string) {
  if (phonePresentation.value && id === activeCategory.value) shelf.value?.scrollTo(0, 0);
  else activeCategory.value = id;
}

const activeCategory = ref('recovery');
const query = ref('');
const grade = ref('');
const slot = ref('');
const sortOrder = ref(0);
const sortLabel = computed(() =>
  sortOrder.value === 0 ? '按价格从低到高排列' : sortOrder.value === 1 ? '按价格从高到低排列' : '恢复货架顺序',
);
const categories = computed(() =>
  Object.entries(categoryNames)
    .filter(([id]) => id === 'all' || props.catalog.some(item => item.shelf === id))
    .map(([id, name]) => ({ id, name })),
);
const slots = computed(() => [...new Set(props.catalog.map(item => item.slot).filter((key): key is string => !!key))]);
const productRows = computed(() => {
  const keyword = query.value.toLowerCase();
  const rows = props.catalog
    .filter(item => {
      if (activeCategory.value !== 'all' && activeCategory.value !== item.shelf) return false;
      if (
        activeCategory.value === 'equipment' &&
        ((grade.value && item.grade !== grade.value) || (slot.value && item.slot !== slot.value))
      )
        return false;
      return (
        !keyword ||
        [item.name, item.description, item.effectText, item.slot, ...Object.keys(item.bonuses ?? {})]
          .join(' ')
          .toLowerCase()
          .includes(keyword)
      );
    })
    .map(item => ({ item, price: props.priceFor(item) }));
  return sortOrder.value ? rows.sort((a, b) => sortOrder.value * (a.price - b.price)) : rows;
});
const total = computed(() => (props.selectedItem ? props.priceFor(props.selectedItem) * props.quantity : 0));

function clearFilters() {
  query.value = grade.value = slot.value = '';
}
watch([activeCategory, query, grade, slot, sortOrder], () => {
  if (shelf.value) shelf.value.scrollTop = 0;
  catalogScroll = 0;
});
onMounted(() => {
  root.value?.querySelector<HTMLButtonElement>('.gyaru24-back')?.focus({ preventScroll: true });
});
</script>
