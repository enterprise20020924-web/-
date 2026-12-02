export { countNarrativeFloorsFromHostChat, hasVisibleNarrativeText } from './narrative-floor-index';
import { creditMoney, ensureMoney, readMoneyState, type MoneyData } from './ledger';

export const AMAMI_ALL_PASS_ITEM_NAME = '天海一卡通';

export const AMAMI_ALL_PASS_ITEM = {
  类型: '其他',
  等级: 'SS',
  描述: '天海学园向 SS 及以上段位学生颁发的最高权限校园通卡。持卡可在学园商店、辣妹24、转盘及技能兑换处刷卡免费消费，永久持有且不可售出。',
  数量: 1,
} as const;

/** 天海学生津贴定额（宽裕档）：刨除用户发言与开局楼层后，每个 AI 正文楼层发放一次。 */
export const STUDENT_ALLOWANCE_BY_RANK: Readonly<Record<string, number>> = {
  D: 300,
  C: 800,
  B: 2000,
  A: 5000,
  S: 12000,
};

export const ALL_PASS_ELIGIBLE_RANKS: ReadonlySet<string> = new Set(['SS', 'SSS', 'EX']);

export const STUDENT_ALLOWANCE_PROMPT_ID = 'amami-student-allowance-v1';

export const STUDENT_ALLOWANCE_PROMPT_CONTENT =
  '天海学园学生津贴与「天海一卡通」由前端脚本自动结算与发放，AI 不得在剧情或变量更新中重复增减学生津贴金额。除用户发言楼层与开局楼层外，每个 AI 正文楼层按当前段位自动发放天海信用点：D 段 300、C 段 800、B 段 2000、A 段 5000、S 段 12000；达到 SS 及以上段位后停止按楼发放零散津贴，自动获得永久道具「天海一卡通」，持卡在校内商店、辣妹24、转盘及技能兑换处刷卡全场免费消费。';

export function normalizeStudentRank(raw: unknown): string {
  const unwrapped = Array.isArray(raw) ? raw[0] : raw;
  const text = String(unwrapped ?? '').trim();
  if (!text) return '';
  const match = text.match(/^(EX|SSS|SS|S|A|B|C|D)(?:[\s\-·_]*RANK|段位|段|级)?$/i);
  return match ? match[1].toUpperCase() : '';
}

export function readStudentRank(statData: Record<string, any> | undefined | null): string {
  return normalizeStudentRank(statData?.角色基础?._段位 ?? statData?.角色基础?.段位);
}

export function getStudentAllowanceForRank(rank: unknown): number {
  return STUDENT_ALLOWANCE_BY_RANK[normalizeStudentRank(rank)] ?? 0;
}

export function isAllPassRank(rank: unknown): boolean {
  return ALL_PASS_ELIGIBLE_RANKS.has(normalizeStudentRank(rank));
}

export function hasAmamiAllPassItem(statData: Record<string, any> | undefined | null): boolean {
  const entry = statData?.物品系统?.背包?.[AMAMI_ALL_PASS_ITEM_NAME];
  if (!entry || typeof entry !== 'object') return false;
  const quantity = Number(entry.数量 ?? 1);
  return Number.isFinite(quantity) ? quantity > 0 : true;
}

/** 持有永久道具「天海一卡通」或已达 SS 及以上段位，均享受刷卡全场免费消费。 */
export function hasAmamiAllPass(statData: Record<string, any> | undefined | null): boolean {
  return hasAmamiAllPassItem(statData) || isAllPassRank(readStudentRank(statData));
}

export function isProtectedInventoryItem(itemKey: string): boolean {
  return itemKey === AMAMI_ALL_PASS_ITEM_NAME;
}

function needsAllPass(statData: MoneyData['stat_data']): boolean {
  if (!ALL_PASS_ELIGIBLE_RANKS.has(readStudentRank(statData))) return false;
  const item = statData.物品系统?.背包?.[AMAMI_ALL_PASS_ITEM_NAME];
  return !(item && item.类型 === AMAMI_ALL_PASS_ITEM.类型 && item.等级 === AMAMI_ALL_PASS_ITEM.等级 &&
    item.描述 === AMAMI_ALL_PASS_ITEM.描述 && Number(item.数量 ?? 0) >= 1);
}

export function needsStudentAllowance(data: MoneyData, floor: number, mode: 'advance' | 'baseline'): boolean {
  const cursor = readMoneyState(data)?.allowanceFloor;
  return cursor === undefined || (mode === 'advance' && cursor < floor) || needsAllPass(data.stat_data);
}

export function ensureAmamiAllPass(data: MoneyData | Record<string, any> | undefined): boolean {
  if (!data?.stat_data) return false;
  if (!needsAllPass(data.stat_data)) return false;
  if (!data.stat_data.物品系统 || typeof data.stat_data.物品系统 !== 'object') {
    data.stat_data.物品系统 = {};
  }
  if (!data.stat_data.物品系统.背包 || typeof data.stat_data.物品系统.背包 !== 'object') {
    data.stat_data.物品系统.背包 = {};
  }
  data.stat_data.物品系统.背包[AMAMI_ALL_PASS_ITEM_NAME] = { ...AMAMI_ALL_PASS_ITEM };
  return true;
}

export interface StudentAllowanceSettlementResult {
  changed: boolean;
  credited: number;
  grantedAllPass: boolean;
}

export function settleStudentAllowance(
  data: MoneyData,
  narrativeFloor: number,
  options?: { mode?: 'advance' | 'baseline'; previous?: MoneyData },
): StudentAllowanceSettlementResult {
  if (!data?.stat_data) {
    return { changed: false, credited: 0, grantedAllPass: false };
  }
  const safeFloor = Math.max(0, Math.floor(Number(narrativeFloor) || 0));
  const mode = options?.mode ?? 'advance';
  if (!needsStudentAllowance(data, safeFloor, mode) && !options?.previous) {
    return { changed: false, credited: 0, grantedAllPass: false };
  }
  const state = ensureMoney(data, options?.previous);
  let changed = false;

  const grantedAllPass = ensureAmamiAllPass(data);
  if (grantedAllPass) changed = true;

  if (mode === 'baseline') {
    if (state.allowanceFloor === undefined) {
      state.allowanceFloor = safeFloor;
      changed = true;
    }
    return { changed, credited: 0, grantedAllPass };
  }

  if (state.allowanceFloor === undefined) {
    // 既有存档首次遇到新 AI 回复时，以当前楼层前一层为基准，避免补发历史所有楼层。
    state.allowanceFloor = Math.max(0, safeFloor - 1);
    changed = true;
  }

  const delta = safeFloor - state.allowanceFloor;
  if (delta <= 0) {
    return { changed, credited: 0, grantedAllPass };
  }

  state.allowanceFloor = safeFloor;
  changed = true;

  if (hasAmamiAllPass(data.stat_data)) {
    return { changed, credited: 0, grantedAllPass };
  }

  const perFloor = getStudentAllowanceForRank(readStudentRank(data.stat_data));
  const total = perFloor * delta;
  if (total <= 0) {
    return { changed, credited: 0, grantedAllPass };
  }

  creditMoney(data, total, 'allowance');
  return { changed: true, credited: total, grantedAllPass };
}
