export const BATTLE_SLOT_SELECTOR = '.custom-bp-fight-slot-v198, .bp-fight-slot-v198';

export function mutationTouchesBattleSlot(mutation: MutationRecord) {
  return [...mutation.addedNodes, ...mutation.removedNodes].some(
    node =>
      node.nodeType === Node.ELEMENT_NODE &&
      ((node as Element).matches(BATTLE_SLOT_SELECTOR) ||
        (node as Element).querySelector(BATTLE_SLOT_SELECTOR) !== null),
  );
}
