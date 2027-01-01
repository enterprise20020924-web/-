import type { MomoEventReplyOption, MomoInvitationEvent, MomoInvitationProgressSnapshot, MomoSelectedReply } from '../types';
import { getLoadedMomoEventById, getLoadedMomoEventCatalog, getMomoEventById, loadMomoEventCatalog } from '../data/eventCatalog';
import { loadMomoTalkPreferences, momoInvitationStore } from '../store/invitationStore';

export const MOMOTALK_INVITATION_INJECTION_HEADER = '【当前 MomoTalk 邀约剧本】';

function getHostWindow(): any {
  const current = typeof window !== 'undefined' ? (window as any) : (globalThis as any);
  try {
    if (current?.parent && current.parent !== current && current.parent.document) return current.parent;
  } catch {
    // ignore cross-frame boundary
  }
  return current;
}

function getHostDocument(): Document | null {
  const host = getHostWindow();
  if (host?.document) return host.document as Document;
  if (typeof document !== 'undefined') return document;
  return null;
}

function findComposerInput(doc: Document | null): HTMLTextAreaElement | null {
  if (!doc || typeof doc.querySelector !== 'function') return null;
  const selectors = ['#send_textarea', 'textarea[name="send_textarea"]', '.send_textarea'];
  for (const selector of selectors) {
    const el = doc.querySelector<HTMLTextAreaElement>(selector);
    if (el) return el;
  }
  return null;
}

export function writeActionToMainChatInput(text: string, autoSend = false): boolean {
  const trimmed = String(text || '').trim();
  if (!trimmed) return false;
  const host = getHostWindow();
  const doc = getHostDocument();
  const input = findComposerInput(doc);

  if (input) {
    input.value = trimmed;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
    if (autoSend && doc) {
      const sendBtn = doc.querySelector<HTMLElement>('#send_but, .send_but, [data-testid="send-button"]');
      if (sendBtn) {
        sendBtn.click();
        return true;
      }
    }
    return true;
  }

  if (autoSend && typeof host.generate === 'function') {
    void host.generate({ user_input: trimmed, should_stream: true });
    return true;
  }

  if (typeof host.triggerSlash === 'function') {
    const escaped = trimmed.replace(/"/g, '\\"');
    void host.triggerSlash(autoSend ? `/send ${escaped} | /trigger` : `/setinput ${escaped}`);
    return true;
  }

  return false;
}

function toSelectedReply(replyOption?: MomoEventReplyOption): MomoSelectedReply | undefined {
  if (!replyOption) return undefined;
  const tag = String(replyOption.tag || '').trim();
  const text = String(replyOption.text || '').trim();
  if (!tag || !text) return undefined;
  const toneNote = String(replyOption.toneNote || '').trim();
  const npcReaction = String(replyOption.npcReaction || '').trim();
  return {
    tag,
    text,
    ...(toneNote ? { toneNote } : {}),
    ...(npcReaction ? { npcReaction } : {}),
  };
}

const LEGACY_DONE_MARKER_SENTENCE_RE =
  /\s*(?:事件(?:真正)?收尾后[，,]?\s*在回复末尾附上一行隐藏标记[：:。.]?\s*)?<!--\s*MOMOTALK_EVENT_DONE(?::[A-Z0-9_-]+)?\s*-->\s*$/i;

function stripLegacyDoneMarkerInstruction(promptBrief: string): string {
  return String(promptBrief || '')
    .trim()
    .replace(LEGACY_DONE_MARKER_SENTENCE_RE, '')
    .replace(/<!--\s*MOMOTALK_EVENT_DONE(?::[A-Z0-9_-]+)?\s*-->/gi, '')
    .trim();
}

export function formatPromptBriefWithSelectedReply(
  promptBrief: string,
  selectedReply?: MomoSelectedReply | null,
  priorSummaryLines?: string[],
): string {
  const baseBrief = stripLegacyDoneMarkerInstruction(promptBrief);
  if (!baseBrief) return '';
  const blocks: string[] = [
    baseBrief.startsWith(MOMOTALK_INVITATION_INJECTION_HEADER)
      ? baseBrief
      : `${MOMOTALK_INVITATION_INJECTION_HEADER}\n${baseBrief}`,
  ];
  if (priorSummaryLines && priorSummaryLines.length > 0) {
    blocks.push(`【该角色前序事件记录】\n${priorSummaryLines.join('\n')}`);
  }
  if (selectedReply && selectedReply.tag && selectedReply.text) {
    const lines = [
      '【玩家赴约回应与开场姿态】',
      `- 所选态度标签：[${selectedReply.tag}]`,
      `- 手机端回复原话：${selectedReply.text}`,
    ];
    if (selectedReply.toneNote) {
      lines.push(`- 开场演绎指引：${selectedReply.toneNote}`);
    }
    lines.push(
      '请紧扣玩家在手机端选出的上述性格态度与说话口吻衔接正文开场，让角色的第一反应与互动气氛自然呼应这次回应。',
    );
    blocks.push(lines.join('\n'));
  }
  blocks.push(
    '【单楼展开节奏】本剧本仅在当前这一楼注入生效；请自然切入场景、展开第一段互动并留出后续自由接续空间，不要在一楼内强行快进完结整场剧情。',
  );
  return blocks.join('\n\n');
}

/**
 * 接受邀约并衔接到正文：
 * 1. 将邀约置为进行中（记录当前楼层锚点与所选回复态度，删楼/切 swipe 自动回退）；
 * 2. 写入定制行动文本或默认行动文本到正文输入框（按偏好决定仅填框还是直接触发发送）。
 */
export function acceptInvitationAndDispatch(
  event: MomoInvitationEvent,
  options: { autoSend?: boolean; replyOption?: MomoEventReplyOption } = {},
): { dispatched: boolean; autoSent: boolean; actionText: string } {
  const prefs = loadMomoTalkPreferences();
  const autoSend = options.autoSend ?? prefs.autoSendInvitation;
  const selectedReply = toSelectedReply(options.replyOption);
  momoInvitationStore.startInvitation(event.id, selectedReply, {
    character: event.character,
    seq: event.seq,
    title: event.title,
  });
  const actionText = String(options.replyOption?.actionText || '').trim() || event.actionText;
  const dispatched = writeActionToMainChatInput(actionText, autoSend);
  return { dispatched, autoSent: dispatched && autoSend, actionText };
}

/**
 * 直接回绝前置或当前事件：留档回绝台词与对方反应，并永久关闭该角色后续整条事件线。
 */
export function rejectInvitationAndCloseChain(
  event: MomoInvitationEvent,
  replyOption?: MomoEventReplyOption,
  downstreamCount = 0,
): void {
  const selectedReply = toSelectedReply(replyOption);
  momoInvitationStore.rejectInvitation(event, selectedReply, downstreamCount);
}

const activeBlocks = new WeakMap<NonNullable<MomoInvitationProgressSnapshot['active']>, {
  completed: MomoInvitationProgressSnapshot['completed'];
  rejected: MomoInvitationProgressSnapshot['rejected'];
  text: string;
}>();

/**
 * 正文发给模型前按需拼接当前待发邀约剧本（仅生效于下一楼；附带同角色前序已完成摘要）。
 * 无待发邀约时返回空字符串，零常驻 Token 占用。
 */
export async function buildActiveInvitationPromptInjection(snap = momoInvitationStore.readActiveSnapshot()): Promise<string> {
  const active = snap.active;
  if (!active?.eventId) return '';
  const cached = activeBlocks.get(active);
  if (cached && cached.completed === snap.completed && cached.rejected === snap.rejected) return cached.text;
  const event = getLoadedMomoEventById(active.eventId) || (await getMomoEventById(active.eventId).catch(() => null));
  if (!event) return '';
  const priorLines = momoInvitationStore.buildCharacterEventMemoryLines(event.character, getLoadedMomoEventCatalog(), {
    excludeSeqFrom: event.seq,
  }, snap);
  const text = formatPromptBriefWithSelectedReply(event.promptBrief, active.selectedReply, priorLines);
  activeBlocks.set(active, { completed: snap.completed, rejected: snap.rejected, text });
  return text;
}

/**
 * 供 MomoTalk 日常私聊拼装该角色的专属事件线状态（已完成与已直接回绝记录）。
 */
export async function buildPrivateChatEventMemoryBlock(character: string): Promise<string> {
  const snap = momoInvitationStore.readActiveSnapshot();
  if (!Object.keys(snap.completed).length && !Object.keys(snap.rejected).length) return '';
  let catalog = getLoadedMomoEventCatalog();
  if (!catalog.length) catalog = await loadMomoEventCatalog().catch(() => []);
  const lines = momoInvitationStore.buildCharacterEventMemoryLines(character, catalog, {}, snap);
  if (lines.length === 0) return '';
  return `【该角色 MomoTalk 专属事件线记录（请自然承接此前提）】\n${lines.join('\n')}`;
}

/**
 * 供主线消息渲染完成后调用：自动结算已完成单楼注入的邀约事件。
 */
export function settleActiveInvitationAfterFloorRender(): { completed: boolean; eventId?: string; branch?: string } {
  return momoInvitationStore.completeActiveInvitationOnFloorAdvance(eventId => {
    const ev = getLoadedMomoEventById(eventId);
    return ev ? { character: ev.character, seq: ev.seq, title: ev.title } : null;
  });
}
