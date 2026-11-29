import { ref, watch } from 'vue';
import type { ComputedRef } from 'vue';
import { showTavernNotice } from '../mobile/relationship-runtime';
import type { ContentRendererContext } from '../types/content-renderer';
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
  const jsonPatchAudit = ref<JsonPatchAuditView>(createIdleJsonPatchAuditView());
  const isJsonPatchPanelCollapsed = ref(false);

  watch(jsonPatchPanel, () => {
    jsonPatchAudit.value = createIdleJsonPatchAuditView();
  });

  async function handleJsonPatchAuditClick() {
    const panel = jsonPatchPanel.value;
    if (panel === null || panel.operations.length === 0 || jsonPatchAudit.value.status === 'checking') {
      return;
    }

    jsonPatchAudit.value = {
      status: 'checking',
      summary: '正在读取当前楼层 MVU，并比对上一楼变量。',
      items: [],
    };

    try {
      const { auditJsonPatchOperations } = await import(
        /* webpackChunkName: "jsonpatch-audit" */ './jsonpatch-audit-runner'
      );
      const auditView = await auditJsonPatchOperations(panel.operations, context.message_id);
      jsonPatchAudit.value = auditView;
      if (auditView.items.some(item => item.status === 'applied' || item.status === 'fixed')) {
        context.variable_revision += 1;
        context.set_variable_refresh_needed(false);
      }
      showTavernNotice(auditView.summary, '变量校对', auditView.status === 'error' ? 'error' : 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      jsonPatchAudit.value = {
        status: 'error',
        summary: `校对失败：${message}`,
        items: [],
      };
      showTavernNotice(`校对失败：${message}`, '变量校对', 'error');
    }
  }

  return {
    jsonPatchAudit,
    isJsonPatchPanelCollapsed,
    handleJsonPatchAuditClick,
  };
}
