import type {
  BackstreetContact,
  BackstreetGroup,
  BackstreetMessage,
  BackstreetThreadData,
  BackstreetThreadKind,
} from '../phone/types';

export type MomoMessage = BackstreetMessage;
export type MomoContact = BackstreetContact;
export type MomoGroup = BackstreetGroup;
export type MomoThreadData = BackstreetThreadData;
export type MomoThreadKind = BackstreetThreadKind;

export type MomoInvitationKind = 'invitation' | 'rumor';

export interface MomoEventBranch {
  key: string;
  label: string;
  summary: string;
}

export interface MomoEventReplyOption {
  tag: string;
  text: string;
  intent: 'accept' | 'decline';
  npcReaction?: string;
  actionText?: string;
  toneNote?: string;
}

export interface MomoSelectedReply {
  tag: string;
  text: string;
  toneNote?: string;
  npcReaction?: string;
}

export interface MomoEventPrereq {
  id: string;
  branch?: string;
}

export interface MomoEventConditions {
  gender?: 'male' | 'female';
  minAffection?: number;
  maxAffection?: number;
  minDay?: number;
  minRank?: 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';
  prereq?: MomoEventPrereq;
  relationIncludes?: string[];
  timeKeywords?: string[];
  locationKeywords?: string[];
  softConditionNote: string;
}

export interface MomoInvitationEvent {
  id: string;
  character: string;
  seq: number;
  title: string;
  kind: MomoInvitationKind;
  sourceFile: string;
  conditions: MomoEventConditions;
  locationLabel: string;
  branches: MomoEventBranch[];
  openingMessages: string[];
  replyOptions?: MomoEventReplyOption[];
  actionText: string;
  promptBrief: string;
  disabled?: boolean;
}

export type MomoEventOverride = Partial<Omit<MomoInvitationEvent, 'id' | 'conditions'>> & {
  conditions?: Partial<MomoEventConditions>;
};

export interface MomoCompletedEventRecord {
  eventId: string;
  branch?: string;
  completedAt: number;
  /** 玩家接受该事件时选定的回复与对方反应，供单角色连续对话流完整留档展示。 */
  selectedReply?: MomoSelectedReply;
}

export interface MomoRejectedEventRecord {
  eventId: string;
  character: string;
  seq: number;
  title: string;
  rejectedAt: number;
  /** 玩家直接回绝时的台词与对方反应，留在连续对话流里作封档记录。 */
  selectedReply?: MomoSelectedReply;
  /** 直接回绝前置后默认关闭该角色后续整条事件线。 */
  closesChain: boolean;
}

export interface MomoEventLogEntry {
  id: string;
  eventId: string;
  character: string;
  seq: number;
  title: string;
  action: 'accepted' | 'completed' | 'rejected' | 'cancelled';
  timestamp: number;
  branch?: string;
  replyTag?: string;
  replyText?: string;
  closedCount?: number;
}

export interface MomoActiveInvitationRecord {
  eventId: string;
  startedAt: number;
  /** 角色名、阶段序号与标题，便于正文输入框提示条零依赖读取展示。 */
  character?: string;
  seq?: number;
  title?: string;
  /** 启动时所在楼层节点 ID，用于删楼/切 swipe 精确回退。 */
  anchorFloorKey?: string;
  /** 玩家在四选一回复中选定的赴约态度，随楼层快照持久化与回退。 */
  selectedReply?: MomoSelectedReply;
}

/** 挂在 chatMetadata.amami_momotalk_events_v1 下的楼层稀疏快照。 */
export interface MomoInvitationProgressSnapshot {
  active: MomoActiveInvitationRecord | null;
  completed: Record<string, MomoCompletedEventRecord>;
  rejected: Record<string, MomoRejectedEventRecord>;
  history: MomoEventLogEntry[];
  dismissedIds: string[];
  seenIds: string[];
}

export interface MomoInvitationTimelineStore {
  version: 1;
  /** 默认全局状态（无楼层锚点或开局 0 楼前使用）。 */
  base: MomoInvitationProgressSnapshot;
  /** 按 `${amami_nid}:${swipeId}` 键保存的楼层快照，支持删楼/切 swipe 回退。 */
  byFloor: Record<string, MomoInvitationProgressSnapshot>;
}

/** 挂在 chatMetadata.amami_momotalk_v1 下的聊天持久存储。 */
export interface MomoChatStorageV1 {
  version: 1;
  migratedLegacyWorldbook?: string;
  contacts: Record<
    string,
    {
      name: string;
      lastMessage: string;
      lastTime: string;
      updatedAt: number;
      unreadCount?: number;
      pinned?: boolean;
    }
  >;
  groups: Record<string, MomoGroup>;
  threads: Record<string, MomoThreadData>;
  archives: Record<string, MomoMessage[]>;
}

export interface MomoInvitationRuntimeItem {
  event: MomoInvitationEvent;
  status: 'available' | 'active' | 'completed' | 'locked' | 'rejected' | 'closed';
  completedRecord?: MomoCompletedEventRecord;
  rejectedRecord?: MomoRejectedEventRecord;
  closedBy?: {
    eventId: string;
    seq: number;
    title: string;
  };
  selectedReply?: MomoSelectedReply;
  unmetReasons: string[];
  isUnread: boolean;
}

export interface MomoTalkPreferences {
  autoSendInvitation: boolean;
  relaxTimeLocation: boolean;
  staggerReplyDisplay: boolean;
}
