import { createAvatarVariationStore } from '../../../性斗学园/shared/avatarVariationCore';
import { createCGUnlockStore } from '../../../性斗学园/shared/cgUnlockFactory';
import {
  MAINTENANCE_CHARACTER_ALIASES,
  startHeadlessAcademyMaintenance,
} from '../../../性斗学园/性斗学园脚本/headlessMaintenance';
import { installLocalArchiveSnapshotRuntime } from '../state/local-archive-snapshot';
import { CG_CONFIGS } from './generated/maintenance-cg-index';

let activeStop: (() => void) | null = null;

/**
 * 在 V1.99 正文前端进程内启动轻量维护运行时：
 * - 直接复用精简 CG 索引（~19 KB）与别名表，不引入完整 cgConfig/enemyDatabase
 * - 直接接管 MVU 维护事件，不再往角色脚本树注入独立维护脚本或新建 iframe
 * - 同步启动多周目档案与偏好设置本地快照后台对账（零首屏阻塞）
 */
export function startV199MaintenanceRuntime(): () => void {
  activeStop?.();

  const compactCgStore = createCGUnlockStore(CG_CONFIGS, MAINTENANCE_CHARACTER_ALIASES);
  const compactAvatarStore = createAvatarVariationStore(MAINTENANCE_CHARACTER_ALIASES);
  const stopArchiveSnapshot = installLocalArchiveSnapshotRuntime();

  const handle = startHeadlessAcademyMaintenance({
    isForkMaintenance: true,
    takeoverExisting: true,
    showLifecycleToasts: false,
    skipCoreExperienceListeners: true,
    cgUnlocks: {
      migrateLegacyCGUnlocksToCharacterVariables: compactCgStore.migrateLegacyCGUnlocksToCharacterVariables,
      unlockMaxFavorCharacterCGsFromMvuData: compactCgStore.unlockMaxFavorCharacterCGsFromMvuData,
    },
    avatarUnlocks: {
      unlockAvatarVariationsFromMvuData: compactAvatarStore.unlockAvatarVariationsFromMvuData,
    },
  });

  const stop = () => {
    if (activeStop === stop) {
      activeStop = null;
    }
    stopArchiveSnapshot();
    handle.stop();
  };
  activeStop = stop;
  return stop;
}
