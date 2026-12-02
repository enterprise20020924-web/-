require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' },
});

const assert = require('node:assert/strict');
globalThis._ = require('lodash');
globalThis.window = { setTimeout: () => 0, clearTimeout: () => {} };

const { normalizeCombatClimaxLimit } = require('../shared/combatLimits.ts');
const { getPlayerSnapshot, getEnemySnapshot } = require('../shared/statSelectors.ts');
const { createBossRuntimeSetup } = require('./combatBossSetup.ts');
const BossSystem = require('./bossSystem.ts');
const { CURRENT_BOSS_DEFINITIONS } = require('./bossDefinitions.ts');
const { EXORCISM_BOSS_DEFINITIONS } = require('./exorcismBossDefinitions.ts');
const { getBossClimaxTransition, createEdenAwakeningActions } = require('./combatClimaxBoss.ts');
const { settleClimaxCount, getClimaxOutcomeAfterSettlement } = require('./combatClimax.ts');
const {
  getMuxinlanPhaseConfig,
  getChristinePhaseConfig,
  getZhuangFangyiPhaseConfig,
  applyPhaseEnemyData,
} = require('./combatBossTransitions.ts');
const { createExorcismPhaseRuntimeConfig, getExorcismClimaxPhaseTransition } = require('./combatExorcismMechanics.ts');
const {
  createBossMechanicRuntime,
  evaluateBossMechanics,
  applyBossMechanicEvaluation,
} = require('./bossMechanicEngine.ts');

function character(name) {
  return { name, stats: { currentPleasure: 100, maxPleasure: 100, climaxCount: 0, maxClimaxCount: 1 } };
}
function settleOutcome(targetSide, player, enemy) {
  settleClimaxCount({ character: targetSide === 'player' ? player : enemy, side: targetSide });
  return getClimaxOutcomeAfterSettlement({ targetSide, player, enemy, currentTurn: 7 });
}

for (const value of [undefined, null, 0, 1, 2, 3, 5, 99, '5', -1]) {
  assert.equal(normalizeCombatClimaxLimit(value), 1, `legacy limit ${value} is ignored`);
  const statData = { 性斗系统: { 对手名称: '白川千夏', 胜负规则: { 高潮次数上限: value } } };
  assert.equal(getPlayerSnapshot(statData).resources.maxClimax, 1);
  assert.equal(getEnemySnapshot(statData).resources.maxClimax, 1);
  BossSystem.resetBossState();
  const setup = createBossRuntimeSetup({
    enemyName: '白川千夏',
    data: statData,
    defaultClimaxLimit: value,
    resolveEnemyName: name => name,
    getEnemyPortraitUrl: name => name,
  });
  assert.equal(setup.climaxLimit, 1, 'ordinary battle does not inherit the old rule');
}
assert.equal(settleOutcome('enemy', character('玩家'), character('对手')).phase, 'victory');
assert.equal(settleOutcome('player', character('玩家'), character('对手')).phase, 'defeat');

for (const definition of CURRENT_BOSS_DEFINITIONS) {
  for (const phase of definition.phases) {
    assert.equal(phase.climaxLimit, 1, `${definition.id}/${phase.phase}: phase definition`);
    assert.equal(BossSystem.getConfiguredBossClimaxLimit(definition.id, phase.phase, 5), 1);
  }
}

for (const [id, init, getConfig, phaseCount] of [
  ['muxinlan', BossSystem.initMuxinlanBoss, getMuxinlanPhaseConfig, 3],
  ['christine', BossSystem.initChristineBoss, getChristinePhaseConfig, 2],
  ['zhuangFangyi', BossSystem.initZhuangFangyiBoss, getZhuangFangyiPhaseConfig, 3],
]) {
  BossSystem.resetBossState();
  init();
  const player = character('玩家');
  const enemy = character(id);
  let rounds = 0;
  for (let phase = 1; phase <= phaseCount; phase += 1) {
    rounds += 1;
    BossSystem.bossState.currentPhase = phase;
    enemy.stats.currentPleasure = enemy.stats.maxPleasure;
    const transition = getBossClimaxTransition({ targetIsEnemy: true, bossState: BossSystem.bossState, enemy });
    if (phase < phaseCount) {
      assert.equal(transition?.nextPhase, phase + 1, `${id}: first cap advances phase ${phase}`);
      const config = getConfig(phase + 1);
      applyPhaseEnemyData({
        enemy,
        enemyData: {
          对手等级: 1,
          对手魅力: 1,
          对手幸运: 1,
          对手闪避率: 0,
          对手暴击率: 0,
          对手最大耐力: 100,
          对手耐力: 100,
          对手最大快感: 100,
          对手性斗力: 10,
          对手忍耐力: 10,
        },
        config,
        normalizeEvasion: value => value,
        updateAvatar: false,
      });
      assert.equal(enemy.stats.climaxCount, 0, 'new phase has an independent counter');
      assert.equal(enemy.stats.maxClimaxCount, 1);
      assert.equal(getClimaxOutcomeAfterSettlement({ targetSide: 'enemy', player, enemy, currentTurn: 7 }), null);
    } else {
      assert.equal(transition, null, `${id}: final phase does not add another round`);
      assert.equal(settleOutcome('enemy', player, enemy).phase, 'victory');
    }
  }
  assert.equal(rounds, phaseCount);
}

BossSystem.resetBossState();
BossSystem.initEdenBoss();
const waking = createEdenAwakeningActions({
  targetIsEnemy: true,
  bossState: BossSystem.bossState,
  enemyName: '伊甸芙宁',
});
assert.equal(waking.find(action => action.kind === 'setSharedClimaxLimit').limit, 1);
assert.equal(
  createEdenAwakeningActions({ targetIsEnemy: true, bossState: BossSystem.bossState, enemyName: '伊甸芙宁' }).length,
  0,
);
assert.equal(settleOutcome('enemy', character('玩家'), character('伊甸芙宁')).phase, 'victory');

for (const definition of EXORCISM_BOSS_DEFINITIONS) {
  const runtime = createBossMechanicRuntime(definition);
  for (const phase of definition.phases) {
    assert.equal(
      createExorcismPhaseRuntimeConfig({
        definition,
        phase: phase.phase,
        getEnemyPortraitUrl: name => name,
      }).climaxLimit,
      1,
      `${definition.id}/${phase.phase}: exorcism phase limit`,
    );
    runtime.currentPhase = phase.phase;
    const transition = getExorcismClimaxPhaseTransition(definition, runtime);
    const nextPhase = definition.phases.find(candidate => candidate.phase > phase.phase);
    if (nextPhase) {
      assert.equal(
        transition.actions.find(action => action.type === 'setPhase').phase,
        nextPhase.phase,
        `${definition.id}: early defeat must continue to the next phase`,
      );
      assert.ok(transition.actions.some(action => action.type === 'resetCombatResources' && action.resetClimaxCount));
      applyBossMechanicEvaluation(runtime, transition);
      assert.equal(runtime.currentPhase, nextPhase.phase);
      const lateTurn = evaluateBossMechanics(definition, runtime, {
        event: 'turnAtLeast',
        currentPhase: nextPhase.phase,
        turn: 99,
      });
      assert.equal(
        lateTurn.actions.some(action => action.type === 'setPhase' && action.phase <= nextPhase.phase),
        false,
        `${definition.id}: an old turn trigger must not restart a cleared phase`,
      );
    } else {
      assert.equal(transition, null, `${definition.id}: last phase finishes the battle`);
    }
  }
}

const wuchang = EXORCISM_BOSS_DEFINITIONS.find(definition => definition.id === 'exorcism_wuchang');
const runtime = createBossMechanicRuntime(wuchang);
for (const phase of [1, 2, 3]) {
  const evaluation = evaluateBossMechanics(wuchang, runtime, {
    event: 'climaxCountAtLeast',
    currentPhase: phase,
    turn: 1,
    // Both counters present must still advance only the current phase.
    climaxCounters: { wuchang_black: 1, wuchang_white: 1 },
  });
  assert.deepEqual(
    evaluation.actions.filter(action => action.type === 'setPhase').map(action => action.phase),
    phase < 3 ? [phase + 1] : [],
    `wuchang phase ${phase}: exactly one transition`,
  );
  applyBossMechanicEvaluation(runtime, evaluation);
}

BossSystem.resetBossState();
delete globalThis.window;
console.log(
  'combat-rounds smoke: legacy values ignored, ordinary win/loss, 2/3-stage bosses, awakening and exorcism limits passed',
);
