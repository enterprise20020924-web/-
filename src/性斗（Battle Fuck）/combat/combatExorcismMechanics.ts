import type { BossPhaseRuntimeConfig, BossPhaseTransitionEffect } from './combatBossTransitions';
import {
  createBossMechanicRuntime,
  getBossPhase,
  type BossMechanicEvaluation,
  type BossMechanicRuntime,
  type BossPhaseDefinition,
  type DeclarativeBossDefinition,
} from './bossMechanicEngine';
import { getExorcismBossDefinitionMatch } from './exorcismBossDefinitions';
import type { Character, Skill } from './types';
import { DEFAULT_COMBAT_CLIMAX_LIMIT } from '../shared/combatLimits';

export interface ExorcismRuntimeSetup {
  definition: DeclarativeBossDefinition;
  runtime: BossMechanicRuntime;
  phaseConfig: BossPhaseRuntimeConfig;
}

const ALWAYS_START_FROM_FIRST_PHASE_BOSS_IDS = new Set(['exorcism_wuchang']);

interface ClimaxTransition {
  phase: number;
  mechanicIds: string[];
}

const transitionsByBoss = new WeakMap<DeclarativeBossDefinition, Map<number, ClimaxTransition | null>>();

function nextClimaxTransition(definition: DeclarativeBossDefinition, current: number) {
  let phases = transitionsByBoss.get(definition);
  if (!phases) {
    phases = new Map();
    transitionsByBoss.set(definition, phases);
  }
  const cached = phases.get(current);
  if (cached !== undefined) return cached;
  let next: BossPhaseDefinition | undefined;
  for (const candidate of definition.phases) {
    if (candidate.phase > current && (!next || candidate.phase < next.phase)) next = candidate;
  }
  const phase = next?.phase;
  const transition =
    phase === undefined
      ? null
      : {
          phase,
          mechanicIds: definition.mechanics
            .filter(mechanic => mechanic.actions.some(action => action.type === 'setPhase' && action.phase === phase))
            .map(mechanic => mechanic.id),
        };
  phases.set(current, transition);
  return transition;
}

/** 本阶段先被击破时，继续剩余形态，不等待旧回合条件而提前结算整场。 */
export function getExorcismClimaxPhaseTransition(
  definition: DeclarativeBossDefinition,
  runtime: BossMechanicRuntime,
): BossMechanicEvaluation | null {
  const nextPhase = nextClimaxTransition(definition, runtime.currentPhase);
  if (!nextPhase) return null;

  return {
    bossId: definition.id,
    matchedMechanicIds: nextPhase.mechanicIds.slice(),
    actions: [
      { type: 'setPhase', phase: nextPhase.phase },
      { type: 'resetCombatResources', resourceTarget: 'both', resetPleasure: true, resetClimaxCount: true },
      { type: 'log', message: `本阶段已击破，进入第 ${nextPhase.phase} 阶段。` },
    ],
  };
}

function getPhaseTransitionEffect(phase: number): BossPhaseTransitionEffect {
  return phase <= 2 ? 'phase1to2' : 'phase2to3';
}

function getPhaseDisplayName(definition: DeclarativeBossDefinition, phase: BossPhaseDefinition): string {
  const phaseName = phase.displayName || definition.displayName;
  if (phaseName === definition.displayName || phaseName.includes(definition.displayName)) {
    return phaseName;
  }
  return `${definition.displayName}·${phaseName}`;
}

function isObjectRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isInactiveQuestStatus(status: unknown): boolean {
  return ['已完成', '已失败', '已放弃'].includes(String(status || ''));
}

function containsKeyword(value: unknown, keyword: string, depth = 0): boolean {
  if (!keyword || depth > 5) return false;
  if (typeof value === 'string') return value.includes(keyword);
  if (Array.isArray(value)) return value.some(item => containsKeyword(item, keyword, depth + 1));
  if (!isObjectRecord(value)) return false;

  return Object.entries(value).some(([key, child]) => {
    return key.includes(keyword) || containsKeyword(child, keyword, depth + 1);
  });
}

/**
 * 判断当前存档是否正处于指定驱魔 Boss 对应的任务中。
 *
 * 不能把 Boss 阶段运行态绑定到固定的“驱魔迷宫”任务名：不同入口、旧存档和
 * 任务更新会使用不同的支线名称。定义自身的任务钩子才是稳定的匹配来源。
 */
export function hasActiveExorcismBossTask(
  statData: Record<string, any> | null | undefined,
  definition: DeclarativeBossDefinition,
): boolean {
  const taskSystem = statData?.任务系统;
  if (!isObjectRecord(taskSystem)) return false;

  const taskCandidates: Array<[string, unknown]> = [];
  const mainQuest = taskSystem.主线任务;
  if (isObjectRecord(mainQuest)) {
    taskCandidates.push([String(mainQuest.名称 || '主线任务'), mainQuest]);
  }

  if (isObjectRecord(taskSystem.支线任务)) {
    taskCandidates.push(...Object.entries(taskSystem.支线任务));
  }

  if (taskCandidates.length === 0) return false;

  const taskHooks = definition.taskHooks;
  const keywords = [
    taskHooks?.questName,
    ...(taskHooks?.objectiveKeys ?? []),
    definition.displayName,
    ...definition.aliases,
  ].filter((keyword): keyword is string => Boolean(keyword));

  if (keywords.length === 0) return false;

  return taskCandidates.some(([questName, questData]) => {
    const status = isObjectRecord(questData) ? (questData.状态 ?? questData.status) : undefined;
    if (!String(status || '') || isInactiveQuestStatus(status)) return false;

    return keywords.some(keyword => questName.includes(keyword) || containsKeyword(questData, keyword));
  });
}

export function createExorcismPhaseRuntimeConfig(params: {
  definition: DeclarativeBossDefinition;
  phase: number;
  getEnemyPortraitUrl: (enemyName: string) => string;
}): BossPhaseRuntimeConfig | null {
  const phase = getBossPhase(params.definition, params.phase);
  if (!phase) return null;

  const dataKey = phase.dataKey || params.definition.displayName;
  return {
    displayName: getPhaseDisplayName(params.definition, phase),
    dataKey,
    skillPoolKey: phase.skillPoolKey,
    avatarUrl: params.getEnemyPortraitUrl(dataKey),
    climaxLimit: DEFAULT_COMBAT_CLIMAX_LIMIT,
    transitionEffect: getPhaseTransitionEffect(phase.phase),
  };
}

export function createExorcismRuntimeSetup(params: {
  enemyName: string;
  statData: Record<string, any> | null | undefined;
  getEnemyPortraitUrl: (enemyName: string) => string;
}): ExorcismRuntimeSetup | null {
  const match = getExorcismBossDefinitionMatch(params.enemyName);
  const definition = match?.definition;
  if (!definition || definition.status !== 'ready' || !hasActiveExorcismBossTask(params.statData, definition)) {
    return null;
  }

  const runtime = createBossMechanicRuntime(definition);
  if (match.phase && !ALWAYS_START_FROM_FIRST_PHASE_BOSS_IDS.has(definition.id)) {
    runtime.currentPhase = match.phase.phase;
    runtime.skillPoolKey = match.phase.skillPoolKey;
  }

  const phaseConfig = createExorcismPhaseRuntimeConfig({
    definition,
    phase: runtime.currentPhase,
    getEnemyPortraitUrl: params.getEnemyPortraitUrl,
  });
  if (!phaseConfig) return null;

  return {
    definition,
    runtime,
    phaseConfig,
  };
}

export function getExorcismSkillTags(skill: Skill | null | undefined): string[] {
  const tags = skill?.data?.tags;
  return Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === 'string') : [];
}

export function getExorcismPleasurePercent(character: Character): number {
  const maxPleasure = Math.max(1, character.stats.maxPleasure || 1);
  return Math.max(0, Math.min(100, (character.stats.currentPleasure / maxPleasure) * 100));
}

export function getExorcismHpPercent(character: Character): number {
  return Math.max(0, Math.min(100, 100 - getExorcismPleasurePercent(character)));
}

export function buildExorcismClimaxCounterKeys(
  definition: DeclarativeBossDefinition,
  runtime: BossMechanicRuntime,
): string[] {
  const currentPhase = getBossPhase(definition, runtime.currentPhase);
  return [
    definition.id,
    definition.id.replace(/^exorcism_/, ''),
    definition.displayName,
    ...definition.aliases,
    currentPhase?.dataKey,
    currentPhase?.skillPoolKey,
  ].filter((key): key is string => Boolean(key));
}
