import { addPermanentNumericBonuses } from '../../shared/permanentNumericBonuses';
import { getLatestMvuData, replaceLatestMvuData, runLatestMvuTransaction } from '../../shared/mvuStore';
import { AMAMI_ALL_PASS_ITEM_NAME, hasAmamiAllPass } from '../../../../money/allowance';
import { creditMoney, debitMoney } from '../../../../money/ledger';
import { getDailyTalentEffect } from '../data/talentDatabase';
import { allEquipments, consumableSubCategories } from './storefrontCatalog';

export type BonusKey =
  | '魅力加成'
  | '幸运加成'
  | '基础性斗力加成'
  | '基础性斗力成算'
  | '基础忍耐力加成'
  | '基础忍耐力成算'
  | '闪避率加成'
  | '暴击率加成';

export const BONUS_KEYS: BonusKey[] = [
  '魅力加成',
  '幸运加成',
  '基础性斗力加成',
  '基础性斗力成算',
  '基础忍耐力加成',
  '基础忍耐力成算',
  '闪避率加成',
  '暴击率加成',
];

export function getCurrentTalentId(characterData: Record<string, any> | undefined | null): string | undefined {
  const talents = characterData?.技能系统?.$天赋;
  if (!talents || Object.keys(talents).length === 0) return undefined;
  return Object.keys(talents)[0];
}

export function getShopItemDiscount(item: any, talentId: string | undefined, hasAllPass = false): number {
  if (hasAllPass) return 100;
  if (item.salePrice != null && item.price > 0) {
    return Math.max(0, Math.min(99, Math.round(((item.price - item.salePrice) / item.price) * 100)));
  }

  if (!talentId) return 0;

  let discount = 0;
  discount += getDailyTalentEffect(talentId, 'shop_discount_all');

  if (item.category === 'consumable' && (item.effect?.staminaRestore || item.effect?.pleasureReduce)) {
    discount += getDailyTalentEffect(talentId, 'shop_discount_recovery');
  }

  if (item.category === 'equipment') {
    discount += getDailyTalentEffect(talentId, 'shop_discount_equipment');
  }

  if (item.category === 'consumable' && (item.effect?.permanent || item.effect?.permanentBonus)) {
    discount += getDailyTalentEffect(talentId, 'shop_discount_permanent');
  }

  return Math.min(discount, 50);
}

export function getShopDiscountedPrice(item: any, talentId: string | undefined, hasAllPass = false): number {
  if (hasAllPass) return 0;
  if (item.salePrice != null) return item.salePrice;
  const discount = getShopItemDiscount(item, talentId, false);
  return Math.floor((item.price * (100 - discount)) / 100);
}

export function buildStorefrontCatalog(isSpecialBattleUnlocked: boolean) {
  const visibleConsumables = isSpecialBattleUnlocked
    ? consumableSubCategories
    : consumableSubCategories.filter(sc => sc.type !== 'special_battle');
  return [
    ...allEquipments.map(item => ({ ...item, shelf: 'equipment', key: `equipment:${item.name}` })),
    ...visibleConsumables.flatMap(group => group.items.map((item: any) => ({ ...item, shelf: group.type, key: item.id }))),
  ];
}

export function getSlotType(slot: string): '主装备' | '副装备' | '饰品' | '特殊装备' {
  const slotMap: Record<string, '主装备' | '副装备' | '饰品' | '特殊装备'> = {
    主装备: '主装备',
    副装备: '副装备',
    饰品: '饰品',
    特殊装备: '特殊装备',
  };
  return slotMap[slot] || '饰品';
}

export function addEquipmentToBackpack(statData: any, equipment: any) {
  const itemData = {
    类型: '装备',
    等级: equipment.grade,
    描述: equipment.description,
    加成属性: equipment.bonuses || {},
    部位: getSlotType(equipment.slot),
  };
  const existing = statData.物品系统.背包[equipment.name];
  if (existing && typeof existing === 'object' && existing.类型 === '装备') {
    const currentQuantity = Math.max(1, Number(existing.数量 ?? 1) || 1);
    statData.物品系统.背包[equipment.name] = {
      ...existing,
      ...itemData,
      数量: currentQuantity + 1,
    };
    return;
  }

  statData.物品系统.背包[equipment.name] = {
    ...itemData,
    数量: 1,
  };
}

export function syncConsumableDefinition(entry: any, consumable: any, description = consumable.description) {
  entry.类型 = '消耗品';
  entry.等级 ??= 'C';
  entry.描述 = description;
  entry.战斗用品 = consumable.combatOnly || false;

  delete entry.耐力增加;
  delete entry.快感降低;
  delete entry.快感增加;
  delete entry.加成属性;
  delete entry.战斗效果列表;
  if (consumable.effect?.staminaRestore !== undefined) entry.耐力增加 = consumable.effect.staminaRestore;
  if (consumable.effect?.pleasureReduce !== undefined) entry.快感降低 = consumable.effect.pleasureReduce;
  if (consumable.effect?.pleasureIncrease !== undefined) entry.快感增加 = consumable.effect.pleasureIncrease;
  if (consumable.effect?.buff) entry.加成属性 = consumable.effect.buff;
  if (consumable.effect?.battleEffects) entry.战斗效果列表 = consumable.effect.battleEffects;
}

export function addConsumableToBackpack(statData: any, consumable: any, quantity: number) {
  const existing = statData.物品系统.背包[consumable.name];
  if (existing) {
    syncConsumableDefinition(existing, consumable);
    existing.数量 = (existing.数量 || 0) + quantity;
    return;
  }

  const data: any = {
    数量: quantity,
  };
  syncConsumableDefinition(data, consumable);

  statData.物品系统.背包[consumable.name] = data;
}

export function addPermanentBonus(statData: any, key: string, value: number) {
  if (!BONUS_KEYS.includes(key as BonusKey)) return;
  addPermanentNumericBonuses(statData, { [key]: value });
}

export async function purchaseStorefrontItem(options: {
  item: any;
  quantity: number;
  getDiscountedPrice: (item: any) => number;
}): Promise<boolean> {
  const { item, getDiscountedPrice } = options;
  let purchased = false;

  await runLatestMvuTransaction('商店购买', async () => {
    const mvuData = await getLatestMvuData();
    if (!mvuData || !mvuData.stat_data) return;

    if (!mvuData.stat_data.物品系统) mvuData.stat_data.物品系统 = {};
    if (!mvuData.stat_data.物品系统.背包) mvuData.stat_data.物品系统.背包 = {};

    let quantity = options.quantity;

    if (
      item.category === 'consumable' &&
      item.effect?.permanent &&
      Object.prototype.hasOwnProperty.call(item.effect.permanent, '_潜力')
    ) {
      if (!mvuData.stat_data.核心状态) mvuData.stat_data.核心状态 = {};
      const currentPotentialRaw = mvuData.stat_data.核心状态._潜力 ?? 0;
      const currentPotential = Number(currentPotentialRaw) || 0;
      const delta = Number(item.effect.permanent._潜力) || 0;

      if (item.id === 'con_p_6' && currentPotential >= 9.8) {
        if (typeof toastr !== 'undefined') {
          toastr.warning('潜力已接近上限（>=9.8），无法购买高级潜力觉醒药', '购买限制');
        }
        return;
      }
      if (item.id === 'con_p_5' && currentPotential >= 10) {
        if (typeof toastr !== 'undefined') {
          toastr.warning('潜力已达上限（10），无法购买潜力觉醒药', '购买限制');
        }
        return;
      }

      const remaining = Math.max(0, 10 - currentPotential);
      const maxUsable = delta > 0 ? Math.floor((remaining + 1e-9) / delta) : 0;

      if (maxUsable <= 0) {
        if (typeof toastr !== 'undefined') {
          toastr.warning('潜力提升空间不足，本次购买不会产生收益', '购买限制');
        }
        return;
      }

      if (quantity > maxUsable) {
        quantity = maxUsable;
        if (typeof toastr !== 'undefined') {
          toastr.info(`潜力最高为10，已自动将购买数量调整为 ${quantity}`, '数量调整');
        }
      }
    }

    const freeByAllPass = hasAmamiAllPass(mvuData.stat_data);
    const discountedUnitPrice = freeByAllPass ? 0 : getDiscountedPrice(item);
    const totalPrice = discountedUnitPrice * quantity;
    const currentGold = Number(mvuData.stat_data.物品系统._天海信用点 || 0);
    if (totalPrice > 0 && currentGold < totalPrice) {
      if (typeof toastr !== 'undefined') {
        toastr.error('天海信用点不足！', '购买失败');
      }
      return;
    }

    if (totalPrice > 0) {
      debitMoney(mvuData, totalPrice, 'shopping');
    }

    if (item.category === 'equipment') {
      addEquipmentToBackpack(mvuData.stat_data, item);
    } else if (item.category === 'gift') {
      const itemKey = item.name;
      const existing = mvuData.stat_data.物品系统.背包[itemKey];
      if (existing) {
        existing.数量 = (existing.数量 || 0) + quantity;
      } else {
        mvuData.stat_data.物品系统.背包[itemKey] = {
          类型: '其他',
          等级: 'C',
          描述: item.description,
          数量: quantity,
        };
      }
    } else if (item.category === 'consumable') {
      const itemKey = item.id === 'con_s_medal_muxinlan' ? 'honor_medal_muxinlan' : item.name;
      const existing = mvuData.stat_data.物品系统.背包[itemKey];

      if (existing) {
        syncConsumableDefinition(
          existing,
          item,
          item.id === 'con_s_medal_muxinlan' ? '刻有沐芯兰名字的三好学生荣誉勋章' : item.description,
        );
        existing.数量 = (existing.数量 || 0) + quantity;
      } else {
        const consumableData: any = {
          类型: '消耗品',
          等级: 'C',
          描述: item.id === 'con_s_medal_muxinlan' ? '刻有沐芯兰名字的三好学生荣誉勋章' : item.description,
          战斗用品: item.combatOnly || false,
          数量: quantity,
        };

        if (item.effect) {
          if (item.effect.staminaRestore) consumableData.耐力增加 = item.effect.staminaRestore;
          if (item.effect.pleasureReduce) consumableData.快感降低 = item.effect.pleasureReduce;
          if (item.effect.pleasureIncrease) consumableData.快感增加 = item.effect.pleasureIncrease;
          if (item.effect.buff) consumableData.加成属性 = item.effect.buff;
          if (item.effect.battleEffects) consumableData.战斗效果列表 = item.effect.battleEffects;

          if (item.effect.luckyEnvelope) {
            if (!mvuData.stat_data.核心状态) mvuData.stat_data.核心状态 = {};
            if (!mvuData.stat_data.基础属性) mvuData.stat_data.基础属性 = {};
            const results: string[] = [];
            for (let i = 0; i < quantity; i++) {
              const roll = Math.random();
              if (roll < 0.5) {
                const statPool = [
                  { key: '基础性斗力成算', label: '性斗力成算', target: 'bonus' },
                  { key: '基础忍耐力成算', label: '忍耐力成算', target: 'bonus' },
                  { key: '_魅力', label: '基础魅力', target: 'base' },
                  { key: '_幸运', label: '基础幸运', target: 'base' },
                ];
                const chosen = statPool[Math.floor(Math.random() * statPool.length)];
                if (chosen.target === 'bonus') {
                  addPermanentBonus(mvuData.stat_data, chosen.key, 1);
                } else {
                  mvuData.stat_data.基础属性[chosen.key] = (mvuData.stat_data.基础属性[chosen.key] || 0) + 1;
                }
                results.push(`${chosen.label}+1`);
              } else {
                const goldReward = Math.floor(Math.random() * 901) + 100;
                creditMoney(mvuData, goldReward, 'envelope');
                results.push(`天海信用点+${goldReward}`);
              }
            }
            await replaceLatestMvuData(mvuData);
            if (typeof toastr !== 'undefined') {
              toastr.success(`红包开启：${results.join(', ')}`, freeByAllPass ? `${AMAMI_ALL_PASS_ITEM_NAME}免单` : '恭喜发财');
            }
            purchased = true;
            return;
          }

          if (item.effect.permanent) {
            if (!mvuData.stat_data.核心状态) mvuData.stat_data.核心状态 = {};
            if (!mvuData.stat_data.基础属性) mvuData.stat_data.基础属性 = {};
            const baseAttributeKeyMap: Record<string, string> = {
              魅力: '_魅力',
              幸运: '_幸运',
              闪避率: '_闪避率',
              暴击率: '_暴击率',
            };
            for (const [key, value] of Object.entries(item.effect.permanent)) {
              if (key === '_潜力') {
                const currentPotentialRaw = mvuData.stat_data.核心状态._潜力 ?? 0;
                const currentPotential = Number(currentPotentialRaw) || 0;
                const nextPotential = Math.min(10, currentPotential + (Number(value) || 0) * quantity);
                mvuData.stat_data.核心状态._潜力 = nextPotential;
              } else if (baseAttributeKeyMap[key]) {
                const baseKey = baseAttributeKeyMap[key];
                mvuData.stat_data.基础属性[baseKey] =
                  (mvuData.stat_data.基础属性[baseKey] || 0) + (value as number) * quantity;
              } else {
                mvuData.stat_data.核心状态[key] =
                  (mvuData.stat_data.核心状态[key] || 0) + (value as number) * quantity;
              }
            }
            await replaceLatestMvuData(mvuData);
            if (typeof toastr !== 'undefined') {
              toastr.success(
                freeByAllPass ? `已刷「${AMAMI_ALL_PASS_ITEM_NAME}」免费使用，永久属性提升成功！` : '永久属性提升成功！',
                freeByAllPass ? `${AMAMI_ALL_PASS_ITEM_NAME}免单` : '购买成功',
              );
            }
            purchased = true;
            return;
          }

          if (item.effect.permanentBonus) {
            for (const [key, value] of Object.entries(item.effect.permanentBonus)) {
              addPermanentBonus(mvuData.stat_data, key, (value as number) * quantity);
            }
            await replaceLatestMvuData(mvuData);
            if (typeof toastr !== 'undefined') {
              toastr.success(
                freeByAllPass ? `已刷「${AMAMI_ALL_PASS_ITEM_NAME}」免费使用，永久属性提升成功！` : '永久属性提升成功！',
                freeByAllPass ? `${AMAMI_ALL_PASS_ITEM_NAME}免单` : '购买成功',
              );
            }
            purchased = true;
            return;
          }
        }

        mvuData.stat_data.物品系统.背包[itemKey] = consumableData;
      }
    }

    await replaceLatestMvuData(mvuData);
    if (typeof toastr !== 'undefined') {
      toastr.success(
        freeByAllPass
          ? `已刷「${AMAMI_ALL_PASS_ITEM_NAME}」免费领取 ${item.name} x${quantity}`
          : `成功购买 ${item.name} x${quantity}`,
        freeByAllPass ? `${AMAMI_ALL_PASS_ITEM_NAME}免单` : '购买成功',
      );
    }
    purchased = true;
  });

  return purchased;
}
