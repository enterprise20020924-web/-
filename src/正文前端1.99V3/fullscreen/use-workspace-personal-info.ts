import { computed, inject, onBeforeUnmount, onMounted, ref, watch, type EmitFn } from 'vue';
import type { JsonPatchAuditView, JsonPatchPanelView } from '../desktop/panel-runtime';
import {
  createRelationshipContact, findRelationshipContact, readRelationshipSystemView, writeTextToTavernInput,
  type RelationshipContact,
} from '../mobile/relationship-runtime';
import type { ShittimPersonalInfoActions, ShittimPersonalInfoSnapshot } from '../phone/personal-info-bridge';
import type { ParallelEvent } from '../types/content-renderer';
import { FULLSCREEN_WORKSPACE_KEY } from './fullscreen-controller';
import { readTacticalOverview, type TacticalOverview } from './tactical-overview-data';

export interface WorkspaceOverviewProps {
  readFloorOverview?: (revision: number) => TacticalOverview;
  messageId: number;
  variableRevision: number;
  userAlias: string;
  heroAvatarUrl: string | null;
  stageLocationLabel: string;
  parallelEvents: ParallelEvent[];
  jsonPatchPanel: JsonPatchPanelView | null;
  jsonPatchAudit: JsonPatchAuditView;
  resolveParallelEventAvatarUrl: (name: string) => string | null;
  resolveParallelEventAffiliation: (name: string) => string;
}

export type WorkspaceOverviewEvents = {
  'open-map': [event: MouseEvent];
  'open-talent': [event: MouseEvent];
  'open-shittim': [event: MouseEvent];
  'open-contact-dossier': [contact: RelationshipContact, event: MouseEvent];
  'open-bank': [];
  'open-shop': [];
  'audit-jsonpatch': [];
};

export function useWorkspacePersonalInfo(
  props: WorkspaceOverviewProps,
  emit: EmitFn<WorkspaceOverviewEvents>,
  onActionFilled: () => void,
) {
  const workspace = inject(FULLSCREEN_WORKSPACE_KEY, undefined);
  const mvuTick = ref(0);
  const revision = computed(() => props.variableRevision + mvuTick.value);
  const overview = computed(() =>
    props.readFloorOverview?.(revision.value) ?? readTacticalOverview(props.messageId, revision.value, props.userAlias),
  );
  const presentContacts = computed(() => {
    const { presentNames, contacts } = readRelationshipSystemView(props.messageId, revision.value);
    return presentNames.map(name => findRelationshipContact(name, contacts) ?? createRelationshipContact(name, null));
  });
  const turnUpdateCount = computed(() =>
    props.parallelEvents.length + (props.jsonPatchPanel?.operations.length ?? (props.jsonPatchPanel ? 1 : 0)),
  );
  const toastMessage = ref('');
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  function fillBagItemAction(itemName: string) {
    const text = `拿出「${itemName}」准备在接下来的行动中使用`;
    if (workspace) workspace.setComposerDraft(text, 'append');
    else if (!writeTextToTavernInput(text, 'append')) {
      toastMessage.value = '暂未找到酒馆输入框';
      return;
    }
    toastMessage.value = `已填入行动 · ${itemName}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastMessage.value = ''; }, 1900);
    onActionFilled();
  }

  const personalInfoSnapshot = computed<ShittimPersonalInfoSnapshot>(() => {
    const { heroStats, gauges, sixParams, talents, equippedSkills, activeStatuses, bagItems } = overview.value;
    const { name, level, rank, identityLabel, credits, unspentPoints } = heroStats;
    const { status, summary } = props.jsonPatchAudit;
    return {
      hero: { name, level, rank, identityLabel, credits, unspentPoints, avatarUrl: props.heroAvatarUrl, locationLabel: props.stageLocationLabel },
      gauges, sixParams, talents, equippedSkills, activeStatuses, bagItems,
      parallelEvents: props.parallelEvents.map(({ character, description }) => ({
        character, description,
        avatarUrl: props.resolveParallelEventAvatarUrl(character),
        affiliation: props.resolveParallelEventAffiliation(character),
      })),
      jsonPatchOperations: (props.jsonPatchPanel?.operations ?? []).map(operation => ({
        index: operation.index, op: operation.op, opLabel: operation.opLabel, path: operation.path,
        pathTrail: operation.pathTrail, title: operation.title, tone: operation.tone,
        valuePrefix: operation.valuePrefix, valueText: operation.valueText, emptyValueText: operation.emptyValueText,
      })),
      hasJsonPatchPanel: props.jsonPatchPanel !== null,
      jsonPatchAudit: { status, summary },
      presentContacts: presentContacts.value.map(({ name, avatarUrl, affection, faction, relationType }) => ({
        name, avatarUrl, affection, faction, relationType,
      })),
      turnUpdateCount: turnUpdateCount.value,
      toastMessage: toastMessage.value,
    };
  });

  const personalInfoActions: ShittimPersonalInfoActions = {
    openMap: event => emit('open-map', event),
    openTalent: event => emit('open-talent', event),
    openShittim: event => emit('open-shittim', event),
    openBank: () => emit('open-bank'),
    openShop: () => emit('open-shop'),
    auditJsonPatch: () => emit('audit-jsonpatch'),
    fillBagItemAction,
    openContactDossier(name, event) {
      const contact = presentContacts.value.find(entry => entry.name === name);
      if (contact) emit('open-contact-dossier', contact, event);
    },
  };

  function refresh() { mvuTick.value++; }
  watch(() => props.messageId, refresh);
  onMounted(() => {
    window.addEventListener('mvu-data-updated', refresh);
    try { window.parent.addEventListener('mvu-data-updated', refresh); } catch { /* 跨域楼层只监听当前窗口。 */ }
  });
  onBeforeUnmount(() => {
    clearTimeout(toastTimer);
    window.removeEventListener('mvu-data-updated', refresh);
    try { window.parent.removeEventListener('mvu-data-updated', refresh); } catch { /* 跨域楼层只监听当前窗口。 */ }
  });
  return { overview, presentContacts, turnUpdateCount, personalInfoSnapshot, personalInfoActions, fillBagItemAction, toastMessage };
}
