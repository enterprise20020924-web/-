import { applyAiExperienceDelta, getSettledExperience, settleExperience, type ExperienceData } from './experience';
import { toPath } from 'lodash';

type ExperienceCommand = { type: string; args: unknown[] };
const unquote = (value: unknown) =>
  String(value ?? '')
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2');
const numberArgument = (value: unknown) => {
  const text = unquote(value);
  return text && Number.isFinite(Number(text)) ? Number(text) : undefined;
};

type ExperienceChange = { add: boolean; amount: number };

function readChanges(commands: ExperienceCommand[]): ExperienceChange[] {
  const changes: ExperienceChange[] = [];
  for (const command of commands) {
    const add = command.type === 'add' || command.type === 'delta';
    if (!add && command.type !== 'set' && command.type !== 'replace') continue;
    const path = toPath(unquote(command.args[0]));
    if (path[0] === 'stat_data') path.shift();
    if (path.join('.') !== '角色基础.经验值') continue;
    const amount = numberArgument(command.args.at(-1));
    if (amount !== undefined) changes.push({ add, amount });
  }
  return changes;
}

function settleChanges(data: ExperienceData, previous: ExperienceData, changes: ExperienceChange[]) {
  const initial = getSettledExperience(previous);
  const settled = settleExperience(data, previous);
  if (initial === undefined) {
    const recovered = getSettledExperience(data);
    if (recovered === undefined || changes.length === 0 || !changes.every(change => change.add)) {
      return settled;
    }
    const delta = changes.reduce((sum, change) => sum + change.amount, 0);
    if (!delta || !Number.isFinite(delta)) return settled;
    return applyAiExperienceDelta(data, delta, settled);
  }
  let proposed = initial;
  for (const change of changes) proposed = change.add ? proposed + change.amount : change.amount;
  if (proposed === initial || !Number.isFinite(proposed)) return settled;
  return applyAiExperienceDelta(data, proposed - initial, settled);
}

/** 只接受解析出的经验操作；直接改 stat_data 或等级不构成获得经验的依据。 */
export function settleAiExperienceCommands(data: ExperienceData, previous: ExperienceData, commands: ExperienceCommand[]) {
  return settleChanges(data, previous, readChanges(commands));
}

/** 临时解析也可计算候选结果，但同一解析对象的命令只消费一次，不写入任何楼层。 */
export function createAiExperienceSettlement() {
  const parsed = new WeakMap<object, ExperienceChange[]>();
  return {
    capture(data: ExperienceData, commands: ExperienceCommand[]) {
      // ZOD 会清空命令数组，只保留本轮经验操作的数值。
      parsed.set(data, readChanges(commands));
    },
    settle(data: ExperienceData, previous: ExperienceData) {
      const changes = parsed.get(data) ?? [];
      parsed.delete(data);
      return settleChanges(data, previous, changes);
    },
  };
}
