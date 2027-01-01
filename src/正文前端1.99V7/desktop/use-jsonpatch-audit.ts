import { onScopeDispose, ref, shallowRef, watch } from 'vue';
import type { ComputedRef } from 'vue';
import { showTavernNotice } from '../mobile/relationship-runtime';
import type { ContentRendererContext } from '../types/content-renderer';
import { captureJsonPatchAuditFloor } from './panel-runtime';
import type { JsonPatchAuditView, JsonPatchPanelView } from './panel-runtime';

function createIdleJsonPatchAuditView(): JsonPatchAuditView {
  return {
    status: 'idle',
    summary: '',
    items: [],
  };
}

export function useJsonPatchAudit(
  context: Pick<ContentRendererContext, 'message_id' | 'variable_revision' | 'set_variable_refresh_needed'>,
  jsonPatchPanel: ComputedRef<JsonPatchPanelView | null>,
) {
  const jsonPatchAudit = shallowRef<JsonPatchAuditView>(createIdleJsonPatchAuditView());
  const isJsonPatchPanelCollapsed = ref(false);

  function resetAudit() {
    jsonPatchAudit.value = createIdleJsonPatchAuditView();
  }
  watch([() => context.message_id, jsonPatchPanel], resetAudit, { flush: 'sync' });
  onScopeDispose(resetAudit);

  async function handleJsonPatchAuditClick() {
    const panel = jsonPatchPanel.value;
    if (panel === null || panel.operations.length === 0 || jsonPatchAudit.value.status === 'checking') {
      return;
    }

    const floor = captureJsonPatchAuditFloor(context.message_id);
    const revision = context.variable_revision;
    const checking: JsonPatchAuditView = {
      status: 'checking',
      summary: '正在读取当前楼层 MVU，并比对上一楼变量。',
      items: [],
    };

    jsonPatchAudit.value = checking;
    const isViewCurrent = () => jsonPatchAudit.value === checking && context.message_id === floor.messageId &&
      context.variable_revision === revision && jsonPatchPanel.value === panel;

    try {
      const { auditJsonPatchOperations } = await import(
        /* webpackChunkName: "jsonpatch-audit" */ './jsonpatch-audit-runner'
      );
      if (!isViewCurrent() || !floor.isCurrent()) return;
      const auditView = await auditJsonPatchOperations(panel.operations, floor, isViewCurrent);
      if (!isViewCurrent() || !floor.isCurrent()) return;
      jsonPatchAudit.value = auditView;
      if (auditView.items.some(item => item.status === 'applied' || item.status === 'fixed')) {
        context.variable_revision += 1;
        context.set_variable_refresh_needed(false);
      }
      showTavernNotice(auditView.summary, '变量校对', auditView.status === 'error' ? 'error' : 'success');
    } catch (error) {
      if (!isViewCurrent() || !floor.isCurrent()) return;
      const message = error instanceof Error ? error.message : String(error);
      jsonPatchAudit.value = {
        status: 'error',
        summary: `校对失败：${message}`,
        items: [],
      };
      showTavernNotice(`校对失败：${message}`, '变量校对', 'error');
    } finally {
      if (jsonPatchAudit.value === checking) resetAudit();
    }
  }

  return {
    jsonPatchAudit,
    isJsonPatchPanelCollapsed,
    handleJsonPatchAuditClick,
  };
}
