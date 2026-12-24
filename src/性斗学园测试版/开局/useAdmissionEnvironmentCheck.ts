import { compareSemver as compare } from '../../../性斗学园/shared/semverCompare';
import { computed, onMounted, onUnmounted, ref } from 'vue';

export type AdmissionCheckStatus = 'checking' | 'pass' | 'fail' | 'warn';

export type AdmissionEnvironmentCheck = {
  id: string;
  label: string;
  status: AdmissionCheckStatus;
  detail: string;
};

const REQUIRED_TAVERN_HELPER_VERSION = '4.8.4';

/** 开局前的三项环境检测：酒馆助手版本、提示词模板、MVU 变量。 */
export function useAdmissionEnvironmentCheck() {
  const isChecking = ref(false);
  const environmentChecks = ref<AdmissionEnvironmentCheck[]>([
    {
      id: 'tavern-helper',
      label: '酒馆助手版本',
      status: 'checking',
      detail: `需要酒馆助手版本大于 ${REQUIRED_TAVERN_HELPER_VERSION}。`,
    },
    {
      id: 'prompt-template',
      label: '提示词模板',
      status: 'checking',
      detail: '正在检测提示词模板插件是否安装并开启渲染。',
    },
    {
      id: 'mvu',
      label: 'MVU 脚本',
      status: 'checking',
      detail: '正在检测 MVU 脚本是否开启，并确认已读取性斗学园初始变量。',
    },
  ]);

  const environmentSummary = computed(() => {
    if (isChecking.value) {
      return '';
    }
    const failed = environmentChecks.value.filter(item => item.status === 'fail');
    if (failed.length === 0) {
      return '';
    }
    return `检测到 ${failed.length} 项环境异常，请先修正后再继续开局。`;
  });

  const environmentPassedCount = computed(() => environmentChecks.value.filter(item => item.status === 'pass').length);
  const environmentStatus = computed<AdmissionCheckStatus>(() => {
    if (isChecking.value || environmentChecks.value.some(item => item.status === 'checking')) return 'checking';
    if (environmentChecks.value.some(item => item.status === 'fail')) return 'fail';
    if (environmentChecks.value.some(item => item.status === 'warn')) return 'warn';
    return 'pass';
  });
  const environmentStatusLabel = computed(
    () =>
      ({
        checking: '正在准备登记环境…',
        pass: '一切就绪，随时开始',
        fail: '有项目需要处理，展开查看',
        warn: '有项目需要确认，展开查看',
      })[environmentStatus.value],
  );

  function updateCheck(id: string, patch: Partial<AdmissionEnvironmentCheck>) {
    environmentChecks.value = environmentChecks.value.map(item => (item.id === id ? { ...item, ...patch } : item));
  }

  function statusIcon(status: AdmissionCheckStatus): string {
    if (status === 'pass') return 'fa-check';
    if (status === 'fail') return 'fa-xmark';
    if (status === 'warn') return 'fa-triangle-exclamation';
    return 'fa-spinner animate-spin';
  }

  function statusText(status: AdmissionCheckStatus): string {
    if (status === 'pass') return '通过';
    if (status === 'fail') return '未通过';
    if (status === 'warn') return '需确认';
    return '检测中';
  }

  async function runEnvironmentCheck() {
    isChecking.value = true;
    environmentChecks.value = environmentChecks.value.map(item => ({ ...item, status: 'checking' }));

    await Promise.all([checkTavernHelperVersion(), checkPromptTemplate(), checkMvu()]);
    isChecking.value = false;
  }

  async function checkTavernHelperVersion() {
    try {
      const globalAny = window as any;
      const versionGetter = globalAny.getTavernHelperVersion;
      if (typeof versionGetter !== 'function') {
        updateCheck('tavern-helper', {
          status: 'fail',
          detail: '未检测到 getTavernHelperVersion，请确认酒馆助手已安装并启用。',
        });
        return;
      }

      const version = String(await versionGetter());
      const isCompatible = compare(version, REQUIRED_TAVERN_HELPER_VERSION, '>');
      updateCheck('tavern-helper', {
        status: isCompatible ? 'pass' : 'fail',
        detail: isCompatible
          ? `当前版本 ${version}，满足 > ${REQUIRED_TAVERN_HELPER_VERSION}。`
          : `当前版本 ${version}，需要升级到大于 ${REQUIRED_TAVERN_HELPER_VERSION}。`,
      });
    } catch (error) {
      updateCheck('tavern-helper', {
        status: 'fail',
        detail: `酒馆助手版本读取失败：${formatError(error)}`,
      });
    }
  }

  async function checkPromptTemplate() {
    try {
      const globalAny = window as any;
      await waitGlobal(globalAny, 'EjsTemplate');

      const template = globalAny.EjsTemplate;
      if (!template || typeof template.getFeatures !== 'function') {
        updateCheck('prompt-template', {
          status: 'fail',
          detail: '未检测到提示词模板插件 EjsTemplate，请确认插件已安装。',
        });
        return;
      }

      const features = template.getFeatures();
      const enabled = Boolean(features?.enabled);
      const renderEnabled = Boolean(features?.render_enabled);
      updateCheck('prompt-template', {
        status: enabled && renderEnabled ? 'pass' : 'fail',
        detail:
          enabled && renderEnabled
            ? '提示词模板已安装，插件与楼层渲染均已开启。'
            : `提示词模板已安装，但${enabled ? '' : '插件未开启'}${!enabled && !renderEnabled ? '，且' : ''}${
                renderEnabled ? '' : '楼层渲染未开启'
              }。`,
      });
    } catch (error) {
      updateCheck('prompt-template', {
        status: 'fail',
        detail: `提示词模板检测失败：${formatError(error)}`,
      });
    }
  }

  let disposed = false;
  let mvuGraceTimer: ReturnType<typeof setTimeout> | null = null;
  let mvuPollTimer: ReturnType<typeof setInterval> | null = null;
  const mvuListenerStops: Array<() => void> = [];
  let mvuReactiveBound = false;

  function clearMvuGraceTimers() {
    if (mvuGraceTimer !== null) {
      clearTimeout(mvuGraceTimer);
      mvuGraceTimer = null;
    }
    if (mvuPollTimer !== null) {
      clearInterval(mvuPollTimer);
      mvuPollTimer = null;
    }
  }

  function hasSexBattleMvuVariables(mvu: any): boolean {
    if (!mvu || typeof mvu.getMvuData !== 'function') return false;
    const mvuData = mvu.getMvuData({ type: 'message', message_id: 'latest' });
    const initializedLorebooks = Object.keys(mvuData?.initialized_lorebooks ?? {});
    const statData = mvuData?.stat_data ?? {};
    return (
      initializedLorebooks.includes('性斗学园') ||
      Boolean(statData?.角色基础 || statData?.核心状态 || statData?.性斗系统)
    );
  }

  function bindMvuReactiveRecheck(globalAny: any, mvu: any) {
    if (mvuReactiveBound || disposed) return;
    const eventOnFn = globalAny.eventOn;
    const events = mvu?.events;
    if (typeof eventOnFn !== 'function' || !events) return;
    mvuReactiveBound = true;

    const recheck = () => {
      if (disposed) return;
      if (hasSexBattleMvuVariables(mvu)) {
        clearMvuGraceTimers();
        updateCheck('mvu', {
          status: 'pass',
          detail: 'MVU 脚本已开启，并已检测到性斗学园变量数据。',
        });
      }
    };

    for (const eventName of [events.VARIABLE_INITIALIZED, events.VARIABLE_UPDATE_ENDED].filter(Boolean)) {
      const handle = eventOnFn(eventName, recheck);
      if (handle && typeof handle.stop === 'function') {
        mvuListenerStops.push(() => handle.stop());
      }
    }
  }

  async function checkMvu() {
    clearMvuGraceTimers();
    try {
      const globalAny = window as any;
      await waitGlobal(globalAny, 'Mvu');
      if (disposed) return;

      const mvu = globalAny.Mvu;
      if (!mvu || typeof mvu.getMvuData !== 'function') {
        updateCheck('mvu', {
          status: 'fail',
          detail: '未检测到 MVU 全局对象，请确认 MVU 脚本已安装并开启。',
        });
        return;
      }

      bindMvuReactiveRecheck(globalAny, mvu);

      if (hasSexBattleMvuVariables(mvu)) {
        updateCheck('mvu', {
          status: 'pass',
          detail: 'MVU 脚本已开启，并已检测到性斗学园变量数据。',
        });
        return;
      }

      // window.Mvu 刚挂上时，[initvar] 可能正在异步落盘；短窗内保持检测态并响应式自动转绿，避免瞬间假告警
      updateCheck('mvu', {
        status: 'checking',
        detail: 'MVU 脚本已开启，正在同步性斗学园初始变量…',
      });

      mvuPollTimer = setInterval(() => {
        if (disposed) {
          clearMvuGraceTimers();
          return;
        }
        if (hasSexBattleMvuVariables(mvu)) {
          clearMvuGraceTimers();
          updateCheck('mvu', {
            status: 'pass',
            detail: 'MVU 脚本已开启，并已检测到性斗学园变量数据。',
          });
        }
      }, 250);

      mvuGraceTimer = setTimeout(() => {
        clearMvuGraceTimers();
        if (disposed) return;
        const ready = hasSexBattleMvuVariables(mvu);
        updateCheck('mvu', {
          status: ready ? 'pass' : 'warn',
          detail: ready
            ? 'MVU 脚本已开启，并已检测到性斗学园变量数据。'
            : 'MVU 脚本已开启，但未检测到性斗学园初始变量；请重新读取初始变量或确认“变量结构”脚本已启用。',
        });
      }, 2000);
    } catch (error) {
      updateCheck('mvu', {
        status: 'fail',
        detail: `MVU 检测失败：${formatError(error)}`,
      });
    }
  }

  async function waitGlobal(globalAny: any, key: string) {
    if (typeof globalAny.waitGlobalInitialized === 'function') {
      try {
        await Promise.race([
          globalAny.waitGlobalInitialized(key),
          new Promise(resolve => {
            setTimeout(resolve, 3000);
          }),
        ]);
      } catch (error) {
        console.warn(`[开局环境监测] 等待 ${key} 初始化时出现异常:`, error);
      }
    }
  }

  function formatError(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }

  onMounted(() => {
    void runEnvironmentCheck();
  });

  onUnmounted(() => {
    disposed = true;
    clearMvuGraceTimers();
    while (mvuListenerStops.length > 0) {
      try {
        mvuListenerStops.pop()?.();
      } catch {
        // Ignore listener teardown errors.
      }
    }
  });

  return {
    environmentChecks,
    environmentSummary,
    environmentPassedCount,
    environmentStatus,
    environmentStatusLabel,
    isChecking,
    statusIcon,
    statusText,
    runEnvironmentCheck,
  };
}
