<template>
  <component :is="'style'">{{ phonePresentation ? phoneStyles : gyaru24Styles }}</component>
  <Gyaru24Storefront
    :catalog="catalog"
    :selected-item="selectedItem"
    :quantity="quantity"
    :busy="busy || !ready"
    :wallet="wallet"
    :has-all-pass="hasAllPass"
    :price-for="priceFor"
    :owned-for="ownedFor"
    @back="$emit('back')"
    @select="selectItem"
    @quantity="setQuantity"
    @purchase="purchase"
  />
</template>

<script lang="ts">
function indexInventory(bag: Record<string, { 数量?: unknown }>) {
  const exact = new Map<string, number>();
  const equipment = new Map<string, number>();
  for (const [name, entry] of Object.entries(bag)) {
    const quantity = Number(entry.数量 ?? 1);
    exact.set(name, quantity);
    // 装备实例键可含多个下划线，每个完整前缀都可能是商品名。
    for (let end = name.indexOf('_'); end !== -1; end = name.indexOf('_', end + 1)) {
      const prefix = name.slice(0, end);
      equipment.set(prefix, (equipment.get(prefix) ?? 0) + quantity);
    }
  }
  return { exact, equipment, medal: Number(bag.honor_medal_muxinlan?.数量 ?? 0) };
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { hasAmamiAllPass } from '../money/allowance';
import { isSpecialBattleUnlocked } from '../phone/terminal/shared/localPreferences';
import { getLatestStatData } from '../phone/terminal/shared/mvuStore';
import {
  buildStorefrontCatalog,
  getCurrentTalentId,
  getShopDiscountedPrice,
  purchaseStorefrontItem,
} from '../phone/terminal/性斗学园脚本/shop/storefrontCore';
import Gyaru24Storefront from './Gyaru24Storefront.vue';
import gyaru24Styles from './gyaru24.css?raw';
import phoneStyles from './gyaru24-phone.css?raw';
import { usePhonePresentation } from '../fullscreen/fullscreen-controller';
import type { StoreItem } from './types';

defineEmits<{ back: [] }>();
const phonePresentation = usePhonePresentation();
const statData = shallowRef<Record<string, any>>({});
const ready = ref(false);
const busy = ref(false);
const selectedItem = ref<StoreItem | null>(null);
const quantity = ref(1);
const specialUnlocked = ref(false);

const wallet = computed(() => Number(statData.value.物品系统?._天海信用点 ?? 0));
const hasAllPass = computed(() => hasAmamiAllPass(statData.value));
const talentId = computed(() => getCurrentTalentId(statData.value));
const catalog = computed<StoreItem[]>(() => buildStorefrontCatalog(specialUnlocked.value) as StoreItem[]);

function priceFor(item: StoreItem): number {
  return getShopDiscountedPrice(item, talentId.value, hasAllPass.value);
}

function selectItem(item: StoreItem | null) {
  selectedItem.value = item;
  quantity.value = 1;
}

function setQuantity(value: number) {
  quantity.value = value;
}

let disposed = false;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners: { stop: () => void }[] = [];

const inventory = computed(() => indexInventory(statData.value.物品系统?.背包 ?? {}));
function ownedFor(item: StoreItem) {
  const { exact, equipment, medal } = inventory.value;
  if (item.id === 'con_s_medal_muxinlan') return medal;
  return (exact.get(item.name) ?? 0) + (item.category === 'equipment' ? equipment.get(item.name) ?? 0 : 0);
}

async function refresh() {
  const data = await getLatestStatData();
  if (!disposed && data) {
    statData.value = data;
    ready.value = true;
  }
}

async function purchase() {
  if (busy.value || !selectedItem.value) return;
  busy.value = true;
  try {
    const purchased = await purchaseStorefrontItem({
      item: selectedItem.value,
      quantity: quantity.value,
      getDiscountedPrice: priceFor,
    });
    if (purchased) {
      selectedItem.value = null;
      await refresh();
    }
  } catch (error) {
    console.error('[商店] 购买失败:', error);
    if (typeof toastr !== 'undefined') {
      toastr.error('购买失败，请重试', '错误');
    }
  } finally {
    busy.value = false;
  }
}

onMounted(() => {
  specialUnlocked.value = isSpecialBattleUnlocked();
  void refresh();
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      void refresh();
    }, 100);
  };
  for (const event of ['mag_before_message_update', tavern_events.MESSAGE_SWIPED, tavern_events.MESSAGE_DELETED])
    listeners.push(eventOn(event, schedule));
});

onBeforeUnmount(() => {
  disposed = true;
  clearTimeout(timer);
  listeners.forEach(listener => listener.stop());
});
</script>
