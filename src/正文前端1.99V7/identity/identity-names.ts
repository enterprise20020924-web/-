export interface IdentityMechanismRule {
  readonly id: string;
  readonly kind: 'affection-count';
  readonly name: string;
  readonly description: string;
  readonly threshold: number;
  readonly gain: number;
  readonly max: number;
}

export interface IdentityNameEntry {
  readonly id: string;
  readonly name: string;
  readonly mechanisms?: readonly IdentityMechanismRule[];
}

const MAGIC_GIRL_BOND_MECHANISM: IdentityMechanismRule = {
  id: 'bond',
  kind: 'affection-count',
  name: '羁绊值',
  description: '启用羁绊值机制：按当前好感度达到80的角色人数计算，每人提供10羁绊值，最大为100。',
  threshold: 80,
  gain: 10,
  max: 100,
};

/** 仅含 ID、展示名与机制规则的轻量身份表，避免正文、手机与维护脚本拉入整份开局 constants.ts。 */
export const IDENTITY_NAME_LIST: readonly IdentityNameEntry[] = [
  { id: 'm_alpha', name: '冷酷学霸' },
  { id: 'm_wild', name: '狂野校霸' },
  { id: 'm_schemer', name: '腹黑军师' },
  { id: 'm_prince', name: '温柔王子' },
  { id: 'm_femboy', name: '娇俏伪娘' },
  { id: 'm_shota', name: '可爱正太' },
  { id: 'm_jock', name: '体育特长生' },
  { id: 'm_otaku', name: '技术宅' },
  { id: 'm_narcissist', name: '自恋狂' },
  { id: 'm_delinquent', name: '不良少年' },
  { id: 'm_gloomy', name: '好色少年' },
  { id: 'f_onee', name: '成熟御姐' },
  { id: 'f_sweet', name: '甜美软妹' },
  { id: 'f_loli', name: '娇小萝莉' },
  { id: 'f_mesugaki', name: '雌小鬼' },
  { id: 'f_cool', name: '冰山美人' },
  { id: 'f_gyaru', name: '黑皮辣妹' },
  { id: 'f_traditional', name: '大和抚子' },
  { id: 'f_yandere', name: '病娇' },
  { id: 'f_chuuni', name: '中二侦探' },
  { id: 'f_magic_girl', name: '魔装影姬', mechanisms: [MAGIC_GIRL_BOND_MECHANISM] },
  { id: 'f_bimbo', name: '笨蛋大小姐' },
  { id: 'o_succubus', name: '魅魔体质' },
  { id: 'o_mystery', name: '克苏鲁' },
  { id: 'o_doll', name: '活体人偶' },
  { id: 'o_beast', name: '兽化人' },
  { id: 'o_cyborg', name: '机娘' },
];

const BY_ID = new Map(IDENTITY_NAME_LIST.map(entry => [entry.id, entry]));
const BY_NAME = new Map(IDENTITY_NAME_LIST.map(entry => [entry.name, entry]));

export function getIdentityNameEntryById(id: string | null | undefined): IdentityNameEntry | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export function getIdentityNameEntryByName(name: string | null | undefined): IdentityNameEntry | undefined {
  return name ? BY_NAME.get(name) : undefined;
}
