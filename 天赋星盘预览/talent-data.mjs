export const WORLD = { width: 1400, height: 1060, x: 700, y: 530 };
export const BRANCHES = [
  { id: 'edge', name: '锋芒', constellation: '天狼座', subtitle: '进攻 · 连击', icon: 'sword', angle: -120, numeral: 'I', note: '沿锋芒前行，让每一次出手更有分量。' },
  { id: 'guard', name: '坚壁', constellation: '玄武座', subtitle: '防御 · 生存', icon: 'shield', angle: -60, numeral: 'II', note: '稳住自己的节奏，等待反击的时机。' },
  { id: 'flow', name: '流转', constellation: '天琴座', subtitle: '恢复 · 续航', icon: 'wave', angle: 0, numeral: 'III', note: '让消耗与恢复之间，始终留有余地。' },
  { id: 'insight', name: '洞悉', constellation: '南冕座', subtitle: '暴击 · 技巧', icon: 'eye', angle: 60, numeral: 'IV', note: '读懂局势，把机会留给恰到好处的一击。' },
  { id: 'resonance', name: '共鸣', constellation: '天鹅座', subtitle: '魅力 · 控制', icon: 'flower', angle: 120, numeral: 'V', note: '以自己的节奏，牵动对手的下一步。' },
  { id: 'stride', name: '疾行', constellation: '飞马座', subtitle: '闪避 · 反击', icon: 'wing', angle: 180, numeral: 'VI', note: '轻盈地离开落点，再从另一侧切入。' },
];

export const STAT_META = {
  power: { name: '性斗力', unit: '', icon: 'sword', key: '基础性斗力加成' },
  powerPercent: { name: '性斗力', unit: '%', icon: 'sword', key: '基础性斗力成算' },
  defense: { name: '忍耐力', unit: '', icon: 'shield', key: '基础忍耐力加成' },
  defensePercent: { name: '忍耐力', unit: '%', icon: 'shield', key: '基础忍耐力成算' },
  stamina: { name: '最大耐力', unit: '', icon: 'wave', key: '最大耐力加成' },
  charm: { name: '魅力', unit: '', icon: 'flower', key: '魅力加成' },
  luck: { name: '幸运', unit: '', icon: 'star', key: '幸运加成' },
  crit: { name: '暴击率', unit: '%', icon: 'eye', key: '暴击率加成' },
  dodge: { name: '闪避率', unit: '%', icon: 'wing', key: '闪避率加成' },
};

const drafts = {
  edge: {
    small: [['斗志', 'power', 3], ['准星', 'crit', 2], ['蓄势', 'powerPercent', 4], ['力道', 'power', 5], ['锐意', 'powerPercent', 6], ['专注', 'crit', 3], ['追击', 'power', 5], ['锋刃', 'crit', 3]],
    skill: { name: '破晓一击', icon: 'sword', text: '造成 140% 性斗力伤害；目标带有减益时，本次伤害额外提高 20%。', cost: 18, cooldown: 3 },
    passive: { name: '乘胜追击', icon: 'comet', text: '每累计命中 3 次，追加一次 40% 性斗力的追击。每回合最多触发一次。' },
  },
  guard: {
    small: [['坚守', 'defense', 3], ['韧性', 'stamina', 8], ['磐石', 'defensePercent', 4], ['壁垒', 'defense', 5], ['厚甲', 'defensePercent', 6], ['余力', 'stamina', 12], ['沉着', 'defense', 5], ['不移', 'stamina', 15]],
    skill: { name: '静谧壁垒', icon: 'shield', text: '受到的伤害降低 25%，持续 2 回合。再次施放刷新持续时间。', cost: 12, cooldown: 4 },
    passive: { name: '不屈之心', icon: 'crest', text: '耐力首次降至 30% 以下时，立即恢复 15% 最大耐力。每场战斗一次。' },
  },
  flow: {
    small: [['呼吸', 'stamina', 8], ['宁静', 'defense', 3], ['蓄能', 'stamina', 10], ['回环', 'stamina', 12], ['静水', 'defensePercent', 5], ['余裕', 'stamina', 12], ['调和', 'defense', 5], ['长息', 'stamina', 15]],
    skill: { name: '星息回流', icon: 'wave', text: '恢复 18% 最大耐力，并清除自身一项减益。', cost: 0, cooldown: 4 },
    passive: { name: '悠长余韵', icon: 'orbit', text: '待机后，下一个主动技能的耐力消耗降低 25%。效果不叠加，使用后消失。' },
  },
  insight: {
    small: [['察觉', 'luck', 3], ['聚焦', 'crit', 2], ['灵光', 'luck', 4], ['研判', 'crit', 3], ['巧思', 'powerPercent', 5], ['直觉', 'luck', 5], ['慧眼', 'crit', 3], ['先知', 'luck', 6]],
    skill: { name: '洞悉弱点', icon: 'eye', text: '下一次命中的攻击必定暴击。效果保留至下一回合结束。', cost: 14, cooldown: 4 },
    passive: { name: '星轨演算', icon: 'constellation', text: '每使用 3 种不同的主动技能，使一个冷却中的技能减少 1 回合冷却。每回合最多触发一次。' },
  },
  resonance: {
    small: [['心声', 'charm', 3], ['回响', 'luck', 3], ['风姿', 'charm', 4], ['牵引', 'charm', 5], ['弦音', 'powerPercent', 5], ['默契', 'luck', 4], ['余音', 'charm', 5], ['共振', 'charm', 6]],
    skill: { name: '心弦共振', icon: 'flower', text: '造成 130% 魅力伤害，使目标忍耐力降低 10%，持续 2 回合。', cost: 16, cooldown: 3 },
    passive: { name: '余音绕梁', icon: 'bloom', text: '每回合首次施加的属性减益延长 1 回合。束缚与其他行动限制不受影响。' },
  },
  stride: {
    small: [['轻盈', 'dodge', 2], ['疾风', 'power', 3], ['掠影', 'dodge', 2], ['流光', 'dodge', 3], ['疾锋', 'powerPercent', 5], ['巧步', 'crit', 2], ['迅捷', 'dodge', 3], ['无踪', 'luck', 5]],
    skill: { name: '踏星而行', icon: 'wing', text: '闪避率提高 15%，持续 2 回合。成功闪避后恢复 5 点耐力。', cost: 12, cooldown: 4 },
    passive: { name: '闪耀回击', icon: 'comet', text: '成功闪避后，下一次攻击伤害提高 20%。不叠加，持续至下一回合结束。' },
  },
};

const geometry = [[145, -7], [200, -14], [250, -7], [300, 2], [352, -12], [408, -12], [352, 14], [408, 13], [460, 2], [510, -2]];
const parentSlots = [[0], [1], [2], [3], [4], [5], [4], [7], [6, 8], [9]];
export const NODES = [{ id: 'origin', name: '初始命星', kind: 'origin', icon: 'origin', x: WORLD.x, y: WORLD.y, cost: 0, requires: [], text: '所有星轨由此展开。选择一条方向，让星光成为自己的力量。' }];
for (const branch of BRANCHES) {
  let smallIndex = 0;
  geometry.forEach(([radius, offset], index) => {
    const slot = index + 1;
    const angle = (branch.angle + offset) * Math.PI / 180;
    const isSkill = slot === 4;
    const isPassive = slot === 10;
    const [name, stat, value] = isSkill || isPassive ? [] : drafts[branch.id].small[smallIndex++];
    const major = isSkill ? drafts[branch.id].skill : isPassive ? drafts[branch.id].passive : null;
    NODES.push({
      id: `${branch.id}-${slot}`, branch: branch.id, slot,
      x: Math.round(WORLD.x + Math.cos(angle) * radius * 1.1),
      y: Math.round(WORLD.y + Math.sin(angle) * radius * .94),
      name: major?.name ?? name,
      kind: isSkill ? 'skill' : isPassive ? 'passive' : 'stat',
      icon: major?.icon ?? STAT_META[stat].icon,
      cost: isSkill || isPassive ? 3 : 1,
      requires: parentSlots[index].map(parent => parent === 0 ? 'origin' : `${branch.id}-${parent}`),
      requireMode: slot === 9 ? 'any' : 'all',
      text: major?.text ?? `${STAT_META[stat].name}提高 ${value}${STAT_META[stat].unit}。`,
      bonuses: stat ? { [stat]: value } : {},
      ...(isSkill ? { skillCost: major.cost, cooldown: major.cooldown } : {}),
    });
  });
}
export const NODE_MAP = Object.fromEntries(NODES.map(node => [node.id, node]));
export const EDGES = NODES.flatMap(node => node.requires.map(parent => ({ id: `${parent}~${node.id}`, from: parent, to: node.id })));
export const DEFAULT_UNLOCKED = ['origin', 'edge-1', 'edge-2', 'edge-3', 'edge-4', 'guard-1'];
export const KIND_NAMES = { origin: '命星', stat: '属性节点', skill: '主动技能', passive: '核心被动' };
export const STORAGE_KEY = 'amami:talent-astrolabe-preview:v1';
