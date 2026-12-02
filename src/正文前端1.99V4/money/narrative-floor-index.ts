import { getHostChatId, readHostChat, type HostChatMessage } from '../state/host-context';

const NON_NARRATIVE_TAG_RE = /<(UpdateVariable|thinking|think|analysis|sum|option|w2p|dialogue_map)\b[^>]*>[\s\S]*?<\/\1>/gi;

const LEADING_NON_NARRATIVE_TAG_RE = new RegExp('^' + NON_NARRATIVE_TAG_RE.source, 'i');

export function hasVisibleNarrativeText(rawText: string): boolean {
  let text = String(rawText ?? '').trimStart();
  if (text.startsWith('<')) text = text.replace(LEADING_NON_NARRATIVE_TAG_RE, '').trimStart();
  if (!text.startsWith('<')) return text.length > 0;
  return text.replace(NON_NARRATIVE_TAG_RE, '').replace(/<[^>]*>/g, '').trim().length > 0;
}

function activeText(entry: HostChatMessage | undefined) {
  if (!entry) return undefined;
  const swipe = Array.isArray(entry.swipes) ? entry.swipes[entry.swipe_id ?? 0] : undefined;
  return typeof swipe === 'string' ? swipe : entry.mes ?? '';
}

function isNarrativeRole(entry: HostChatMessage | undefined, id: number) {
  return id > 0 && !!entry && !entry.is_user && !entry.is_system;
}

function lastIndex(length: number, id?: number) {
  return Number.isInteger(id) ? Math.min(length - 1, Math.max(0, id!)) : length - 1;
}

/** 直接传入的数组可以在两次调用之间原地编辑，没有宿主事件可供订阅。 */
export function countNarrativeFloorsFromHostChat(chat: readonly HostChatMessage[], id?: number, override?: string) {
  if (!Array.isArray(chat)) return 0;
  const end = lastIndex(chat.length, id);
  let count = 0;
  for (let i = 1; i <= end; i++) {
    if (isNarrativeRole(chat[i], i) && hasVisibleNarrativeText((i === id ? override : undefined) ?? activeText(chat[i])!)) count++;
  }
  return count;
}

export function countNarrativeFloors(messages: { message_id: number; role: string; message: string }[]) {
  return messages.reduce((n, row) =>
    n + Number(row.role === 'assistant' && row.message_id !== 0 && hasVisibleNarrativeText(row.message)), 0);
}

interface IndexedFloor {
  entry: HostChatMessage | undefined;
  text: string | undefined;
  eligible: boolean;
  previousMatch: number | undefined;
}

class NarrativeFloorIndex {
  private rows: IndexedFloor[] = [];
  private prefix = [0];
  private lastByText = new Map<string, number>();

  constructor(readonly chat: readonly HostChatMessage[], readonly chatId: string) {}

  invalidate(from: number) {
    while (this.rows.length > from) {
      const row = this.rows.pop()!;
      if (row.text === undefined) continue;
      if (row.previousMatch === undefined) this.lastByText.delete(row.text);
      else this.lastByText.set(row.text, row.previousMatch);
    }
    this.prefix.length = this.rows.length + 1;
  }

  sync(tracked: boolean) {
    const common = Math.min(this.rows.length, this.chat.length);
    // 删除事件有时给出新末尾楼号，先定位真正移位的第一楼。
    const shifted = common > 0 && this.rows[common - 1].entry !== this.chat[common - 1];
    for (let i = tracked && !shifted ? Math.max(0, common - 1) : 0; i < common; i++) {
      const row = this.rows[i], entry = this.chat[i];
      if (row.entry !== entry || row.text !== activeText(entry) || row.eligible !== isNarrativeRole(entry, i)) {
        this.invalidate(i);
        break;
      }
    }
    if (this.rows.length > this.chat.length) this.invalidate(this.chat.length);
    for (let i = this.rows.length; i < this.chat.length; i++) {
      const entry = this.chat[i], text = activeText(entry), eligible = isNarrativeRole(entry, i);
      this.rows.push({ entry, text, eligible, previousMatch: text === undefined ? undefined : this.lastByText.get(text) });
      if (text !== undefined) this.lastByText.set(text, i);
      this.prefix.push(this.prefix[i] + Number(eligible && hasVisibleNarrativeText(text!)));
    }
    return this;
  }

  find(content: string) { return this.lastByText.get(content); }
  isNarrativeRole(id: number) { return this.rows[id].eligible; }
  count(id?: number, override?: string) {
    const end = lastIndex(this.rows.length, id);
    if (id === end && this.rows[end]?.eligible && override !== undefined && override !== this.rows[end].text) {
      return this.prefix[end] + Number(hasVisibleNarrativeText(override));
    }
    return this.prefix[end + 1];
  }
}

let current: NarrativeFloorIndex | undefined;
let listening = false;

export function currentFloorIndex(tracked = false) {
  const chat = readHostChat();
  if (!chat) return undefined;
  const chatId = getHostChatId();
  if (current?.chat !== chat || current.chatId !== chatId) current = new NarrativeFloorIndex(chat, chatId);
  return current.sync(tracked && listening);
}

export function getCurrentNarrativeFloor(id?: number, override?: string, tracked = false): number {
  const index = currentFloorIndex(tracked);
  if (index) return index.count(id, override);
  if (typeof getChatMessages !== 'function') return 0;
  const end = id === undefined ? '{{lastMessageId}}' : String(Math.max(0, id));
  return countNarrativeFloors(getChatMessages(`0-${end}`, { role: 'assistant' }));
}

export function installNarrativeFloorIndex() {
  listening = true;
  const listeners = [
    tavern_events.MESSAGE_RECEIVED, tavern_events.MESSAGE_SENT, tavern_events.MESSAGE_EDITED,
    tavern_events.MESSAGE_UPDATED, tavern_events.MESSAGE_SWIPED, tavern_events.MESSAGE_DELETED,
  ].map(event => eventMakeFirst(event, (id: number) => current?.invalidate(Number.isInteger(id) && id >= 0 ? id : 0)));
  listeners.push(eventMakeFirst(tavern_events.MESSAGE_SWIPE_DELETED, ({ messageId }) => current?.invalidate(messageId)));
  for (const event of [tavern_events.CHAT_CHANGED, 'chatLoaded']) {
    listeners.push(eventMakeFirst(event, () => { current = undefined; }));
  }
  return () => {
    listeners.forEach(listener => listener.stop());
    current = undefined;
    listening = false;
  };
}
