export const MAINTENANCE_SCRIPT_ID = 'amami-experience-maintenance-v1';
export const MAINTENANCE_MARKER = '// AMAMI_EXPERIENCE_MAINTENANCE';

export type ScriptTreeScope = 'character' | 'global' | 'preset';

export interface RetireDuplicateScriptsResult {
  disabledCount: number;
  disabledIds: string[];
  updatedTrees: ScriptTreeScope[];
}

function decodeScriptUrls(content: string): string {
  return String(content || '').replace(/https?:\/\/[^'"\s]+/g, url => {
    try {
      return decodeURIComponent(url);
    } catch {
      return url;
    }
  });
}

export function isAcademyMaintenanceScript(script: Pick<Script, 'id' | 'content'>): boolean {
  if (script.id === MAINTENANCE_SCRIPT_ID || script.content.startsWith(MAINTENANCE_MARKER)) return true;
  const content = decodeScriptUrls(script.content);
  return (
    /\/性斗学园(?:正式版|测试版)?\/性斗学园脚本\/index\.js/.test(content) ||
    (content.includes('性斗学园数值计算脚本已启动') && /满级经验转(?:金币|天海信用点)/.test(content))
  );
}

export function isLegacyCdnSchemaScript(script: Pick<Script, 'id' | 'content'> & { name?: string }): boolean {
  const content = decodeScriptUrls(script.content);
  if (/\/性斗学园(?:正式版|测试版)?\/变量结构\/index\.js/.test(content)) {
    return true;
  }
  const referencesMvuZod =
    /testingcf\.jsdelivr\.net\/gh\/StageDog\/tavern_resource\/dist\/util\/mvu_zod\.js/.test(content) ||
    content.includes('registerMvuSchema');
  if (!referencesMvuZod) {
    return false;
  }
  const hasAcademySignature =
    content.includes('性斗学园') ||
    (content.includes('性斗系统') && content.includes('角色基础')) ||
    ((content.includes('天海信用点') || content.includes('学园金币')) && content.includes('势力声望'));
  return hasAcademySignature;
}

function classifyDuplicateScript(
  script: Pick<Script, 'id' | 'content'> & { name?: string },
): 'maintenance' | 'schema' | null {
  if (isAcademyMaintenanceScript(script)) return 'maintenance';
  if (isLegacyCdnSchemaScript(script)) return 'schema';
  return null;
}

const RETIRED_MAINTENANCE_INFO =
  '已由正文前端 V1.99 内置维护运行时接管（零 iframe），保留为禁用状态；如需回退旧版前端可重新勾选启用。';
const RETIRED_SCHEMA_INFO =
  '已由正文前端 V1.99 内置本地 Schema 注册接管（零 CDN 瀑布），保留为禁用状态；如需回退旧版前端可重新勾选启用。';

/**
 * 软禁用角色/全局/预设脚本树中重复启用的旧版维护脚本与旧版远端 Schema 脚本。
 * 永不删除用户脚本，仅设 enabled: false；已禁用时直接跳过，零写盘、零热重载。
 */
export function retireDuplicateCharacterScripts(
  types: ReadonlyArray<ScriptTreeScope> = ['character', 'global', 'preset'],
): RetireDuplicateScriptsResult {
  const result: RetireDuplicateScriptsResult = {
    disabledCount: 0,
    disabledIds: [],
    updatedTrees: [],
  };

  if (typeof getScriptTrees !== 'function' || typeof updateScriptTreesWith !== 'function') {
    return result;
  }

  for (const type of types) {
    let trees: ScriptTree[];
    try {
      trees = getScriptTrees({ type });
    } catch {
      continue;
    }

    const hasEnabledDuplicate = trees.some(tree =>
      tree.type === 'folder'
        ? tree.enabled && tree.scripts.some(script => script.enabled && classifyDuplicateScript(script) !== null)
        : tree.enabled && classifyDuplicateScript(tree) !== null,
    );
    if (!hasEnabledDuplicate) {
      continue;
    }

    const disabledInTree: string[] = [];
    updateScriptTreesWith(
      current =>
        current.map(tree => {
          const retireOne = (script: Script): Script => {
            if (!script.enabled) return script;
            const kind = classifyDuplicateScript(script);
            if (!kind) return script;
            disabledInTree.push(script.id);
            return {
              ...script,
              enabled: false,
              info: kind === 'maintenance' ? RETIRED_MAINTENANCE_INFO : RETIRED_SCHEMA_INFO,
            };
          };
          if (tree.type === 'folder') {
            if (!tree.enabled) return tree;
            return { ...tree, scripts: tree.scripts.map(retireOne) };
          }
          return retireOne(tree);
        }),
      { type },
    );

    if (disabledInTree.length > 0) {
      result.disabledCount += disabledInTree.length;
      result.disabledIds.push(...disabledInTree);
      result.updatedTrees.push(type);
    }
  }

  if (result.disabledCount > 0) {
    console.info('[正文前端 V1.99] 已软禁用重复旧版脚本并改为内置运行:', result);
  }
  return result;
}

/**
 * 在 V1.99 进程内按需加载轻量维护运行时，成功接管后再软禁用角色/全局/预设脚本树中重复启用的旧版脚本。
 */
export async function installExperienceMaintenance(): Promise<() => void> {
  const runtimeModule = await import(
    /* webpackChunkName: "amami-maintenance-runtime" */ './maintenance-runtime'
  );
  const stopRuntime = runtimeModule.startV199MaintenanceRuntime();

  try {
    retireDuplicateCharacterScripts();
  } catch (error) {
    console.warn('[成长与状态结算] 软禁用旧版重复脚本时发生异常:', error);
  }

  return stopRuntime;
}
