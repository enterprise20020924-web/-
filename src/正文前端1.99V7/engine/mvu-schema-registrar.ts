import { registerMvuSchemaWithDisposer } from '../../../性斗学园/shared/mvuSchemaRegistrar';
import { installCoreExperienceRuntime } from '../progression/experience-runtime';
import { createLocalMvuCalibrationSchema } from './mvu-calibration-local-schema';

function resolveZodRuntime(): any {
  const globalAny = (typeof window !== 'undefined' ? window : globalThis) as any;
  if (globalAny.z) return globalAny.z;
  try {
    if (typeof window !== 'undefined' && window.parent && window.parent !== window && (window.parent as any).z) {
      return (window.parent as any).z;
    }
  } catch {
    // Ignore cross-origin parent lookup.
  }
  return undefined;
}

export function ensureV199MvuSchemaRegistered(): () => void {
  let stopped = false;
  let activeStop: (() => void) | null = null;
  // 与本地 Schema 在同一微任务内同步挂起核心经验与身份结算监听，彻底消除“Zod 已放行经验但无结算监听器”的竞态窗口。
  const stopCoreExperience = installCoreExperienceRuntime();

  const tryRegister = (): boolean => {
    if (stopped || activeStop) return Boolean(activeStop);
    const zodRuntime = resolveZodRuntime();
    if (!zodRuntime) return false;
    let schema: ReturnType<typeof createLocalMvuCalibrationSchema>;
    const result = registerMvuSchemaWithDisposer(
      () => (schema ??= createLocalMvuCalibrationSchema(zodRuntime)),
      { takeover: true },
    );
    if (result.registered) {
      activeStop = result.stop;
      return true;
    }
    return false;
  };

  if (!tryRegister()) {
    const globalAny = (typeof window !== 'undefined' ? window : globalThis) as any;
    const waitGlobal = globalAny.waitGlobalInitialized;
    if (typeof waitGlobal === 'function') {
      void Promise.resolve(waitGlobal('Mvu'))
        .then(() => {
          tryRegister();
        })
        .catch(() => undefined);
    }
  }

  return () => {
    stopped = true;
    stopCoreExperience();
    activeStop?.();
    activeStop = null;
  };
}
