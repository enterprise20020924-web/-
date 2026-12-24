import { defineComponent, h, onBeforeUnmount, shallowReactive, shallowRef, type Component } from 'vue';
import type { MomoCatalogView } from '../store/invitationStore';
import type { MomoEventOverride, MomoEventReplyOption, MomoInvitationEvent } from '../types';
import { MOMOTALK_EVENT_OVERRIDES } from './event-overrides';

function normalizeReplyOptions(raw: unknown): MomoEventReplyOption[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const normalized: MomoEventReplyOption[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const src = item as Partial<MomoEventReplyOption>;
    const tag = String(src.tag ?? '').trim();
    const text = String(src.text ?? '').trim();
    if (!tag || !text) continue;
    const intent: 'accept' | 'decline' = src.intent === 'decline' ? 'decline' : 'accept';
    const npcReaction = String(src.npcReaction ?? '').trim();
    const actionText = String(src.actionText ?? '').trim();
    const toneNote = String(src.toneNote ?? '').trim();
    normalized.push({
      tag,
      text,
      intent,
      ...(npcReaction ? { npcReaction } : {}),
      ...(actionText ? { actionText } : {}),
      ...(toneNote ? { toneNote } : {}),
    });
  }
  return normalized.length > 0 ? normalized : undefined;
}

export function applyMomoEventOverrides(
  rawEvents: MomoInvitationEvent[],
  overridesMap: Record<string, MomoEventOverride> = MOMOTALK_EVENT_OVERRIDES,
): MomoInvitationEvent[] {
  const merged: MomoInvitationEvent[] = [];
  for (const event of rawEvents) {
    const override = overridesMap[event.id];
    const baseReplyOptions = normalizeReplyOptions(event.replyOptions);
    if (!override) {
      if (!event.disabled) {
        merged.push({
          ...event,
          ...(baseReplyOptions ? { replyOptions: baseReplyOptions } : {}),
        });
      }
      continue;
    }
    const nextReplyOptions =
      override.replyOptions !== undefined ? normalizeReplyOptions(override.replyOptions) : baseReplyOptions;
    const combined: MomoInvitationEvent = {
      ...event,
      ...override,
      conditions: {
        ...event.conditions,
        ...(override.conditions || {}),
      },
      ...(nextReplyOptions ? { replyOptions: nextReplyOptions } : { replyOptions: undefined }),
    };
    if (!nextReplyOptions) {
      delete combined.replyOptions;
    }
    if (!combined.disabled) merged.push(combined);
  }
  return merged;
}

type MomoEventHeader = Pick<MomoInvitationEvent, 'id' | 'character' | 'seq' | 'title' | 'kind' | 'locationLabel'> & {
  conditions: Omit<MomoInvitationEvent['conditions'], 'softConditionNote'>;
  firstMessage: string;
  branchKeys: string[];
};

export function decodeMomoEventIndex(bytes: Uint8Array): MomoEventHeader[] {
  let offset = 0;
  if (bytes[offset++] !== 1) throw new Error('未知的 MomoTalk 索引版本');
  const decoder = new TextDecoder('utf-16le', { ignoreBOM: true });
  function uint(): number {
    let value = 0;
    for (let shift = 0; ; shift += 7) {
      const byte = bytes[offset++];
      value |= (byte & 127) << shift;
      if (byte < 128) return value;
      if (offset >= bytes.length) throw new Error('MomoTalk 索引不完整');
    }
  }
  function text() {
    const size = uint() * 2;
    offset += size;
    return decoder.decode(bytes.subarray(offset - size, offset));
  }
  function array<T>(read: () => T): T[] {
    return Array.from({ length: uint() }, read);
  }
  const characters = array(text);
  let previous = '';
  const dictionary = array(() => (previous = previous.slice(0, uint()) + text()));
  const ranks = ['', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS'] as const;
  const prerequisites: Array<[MomoEventHeader['conditions'], number]> = [];
  const rows = array((): MomoEventHeader => {
    const character = characters[uint()];
    const seq = uint();
    const flags = bytes[offset++] | (bytes[offset++] << 8);
    const title = text();
    const firstMessage = text();
    const c: MomoEventHeader['conditions'] = {};
    if (flags & 6) c.gender = flags & 2 ? 'female' : 'male';
    for (const [i, field] of (['minAffection', 'maxAffection', 'minDay'] as const).entries()) {
      if (flags & (8 << i)) {
        const value = uint();
        c[field] = value & 1 ? -(value + 1) / 2 : value / 2;
      }
    }
    if (flags & 64) c.minRank = ranks[uint()] as typeof c.minRank;
    if (flags & 128) {
      const row = uint();
      const branch = uint();
      c.prereq = { id: '', ...(branch ? { branch: dictionary[branch - 1] } : {}) };
      prerequisites.push([c, row]);
    }
    for (const [i, field] of (['timeKeywords', 'locationKeywords', 'relationIncludes'] as const).entries()) {
      if (flags & (256 << i)) c[field] = array(() => dictionary[uint()]);
    }
    return {
      id: character + '::ev' + seq,
      character,
      seq,
      title,
      kind: flags & 1 ? 'rumor' : 'invitation',
      conditions: c,
      firstMessage,
      locationLabel: flags & 2048 ? dictionary[uint()] : '',
      branchKeys: ['A', 'B', 'C'].filter((_, i) => flags & (4096 << i)),
    };
  });
  for (const [condition, row] of prerequisites) condition.prereq!.id = rows[row].id;
  if (offset !== bytes.length) throw new Error('MomoTalk 索引长度有误');
  return rows;
}

type RoleSource = {
  index(): Promise<Uint8Array>;
  role(index: number): Promise<MomoInvitationEvent[]>;
};
declare const __MOMO_BROWSER__: boolean;
declare const __MOMO_STATS__: Record<string, number>;
export const MOMOTALK_EVENTS_STATS: Record<string, number> =
  typeof __MOMO_BROWSER__ === 'undefined'
    ? JSON.parse(require('node:fs').readFileSync(__dirname + '/events-source.json', 'utf8')).stats
    : __MOMO_STATS__;
let source: RoleSource;
let indexLoad: Promise<MomoInvitationEvent[]> | undefined;
let catalog: MomoInvitationEvent[] = [];
const ids = new Map<string, MomoInvitationEvent>();
const roleIds = new Map<string, number>();
const roles = new Map<string, Promise<MomoInvitationEvent[]>>();
const details = new Map<string, MomoInvitationEvent>();

export function configureMomoEvents(next: RoleSource) {
  source = next;
}

function getSource() {
  if (typeof __MOMO_BROWSER__ === 'undefined' && !source) {
    const path = require('node:path');
    const builder = path.resolve(__dirname, '../../../../../../../tools/build-momotalk-events-chunks.mjs');
    source = require(builder).localEventSource();
  }
  return source;
}

export function loadMomoEventIndex() {
  indexLoad ??= getSource()
    .index()
    .then(bytes => {
      catalog = decodeMomoEventIndex(bytes).map(row => {
        if (!roleIds.has(row.character)) roleIds.set(row.character, roleIds.size);
        const event: MomoInvitationEvent = {
          id: row.id,
          character: row.character,
          seq: row.seq,
          kind: row.kind,
          title: row.title,
          locationLabel: row.locationLabel,
          conditions: { ...row.conditions, softConditionNote: '' },
          openingMessages: [row.firstMessage],
          branches: row.branchKeys.map(key => ({ key, label: '', summary: '' })),
          actionText: '',
          promptBrief: '',
          sourceFile: '',
        };
        const header = shallowReactive(event);
        ids.set(row.id, header);
        return header;
      });
      return catalog;
    })
    .catch(error => {
      indexLoad = undefined;
      throw error;
    });
  return indexLoad;
}

export async function getMomoEventsByCharacter(character: string) {
  await loadMomoEventIndex();
  const role = roleIds.get(character);
  if (role === undefined) return [];
  let job = roles.get(character);
  if (!job) {
    job = source
      .role(role)
      .then(events => {
        return events
          .map(event => {
            const record = Object.assign(ids.get(event.id)!, event);
            details.set(event.id, record);
            return record;
          })
          .sort((a, b) => a.seq - b.seq);
      })
      .catch(error => {
        roles.delete(character);
        throw error;
      });
    roles.set(character, job);
  }
  return job;
}

export async function loadMomoEventCatalog() {
  await loadMomoEventIndex();
  await Promise.all(Array.from(roleIds.keys(), getMomoEventsByCharacter));
  return catalog;
}
export const getLoadedMomoEventCatalog = () => catalog;
export const getLoadedMomoEventById = (id: string) => details.get(id) ?? null;

export async function getMomoEventById(id: string) {
  await loadMomoEventIndex();
  const header = ids.get(id);
  if (!header) return null;
  await getMomoEventsByCharacter(header.character);
  return details.get(id)!;
}

// Only the detail views ask their scoped map for a selected character. List iteration stays index-only.
export function withMomoRoleDetails(component: Component, prop: 'evaluation' | 'invitations') {
  return defineComponent({
    inheritAttrs: false,
    setup(_, { attrs, slots }) {
      const loaded = shallowReactive(new Set<string>());
      const loading = shallowReactive(new Set<string>());
      const failed = shallowRef('');
      const selected = shallowRef('');
      let active = true;
      onBeforeUnmount(() => {
        active = false;
      });
      function readRole(character: string) {
        selected.value = character;
        if (loaded.has(character) || loading.has(character) || failed.value === character) return;
        loading.add(character);
        void getMomoEventsByCharacter(character)
          .then(() => {
            if (active) loaded.add(character);
          })
          .catch(error => {
            if (active) failed.value = character;
            console.error('[MomoTalk]', error);
          })
          .finally(() => loading.delete(character));
      }
      return () => {
        const view = attrs[prop] as MomoCatalogView;
        // Scope detail requests to the two consumers that select a single thread.
        const map = new Proxy(view.byCharacter, {
          get(map, key) {
            if (key === 'get')
              return (name: string) => {
                const thread = map.get(name);
                if (thread) readRole(name);
                return thread;
              };
            const member = Reflect.get(map, key, map);
            return typeof member === 'function' ? member.bind(map) : member;
          },
        });
        return [
          h(
            component,
            {
              ...attrs,
              [prop]: { ...view, byCharacter: map },
              class: [
                attrs.class,
                { 'mt-loading-role': loading.has(selected.value) || (failed.value && failed.value === selected.value) },
              ],
            },
            slots,
          ),
          failed.value &&
            failed.value === selected.value &&
            h(
              'button',
              {
                type: 'button',
                onClick() {
                  const name = failed.value;
                  failed.value = '';
                  readRole(name);
                },
              },
              '重新加载角色邀约',
            ),
        ];
      };
    },
  });
}
