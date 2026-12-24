import {
  batchHostSaves,
  getHostSillyTavernContext,
  getRuntimeWindows,
  scheduleHostChatSave,
  writeHostChatMetadataField,
  type HostChatMessage,
  type HostSillyTavernContext,
} from '../state/host-context';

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
  dismissedIds?: string[];
  seenIds?: string[];
}

interface LooseTimeline {
  version?: number;
  base?: LooseSnapshot;
  byFloor?: Record<string, LooseSnapshot>;
}

function safeText(value: unknown): string {
  return String(value ?? '').trim();
}

function resolveCurrentSnapshot(timeline: LooseTimeline | undefined, chat: HostChatMessage[] | undefined) {
  if (!timeline) return null;
  if (timeline.byFloor && chat) {
    for (let i = chat.length - 1; i >= 0; i--) {
      const msg = chat[i];
      const nid = msg?.extra?.amami_nid;
      if (typeof nid !== 'string' || !nid) continue;
      const hit = timeline.byFloor[`${nid}:${Number.isInteger(msg.swipe_id) ? msg.swipe_id : 0}`];
      if (hit && typeof hit === 'object') return hit;
    }
  }
  return timeline.base && typeof timeline.base === 'object' ? timeline.base : null;
}

function ensureLatestFloorKey(ctx: HostSillyTavernContext): string | null {
  const chat = ctx.chat;
  if (!chat || chat.length === 0) return null;
  for (let i = chat.length - 1; i >= 0; i -= 1) {
    const msg = chat[i];
    if (!msg) continue;
    const swipeId = Number.isInteger(msg.swipe_id) ? Number(msg.swipe_id) : 0;
    let nid = typeof msg.extra?.amami_nid === 'string' && msg.extra.amami_nid ? msg.extra.amami_nid : '';
    if (!nid) {
      nid = `mt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      msg.extra = { ...(msg.extra || {}), amami_nid: nid };
      scheduleHostChatSave(ctx);
    }
    return `${nid}:${swipeId}`;
  }
  return null;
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
  return summarizeInvitation(resolveCurrentSnapshot(ctx?.chatMetadata?.[MOMOTALK_EVENTS_METADATA_KEY], ctx?.chat));
}

function summarizeInvitation(snap: LooseSnapshot | null): PendingInvitationSummary | null {
  const active = snap?.active;
  const eventId = safeText(active?.eventId);
  if (!eventId) return null;

  const history = Array.isArray(snap?.history) ? snap!.history! : [];
  let histMatch: Record<string, any> | undefined;
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (safeText(history[i]?.eventId) === eventId) {
      histMatch = history[i];
      break;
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
  const summary = summarizeInvitation(current);
  if (!ctx || !raw || !current || !summary) return false;
  const now = Date.now();
  const history = Array.isArray(current.history) ? current.history.slice(-239) : [];
  history.push({
    id: `log_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    eventId: summary.eventId,
    character: summary.character,
    seq: summary.seq || 0,
    title: summary.title,
    action: 'cancelled',
    timestamp: now,
  });
  const nextSnap: LooseSnapshot = { ...current, active: null, history };
  batchHostSaves(ctx, () => {
    const floorKey = ensureLatestFloorKey(ctx);
    const nextTimeline: LooseTimeline = floorKey
      ? { ...raw, version: 1, byFloor: { ...raw.byFloor, [floorKey]: nextSnap } }
      : { ...raw, version: 1, byFloor: raw.byFloor ?? {}, base: nextSnap };
    writeHostChatMetadataField(MOMOTALK_EVENTS_METADATA_KEY, nextTimeline, true, ctx);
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
