import { startInlineCombat } from '../battle/inline-session';

/** 优先沿用来源楼层已确定的性斗配置；对手名为空时尝试从选项文本匹配当前在场角色。 */
export async function startConfiguredSexBattle(sourceMessageId: number, optionText?: string) {
  return startInlineCombat(sourceMessageId, undefined, optionText);
}

/** 联系人手动发起只替换点选人物，保留该楼层的其他性斗规则，并透传可选的战前垃圾话或起因。 */
export async function startManualSexBattle(sourceMessageId: number, enemyName: string, challengeNote?: string) {
  return startInlineCombat(sourceMessageId, enemyName, undefined, challengeNote);
}
