import {
  batchHostSaves,
  getHostSillyTavernContext,
  getRuntimeWindows,
  scheduleHostChatSave,
  writeHostChatMetadataField,
  type HostChatMessage,
} from '../state/host-context';
import { latestFloorAnchor } from '../state/ledger-store';
import { appendInvitationLog, invitationFloorKey, invitationValues } from '../state/invitation-timeline';

export const MOMOTALK_EVENTS_METADATA_KEY = 'amami_momotalk_events_v1';
export const MOMOTALK_INVITATIONS_UPDATED_EVENT = 'amami-momotalk-invitations-updated';
const MAIN_EXTENSION_PROMPT_KEY = 'fatria_backstreet_main_bridge';
const INVITATION_HEADER = '【当前 MomoTalk 邀约剧本】';

export interface PendingInvitationSummary {
  eventId: string;
  character: string;
  seq: number;
  title: string;
  replyTag?: string;
}

interface LooseSnapshot {
  active?: {
    eventId?: string;
    startedAt?: number;
    character?: string;
    seq?: number;
    title?: string;
    anchorFloorKey?: string;
    selectedReply?: { tag?: string; text?: string };
  } | null;
  completed?: Record<string, any>;
  rejected?: Record<string, any>;
  history?: Array<Record<string, any>>;
  h?: number[];
  dismissedIds?: string[];
  seenIds?: string[];
}

interface LooseTimeline {
  version?: number;
  history?: Array<Record<string, any>>;
  base?: LooseSnapshot;
  byFloor?: Record<string, LooseSnapshot>;
}

function safeText(value: unknown): string {
  return String(value ?? '').trim();
}

function resolveCurrentSnapshot(timeline: LooseTimeline | undefined, chat: HostChatMessage[] | undefined) {
  if (!timeline) return null;
  if (timeline.byFloor && chat) {
    const key = latestFloorAnchor(chat, timeline, timeline.byFloor);
    if (key) return timeline.byFloor[key];
  }
  return timeline.base && typeof timeline.base === 'object' ? timeline.base : null;
}

function dispatchInvitationsUpdated(reason: string, targets: ReturnType<typeof getRuntimeWindows>): void {
  const detail = { reason, at: Date.now() };
  if (targets.length === 0 && typeof window !== 'undefined') {
    targets.push(window as any);
  }
  for (const target of targets) {
    try {
      const EventCtor = target?.CustomEvent || (typeof CustomEvent !== 'undefined' ? CustomEvent : null);
      if (EventCtor && typeof target?.dispatchEvent === 'function') {
        target.dispatchEvent(new EventCtor(MOMOTALK_INVITATIONS_UPDATED_EVENT, { detail }));
      }
    } catch {
      // ignore cross-frame boundary
    }
  }
}

export function readPendingInvitationFromHost(): PendingInvitationSummary | null {
  const ctx = getHostSillyTavernContext();
  const raw = ctx?.chatMetadata?.[MOMOTALK_EVENTS_METADATA_KEY];
  return summarizeInvitation(resolveCurrentSnapshot(raw, ctx?.chat), raw);
}

function summarizeInvitation(snap: LooseSnapshot | null, timeline?: LooseTimeline): PendingInvitationSummary | null {
  const active = snap?.active;
  const eventId = safeText(active?.eventId);
  if (!eventId) return null;

  let histMatch: Record<string, any> | undefined;
  if (!active?.character || !active.seq || !active.title) {
    const history = snap?.h && timeline?.history ? invitationValues(timeline.history, snap.h) : snap?.history ?? [];
    for (let i = history.length - 1; i >= 0; i--) {
      if (safeText(history[i]?.eventId) === eventId) {
        histMatch = history[i];
        break;
      }
    }
  }

  const character =
    safeText(active?.character) ||
    safeText(histMatch?.character) ||
    eventId.split('::')[0] ||
    '邀约角色';
  const seq = Number(active?.seq || histMatch?.seq || 0);
  const title = safeText(active?.title) || safeText(histMatch?.title) || eventId;
  const replyTag = safeText(active?.selectedReply?.tag) || undefined;

  return {
    eventId,
    character,
    seq,
    title,
    ...(replyTag ? { replyTag } : {}),
  };
}

export function cancelPendingInvitationFromHost(): boolean {
  const ctx = getHostSillyTavernContext();
  const raw = ctx?.chatMetadata?.[MOMOTALK_EVENTS_METADATA_KEY] as LooseTimeline | undefined;
  const current = resolveCurrentSnapshot(raw, ctx?.chat);
  const summary = summarizeInvitation(current, raw);
  if (!ctx || !raw || !current || !summary) return false;
  const now = Date.now();
  const entry = {
    id: `log_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    eventId: summary.eventId,
    character: summary.character,
    seq: summary.seq || 0,
    title: summary.title,
    action: 'cancelled',
    timestamp: now,
  };
  batchHostSaves(ctx, () => {
    const floorKey = invitationFloorKey(ctx.chat?.at(-1), () => scheduleHostChatSave(ctx));
    const nextSnap: LooseSnapshot = { ...current, active: null };
    if (raw.version === 2 && current.h && raw.history) {
      nextSnap.h = appendInvitationLog(current.h, raw.history.length);
      raw.history.push(entry);
    } else {
      nextSnap.history = [...(current.history ?? []).slice(-239), entry];
    }
    const nextTimeline = { ...raw, version: raw.version ?? 1, byFloor: raw.byFloor ?? {} };
    if (floorKey) nextTimeline.byFloor[floorKey] = nextSnap;
    else nextTimeline.base = nextSnap;
    writeHostChatMetadataField(MOMOTALK_EVENTS_METADATA_KEY, nextTimeline, false, ctx);
  });

  // 若手机包尚未挂载提示词注入器，直接清掉残留的邀约扩展提示词
  const runtimeWins = getRuntimeWindows();
  const injectorActive = runtimeWins.some(win => Boolean(win?.__fatriaBackstreetPromptInjectorInstalled));
  if (!injectorActive) {
    const promptHost = ctx as Record<string, any>;
    const currentPrompt = safeText(promptHost.extensionPrompts?.[MAIN_EXTENSION_PROMPT_KEY]?.value);
    if (currentPrompt.includes(INVITATION_HEADER) && typeof promptHost.setExtensionPrompt === 'function') {
      promptHost.setExtensionPrompt(MAIN_EXTENSION_PROMPT_KEY, '', 1, 1, false, 0);
    }
  }

  dispatchInvitationsUpdated('撤回待发邀约', runtimeWins);
  return true;
}
