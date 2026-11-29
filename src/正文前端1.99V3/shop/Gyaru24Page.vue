<template>
  <component :is="'style'">{{ gyaru24Styles }}</component>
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

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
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
import type { StoreItem } from './types';

defineEmits<{ back: [] }>();
const statData = ref<Record<string, any>>({});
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

function ownedFor(item: StoreItem) {
  const bag = statData.value.物品系统?.背包 ?? {};
  if (item.id === 'con_s_medal_muxinlan') return Number(bag.honor_medal_muxinlan?.数量 ?? 0);
  return Object.entries<Record<string, any>>(bag).reduce(
    (count, [name, entry]) =>
      name === item.name || (item.category === 'equipment' && name.startsWith(`${item.name}_`))
        ? count + Number(entry.数量 ?? 1)
        : count,
    0,
  );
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
