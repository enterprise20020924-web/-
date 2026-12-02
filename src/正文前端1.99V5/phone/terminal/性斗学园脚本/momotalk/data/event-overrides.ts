import type { MomoEventOverride } from '../types';

/**
 * 显式事件覆盖表（手写节奏与条件层）
 *
 * 维护说明：
 * 1. 这里按事件 ID（格式：`规范角色名::ev序号`）覆盖 `events-source.json` 中的解锁节奏、条件或事件类型。
 * 2. 开场短讯 `openingMessages` 与四选一玩家回复 `replyOptions` 默认直接读取 `events-source.json` 的精修内容；
 *    仅在确需单点热修时才在此处填写对应字段。
 * 3. 如需临时下架某条事件，只需写 `'角色名::evN': { disabled: true }`。
 */
export const MOMOTALK_EVENT_OVERRIDES: Record<string, MomoEventOverride> = {
  '白川千夏::ev1': {
    kind: 'rumor',
    conditions: {
      minDay: 2,
      softConditionNote: '入学第 2 天起，晚上回到自己房间休息时可触发',
    },
  },
  '白川千夏::ev2': {
    kind: 'rumor',
    conditions: {
      minDay: 3,
      softConditionNote: '入学第 3 天起，在自己房间整理物品时可触发',
    },
  },
  '白川千夏::ev3': {
    kind: 'invitation',
    conditions: {
      minDay: 5,
      minAffection: 78,
      prereq: { id: '白川千夏::ev1' },
      softConditionNote: '入学第 5 天起，完成前置事件且千夏好感度达 78 以上',
    },
  },
  '上杉亚衣::ev1': {
    kind: 'invitation',
    conditions: {
      gender: 'male',
      minAffection: 30,
      softConditionNote: '男性玩家，上杉亚衣好感度达到 30 以上',
    },
  },
  '上杉亚衣::ev3': {
    kind: 'rumor',
    conditions: {
      gender: 'female',
      minDay: 2,
      softConditionNote: '女性玩家，入学第 2 天起在体育课后或温泉更衣室附近可触发',
    },
  },
  '上杉亚衣::ev4': {
    kind: 'invitation',
    conditions: {
      gender: 'female',
      minDay: 4,
      minAffection: 75,
      softConditionNote: '女性玩家，入学第 4 天起，周末晚上且好感度达 75 以上',
    },
  },
  '九条凛音::ev1': {
    kind: 'invitation',
  },
  '九条凛音::ev2': {
    kind: 'invitation',
    conditions: {
      minAffection: 40,
      timeKeywords: ['周末'],
      softConditionNote: '与九条凛音好感度达到 40 以上，周末时段',
    },
  },
  '九条凛音::ev3': {
    kind: 'rumor',
    conditions: {
      minAffection: 60,
      prereq: { id: '九条凛音::ev2' },
      softConditionNote: '完成茶会事件且好感度达到 60 以上',
    },
  },
  '神崎凛::ev2': {
    kind: 'rumor',
  },
  '神崎凛::ev3': {
    kind: 'invitation',
    conditions: {
      minAffection: 40,
      softConditionNote: '与神崎凛好感度达到 40 以上',
    },
  },
  '星野光::ev1': {
    kind: 'invitation',
    conditions: {
      minAffection: 50,
      softConditionNote: '与星野光好感度达到 50 以上',
    },
  },
  '艾琳海德::ev1': {
    kind: 'invitation',
  },
  '艾琳海德::ev2': {
    kind: 'invitation',
    conditions: {
      minAffection: 30,
      prereq: { id: '艾琳海德::ev1' },
      softConditionNote: '完成初次传唤且与艾琳好感度达到 30 以上',
    },
  },
  '爱丽丝温特::ev1': {
    kind: 'invitation',
  },
  '爱丽丝温特::ev3': {
    kind: 'invitation',
    conditions: {
      minAffection: 50,
      timeKeywords: ['深夜'],
      softConditionNote: '与爱丽丝好感度达到 50 以上，深夜时段',
    },
  },
};
