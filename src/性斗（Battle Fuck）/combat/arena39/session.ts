import { readonly, ref } from 'vue';
import type { TurnState, Skill, Item } from '../types';
import type { EquippedEquipmentSkill } from '../../shared/legendaryEquipment';
import type { Command, EscapeActionView } from './stage-types';
import { arenaClock } from './clock';

type Commands = {
  skill: (value: Skill) => Promise<void>;
  gear: (value: EquippedEquipmentSkill) => Promise<void>;
  escape: (value: EscapeActionView) => Promise<void>;
  item: (value: Item) => Promise<void>;
} & Record<'wait' | 'transform' | 'ultimate' | 'surrender' | 'self' | 'tempted' | 'tribute', () => Promise<void>>;
type TurnHooks = {
  commands: Commands;
  turn: TurnState;
  waitForCue: () => Promise<void> | undefined;
  locked: () => boolean;
  reduced: () => boolean;
  beginEnemy: () => Promise<void>;
  performEnemy: (bound: boolean) => Promise<void>;
  beginPlayer: () => Promise<void>;
};
export function createBattleSession(hooks: TurnHooks) {
  let serial = 0,
    disposed = false;
  const pending = ref(false);
  async function act(command: Command) {
    if (disposed || pending.value || arenaClock.paused.value || hooks.locked() || hooks.turn.phase !== 'playerInput')
      return;
    pending.value = true;
    try {
      switch (command.kind) {
        case 'skill':
          await hooks.commands.skill(command.value);
          break;
        case 'gear':
          await hooks.commands.gear(command.value);
          break;
        case 'item':
          await hooks.commands.item(command.value);
          break;
        case 'escape':
          await hooks.commands.escape(command.value);
          break;
        default:
          await hooks.commands[command.kind]();
      }
    } finally {
      pending.value = false;
    }
  }
  const handoff = async (action: () => Promise<void>, breath: number) => {
    const ticket = ++serial;
    const { currentTurn, phase } = hooks.turn;
    const valid = () =>
      !disposed &&
      ticket === serial &&
      currentTurn === hooks.turn.currentTurn &&
      phase === hooks.turn.phase &&
      !hooks.locked();
    await hooks.waitForCue();
    if (!valid()) return;
    await arenaClock.wait(hooks.reduced() ? 18 : breath);
    if (!valid()) return;
    pending.value = true;
    try {
      await action();
    } finally {
      pending.value = false;
    }
  };
  function dispose() {
    disposed = true;
    serial++;
    arenaClock.dispose();
  }
  return {
    act,
    pending: readonly(pending),
    enemy: () => handoff(hooks.beginEnemy, 84),
    strike: (bound: boolean) => handoff(() => hooks.performEnemy(bound), 161),
    player: () => handoff(hooks.beginPlayer, 124),
    dispose,
  };
}
