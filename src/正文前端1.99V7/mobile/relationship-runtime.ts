import { getDuelLock } from '../battle/duel-access';
import { resolveCharacterBattleStats } from '../character-stats.compact';
import type { CharacterBattleStats } from '../character-stats';
import { normalizeCharacterDataName, resolveCharacterDataName } from '../character-name-runtime';
import { resolveFullbodyPortraitProfile } from '../portrait-registry';
import type { FullbodyPortraitProfile } from '../portrait-registry';
import { resolveRelationshipAvatarUrl } from '../assets/relationship-avatar';
import { findHostInput } from '../fullscreen/host-input';
import { readDisplayVariables, readPath, unwrapMvuValue } from '../engine/tavern-variable-runtime';
export { resolveRelationshipAvatarUrl } from '../assets/relationship-avatar';
export { writeTextToTavernInput } from '../fullscreen/host-input';

export interface RelationshipContact {
  name: string;
  duelLock?: string;
  affection: number;
  relationType: string;
  faction: string;
  avatarUrl: string | null;
  level?: number;
  skillFamily?: string;
}

export interface RelationshipSystemView {
  presentNames: string[];
  contacts: RelationshipContact[];
}

export interface ContactFaction {
  name: string;
  contacts: RelationshipContact[];
}

type TavernToastKind = 'info' | 'success' | 'warning' | 'error';

interface TavernToastApi {
  info?: (message: string, title?: string) => void;
  success?: (message: string, title?: string) => void;
  warning?: (message: string, title?: string) => void;
  error?: (message: string, title?: string) => void;
}

type TavernVariableGlobal = typeof globalThis & {
  toastr?: TavernToastApi;
};

function readRelationships(messageId: number, revision: number) {
  return asRecord(readPath(readDisplayVariables(messageId, revision), ['stat_data', '关系系统']));
}

export function readPresentRelationshipNames(messageId: number, revision: number) {
  return normalizeRelationshipNameList(readRelationships(messageId, revision)?.在场人物);
}

function contactKey(name: string) {
  return normalizeCharacterDataName(resolveCharacterDataName(name) ?? name);
}

export function readPresentRelationshipContacts(messageId: number, revision: number): RelationshipContact[] {
  const system = readRelationships(messageId, revision);
  if (!system) return [];
  const names = normalizeRelationshipNameList(system.在场人物);
  if (!names.length) return [];
  const keys = names.map(contactKey);
  const missing = new Set(keys);
  const found = new Map<string, RelationshipContact>();
  for (const name of Object.keys(system)) {
    if (name === '在场人物') continue;
    const key = contactKey(name);
    if (!missing.has(key)) continue;
    const source = asRecord(unwrapMvuValue(system[name]));
    if (!source) continue;
    found.set(key, createRelationshipContact(name, source));
    missing.delete(key);
    if (!missing.size) break;
  }
  return names.map((name, index) => found.get(keys[index]) ?? createRelationshipContact(name, null));
}

export function readRelationshipSystemView(messageId: number, variableRevision = 0): RelationshipSystemView {
  const relationshipSystem = readRelationships(messageId, variableRevision);
  if (relationshipSystem === null) {
    return { presentNames: [], contacts: [] };
  }

  const presentNames = normalizeRelationshipNameList(relationshipSystem['在场人物']);
  const contacts: RelationshipContact[] = [];

  for (const [name, value] of Object.entries(relationshipSystem)) {
    if (name === '在场人物') {
      continue;
    }

    const source = asRecord(unwrapMvuValue(value));
    if (source !== null) {
      contacts.push(createRelationshipContact(name, source));
    }
  }

  return { presentNames, contacts };
}

export function createRelationshipContact(name: string, source: Record<string, unknown> | null): RelationshipContact {
  return {
    name,
    duelLock: getDuelLock(name),
    affection: normalizeRelationshipNumber(source?.['好感度']),
    relationType: normalizeRelationshipText(source?.['关系类型']) || '陌生人',
    faction: resolveRelationshipFaction(name, source),
    avatarUrl: resolveRelationshipAvatarUrl(name),
    level: source?.['等级'] === undefined ? undefined : Number(unwrapMvuValue(source['等级'])),
    skillFamily: normalizeRelationshipText(source?.['技能系']) || undefined,
  };
}

export function findRelationshipContact(name: string, contacts: RelationshipContact[]) {
  return contacts.find(contact => isSameRelationshipName(contact.name, name)) ?? null;
}

let nameOrder: Intl.Collator | undefined;
export function groupContactsByFaction(contacts: RelationshipContact[]): ContactFaction[] {
  const { compare } = nameOrder ??= new Intl.Collator('zh-Hans-CN');
  const groups = new Map<string, RelationshipContact[]>();

  for (const contact of contacts) {
    const faction = contact.faction || '未分组';
    const group = groups.get(faction);
    if (group) group.push(contact);
    else groups.set(faction, [contact]);
  }

  return Array.from(groups.entries())
    .map(([name, factionContacts]) => ({
      name,
      contacts: factionContacts.sort((left, right) => compare(left.name, right.name)),
    }))
    .sort((left, right) => compare(left.name, right.name));
}

export function resolveRelationshipProfile(name: string): FullbodyPortraitProfile | null {
  return resolveFullbodyPortraitProfile(name);
}

export function resolveRelationshipBattleStats(
  name: string,
  profile: FullbodyPortraitProfile | null,
): CharacterBattleStats | null {
  const candidates = uniqueNonEmpty([name, profile?.fileName.replace(/\.[^.]+$/, ''), ...(profile?.names ?? [])]);

  return resolveCharacterBattleStats(candidates);
}

export function showTavernNotice(message: string, title: string, kind: TavernToastKind) {
  for (const runtime of getTavernRuntimeCandidates()) {
    const notify = runtime.toastr?.[kind];
    if (typeof notify === 'function') {
      notify.call(runtime.toastr, message, title);
      return;
    }
  }

  if (typeof window !== 'undefined') {
    window.alert(`${title}\n${message}`);
  }
}

/** Restore focus only after the map's modal and its inert background have been removed. */
export function focusTavernInput() {
  for (const runtime of getTavernRuntimeCandidates()) {
    const documentRef = runtime.document;
    if (!documentRef) continue;
    const input = findHostInput(documentRef);
    if (!input) continue;
    input.focus();
    input.setSelectionRange?.(input.value.length, input.value.length);
    return true;
  }
  return false;
}

function resolveRelationshipFaction(name: string, source: Record<string, unknown> | null) {
  const explicitFaction = uniqueNonEmpty([
    normalizeRelationshipText(source?.['阵营']),
    normalizeRelationshipText(source?.['所属阵营']),
    normalizeRelationshipText(source?.['所属势力']),
    normalizeRelationshipText(source?.['势力']),
    normalizeRelationshipText(source?.['所属']),
  ])[0];
  if (explicitFaction !== undefined) {
    return explicitFaction;
  }

  return resolveRelationshipProfile(name)?.affiliation?.trim() || '未分组';
}

function normalizeRelationshipNameList(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return uniqueNonEmpty(value.map(item => normalizeRelationshipText(item)));
}

function normalizeRelationshipText(value: unknown) {
  return String(unwrapMvuValue(value) ?? '').trim();
}

function normalizeRelationshipNumber(value: unknown) {
  const numericValue = Number(unwrapMvuValue(value) ?? 0);
  if (!Number.isFinite(numericValue)) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round(numericValue)));
}

export function isSameRelationshipName(left: string, right: string) {
  return contactKey(left) === contactKey(right);
}

function getTavernRuntimeCandidates() {
  const candidates: TavernVariableGlobal[] = [globalThis as TavernVariableGlobal];
  try {
    if (typeof window !== 'undefined' && window.parent !== window) {
      candidates.push(window.parent as unknown as TavernVariableGlobal);
    }
  } catch {
    // Cross-frame access can be blocked in standalone previews.
  }

  return candidates.filter((candidate, index) => candidates.indexOf(candidate) === index);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function uniqueNonEmpty(values: Array<string | null | undefined>) {
  return Array.from(new Set(values.map(value => value?.trim() ?? '').filter(value => value.length > 0)));
}
