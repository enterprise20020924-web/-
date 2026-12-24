import type { CharacterSkillEntry, CharacterSkillTuple } from './character-skills';
import { normalizeCharacterDataName, resolveCharacterDataName } from './character-name-runtime';

interface SkillGroup {
  key: string;
  order: number;
  tuples: CharacterSkillTuple[];
  entries?: CharacterSkillEntry[];
}
interface PrefixNode {
  children: Map<string, PrefixNode>;
  terminal?: SkillGroup;
  best?: SkillGroup;
}

function preferred(left: SkillGroup | undefined, right: SkillGroup | undefined) {
  if (!left || !right) return left ?? right;
  return right.key.length > left.key.length || (right.key.length === left.key.length && right.order < left.order)
    ? right : left;
}

function entriesFor(group: SkillGroup) {
  return group.entries ??= group.tuples.map(createSkillEntry);
}

export function createCharacterSkillResolver(characterSkillEntries: Array<[string, CharacterSkillTuple[]]>) {
  const exact = new Map<string, SkillGroup>();
  for (const [name, tuples] of characterSkillEntries) {
    const key = normalizeCharacterDataName(name);
    exact.set(key, { key, order: exact.get(key)?.order ?? exact.size, tuples });
  }
  const canonical = new Map<string, SkillGroup>();
  for (const [name] of characterSkillEntries) {
    const key = normalizeCharacterDataName(name);
    const canonicalKey = normalizeCharacterDataName(resolveCharacterDataName(name) ?? name);
    if (key === canonicalKey || !canonical.has(canonicalKey)) canonical.set(canonicalKey, exact.get(key)!);
  }
  const root: PrefixNode = { children: new Map() };
  for (const group of exact.values()) {
    let node = root;
    for (let i = 0; i < group.key.length; i++) {
      const char = group.key[i];
      let child = node.children.get(char);
      if (!child) node.children.set(char, child = { children: new Map() });
      node = child;
      node.best = preferred(node.best, group);
    }
    node.terminal = group;
  }

  return function resolveCharacterSkillEntries(candidates: string[]) {
    const keys: string[] = [];
    for (const name of candidates) {
      if (!name?.trim()) continue;
      const key = normalizeCharacterDataName(name);
      const canonicalName = resolveCharacterDataName(name);
      const hit = (canonicalName === null ? undefined : canonical.get(normalizeCharacterDataName(canonicalName))) ?? exact.get(key);
      if (hit) return entriesFor(hit);
      if (key.length >= 3) keys.push(key);
    }
    let match: SkillGroup | undefined;
    for (const key of keys) {
      let node: PrefixNode | undefined = root;
      match = preferred(match, root.terminal);
      for (let i = 0; i < key.length; i++) {
        node = node.children.get(key[i]);
        if (!node) break;
        match = preferred(match, node.terminal);
      }
      match = preferred(match, node?.best);
    }
    return match ? entriesFor(match) : [];
  };
}

function createSkillEntry(skill: CharacterSkillTuple): CharacterSkillEntry {
  return {
    name: skill[0],
    type: skill[1],
    cost: skill[2],
    cooldown: skill[3],
    accuracy: skill[4],
    critical: skill[5],
    combo: skill[6],
    damageFormula: skill[7],
    buffs: skill[8],
    effect: skill[9],
  };
}
