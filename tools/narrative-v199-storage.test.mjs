import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';
import YAML from 'yaml';
import { z } from 'zod';
import { h } from 'vue';
import { cameraFloor } from './narrative-v199-preview/camera-scene.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const v199Dir = path.join(root, 'src', '正文前端V1.99');

function createTsLoader() {
  const cache = new Map();
  function resolveFile(baseDir, specifier) {
    const raw = path.resolve(baseDir, specifier);
    const candidates = [raw, `${raw}.ts`, `${raw}.js`, path.join(raw, 'index.ts')];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
    throw new Error(`Cannot resolve module "${specifier}" from ${baseDir}`);
  }
  function load(absPath) {
    if (cache.has(absPath)) return cache.get(absPath).exports;
    const mod = { exports: {} };
    cache.set(absPath, mod);
    const source = fs.readFileSync(absPath, 'utf8');
    if (absPath.endsWith('.json')) return (mod.exports = JSON.parse(source));
    const compiled = ts.transpileModule(source, {
      fileName: absPath,
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    }).outputText;
    const fn = vm.runInThisContext(`(function(exports, require, module, __filename, __dirname) {\n${compiled}\n})`, {
      filename: absPath,
    });
    fn(
      mod.exports,
      specifier => {
        if (specifier.includes('?asset-url')) return { default: 'https://example.invalid/stub-asset' };
        if (specifier === 'vue') {
          return {
            h,
            toRaw: value => value,
            markRaw: value => value,
            reactive: value => value,
            readonly: value => value,
            ref: value => ({ value }),
            shallowRef: value => ({ value }),
            computed: fn => ({ value: fn() }),
          };
        }
        if (specifier === 'lodash') {
          return {
            toPath: value =>
              String(value ?? '')
                .replace(/\[['"]?([^'"\]]+)['"]?\]/g, '.$1')
                .split('.')
                .filter(Boolean),
          };
        }
        if (!specifier.startsWith('.')) {
          throw new Error(`Unexpected external import "${specifier}" in ${absPath}`);
        }
        return load(resolveFile(path.dirname(absPath), specifier));
      },
      mod,
      absPath,
      path.dirname(absPath),
    );
    return mod.exports;
  }
  return relPath => load(path.resolve(v199Dir, relPath));
}

const load = createTsLoader();
const compact = load('state/compact.ts');
const hostCtx = load('state/host-context.ts');
const ledgerStore = load('state/ledger-store.ts');
const persistence = load('state/persistence.ts');
const experience = load('progression/experience.ts');
const opponentXp = load('progression/opponent-experience.ts');
const attrGrowth = load('progression/attribute-growth.ts');
const moneyLedger = load('money/ledger.ts');
const moneyAllowance = load('money/allowance.ts');
const bankLoan = load('bank/loan.ts');
const identityMech = load('identity/mechanisms.ts');
const identitySel = load('identity/selection.ts');
const dialogueMap = load('engine/dialogue-map.ts');
const dialogueMapStore = load('engine/dialogue-map-store.ts');

test('desktop stage defaults to BA blue and preserves all six palette choices', () => {
  const { normalizeStagePalette, stagePaletteIds, lightDialogueSurface } = load('modules/narrative-palette.ts');
  assert.deepEqual(stagePaletteIds, ['original', 'red', 'sky', 'cobalt', 'mint', 'peach']);
  for (const invalid of [null, undefined, '', 'midnight', 'unknown', 3]) {
    assert.equal(normalizeStagePalette(invalid), 'sky');
  }
  for (const id of stagePaletteIds) {
    assert.equal(normalizeStagePalette(id), id);
    assert.equal(lightDialogueSurface(id, false), ['sky', 'mint', 'peach'].includes(id));
    assert.equal(lightDialogueSurface(id, true), false);
  }
});

function createMockHost(initialChat = [], initialChatVars = {}) {
  const chat = initialChat;
  let chatMetadata = { variables: { ...initialChatVars } };
  let metadataSaves = 0;
  let chatSaves = 0;

  const context = {
    chat,
    get chatMetadata() {
      return chatMetadata;
    },
    getCurrentChatId: () => 'test-chat-v2',
    updateChatMetadata(values, reset) {
      chatMetadata = reset ? { ...values } : { ...chatMetadata, ...values };
    },
    async saveMetadata() {
      metadataSaves += 1;
    },
    async saveChat() {
      chatSaves += 1;
    },
  };

  hostCtx.setHostContextOverrideForTests({
    context,
    getVariables: option => (option.type === 'chat' ? chatMetadata.variables : {}),
    insertOrAssignVariables: (vars, option) => {
      if (option.type === 'chat') {
        Object.assign(chatMetadata.variables, vars);
      }
      return chatMetadata.variables;
    },
  });

  return {
    chat,
    get chatMetadata() {
      return chatMetadata;
    },
    get metadataSaves() {
      return metadataSaves;
    },
    get chatSaves() {
      return chatSaves;
    },
    cleanup() {
      hostCtx.setHostContextOverrideForTests(null);
      ledgerStore.setLegacyShittimFloorFlagNeededForTests(true);
      dialogueMapStore.setDialogueMapArchiveBackendForTests(null);
    },
  };
}

function makeBaseStatData(overrides = {}) {
  return {
    角色基础: { _等级: 1, _姓名: '测试主角', 经验值: 0, 难度: '普通', 性别: '女', 身份: '' },
    核心状态: { $属性点: 10, $技能点: 0, $最大耐力: 100, $耐力: 100, $最大快感: 100, $快感: 0, _潜力: 8.0 },
    基础属性: { _魅力: 10, _幸运: 10, _闪避率: 0, _暴击率: 0 },
    物品系统: { _天海信用点: 5000 },
    任务系统: { 主线任务: {}, 支线任务: {}, 自由任务: {}, 已完成记录: [] },
    技能系统: { 主动技能: {}, $天赋: {} },
    关系系统: { 在场人物: [] },
    ...overrides,
  };
}

test('compact codec slims ledgers and round-trips experience/growth/money/bank without array corruption', () => {
  const data = { stat_data: makeBaseStatData() };
  experience.initializeExperience(data, 5);
  experience.grantExperience(data, 180);
  attrGrowth.allocateAttributePoints(data, '核心状态.$最大耐力', 2);
  moneyLedger.creditMoney(data, 1200, 'sales');
  moneyLedger.debitMoney(data, 300, 'shopping');
  // Simulate a paid task and an unpaid task
  data._amamiState.money.tasks['name:完成巡逻'] = { name: '完成巡逻', kind: 'freeTasks', amount: 500, paid: true };
  data._amamiState.money.tasks['name:清扫道场'] = { name: '清扫道场', kind: 'fixedTasks', amount: 800, paid: false };
  bankLoan.borrowFromBank(data, 2000, 4, 10, 'loan-1', 'instalments');

  const rawJson = JSON.stringify(data._amamiState);
  const packed = compact.packAmamiState(data._amamiState);
  const packedJson = JSON.stringify(packed);

  assert.ok(packedJson.length < rawJson.length * 0.7, `Expected compact size < 70% (${packedJson.length} vs ${rawJson.length})`);
  assert.equal(packed.g.baseline, undefined);
  assert.equal(packed.m.totalIncome, undefined);
  assert.deepEqual(packed.m.p, ['name:完成巡逻']);
  assert.ok(packed.m.u['name:清扫道场']);

  const unpacked = compact.unpackAmamiState(packed);
  assert.equal(unpacked.experience.settledExperience, data._amamiState.experience.settledExperience);
  assert.equal(unpacked.experience.rewardedLevel, data._amamiState.experience.rewardedLevel);
  assert.equal(unpacked.attributeGrowth.spentPoints['核心状态.$最大耐力'], 2);
  assert.equal(unpacked.attributeGrowth.appliedGrowth['核心状态.$最大耐力'], data._amamiState.attributeGrowth.appliedGrowth['核心状态.$最大耐力']);
  assert.equal(moneyLedger.moneyBalance(unpacked.money), moneyLedger.moneyBalance(data._amamiState.money));
  assert.equal(unpacked.money.tasks['name:完成巡逻'].paid, true);
  assert.equal(unpacked.money.tasks['name:清扫道场'].paid, false);
  assert.equal(unpacked.money.tasks['name:清扫道场'].amount, 800);
  assert.ok(Array.isArray(unpacked.bank.loans));
  assert.equal(unpacked.bank.loans.length, 1);
  assert.equal(unpacked.bank.loans[0].id, 'loan-1');

  // Diff adding and removing bank loans keeps arrays intact
  const noLoanPacked = structuredClone(packed);
  delete noLoanPacked.b;
  const opsAdd = compact.diffCompact(noLoanPacked, packed);
  const restoredWithLoan = compact.applyCompactOps(noLoanPacked, opsAdd);
  assert.ok(Array.isArray(restoredWithLoan.b));
  assert.equal(restoredWithLoan.b[0].id, 'loan-1');

  const opsRemove = compact.diffCompact(packed, noLoanPacked);
  const restoredWithoutLoan = compact.applyCompactOps(packed, opsRemove);
  assert.equal(restoredWithoutLoan.b, undefined);
});

test('one floor can settle many tasks and replace a parent without modifying a checkpoint or patch value', () => {
  const pending = Object.fromEntries(Array.from({ length: 1001 }, (_, i) => ['id:' + i, ['委托' + i, 0, 5]]));
  const base = { e: [0, 1], m: { st: 5000, u: pending } };
  const paid = Object.keys(pending).slice(0, -1).sort();
  const next = { e: [0, 1], m: { st: 5000, p: paid, u: { 'id:1000': pending['id:1000'] }, i: { freeTasks: 5000 } } };
  const patch = compact.diffShared(base, next);
  const result = compact.applyShared(base, patch);
  assert.deepEqual(result, next);
  assert.equal(result.e, base.e);
  assert.equal(Object.keys(base.m.u).length, 1001);
  assert.equal(base.m.i, undefined);
  const swapped = { st: 150, i: { sales: 50 } };
  const ops = [
    [[], base],
    [['m', 'u', 'id:0']],
    [['m'], swapped],
    [['m', 'i', 'allowance'], 300],
    [['m', 'i', 'sales'], 70],
    [['m', 'x'], { shopping: 40 }],
    [['m', 'x']],
    [['m', 'x', 'skills'], 25],
  ];
  const original = structuredClone(ops);
  assert.deepEqual(compact.applyShared(result, ops), {
    e: [0, 1], m: { st: 150, i: { sales: 70, allowance: 300 }, x: { skills: 25 } },
  });
  assert.deepEqual(ops, original);
  assert.deepEqual(result, next);
});

test('paid task history survives new rewards, clone, branch rollback and edits to an expanded task table', async () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }, { swipe_id: 0, swipes: ['a', 'b'] }]);
  const ctx = hostCtx.getHostSillyTavernContext();
  const store = ledgerStore.createEmptyLedgerStore();
  host.chatMetadata.amami_ledger_v2 = store;
  const paid = Array.from({ length: 2000 }, (_, i) => 'name:值班' + i).sort();
  store.checkpoints['n0:0'] = { m: { st: 100, p: paid, u: { 'id:巡逻': ['巡逻', 1, 300] } } };
  ledgerStore.trackLedgerChat(ctx);
  try {
    const data = { stat_data: makeBaseStatData() };
    data.stat_data.任务系统 = {
      自由任务: { 值班50: { 状态: '已完成', 奖励金额: 1000 }, 指路: { 状态: '完成', 奖励金额: 50 } },
      已完成记录: ['巡逻（夜间）'],
    };
    persistence.hydrateMessageAmamiState(data);
    assert.equal(moneyLedger.settleMoney(data), true);
    assert.equal(moneyLedger.settleMoney(data), false);
    assert.equal(moneyLedger.getMoneyBalance(data), 450);
    assert.deepEqual(data._amamiState.money.income, { freeTasks: 50, fixedTasks: 300 });
    const payload = persistence.commitAmamiStateForMessage(data);
    assert.equal(Object.hasOwn(payload, '_amamiState'), false);
    const nid = host.chat[1].extra.amami_nid;
    assert.equal(store.entries[nid + ':0'].find(([p]) => p.join('.') === 'm.p')[1].length, 2002);
    assert.equal(paid.length, 2000);
    const fresh = () => ledgerStore.resolveLedgerStateAt(1, 0, ctx);
    const cloned = structuredClone(fresh());
    assert.equal(cloned.money.tasks['id:巡逻'].paid, true);
    const { reactive } = await import('vue');
    const view = reactive(fresh());
    assert.equal(view.money.tasks['name:值班50'].paid, true);
    const writable = fresh();
    writable.money.tasks['name:值班50'].paid = false;
    assert.equal(compact.packAmamiState(writable).m.p.length, 2001);
    assert.equal(fresh().money.tasks['name:值班50'].paid, true);
    assert.equal(compact.packAmamiState(fresh()).m.p.length, 2002);
    assert.equal(moneyLedger.moneyBalance(ledgerStore.resolveLedgerStateAt(1, 1, ctx).money), 100);
    host.chat.pop();
    ledgerStore.invalidateLedgerFrom(1);
    assert.equal(ledgerStore.resolveLedgerStateAt('latest', undefined, ctx).money.tasks['id:巡逻'].paid, false);
  } finally {
    ledgerStore.trackLedgerChat(undefined);
    host.cleanup();
  }
});

test('pending rewards follow appends, same-length renames, removal and branch rollback without paying twice', () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }, { swipe_id: 0, swipes: ['a', 'b'] }]);
  const ctx = hostCtx.getHostSillyTavernContext();
  const store = ledgerStore.createEmptyLedgerStore();
  host.chatMetadata.amami_ledger_v2 = store;
  const names = Array.from({ length: 2000 }, (_, i) => '旧任务' + i);
  const paid = names.map(name => 'name:' + name).sort();
  store.checkpoints['n0:0'] = { m: { st: 900, p: paid, u: {
    'id:01': ['放学巡逻', 1, 20.15], 'name:送信': ['送信', 0, 8.12], 'name:清点': ['清点', 0, null],
  } } };
  ledgerStore.trackLedgerChat(ctx);
  try {
    const current = () => {
      const data = { stat_data: makeBaseStatData() };
      data.stat_data.任务系统.已完成记录 = names.slice();
      persistence.hydrateMessageAmamiState(data);
      moneyLedger.settleMoney(data);
      return data;
    };
    const data = current();
    const tasks = data.stat_data.任务系统;
    assert.equal(moneyLedger.getMoneyBalance(data), 900);
    tasks.已完成记录[0] = { 名称: '《放学巡逻》：雨天' };
    assert.equal(moneyLedger.settleMoney(data), true);
    assert.equal(moneyLedger.getMoneyBalance(data), 920.15);
    tasks.已完成记录[0].名称 = '送信给会长';
    assert.equal(moneyLedger.settleMoney(data), false);
    tasks.已完成记录[0].名称 = '送 信（东门）';
    assert.equal(moneyLedger.settleMoney(data), true);
    assert.equal(moneyLedger.getMoneyBalance(data), 928.27);
    tasks.已完成记录.push('清点');
    assert.equal(moneyLedger.settleMoney(data), false);
    tasks.自由任务.清点 = { 奖励: '信用点 30' };
    assert.equal(moneyLedger.settleMoney(data), true);
    assert.equal(moneyLedger.getMoneyBalance(data), 958.27);
    tasks.已完成记录.length = 0;
    assert.equal(moneyLedger.settleMoney(data), false);
    persistence.commitAmamiStateForMessage(data);
    const after = current();
    assert.equal(moneyLedger.getMoneyBalance(after), 958.27);
    assert.equal(moneyLedger.settleMoney(after), false);
    host.chat[1].swipe_id = 1;
    ledgerStore.invalidateLedgerFrom(1);
    const branch = current();
    assert.equal(moneyLedger.getMoneyBalance(branch), 900);
    branch.stat_data.任务系统.已完成记录.push('送信');
    assert.equal(moneyLedger.settleMoney(branch), true);
    assert.equal(moneyLedger.getMoneyBalance(branch), 908.12);
    persistence.commitAmamiStateForMessage(branch);
    assert.equal(moneyLedger.moneyBalance(ledgerStore.resolveLedgerStateAt(1, 0).money), 958.27);
    assert.equal(moneyLedger.moneyBalance(ledgerStore.resolveLedgerStateAt(1, 1).money), 908.12);
  } finally {
    ledgerStore.trackLedgerChat(undefined);
    host.cleanup();
  }
});

test('bank history isolates loan edits, instalments, early payoff and an independent maturity after JSON reload', () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }, {}, { swipe_id: 0, swipes: ['a', 'b'] }]);
  const ctx = hostCtx.getHostSillyTavernContext();
  const store = ledgerStore.createEmptyLedgerStore();
  host.chatMetadata.amami_ledger_v2 = store;
  store.checkpoints['n0:0'] = { m: { st: 5000 } };
  ledgerStore.trackLedgerChat(ctx);
  const read = (id, swipe = 0) => {
    const data = { stat_data: makeBaseStatData() };
    persistence.hydrateMessageAmamiState(data, id, swipe);
    moneyLedger.settleMoney(data);
    return data;
  };
  try {
    const opening = read(0);
    bankLoan.borrowFromBank(opening, 1200, 2, 0, 'L1');
    persistence.commitAmamiStateForMessage(opening, 0);
    assert.equal(bankLoan.getBankWallet(read(1)), 6200);
    const first = read(1);
    assert.equal(bankLoan.needsBankSettlement(first, 30), true);
    bankLoan.settleBank(first, 30);
    assert.equal(bankLoan.getBankWallet(first), 5597.2);
    assert.equal(bankLoan.settleBank(first, 30), false);
    persistence.commitAmamiStateForMessage(first, 1);
    const copy = read(2)._amamiState;
    compact.packAmamiState(copy).b[0].balance = 7;
    assert.equal(copy.bank.loans[0].balance, 600);
    copy.bank.loans[0].balance = 1;
    const writable = read(2)._amamiState;
    writable.bank.loans = [];
    assert.equal(compact.packAmamiState(writable).b, undefined);
    assert.equal(structuredClone(read(2)._amamiState).bank.loans[0].balance, 600);
    const early = read(2);
    bankLoan.repayBankLoan(early, 'L1', 45, true);
    persistence.commitAmamiStateForMessage(early, 2, 0);
    const regular = read(2, 1);
    bankLoan.settleBank(regular, 60);
    persistence.commitAmamiStateForMessage(regular, 2, 1);
    host.chatMetadata.amami_ledger_v2 = JSON.parse(JSON.stringify(store));
    assert.equal(bankLoan.getBankWallet(read(2, 0)), 4996.5);
    assert.equal(bankLoan.getBankWallet(read(2, 1)), 4995.8);
    assert.equal(read(2, 0)._amamiState.money.totalEarned, 0);
    assert.equal(read(2, 1)._amamiState.money.expense.bankInterest, 4.2);
    assert.equal(bankLoan.needsBankSettlement(read(2, 1), 6000), false);
    assert.equal(read(1)._amamiState.bank.loans[0].balance, 600);
    assert.equal(read(0)._amamiState.bank.loans[0].balance, 1200);
  } finally {
    ledgerStore.trackLedgerChat(undefined);
    host.cleanup();
  }
});

test('a phone purchase invalidates the same ledger prefix used by the narrative and the bank', () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }, {}, {}]);
  const ctx = hostCtx.getHostSillyTavernContext();
  const store = ledgerStore.createEmptyLedgerStore();
  store.checkpoints['n0:0'] = { m: { st: 5000 } };
  host.chatMetadata.amami_ledger_v2 = store;
  const phone = createTsLoader()('state/ledger-store.ts');
  ledgerStore.trackLedgerChat(ctx);
  const latest = () => ledgerStore.resolveLedgerStateAt('latest', undefined, ctx);
  try {
    assert.equal(moneyLedger.moneyBalance(latest().money), 5000);
    const data = { stat_data: makeBaseStatData(), _amamiState: phone.resolveLedgerStateAt(1, 0, ctx) };
    moneyLedger.debitMoney(data, 1200, 'shopping');
    assert.ok(phone.commitLedgerStateAt(data._amamiState, 1, 0, ctx));
    assert.equal(moneyLedger.moneyBalance(latest().money), 3800);
    const bank = { stat_data: makeBaseStatData() };
    bankLoan.borrowFromBank(bank, 600, 2, 1, 'bank');
    persistence.commitAmamiStateForMessage(bank);
    const restored = phone.resolveLedgerStateAt('latest', undefined, ctx);
    assert.equal(moneyLedger.moneyBalance(restored.money), 4400);
    assert.equal(restored.money.totalEarned, 0);
    assert.equal(restored.money.totalIncome, 600);
    assert.equal(restored.money.totalSpent, 1200);
    assert.equal(restored.bank.loans[0].balance, 600);
    const copy = structuredClone(ctx.chat);
    copy[1] = {};
    ctx.chat.splice(0, ctx.chat.length, ...copy);
    assert.equal(moneyLedger.moneyBalance(latest().money), 5600);
  } finally {
    ledgerStore.trackLedgerChat(undefined);
    host.cleanup();
  }
});

test('a restored V2 payment with both paid and open tasks keeps its saved patch order on a no-op commit', () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }, { extra: { amami_nid: 'n1' } }]);
  const ctx = hostCtx.getHostSillyTavernContext();
  const store = ledgerStore.createEmptyLedgerStore();
  host.chatMetadata.amami_ledger_v2 = store;
  store.checkpoints['n0:0'] = { m: { st: 5000 } };
  const delta = [
    [['m', 'i'], { freeTasks: 10 }],
    [['m', 'p'], ['id:1', 'name:报到']],
    [['m', 'u'], { 'id:2': ['任务', 0, 20] }],
  ];
  store.entries['n1:0'] = structuredClone(delta);
  ledgerStore.trackLedgerChat(ctx);
  try {
    const state = ledgerStore.resolveLedgerStateAt(1, 0, ctx);
    assert.equal(ledgerStore.commitLedgerStateAt(state, 1, 0, ctx), false);
    assert.deepEqual(store.entries['n1:0'], delta);
    assert.equal(host.chatSaves + host.metadataSaves, 0);
  } finally {
    ledgerStore.trackLedgerChat(undefined);
    host.cleanup();
  }
});

test('initial money sync only writes changed balances or newly settled rewards to MVU', async () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }]);
  const store = ledgerStore.createEmptyLedgerStore();
  store.checkpoints['n0:0'] = { m: { st: 5000 } };
  host.chatMetadata.amami_ledger_v2 = store;
  const { installMoneyRuntime } = load('money/runtime.ts');
  const writes = [];
  const data = { stat_data: makeBaseStatData() };
  const mocks = {
    eventOn: () => ({ stop() {} }), eventMakeLast: () => ({ stop() {} }),
    waitGlobalInitialized: async () => {},
    Mvu: { getMvuData: () => structuredClone(data), replaceMvuData: async payload => { writes.push(payload); } },
  };
  const original = Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis, mocks);
  const sync = async () => {
    const stop = installMoneyRuntime();
    await new Promise(resolve => setImmediate(resolve));
    stop();
  };
  try {
    await sync();
    assert.equal(writes.length, 0);
    data.stat_data.物品系统 = { _学园金币: 9000 };
    await sync();
    assert.deepEqual(writes[0].stat_data.物品系统, { _天海信用点: 5000 });
    data.stat_data.物品系统 = { _天海信用点: 5000 };
    data.stat_data.任务系统.自由任务.送信 = { 状态: '完成', 奖励金额: 200 };
    await sync();
    assert.equal(writes[1].stat_data.物品系统._天海信用点, 5200);
    data.stat_data = writes[1].stat_data;
    await sync();
    assert.equal(writes.length, 2);
    assert.equal(host.metadataSaves, 1);
  } finally {
    for (const key of Object.keys(mocks)) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else delete globalThis[key];
    }
    host.cleanup();
  }
});

test('successful wallet and contact writes publish one notification with the final balance after MVU resolves', async () => {
  const host = createMockHost([{ extra: { amami_nid: 'n0' } }, {}]);
  const store = ledgerStore.createEmptyLedgerStore();
  store.checkpoints['n0:0'] = { m: { st: 5000 }, e: [0, 1] };
  host.chatMetadata.amami_ledger_v2 = store;
  const { updateLatestMvuData, replaceLatestMvuData } = load('phone/terminal/shared/mvuStore.ts');
  const original = Object.getOwnPropertyDescriptors(globalThis);
  const win = new EventTarget();
  let saved = { stat_data: makeBaseStatData() };
  const observed = [];
  win.addEventListener('mvu-data-updated', event => {
    observed.push([saved.stat_data.物品系统._天海信用点, event.detail]);
  });
  const api = {
    getMvuData: () => structuredClone(saved),
    replaceMvuData: async data => {
      await Promise.resolve();
      saved = structuredClone(data);
    },
  };
  Object.assign(globalThis, { window: win, Mvu: api });
  try {
    await Promise.all([
      updateLatestMvuData(data => { bankLoan.borrowFromBank(data, 1000, 3, 50, 'A'); }),
      updateLatestMvuData(data => { moneyLedger.debitMoney(data, 50, 'shopping'); }),
      updateLatestMvuData(data => { bankLoan.repayBankLoan(data, 'A', 50, false); }),
    ]);
    assert.deepEqual(observed, [[6000, null], [5950, null], [5616.67, null]]);
    const contact = { source: 'momotalk-add-contact', contact: '中岛诗织' };
    const data = api.getMvuData();
    data.stat_data.关系系统[contact.contact] = { 好感度: 5 };
    await replaceLatestMvuData(data, contact);
    assert.deepEqual(observed[3], [5616.67, contact]);
    assert.equal(Object.hasOwn(saved, '_amamiState'), false);
    assert.equal(moneyLedger.moneyBalance(ledgerStore.resolveLedgerStateAt('latest').money), 5616.67);
    api.replaceMvuData = async () => { throw new Error('write rejected'); };
    await assert.rejects(replaceLatestMvuData(data), /write rejected/);
    assert.equal(observed.length, 4);
  } finally {
    for (const key of ['window', 'Mvu']) {
      if (original[key]) Object.defineProperty(globalThis, key, original[key]);
      else delete globalThis[key];
    }
    host.cleanup();
  }
});

test('an uncached V2 read starts at the selected checkpoint and fills older ranges on demand', () => {
  const chat = Array.from({ length: 2001 }, (_, i) => ({ extra: { amami_nid: 'n' + i }, swipe_id: 0 }));
  const host = createMockHost(chat);
  const ctx = hostCtx.getHostSillyTavernContext();
  const store = ledgerStore.createEmptyLedgerStore();
  host.chatMetadata.amami_ledger_v2 = store;
  for (let i = 0; i < chat.length; i++) {
    if (i % 20 === 0) store.checkpoints['n' + i + ':0'] = { m: { st: 5000, af: i, i: { allowance: i * 300 } } };
    else store.entries['n' + i + ':0'] = [[['m', 'af'], i], [['m', 'i', 'allowance'], i * 300]];
  }
  store.entries['n1980:1'] = [[['m', 'x'], { shopping: 100 }]];
  const reads = [];
  store.entries = new Proxy(store.entries, {
    get(entries, key) { reads.push(key); return entries[key]; },
  });
  const read = (id, swipe) => ledgerStore.resolveLedgerStateAt(id, swipe, ctx).money;
  ledgerStore.trackLedgerChat(ctx);
  try {
    assert.equal(read(1999).allowanceFloor, 1999);
    assert.deepEqual(reads, Array.from({ length: 19 }, (_, i) => 'n' + (1981 + i) + ':0'));
    assert.equal(read(1985).allowanceFloor, 1985);
    assert.equal(reads.length, 19);
    assert.equal(read(17).allowanceFloor, 17);
    assert.equal(read(1980, 1).allowanceFloor, 1979);
    assert.equal(read(1980, 1).totalSpent, 100);
    assert.equal(read(1980).totalSpent, 0);
    chat[1980].swipe_id = 1;
    ledgerStore.invalidateLedgerFrom(1980, chat);
    assert.equal(read(1999).totalSpent, 100);
    assert.equal(read(1979).totalSpent, 0);
    assert.equal(read(2000).totalSpent, 0);
    chat.splice(2000);
    ledgerStore.invalidateLedgerFrom(0, chat);
    assert.equal(read('latest').totalSpent, 100);
    assert.equal(read(0).allowanceFloor, 0);
  } finally {
    ledgerStore.trackLedgerChat(undefined);
    host.cleanup();
  }
});

test('V2 chatMetadata store handles sparse commits, swipe forks, rollback, middle insertion, branching, and checkpoints', () => {
  const host = createMockHost([
    { is_user: false, mes: '开局', swipe_id: 0, swipes: ['开局'], extra: {}, variables: [{ stat_data: makeBaseStatData() }] },
    { is_user: true, mes: '你好', swipe_id: 0, swipes: ['你好'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第二楼正文', swipe_id: 0, swipes: ['第二楼正文'], extra: {}, variables: [{}] },
    { is_user: false, mes: '分支A', swipe_id: 0, swipes: ['分支A', '分支B'], swipe_info: [{ extra: {} }, { extra: {} }], extra: {}, variables: [{}, {}] },
    { is_user: false, mes: '纯剧情无变动', swipe_id: 0, swipes: ['纯剧情无变动'], extra: {}, variables: [{}] },
  ]);

  try {
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(false);

    // Floor 0 initialize
    const f0 = { stat_data: makeBaseStatData() };
    experience.initializeExperience(f0, 1);
    moneyLedger.ensureMoney(f0);
    const write0 = persistence.commitAmamiStateForMessage(f0, 0, 0);
    assert.equal(write0._amamiState, undefined, 'Floor 0 written variables must not contain heavy _amamiState');
    assert.ok(host.chat[0].extra.amami_nid, 'Floor 0 should receive a node id');

    // Floor 1 (user) untouched -> inherits floor 0 without writing any nodeId or entry
    const f1Read = { stat_data: makeBaseStatData() };
    assert.equal(persistence.hydrateAmamiState(f1Read, 1), true);
    assert.equal(f1Read._amamiState.experience.settledExperience, 0);
    assert.equal(host.chat[1].extra.amami_nid, undefined);

    // Floor 2 gains 100 exp
    const f2 = { stat_data: makeBaseStatData() };
    persistence.hydrateAmamiState(f2, 2);
    experience.grantExperience(f2, 100);
    persistence.commitAmamiStateForMessage(f2, 2, 0);

    // Floor 3 swipe 0: +50 exp, allocate 1 stamina point
    const f3s0 = { stat_data: structuredClone(f2.stat_data) };
    persistence.hydrateAmamiState(f3s0, 3, 0);
    experience.grantExperience(f3s0, 50);
    attrGrowth.allocateAttributePoints(f3s0, '核心状态.$最大耐力', 1);
    persistence.commitAmamiStateForMessage(f3s0, 3, 0);

    // Floor 3 swipe 1: +200 exp, borrow 1000
    host.chat[3].swipe_id = 1;
    const f3s1 = { stat_data: structuredClone(f2.stat_data) };
    persistence.hydrateAmamiState(f3s1, 3, 1);
    experience.grantExperience(f3s1, 200);
    bankLoan.borrowFromBank(f3s1, 1000, 2, 2, 'loan-s1', 'instalments');
    persistence.commitAmamiStateForMessage(f3s1, 3, 1);

    // Floor 4 has NO ledger change -> committing writes ZERO entries and no nodeId
    const f4 = { stat_data: structuredClone(f3s1.stat_data) };
    persistence.hydrateAmamiState(f4, 4);
    assert.equal(persistence.commitAmamiStateForMessage(f4, 4)._amamiState, undefined);
    assert.equal(host.chat[4].extra.amami_nid, undefined);

    // Verify swipe switching changes floor 4's resolved state dynamically
    host.chat[3].swipe_id = 0;
    const f4UnderS0 = ledgerStore.resolveLedgerStateAt(4);
    assert.equal(f4UnderS0.experience.settledExperience, 150);
    assert.equal(f4UnderS0.attributeGrowth.spentPoints['核心状态.$最大耐力'], 1);
    assert.equal(f4UnderS0.bank, undefined);

    host.chat[3].swipe_id = 1;
    const f4UnderS1 = ledgerStore.resolveLedgerStateAt(4);
    assert.equal(f4UnderS1.experience.settledExperience, 300);
    assert.equal(f4UnderS1.attributeGrowth.spentPoints['核心状态.$最大耐力'], 0);
    assert.equal(f4UnderS1.bank.loans.length, 1);

    // Middle insertion of an unrelated system message must NOT break node anchors
    host.chat.splice(2, 0, { is_user: false, is_system: true, mes: '系统插播', swipe_id: 0, extra: {}, variables: [{}] });
    const f5AfterInsert = ledgerStore.resolveLedgerStateAt(5);
    assert.equal(f5AfterInsert.experience.settledExperience, 300);
    assert.equal(f5AfterInsert.bank.loans[0].id, 'loan-s1');

    // Rollback by deleting floors >= 4 (old 3 & 4) + prune orphan entries
    host.chat.splice(4);
    const pruned = ledgerStore.pruneOrphanLedgerEntries();
    assert.ok(pruned >= 2, `Expected deleted swipe entries pruned, got ${pruned}`);
    const latestAfterRollback = ledgerStore.resolveLedgerStateAt('latest');
    assert.equal(latestAfterRollback.experience.settledExperience, 100);
    assert.equal(latestAfterRollback.bank, undefined);

    // 25 consecutive mutations trigger automatic checkpointing
    for (let step = 0; step < 25; step += 1) {
      const idx = host.chat.length;
      host.chat.push({ is_user: false, mes: `m-${step}`, swipe_id: 0, swipes: [`m-${step}`], extra: {}, variables: [{}] });
      const cur = { stat_data: makeBaseStatData() };
      persistence.hydrateAmamiState(cur, idx);
      experience.grantExperience(cur, 10);
      persistence.commitAmamiStateForMessage(cur, idx, 0);
    }
    const store = host.chatMetadata.amami_ledger_v2;
    assert.ok(Object.keys(store.checkpoints).length >= 2, 'Expected periodic checkpoint after 20+ diffs');
    const finalState = ledgerStore.resolveLedgerStateAt('latest');
    assert.equal(finalState.experience.settledExperience, 100 + 250);
  } finally {
    host.cleanup();
  }
});

test('legacy save migration converts old floor _amamiState + deltas to V2, migrates identity, and handles shittim compat shim', () => {
  const f0Data = { stat_data: makeBaseStatData() };
  experience.initializeExperience(f0Data, 3);
  moneyLedger.ensureMoney(f0Data);
  f0Data._amamiState.identity = { id: 'f_magic_girl' };

  const f2Data = structuredClone(f0Data);
  experience.grantExperience(f2Data, 200);
  f2Data._amamiState.什亭之匣 = true;
  const f2ExpBeforeMigration = f2Data._amamiState.experience.settledExperience;

  // Floor 3 uses legacy compressed delta (simulating MVU cleaned stat_data)
  const f3LegacyDelta = {
    _amamiState: {
      version: 1,
      delta: {
        messageId: 3,
        changes: [{ path: ['experience', 'settledExperience'], value: f2ExpBeforeMigration + 60 }],
      },
    },
  };

  const f4Data = structuredClone(f2Data);
  experience.grantExperience(f4Data, 60);
  const f5Data = structuredClone(f4Data);

  const host = createMockHost([
    { is_user: false, mes: '开局', swipe_id: 0, swipes: ['开局'], extra: {}, variables: [f0Data] },
    { is_user: true, mes: '玩家1', swipe_id: 0, swipes: ['玩家1'], extra: {}, variables: [structuredClone(f0Data)] },
    { is_user: false, mes: '第2楼助手回复', swipe_id: 0, swipes: ['第2楼助手回复'], extra: {}, variables: [f2Data] },
    { is_user: false, mes: '第3楼旧差量', swipe_id: 0, swipes: ['第3楼旧差量'], extra: {}, variables: [f3LegacyDelta] },
    { is_user: false, mes: '第4楼', swipe_id: 0, swipes: ['第4楼'], extra: {}, variables: [f4Data] },
    { is_user: true, mes: '玩家5', swipe_id: 0, swipes: ['玩家5'], extra: {}, variables: [f5Data] },
  ]);

  try {
    // Case A: legacy worldbook still reads _amamiState.什亭之匣
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(true);
    const migrated = ledgerStore.migrateLegacyFloorStateToV2();
    assert.ok(migrated, 'Expected legacy save to migrate into V2 store');
    assert.equal(migrated.shittim, true);
    assert.equal(host.chatMetadata.variables['什亭之匣'], true);
    assert.equal(host.chatMetadata.variables['性斗学园当前聊天身份'], 'f_magic_girl');

    // Verify resolved values at floor 3 (was delta) and floor 5
    const resolved3 = ledgerStore.resolveLedgerStateAt(3);
    assert.equal(resolved3.experience.settledExperience, f2ExpBeforeMigration + 60);
    const resolved5 = ledgerStore.resolveLedgerStateAt(5);
    assert.equal(resolved5.experience.settledExperience, f2ExpBeforeMigration + 60);

    // Heavy branches stripped from ALL floors; only floor 2 and latest 2 floors (4, 5) keep 17-byte compat shittim
    assert.equal(host.chat[0].variables[0]._amamiState, undefined);
    assert.equal(host.chat[1].variables[0]._amamiState, undefined);
    assert.deepEqual(host.chat[2].variables[0]._amamiState, { 什亭之匣: true });
    assert.equal(host.chat[3].variables[0]._amamiState, undefined);
    assert.deepEqual(host.chat[4].variables[0]._amamiState, { 什亭之匣: true });
    assert.deepEqual(host.chat[5].variables[0]._amamiState, { 什亭之匣: true });

    // Case B: worldbook updated -> syncShittimChestState removes even the 17-byte compat shim
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(false);
    ledgerStore.syncShittimChestState();
    for (let i = 0; i < host.chat.length; i += 1) {
      assert.equal(host.chat[i].variables[0]._amamiState, undefined, `Floor ${i} should have zero _amamiState`);
    }

    // Deleting floor 2 clears shittim flag in chat variable and store
    host.chat.splice(2);
    ledgerStore.syncShittimChestState();
    assert.equal(host.chatMetadata.variables['什亭之匣'], false);
    assert.equal(host.chatMetadata.amami_ledger_v2.shittim, undefined);
  } finally {
    host.cleanup();
  }
});

test('legacy migration shares only unchanged histories across empty floors, branch deltas and array edits', () => {
  const data = { stat_data: makeBaseStatData() };
  moneyLedger.ensureMoney(data);
  bankLoan.borrowFromBank(data, 1000, 2, 0, 'L1');
  const state = data._amamiState;
  state.money.tasks['id:1'] = { name: '巡查', amount: 20, paid: false, kind: 'fixedTasks' };
  state.money.tasks['id:2'] = { name: '值班', amount: 30, paid: false, kind: 'freeTasks' };
  const original = structuredClone(state);
  const delta = (messageId, changes) => ({ _amamiState: { version: 1, delta: { messageId, changes } } });
  const rows = Array.from({ length: 101 }, (_, i) => ({
    mes: '第' + i + '楼', is_user: Boolean(i % 2), variables: [{}],
  }));
  rows[0].variables = [data];
  rows[22].swipes = ['A', 'B'];
  rows[22].swipe_id = 1;
  rows[22].variables = [
    delta(22, [
      { path: ['money', 'tasks', 'id:1', 'paid'], value: true },
      { path: ['money', 'tasks', 'id:2'], remove: true },
      { path: ['money', 'income', 'fixedTasks'], value: 20 },
      { path: ['bank', 'loans', '0', 'balance'], value: 500 },
      { path: ['bank', 'loans', '0', 'settledFloor'], value: 30 },
      { path: ['money', 'expense', 'bankPrincipal'], value: 500 },
    ]),
    delta(22, [
      { path: ['money', 'tasks', 'id:2', 'paid'], value: true },
      { path: ['money', 'income', 'freeTasks'], value: 30 },
    ]),
  ];
  for (let i = 24; i <= 100; i += 2) rows[i].variables[0] = delta(i, [
    { path: ['money', 'income', 'allowance'], value: (i - 22) * 150 },
    { path: ['money', 'allowanceFloor'], value: i / 2 },
  ]);
  const host = createMockHost(rows);
  try {
    const store = ledgerStore.migrateLegacyFloorStateToV2();
    assert.deepEqual(state, original);
    assert.equal(rows[20].extra, undefined);
    assert.equal(host.chatSaves, 1);
    assert.equal(Object.keys(store.checkpoints).length, 3);
    const first = ledgerStore.resolveLedgerStateAt(22, 0);
    assert.equal(moneyLedger.moneyBalance(first.money), 5520);
    assert.equal(first.bank.loans[0].balance, 500);
    assert.equal(first.money.tasks['id:2'], undefined);
    const second = ledgerStore.resolveLedgerStateAt(22, 1);
    assert.equal(moneyLedger.moneyBalance(second.money), 6030);
    assert.equal(second.bank.loans[0].balance, 1000);
    assert.equal(second.money.tasks['id:1'].paid, false);
    assert.equal(second.money.tasks['id:2'].paid, true);
    const reloaded = JSON.parse(JSON.stringify(store));
    assert.deepEqual(reloaded, store);
    host.chatMetadata.amami_ledger_v2 = reloaded;
    const last = ledgerStore.resolveLedgerStateAt(100);
    assert.equal(last.money.allowanceFloor, 50);
    assert.equal(last.bank.loans[0].balance, 1000);
    assert.equal(moneyLedger.moneyBalance(last.money), 17730);
    assert.equal(ledgerStore.resolveLedgerStateAt(21).money.tasks['id:2'].paid, false);
    const packed = compact.packAmamiState(last);
    const ops = compact.diffCompact(undefined, packed);
    packed.m.p.pop();
    packed.b[0].balance = 77;
    assert.equal(ops[0][1].m.p.length, 1);
    assert.equal(ops[0][1].b[0].balance, 1000);
  } finally {
    host.cleanup();
  }
});

test('identity initializes cleanly in chat variables and stat_data without writing _amamiState.identity', () => {
  const host = createMockHost([]);
  try {
    const data = { stat_data: makeBaseStatData() };
    identityMech.initializeIdentityState(data, 'f_magic_girl');
    assert.equal(data._amamiState, undefined);
    assert.equal(host.chatMetadata.variables['性斗学园当前聊天身份'], 'f_magic_girl');
    assert.equal(identitySel.resolvePlayerIdentityId(data, host.chatMetadata.variables), 'f_magic_girl');
  } finally {
    host.cleanup();
  }
});

test('one display revision shares the floor snapshot and preserves present order, aliases and missing contacts', async () => {
  const prior = globalThis.getVariables;
  const priorWindow = globalThis.window;
  globalThis.window = new EventTarget();
  let relationships;
  try {
    relationships = load('mobile/relationship-runtime.ts');
  } finally {
    if (priorWindow === undefined) delete globalThis.window;
    else globalThis.window = priorWindow;
  }
  const { partitionRelationshipContacts } = load('desktop/panel-runtime.ts');
  const { readDisplayVariables } = load('engine/tavern-variable-runtime.ts');
  const system = {
    在场人物: ['天音', '上杉 亚衣', '新同学', '天音', '响木天音'],
    上杉亚衣: [{ 好感度: [22, '数值'], 阵营: '一年级' }],
    响木天音: { 好感度: 80, 关系类型: '同学', 阵营: '学生会' },
    '响木 天音': { 好感度: 10, 阵营: '学生会' },
    中岛诗织: { 好感度: 50, 阵营: '研究会' },
  };
  const data = { stat_data: makeBaseStatData({ 关系系统: system }) };
  data.stat_data.角色基础.身份 = '魔法少女';
  const reads = [];
  globalThis.getVariables = option => {
    reads.push(option.type === 'chat' ? 'chat' : option.message_id);
    return option.type === 'chat' ? { 性斗学园当前聊天身份: 'f_magic_girl' } : structuredClone(data);
  };
  try {
    assert.equal(identitySel.readPlayerIdentityId(5, 1), 'f_magic_girl');
    const view = relationships.readRelationshipSystemView(5, 1);
    const { present } = partitionRelationshipContacts(view, relationships.createRelationshipContact);
    assert.deepEqual(relationships.readPresentRelationshipNames(5, 1), view.presentNames);
    assert.deepEqual(relationships.readPresentRelationshipContacts(5, 1), present);
    assert.equal(present[1].affection, 22);
    assert.equal(present[2].relationType, '陌生人');
    assert.equal(present[3].affection, 80);
    assert.deepEqual(reads, [5]);
    system.响木天音.好感度 = 99;
    assert.equal(relationships.readPresentRelationshipContacts(5, 2)[3].affection, 99);
    assert.notEqual(readDisplayVariables(6, 2), readDisplayVariables(5, 2));
    await Promise.resolve();
    assert.equal(relationships.readPresentRelationshipContacts(5, 2)[3].affection, 99);
    data.stat_data.角色基础.身份 = '';
    assert.equal(identitySel.readPlayerIdentityId(5), 'f_magic_girl');
    assert.deepEqual(reads, [5, 5, 6, 5, 5, 'chat']);
  } finally {
    if (prior === undefined) delete globalThis.getVariables;
    else globalThis.getVariables = prior;
  }
});

test('display dialogue shares immutable results by floor, text, cast and speaker inference mode', () => {
  const { readDisplayDialogue } = load('engine/display-dialogue.ts');
  const raw = '<content><RGB>响木天音</RGB>：“一起去找<RgB>中岛诗织</RGB>吧。”<台词1 speaker="响木天音" focus="响木天音"/></content>';
  const { entries, cleanedMessage } = dialogueMap.extractDialogueMapFromMessage(raw);
  const context = { message_id: 8, dialogue_map: entries, during_streaming: false };
  const input = { content: cleanedMessage.slice(9, -10), fallbackNpc: '响木天音', role: '天海', alias: '你', systemName: '天海' };
  const result = readDisplayDialogue(context, input);
  assert.equal(result.segments[0].speaker, '响木天音');
  assert.ok(result.segments.some(segment => segment.rgbSpans?.some(span => span.name === '中岛诗织')));
  assert.equal(readDisplayDialogue({ ...context }, { ...input }), result);
  const edited = readDisplayDialogue(context, { ...input, content: '放学铃响了。' });
  assert.notEqual(edited, result);
  assert.equal(edited.segments[0].text, '放学铃响了。');
  for (const field of ['role', 'alias', 'systemName', 'fallbackNpc']) {
    const previous = readDisplayDialogue(context, input);
    assert.notEqual(readDisplayDialogue(context, { ...input, [field]: '新名字' }), previous);
  }
  const fresh = readDisplayDialogue(context, input);
  assert.notEqual(readDisplayDialogue({ ...context, dialogue_map: entries.slice() }, input), fresh);
  assert.notEqual(readDisplayDialogue({ ...context, message_id: 10 }, input), fresh);
  const normal = { ...context, dialogue_map: entries.map(entry => ({ ...entry, kind: 'narration' })) };
  assert.notEqual(readDisplayDialogue(normal, input), readDisplayDialogue({ ...normal, during_streaming: true }, input));
});

function cameraTestScene() {
  const { directDialogue } = load('engine/gal-camera.ts');
  const { readDisplayDialogue } = load('engine/display-dialogue.ts');
  const { content, map } = cameraFloor();
  const player = { label: '小夜月静夜', src: 'player.png' };
  const context = { message_id: 10, dialogue_map: map, during_streaming: false };
  const input = { content, role: player.label, alias: player.label, systemName: player.label, fallbackNpc: '响木天音' };
  const { segments } = readDisplayDialogue(context, input);
  const resolve = name => {
    if (name.replace('·', '') === player.label) return player;
    return { label: name, src: name === '未登记' ? null : name + '.png' };
  };
  const { stageStory } = load('engine/story-director.ts');
  return { segments, direct: rows => directDialogue(rows, player, resolve), stage: rows => stageStory(rows, player, resolve) };
}

test('GAL director: holds dialogue, cuts to reactions, keeps both guests, and distinguishes questions from danger', () => {
  const { segments, stage } = cameraTestScene();
  const plan = stage(segments);
  assert.deepEqual(plan.map(s => s.frame), [
    'establish', 'two', 'two', 'two', 'two', 'over', 'close', 'close', 'close', 'close', 'three', 'three',
  ]);
  assert.deepEqual(plan.slice(5, 10).map(s => s.target), ['user', 'user', 'user', 'user', 'npc']);
  assert.equal(plan[5].tide, 'flood');
  assert.equal(plan[1].tide, 'ebb');
  assert.equal(plan[10].tide, 'ebb');
  for (const beat of plan.slice(10)) {
    assert.equal(beat.npc.label, '响木天音');
    assert.equal(beat.guest.label, '中岛诗织');
  }
  const question = text => stage([...segments.slice(0, 5), { ...segments[5], text }]).at(-1);
  assert.equal(question('你怎么会知道我喜欢草莓蛋糕？').tide, 'flood');
  assert.equal(question('你想喝点什么？').frame, 'two');
  assert.equal(question('快逃！').tide, 'dark');
  for (let i = 1; i < segments.length; i++) assert.deepEqual(stage(segments.slice(0, i)), plan.slice(0, i));
});

test('GAL camera: same script, different subject, explicit focus, continuity and crowd fallback', () => {
  const { segments, direct } = cameraTestScene();
  assert.equal(segments.length, 12);
  const plan = direct(segments);
  assert.equal(plan[0].shots.A.frame, 'wide');
  assert.equal(plan[0].shots.A.npc, null);
  assert.equal(plan[1].shots.A.frame, 'two');
  assert.equal(plan[5].speaker.label, '响木天音');
  assert.deepEqual(['A', 'B', 'C'].map(k => [plan[5].shots[k].frame, plan[5].shots[k].target]),
    [['medium', 'npc'], ['close', 'user'], ['over', 'user']]);
  assert.equal(plan[6].shots.C.subject, '小夜月静夜');
  assert.equal(plan[7].speaker.label, '响木天音');
  assert.equal(plan[7].shots.A.subject, '响木天音');
  assert.equal(plan[7].shots.B.subject, '小夜月静夜');
  assert.equal(plan[7].shots.C.subject, '小夜月静夜');
  assert.equal(plan[8].shots.C.frame, plan[7].shots.C.frame);
  assert.equal(plan[8].shots.C.subject, plan[7].shots.C.subject);
  assert.equal(plan[9].shots.A.frame, 'close');
  assert.equal(plan[11].shots.B.target, 'scene');
  assert.equal(plan[11].shots.C.target, 'scene');
});

test('GAL camera: no lookahead or mutations on replay, missing data does not borrow the wrong portrait', () => {
  const { segments, direct } = cameraTestScene();
  const rows = Object.freeze(segments.map(s => Object.freeze({ ...s })));
  const plan = direct(rows);
  for (let i = 1; i <= rows.length; i++) assert.deepEqual(direct(rows.slice(0, i)), plan.slice(0, i));
  const focus = { ...rows[5], focusSpeaker: '中岛诗织' };
  const split = direct([focus])[0];
  assert.equal(split.speaker.label, '响木天音');
  assert.equal(split.shots.A.npc.label, '响木天音');
  assert.equal(split.shots.B.npc.label, '中岛诗织');
  assert.equal(split.shots.C.npc.label, '中岛诗织');
  for (const patch of [{ focusSpeaker: '未登记' }, { presentation: 'cameo' },
    { speaker: null, focusSpeaker: null }, { kind: 'narration', mapKind: 'sfx', speaker: null }]) {
    const fallback = direct([{ ...rows[5], ...patch }])[0];
    assert.ok(Object.values(fallback.shots).every(s => s.target === 'scene'));
  }
  assert.deepEqual(direct([]), []);
});

test('GAL tide: entrance, stable reading, confrontation, one reaction beat and return to reading', () => {
  const { segments, direct } = cameraTestScene();
  const plan = direct(segments);
  assert.deepEqual(plan.map(p => p.tide),
    ['ebb','ebb','flood','flood','flood','dark','dark','flood','flood','flood','ebb','flood']);
  assert.ok(plan.every(p => p.shots.D.target === 'scene'));
  const repeat = direct([segments[1], segments[5], segments[6], segments[6]]);
  assert.deepEqual(repeat.map(p => p.tide), ['ebb', 'dark', 'dark', 'flood']);
});

test('paragraph calibration moves a unique boundary, leaves repeated boundaries alone and keeps a short anchor', () => {
  const lines = Array.from({ length: 80 }, (_, i) => String(i).padStart(10, '0') + '第一份资料' + String(i).padStart(10, '0'));
  lines[11] = lines[7].replace('第一份', '第二份');
  lines[13] = '短句';
  const items = [7, 17, 13].map((index, i) => ({
    kind: 'speech', i: i + 1, p: i + 1, speaker: '响木天音', focus: '响木天音',
    line_start: lines[index].slice(0, 10), line_end: lines[index].slice(-10), anchor: lines[index],
  }));
  const result = dialogueMap.calibrateDialogueMapEntriesForSource(items, lines.join('\n\n'));
  assert.deepEqual(result.map(entry => entry.p), [1, 18, 14]);
  assert.deepEqual(items.map(entry => entry.p), [1, 2, 3]);
  assert.deepEqual(dialogueMap.calibrateDialogueMapEntriesForSource(items, '  “ ”\n\n「 」'), []);
});

test('dialogue moods survive inline parsing, swipe storage and a mood-only stream revision', () => {
  const { splitDialogueSource, createIncrementalDialogueSplitter } = load('engine/dialogue-splitter.ts');
  const { areDialogueMapsEqual } = load('engine/content-equality.ts');
  const moods = ['neutral', 'happy', 'angry', 'surprised', 'sad', 'shy', 'smug'];
  const raw = moods.map((m, i) =>
    `“太好了！”<台词${i + 1} speaker="布伦希尔德" focus="星野光" mood="${m}"/>`).join('\n\n');
  const extracted = dialogueMap.extractDialogueMapFromMessage('<content>' + raw + '</content>');
  assert.doesNotMatch(extracted.cleanedMessage, /台词|mood/);
  assert.deepEqual(extracted.entries.map(e => e.mood), moods);
  const content = extracted.cleanedMessage.replace(/<\/?content>/g, '');
  const stored = dialogueMap.createStoredDialogueMap(extracted.entries, content);
  const packed = dialogueMapStore.packDialogueMap(stored);
  const map = dialogueMapStore.unpackDialogueMap(JSON.parse(JSON.stringify(packed))).entries;
  const source = { id: 'mood', messageId: '1', knownCharacters: ['布伦希尔德', '星野光'],
    userAliases: ['玩家'], dialogueMap: map, content };
  const split = splitDialogueSource(source).segments;
  assert.deepEqual(split.map(s => s.mood), moods);
  assert.ok(split.every(s => s.speaker === '布伦希尔德' && s.focusSpeaker === '星野光' && s.moodConfidence === 1));
  const stream = createIncrementalDialogueSplitter(source);
  const next = map.map((e, i) => i === 0 ? { ...e, mood: 'sad' } : e);
  assert.equal(areDialogueMapsEqual(map, next), false);
  assert.equal(stream.append('', { dialogueMap: next }).segments[0].mood, 'sad');
});

test('all dialogue outfits resolve from speech tags and select their own expression frame', () => {
  const { readDisplayDialogue } = load('engine/display-dialogue.ts');
  const { resolveFullbodyPortraitProfile } = load('portrait-registry.ts');
  const { renderHead, renderPortrait, portraitUrl } = load('stage/mood/cast.ts');
  assert.equal(resolveFullbodyPortraitProfile('白川千春').displayName, '白川千春');
  assert.equal(resolveFullbodyPortraitProfile('千夏').displayName, '白川千夏');
  const { dialogueMoods } = load('types/narrative.ts');
  const atlas = load('../../llm1/对话立绘/表情/atlas.json');
  assert.deepEqual(atlas.moods, dialogueMoods.slice(1));
  const aliases = { 2: '伊甸阿斯莫德原版', 26: '维多利亚原版', 29: '美玲4K', 50: '天王寺悠旧版', 70: '蕾米莉亚后景' };
  const examples = atlas.portraits.map(r => [r.id, aliases[r.id] ?? r.master.replace(/(?:[24]k)?\.png$/i, '')]);
  examples.push([23, '千夏'], [31, '艾琳·海德'], [30, '艾丽卡·施耐德'], [47, '伊甸恋（学生时代）'],
    [7, '响木天音校服'], [34, '响木天音_苍蓝星形态'], [51, '天王寺悠（新版）']);
  for (const [id, name] of examples) {
    const content = dialogueMoods.map((m, i) =>
      `“这是第${i + 1}句。”<台词${i + 1} speaker="${name}" focus="${name}" mood="${m}"/>`).join('\n\n');
    const raw = dialogueMap.extractDialogueMapFromMessage('<content>' + content + '</content>');
    const { segments } = readDisplayDialogue({ message_id: 1, dialogue_map: raw.entries, during_streaming: false },
      { content: raw.cleanedMessage.replace(/<\/?content>/g, ''), fallbackNpc: '响木天音', role: '天海', alias: '天海' });
    assert.deepEqual(segments.map(s => s.mood), [...dialogueMoods], name);
    const data = atlas.portraits.find(r => r.id === id);
    const speaker = segments[0].speaker;
    const src = portraitUrl(speaker, resolveFullbodyPortraitProfile(speaker));
    for (const [i, line] of segments.entries()) {
      const body = renderPortrait(src, line, {});
      const head = renderHead(line);
      const sheet = data.body ? body?.children[1] : head;
      assert.equal((body ?? head)?.props['data-mood'], dialogueMoods[i], name);
      assert.equal(body?.props['data-outfit'] ?? head?.props['data-mood-sheet'], id, name);
      if (data.body && !i) { assert.equal(sheet, null); continue; }
      const frame = i - Number(Boolean(data.body));
      const columns = data.body ? 3 : 4;
      const image = sheet.children[0].props;
      assert.ok(image.src.endsWith('/' + data.sheet), name);
      assert.equal(image.style.left, -(frame % columns) * 100 + '%');
      assert.equal(image.style.top, -Math.floor(frame / columns) * 100 + '%');
    }
  }
});

test('dialogue overlays respect speech, neutral fallback and CDN retry', () => {
  const { renderHead, renderPortrait, portraitUrl } = load('stage/mood/cast.ts');
  const line = { kind: 'npc', speaker: '白川千夏', mapKind: 'speech', mood: 'angry', moodConfidence: 1 };
  const src = portraitUrl(line.speaker, null);
  for (const changes of [{ kind: 'user' }, { mapKind: 'sfx' }, { presentation: 'cameo' }, { moodConfidence: .54 }, { mood: 'unknown' }]) {
    assert.equal(renderPortrait(src, { ...line, ...changes }, {}).children[1], null);
  }
  assert.equal(renderHead({ ...line, speaker: '艾丽卡', kind: 'narration' }), null);
  assert.equal(renderPortrait('custom.webp', line, {}), null);
  let errors = 0;
  const body = renderPortrait(src, line, { onError: () => errors++ }).children[0].props;
  const image = { dataset: {}, parentElement: { dataset: {} } };
  body.onError({ currentTarget: image });
  assert.equal(new URL(image.src).hostname, 'raw.githubusercontent.com');
  assert.equal(errors, 0);
  body.onError({ currentTarget: image });
  assert.equal(errors, 1);
  assert.equal(image.parentElement.dataset.fallback, 'true');
});

test('missing or invalid mood stays neutral even when the line suggests an emotion', () => {
  const { splitDialogueSource } = load('engine/dialogue-splitter.ts');
  const input = '“太好了！”<台词1 speaker="布伦希尔德" focus="布伦希尔德"/>“知道了。”<台词2 mood="unknown" speaker="星野光" focus="星野光"/>';
  const { entries } = dialogueMap.extractDialogueMapFromMessage('<content>' + input + '</content>');
  assert.ok(entries.every(e => !('mood' in e)));
  const split = splitDialogueSource({ id: 'mood', messageId: '1', knownCharacters: ['布伦希尔德','星野光'],
    userAliases: ['玩家'], dialogueMap: entries, content: '“太好了！”“知道了。”' });
  assert.deepEqual(split.segments.map(s => s.mood), ['neutral','neutral']);
  assert.ok(split.segments.every(s => s.moodConfidence === 0));
});

test('dialogue_map V2 packs compactly into message.extra, strips user duplicates, never touches variables, and archives cold AI floors', async () => {
  const archiveMem = new Map();
  dialogueMapStore.setDialogueMapArchiveBackendForTests({
    kind: 'memory',
    async read(key) {
      return archiveMem.get(key) ?? null;
    },
    async write(key, value) {
      archiveMem.set(key, structuredClone(value));
      return true;
    },
  });

  const sampleEntries = [
    { i: 1, p: 1, line_start: '“大家早上好！”', line_end: '她挥了挥手。', anchor: '大家早上好', speaker: '星野光', focus: '星野光', kind: 'speech' },
    { i: 2, p: 2, line_start: '“准备好了吗？”', line_end: '“准备好了吗？”', anchor: '准备好了吗', speaker: '白川千夏', focus: '星野光', kind: 'speech' },
  ];
  const sampleStored = dialogueMap.createStoredDialogueMap(sampleEntries, '“大家早上好！”她挥了挥手。\n\n“准备好了吗？”');
  const packed = dialogueMapStore.packDialogueMap(sampleStored);
  assert.ok(JSON.stringify(packed).length < JSON.stringify(sampleStored).length * 0.65);
  const unpacked = dialogueMapStore.unpackDialogueMap(packed);
  assert.equal(unpacked.entries.length, 2);
  assert.equal(unpacked.entries[0].speaker, '星野光');
  assert.equal(unpacked.entries[0].focus, '星野光');
  assert.equal(unpacked.entries[1].focus, '星野光');

  // Build 12 AI messages + interleaved user messages containing legacy duplicated baipo_dialogue_map_v1
  const chat = [];
  for (let turn = 0; turn < 12; turn += 1) {
    const sourceText = `“第${turn}轮台词！”`;
    const stored = dialogueMap.createStoredDialogueMap(
      [{ i: 1, p: 1, line_start: sourceText, line_end: sourceText, anchor: `第${turn}轮台词`, speaker: '星野光', focus: '星野光', kind: 'speech' }],
      sourceText,
    );
    chat.push({
      is_user: false,
      mes: sourceText,
      swipe_id: 0,
      swipes: [sourceText],
      swipe_info: [{ extra: {} }],
      extra: {},
      variables: [{ stat_data: { keep: turn }, baipo_dialogue_map_v1: stored }],
    });
    // User message has legacy garbage copy cloned from previous AI floor
    chat.push({
      is_user: true,
      mes: `玩家回复${turn}`,
      swipe_id: 0,
      swipes: [`玩家回复${turn}`],
      extra: {},
      variables: [{ stat_data: { keep: turn }, baipo_dialogue_map_v1: structuredClone(stored) }],
    });
  }

  const host = createMockHost(chat);
  try {
    const summary = await dialogueMapStore.migrateAndArchiveChatDialogueMaps(10);
    assert.equal(summary.removedUserCopies, 12, 'All 12 user-message duplicate maps must be deleted');
    assert.equal(summary.migrated, 10, 'Latest 10 AI messages stay hot in message.extra');
    assert.equal(summary.archived, 2, 'Oldest 2 AI messages archived to cold store');

    // Verify message.variables has ZERO baipo_dialogue_map_v1 and stat_data is completely untouched
    for (let i = 0; i < host.chat.length; i += 1) {
      assert.equal(host.chat[i].variables[0].baipo_dialogue_map_v1, undefined);
      assert.ok(host.chat[i].variables[0].stat_data, 'stat_data must remain intact');
    }

    // Oldest 2 AI floors (indices 0, 2) have no extra.bp_dmap_v2, but ARE recoverable from cold archive
    assert.equal(host.chat[0].extra.bp_dmap_v2, undefined);
    const archived0 = await dialogueMapStore.readArchivedDialogueMap(dialogueMap.hashDialogueMapSource('“第0轮台词！”'));
    assert.ok(archived0);
    assert.equal(archived0.entries[0].speaker, '星野光');

    // Latest AI floor (index 22) has compact bp_dmap_v2 in BOTH extra and swipe_info[0].extra
    assert.equal(host.chat[22].extra.bp_dmap_v2.v, 2);
    assert.equal(host.chat[22].swipe_info[0].extra.bp_dmap_v2.v, 2);

    // Direct persistDialogueMapToMessageExtra updates text + extra without touching stat_data
    const freshText = '“新台词！”';
    const freshStored = dialogueMap.createStoredDialogueMap(
      [{ i: 1, p: 1, line_start: freshText, line_end: freshText, anchor: '新台词', speaker: '白川千夏', focus: '白川千夏', kind: 'speech' }],
      freshText,
    );
    dialogueMapStore.persistDialogueMapToMessageExtra(22, freshStored, freshText, 0);
    assert.equal(host.chat[22].mes, freshText);
    assert.equal(host.chat[22].variables[0].stat_data.keep, 11);
    assert.equal(dialogueMapStore.unpackDialogueMap(host.chat[22].extra.bp_dmap_v2).entries[0].speaker, '白川千夏');
  } finally {
    host.cleanup();
  }
});

test('an inline migration batch saves once, skips replaced rows and preserves inactive swipe maps', () => {
  const raw = '<content>“早安！”<台词1 speaker="星野光" focus="星野光"/></content>';
  const rows = Array.from({ length: 105 }, () => ({
    mes: raw, swipe_id: 0, swipes: [raw, '备用回复'], swipe_info: [{}, {}],
    variables: [{ stat_data: { 原值: 3 } }, { baipo_dialogue_map_v1: { other: 1 } }],
  }));
  const host = createMockHost(rows);
  try {
    const batch = dialogueMapStore.createDialogueMigrationBatch();
    rows.forEach((_, id) => batch.prepare(id));
    assert.equal(host.chatSaves, 0);
    assert.equal(rows[0].mes, raw);
    rows[100].swipe_id = 1;
    rows[101].mes = '刚刚编辑过的内容';
    rows[102] = structuredClone(rows[102]);
    rows[103].is_user = true;
    rows[104].is_system = true;
    assert.ok(batch.commit());
    assert.equal(host.chatSaves, 1);
    for (const row of rows.slice(0, 100)) {
      assert.equal(row.mes, '<content>“早安！”</content>');
      assert.equal(row.swipes[0], row.mes);
      assert.equal(row.extra.bp_dmap_v2.e[0][2], '星野光');
      assert.equal(row.extra.bp_dmap_v2, row.swipe_info[0].extra.bp_dmap_v2);
      assert.equal(row.variables[0].stat_data.原值, 3);
      assert.equal(row.variables[1].baipo_dialogue_map_v1.other, 1);
    }
    for (const row of rows.slice(100)) assert.equal(row.extra, undefined);
    const stale = dialogueMapStore.createDialogueMigrationBatch();
    stale.prepare(102);
    hostCtx.getHostSillyTavernContext().getCurrentChatId = () => 'new-chat';
    assert.equal(stale.commit(), false);
    assert.equal(rows[102].mes, raw);
    assert.equal(host.chatSaves, 1);
  } finally {
    host.cleanup();
  }
});

test('cold maps use one write per source, retain failed branches and protect edits during asynchronous writes', async () => {
  const packed = id => ({ v: 2, h: 'hash' + id, e: [[1, '早安', '星野光']] });
  const rows = Array.from({ length: 270 }, (_, id) => ({
    extra: { bp_dmap_v2: packed(id) }, swipe_info: [{ extra: { bp_dmap_v2: packed(id) } }],
  }));
  const host = createMockHost(rows);
  try {
    const writes = [];
    const replacement = packed('replacement');
    dialogueMapStore.setDialogueMapArchiveBackendForTests({
      kind: 'indexeddb',
      async writeBatch(records) {
        writes.push(records.map(r => r.value.h));
        if (writes.length === 1) rows[259].extra.bp_dmap_v2 = replacement;
        return writes.length !== 2;
      },
    });
    const retry = new Set();
    const summary = await dialogueMapStore.migrateAndArchiveChatDialogueMaps(10, retry);
    assert.equal(summary.archived, 132);
    assert.deepEqual(writes.map(batch => batch.length), [128, 128, 4]);
    assert.equal(new Set(writes.flat()).size, 260);
    assert.equal(retry.size, 128);
    assert.equal(rows[259].extra.bp_dmap_v2, replacement);
    assert.equal(rows[259].swipe_info[0].extra.bp_dmap_v2, undefined);
    for (const row of retry) assert.deepEqual(row.extra.bp_dmap_v2, row.swipe_info[0].extra.bp_dmap_v2);
    assert.equal(host.chatSaves, 1);
    const ctx = hostCtx.getHostSillyTavernContext();
    dialogueMapStore.setDialogueMapArchiveBackendForTests({
      kind: 'memory',
      async write() { ctx.getCurrentChatId = () => 'another'; return true; },
    });
    await dialogueMapStore.migrateAndArchiveChatDialogueMaps();
    assert.equal(rows[259].extra.bp_dmap_v2, replacement);
    assert.equal(host.chatSaves, 1);
  } finally {
    host.cleanup();
  }
});

test('chat branch cloning isolates future ledger commits and legacy root keys migrate cleanly', () => {
  const legacyFloor0 = {
    stat_data: makeBaseStatData(),
    _amamiExperience: { version: 'staged-50-70-90-v1', settledExperience: 310, rewardedLevel: 5 },
    _amamiBank: {
      version: 1,
      loans: [
        {
          id: 'old-loan',
          principal: 1000,
          balance: 750,
          terms: 4,
          mode: 'instalments',
          annualRate: 0.028,
          periodFloors: 30,
          yearFloors: 360,
          startFloor: 0,
          settledFloor: 0,
          interestDue: 0,
          interestPaid: 0,
        },
      ],
    },
  };
  const hostA = createMockHost([
    { is_user: false, mes: '0', swipe_id: 0, swipes: ['0'], extra: {}, variables: [legacyFloor0] },
    { is_user: false, mes: '1', swipe_id: 0, swipes: ['1'], extra: {}, variables: [{}] },
    { is_user: false, mes: '2', swipe_id: 0, swipes: ['2'], extra: {}, variables: [{}] },
  ]);

  try {
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(false);
    ledgerStore.migrateLegacyFloorStateToV2();
    assert.equal(hostA.chat[0].variables[0]._amamiExperience, undefined);
    assert.equal(hostA.chat[0].variables[0]._amamiBank, undefined);

    // Main timeline floor 2 gains +90 exp
    const mainF2 = { stat_data: makeBaseStatData() };
    persistence.hydrateAmamiState(mainF2, 2);
    experience.grantExperience(mainF2, 90);
    persistence.commitAmamiStateForMessage(mainF2, 2, 0);
    assert.equal(ledgerStore.resolveLedgerStateAt(2).experience.settledExperience, 400);
    assert.equal(ledgerStore.resolveLedgerStateAt(2).bank.loans[0].id, 'old-loan');

    // Clone branch at floor 1 (SillyTavern Create Branch copies chat[0..1] and chatMetadata)
    const branchChat = structuredClone(hostA.chat.slice(0, 2));
    const branchMeta = structuredClone(hostA.chatMetadata);
    branchChat.push({ is_user: false, mes: 'branch-2', swipe_id: 0, swipes: ['branch-2'], extra: {}, variables: [{}] });

    hostCtx.setHostContextOverrideForTests({
      context: {
        chat: branchChat,
        chatMetadata: branchMeta,
        getCurrentChatId: () => 'branch-chat-v2',
        updateChatMetadata(values, reset) {
          if (reset) {
            for (const k of Object.keys(branchMeta)) delete branchMeta[k];
          }
          Object.assign(branchMeta, values);
        },
        saveMetadata() {},
        saveChat() {},
      },
      getVariables: () => branchMeta.variables,
      insertOrAssignVariables: vars => Object.assign(branchMeta.variables, vars),
    });

    // Branch prunes main timeline floor 2's entry, starts from floor 1 (310 exp), and adds +500 exp
    assert.ok(ledgerStore.pruneOrphanLedgerEntries() >= 1);
    const branchF2 = { stat_data: makeBaseStatData() };
    persistence.hydrateAmamiState(branchF2, 2);
    assert.equal(branchF2._amamiState.experience.settledExperience, 310);
    experience.grantExperience(branchF2, 500);
    persistence.commitAmamiStateForMessage(branchF2, 2, 0);
    assert.equal(ledgerStore.resolveLedgerStateAt(2).experience.settledExperience, 810);
    assert.equal(ledgerStore.resolveLedgerStateAt(2).bank.loans[0].balance, 750);
  } finally {
    hostA.cleanup();
  }
});

test('student allowance pays D~S per AI narrative floor, skips user/opening/empty floors, rolls back via V2 ledger, and grants permanent Amami All-Pass at SS+', () => {
  const chat = [
    { is_user: false, mes: '开局入学指引', swipe_id: 0, swipes: ['开局入学指引'], extra: {}, variables: [{}] },
    { is_user: true, mes: '玩家首次发言', swipe_id: 0, swipes: ['玩家首次发言'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第一段正文', swipe_id: 0, swipes: ['第一段正文', '第一段正文-重抽'], swipe_info: [{ extra: {} }, { extra: {} }], extra: {}, variables: [{}, {}] },
    { is_user: true, mes: '玩家第二次发言', swipe_id: 0, swipes: ['玩家第二次发言'], extra: {}, variables: [{}] },
    { is_user: false, is_system: true, mes: '系统提示', swipe_id: 0, swipes: ['系统提示'], extra: {}, variables: [{}] },
    { is_user: false, mes: '<thinking>纯思考无正文</thinking>', swipe_id: 0, swipes: ['<thinking>纯思考无正文</thinking>'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第二段正文', swipe_id: 0, swipes: ['第二段正文'], extra: {}, variables: [{}] },
  ];

  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 0), 0);
  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 1), 0);
  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 2), 1);
  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 3), 1);
  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 4), 1);
  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 5), 1);
  assert.equal(moneyAllowance.countNarrativeFloorsFromHostChat(chat, 6), 2);

  const host = createMockHost(chat);
  try {
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(false);

    // Floor 0 opening (D rank, starting 0 CP): baseline at narrative floor 0 -> 0 payout
    const f0 = { stat_data: makeBaseStatData({ 角色基础: { _等级: 1, _段位: 'D' }, 物品系统: { _天海信用点: 0, 背包: {} } }) };
    const r0 = moneyAllowance.settleStudentAllowance(f0, 0, { mode: 'baseline' });
    assert.equal(r0.credited, 0);
    assert.equal(f0._amamiState.money.allowanceFloor, 0);
    persistence.commitAmamiStateForMessage(f0, 0, 0);

    // Compact round-trip preserves allowanceFloor via m.af
    const packed0 = compact.packAmamiState(f0._amamiState);
    assert.equal(packed0.m.af, 0);
    assert.equal(compact.unpackAmamiState(packed0).money.allowanceFloor, 0);

    // Floor 2 swipe 0 (narrative floor 1, D rank): +300
    const f2s0 = { stat_data: structuredClone(f0.stat_data) };
    persistence.hydrateAmamiState(f2s0, 2, 0);
    const r2s0 = moneyAllowance.settleStudentAllowance(f2s0, moneyAllowance.countNarrativeFloorsFromHostChat(chat, 2));
    assert.equal(r2s0.credited, 300);
    assert.equal(f2s0.stat_data.物品系统._天海信用点, 300);
    assert.equal(f2s0._amamiState.money.allowanceFloor, 1);
    // Re-running on same floor is idempotent
    assert.equal(moneyAllowance.settleStudentAllowance(f2s0, 1).credited, 0);
    persistence.commitAmamiStateForMessage(f2s0, 2, 0);

    // Floor 2 swipe 1 (same floor re-roll): inherits floor 0 (balance 0), pays +300 once (never +600)
    host.chat[2].swipe_id = 1;
    const f2s1 = { stat_data: structuredClone(f0.stat_data) };
    persistence.hydrateAmamiState(f2s1, 2, 1);
    const r2s1 = moneyAllowance.settleStudentAllowance(f2s1, moneyAllowance.countNarrativeFloorsFromHostChat(chat, 2));
    assert.equal(r2s1.credited, 300);
    assert.equal(f2s1.stat_data.物品系统._天海信用点, 300);
    persistence.commitAmamiStateForMessage(f2s1, 2, 1);

    // User message / system message / empty thinking message do not advance narrative floor -> 0 payout
    const afterUser = { stat_data: structuredClone(f2s1.stat_data) };
    persistence.hydrateAmamiState(afterUser, 5);
    assert.equal(moneyAllowance.settleStudentAllowance(afterUser, moneyAllowance.countNarrativeFloorsFromHostChat(chat, 5)).credited, 0);
    assert.equal(afterUser.stat_data.物品系统._天海信用点, 300);

    // Verify all D~S tiers sequentially and SS All-Pass transition
    const tierChecks = [
      ['C', 800, 2],
      ['B', 2000, 3],
      ['A', 5000, 4],
      ['S', 12000, 5],
    ];
    let expectedBalance = 300;
    const progress = { stat_data: structuredClone(f2s1.stat_data) };
    persistence.hydrateAmamiState(progress, 6);
    for (const [rank, amount, floor] of tierChecks) {
      progress.stat_data.角色基础._段位 = rank;
      const res = moneyAllowance.settleStudentAllowance(progress, floor);
      expectedBalance += amount;
      assert.equal(res.credited, amount, `Rank ${rank} should pay ${amount}`);
      assert.equal(res.grantedAllPass, false);
      assert.equal(progress.stat_data.物品系统._天海信用点, expectedBalance);
    }

    // Upgrade to SS on floor 6: grants permanent 天海一卡通 and stops per-floor CP stipend
    progress.stat_data.角色基础._段位 = 'SS';
    const ssRes = moneyAllowance.settleStudentAllowance(progress, 6);
    assert.equal(ssRes.grantedAllPass, true);
    assert.equal(ssRes.credited, 0);
    assert.equal(progress.stat_data.物品系统._天海信用点, expectedBalance);
    assert.ok(progress.stat_data.物品系统.背包[moneyAllowance.AMAMI_ALL_PASS_ITEM_NAME]);
    assert.equal(moneyAllowance.hasAmamiAllPass(progress.stat_data), true);
    assert.equal(moneyAllowance.isProtectedInventoryItem(moneyAllowance.AMAMI_ALL_PASS_ITEM_NAME), true);
    // Next floor at SSS does not duplicate card or pay stipend
    progress.stat_data.角色基础._段位 = 'SSS';
    const sssRes = moneyAllowance.settleStudentAllowance(progress, 7);
    assert.equal(sssRes.grantedAllPass, false);
    assert.equal(sssRes.credited, 0);
    assert.equal(progress.stat_data.物品系统.背包[moneyAllowance.AMAMI_ALL_PASS_ITEM_NAME].数量, 1);

    // Deleting floor 2 rolls back allowance cursor and balance to floor 0
    host.chat.splice(2);
    ledgerStore.pruneOrphanLedgerEntries();
    const rolledBack = ledgerStore.resolveLedgerStateAt('latest');
    assert.equal(rolledBack.money.allowanceFloor, 0);
    assert.equal(moneyLedger.moneyBalance(rolledBack.money), 0);
  } finally {
    host.cleanup();
  }

  // Existing multi-floor legacy save (fresh host without prior allowanceFloor) never dumps 50 retroactive floors
  const legacyHost = createMockHost([]);
  try {
    const legacySave = {
      stat_data: makeBaseStatData({ 角色基础: { _等级: 20, _段位: 'B' }, 物品系统: { _天海信用点: 1000, 背包: {} } }),
    };
    const legacyBaseline = moneyAllowance.settleStudentAllowance(legacySave, 50, { mode: 'baseline' });
    assert.equal(legacyBaseline.credited, 0);
    assert.equal(legacySave._amamiState.money.allowanceFloor, 50);
    const legacyNext = moneyAllowance.settleStudentAllowance(legacySave, 51, { mode: 'advance' });
    assert.equal(legacyNext.credited, 2000);
    assert.equal(legacySave.stat_data.物品系统._天海信用点, 3000);

    // Existing legacy save encountering advance directly before startup baseline pays only 1 floor
    const legacyDirect = {
      stat_data: makeBaseStatData({ 角色基础: { _等级: 20, _段位: 'B' }, 物品系统: { _天海信用点: 1000, 背包: {} } }),
    };
    const directRes = moneyAllowance.settleStudentAllowance(legacyDirect, 51, { mode: 'advance' });
    assert.equal(directRes.credited, 2000);
    assert.equal(legacyDirect._amamiState.money.allowanceFloor, 51);
  } finally {
    legacyHost.cleanup();
  }
});

test('campus opponent experience table covers 77 opponents (35,170 XP / Lv 97), enforces exclusions, pays 100%/30%, and rolls back via V2 fw', () => {
  // 1. Table cardinality, uniqueness, repeat formula, tier subtotals, and balanced budget total
  assert.equal(opponentXp.OPPONENT_EXPERIENCE_LIST.length, 77);
  const uniqueNames = new Set(opponentXp.OPPONENT_EXPERIENCE_LIST.map(e => e.name));
  assert.equal(uniqueNames.size, 77);

  let totalFirstWinXp = 0;
  for (const entry of opponentXp.OPPONENT_EXPERIENCE_LIST) {
    assert.equal(entry.repeatXp, opponentXp.calculateRepeatVictoryExperience(entry.firstWinXp));
    totalFirstWinXp += entry.firstWinXp;
  }
  assert.equal(totalFirstWinXp, 35170);
  assert.equal(experience.getLevelFromExperience(totalFirstWinXp), 97);

  const expectedBands = [
    [10, 19, 3, 330],
    [20, 29, 7, 1010],
    [30, 39, 10, 1875],
    [40, 49, 10, 2370],
    [50, 59, 10, 3025],
    [60, 69, 12, 5260],
    [70, 79, 19, 12600],
    [80, 90, 6, 8700],
  ];
  for (const [minLv, maxLv, count, sum] of expectedBands) {
    const items = opponentXp.OPPONENT_EXPERIENCE_LIST.filter(e => e.level >= minLv && e.level <= maxLv);
    assert.equal(items.length, count, `Band ${minLv}-${maxLv} count mismatch`);
    assert.equal(
      items.reduce((acc, e) => acc + e.firstWinXp, 0),
      sum,
      `Band ${minLv}-${maxLv} sum mismatch`,
    );
  }

  // 2. Alias resolution & collision safety
  assert.equal(opponentXp.resolveOpponentExperienceEntry('墨染')?.name, '墨柒');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('赤城 朱音')?.name, '赤城朱音');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('雪莉·克里姆希尔德')?.name, '雪莉克里姆希尔德');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('雪莉')?.name, '雪莉克里姆希尔德');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('雪')?.name, '雪');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('西园寺辉夜')?.name, '山田花子');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('山田花子_解放')?.name, '山田花子');
  assert.equal(opponentXp.resolveOpponentExperienceEntry('山田花子_伪装'), null);
  assert.equal(opponentXp.resolveOpponentExperienceEntry('花子伪装'), null);

  // 3. Excluded apex, seven sins, and external school opponents return null
  for (const excluded of [
    '响木天音',
    '艾琳·海德',
    '爱丽丝温特',
    '伊甸阿斯莫德',
    '加藤鹰',
    '薇丝佩菈',
    '艾格妮丝',
    '沐芯兰',
    '沐芯兰_1',
    '克莉丝汀',
    '克莉丝汀_2',
    '黑崎晴雯',
    '伊丽莎白夜羽',
    '伊甸芙宁',
    '梅菲丝',
    '夏洛特',
    '莉莉丝',
    '柳烟霞',
  ]) {
    assert.equal(opponentXp.resolveOpponentExperienceEntry(excluded), null, `${excluded} must be excluded`);
  }

  // 4. First win 100%, repeat 30%, talent x1.25, and Lv 100 overflow CP conversion
  const uninitialized = { stat_data: makeBaseStatData() };
  const uninitRes = opponentXp.grantOpponentVictoryExperience(uninitialized, '星野光');
  assert.equal(uninitRes.granted, false);
  assert.equal(uninitRes.requiresInitialization, true);

  const player = { stat_data: makeBaseStatData() };
  experience.initializeExperience(player, 1);
  moneyLedger.ensureMoney(player);

  // No first wins yet -> compact omits fw
  assert.equal(compact.packAmamiState(player._amamiState).fw, undefined);

  const first = opponentXp.grantOpponentVictoryExperience(player, '星野光');
  assert.equal(first.granted, true);
  assert.equal(first.isFirstWin, true);
  assert.equal(first.baseExperience, 170);
  assert.equal(first.actualExperience, 170);
  assert.equal(player._amamiState.experience.settledExperience, 170);
  assert.deepEqual(player._amamiState.experience.firstWinOpponents, ['星野光']);

  // Second victory against same opponent pays 30% (50 XP)
  const repeat = opponentXp.grantOpponentVictoryExperience(player, '星野');
  assert.equal(repeat.granted, true);
  assert.equal(repeat.isFirstWin, false);
  assert.equal(repeat.baseExperience, 50);
  assert.equal(repeat.actualExperience, 50);
  assert.equal(player._amamiState.experience.settledExperience, 220);
  assert.deepEqual(player._amamiState.experience.firstWinOpponents, ['星野光']);

  // Compact round-trip preserves fw
  const packed = compact.packAmamiState(player._amamiState);
  assert.deepEqual(packed.fw, ['星野光']);
  assert.deepEqual(compact.unpackAmamiState(packed).experience.firstWinOpponents, ['星野光']);

  // Talent 经验丰富 applies x1.25
  const gifted = {
    stat_data: makeBaseStatData({ 技能系统: { 主动技能: {}, $天赋: { talent_daily_exp_reduce: true } } }),
  };
  experience.initializeExperience(gifted, 1);
  const giftedWin = opponentXp.grantOpponentVictoryExperience(gifted, '佐藤幸子');
  assert.equal(giftedWin.baseExperience, 100);
  assert.equal(giftedWin.actualExperience, 125);
  assert.equal(gifted._amamiState.experience.settledExperience, 125);

  // Lv 100 overflow converts to CP at 1 XP = 200 CP
  const capped = { stat_data: makeBaseStatData({ 物品系统: { _天海信用点: 0 } }) };
  experience.initializeExperience(capped, 100);
  moneyLedger.ensureMoney(capped);
  const capWin = opponentXp.grantOpponentVictoryExperience(capped, '绫濑川');
  assert.equal(capWin.baseExperience, 1900);
  assert.equal(capWin.goldEarned, 1900 * 200);
  assert.equal(capped.stat_data.物品系统._天海信用点, 380000);

  // 5. V2 ledger swipe switch & floor deletion roll back both XP and first-win record
  const host = createMockHost([
    { is_user: false, mes: '开局', swipe_id: 0, swipes: ['开局'], extra: {}, variables: [{}] },
    { is_user: false, mes: '战斗分支', swipe_id: 0, swipes: ['分支A', '分支B'], swipe_info: [{ extra: {} }, { extra: {} }], extra: {}, variables: [{}, {}] },
  ]);
  try {
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(false);
    const f0 = { stat_data: makeBaseStatData() };
    experience.initializeExperience(f0, 1);
    moneyLedger.ensureMoney(f0);
    persistence.commitAmamiStateForMessage(f0, 0, 0);

    // Swipe 0 beats 墨染 -> records 墨柒 (+420)
    const f1s0 = { stat_data: structuredClone(f0.stat_data) };
    persistence.hydrateAmamiState(f1s0, 1, 0);
    const s0Win = opponentXp.grantOpponentVictoryExperience(f1s0, '墨染');
    assert.equal(s0Win.isFirstWin, true);
    assert.equal(s0Win.actualExperience, 420);
    persistence.commitAmamiStateForMessage(f1s0, 1, 0);

    // Switch to Swipe 1 -> has NOT beaten 墨柒 yet, still eligible for first win
    host.chat[1].swipe_id = 1;
    const f1s1 = { stat_data: structuredClone(f0.stat_data) };
    persistence.hydrateAmamiState(f1s1, 1, 1);
    assert.equal(opponentXp.hasDefeatedOpponentFirstWin(f1s1, '墨柒'), false);
    const s1Win = opponentXp.grantOpponentVictoryExperience(f1s1, '星野光');
    assert.equal(s1Win.isFirstWin, true);
    assert.equal(s1Win.actualExperience, 170);
    persistence.commitAmamiStateForMessage(f1s1, 1, 1);

    // Switching back to Swipe 0 restores 墨柒 and does not contain 星野光
    host.chat[1].swipe_id = 0;
    const resolvedS0 = ledgerStore.resolveLedgerStateAt(1, 0);
    assert.deepEqual(resolvedS0.experience.firstWinOpponents, ['墨柒']);
    assert.equal(resolvedS0.experience.settledExperience, 420);

    // Deleting floor 1 rolls back both XP and first-win record completely
    host.chat.splice(1);
    ledgerStore.pruneOrphanLedgerEntries();
    const afterDelete = ledgerStore.resolveLedgerStateAt('latest');
    assert.equal(afterDelete.experience.settledExperience, 0);
    assert.equal(afterDelete.experience.firstWinOpponents, undefined);
  } finally {
    host.cleanup();
  }
});


test('persistent image cache partitions large and small idle LRU pools so small avatars do not evict large portraits', async () => {
  const imageCacheMod = load('assets/persistent-image-cache.ts');
  const stored = new Map();
  const revoked = new Set();
  let urlSeq = 0;
  const largeBlob = new Blob([new Uint8Array(300 * 1024)], { type: 'image/png' });
  const smallBlob = new Blob([new Uint8Array(4 * 1024)], { type: 'image/png' });
  const hugeBlob = new Blob([new Uint8Array(2 * 1024 * 1024)], { type: 'image/png' });
  const blobsByUrl = new Map();

  const largeUrl = 'https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/large-portrait-0.png';
  blobsByUrl.set(largeUrl, largeBlob);
  const smallUrls = Array.from({ length: 170 }, (_, i) => {
    const url = `https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/small-avatar-${i}.png`;
    blobsByUrl.set(url, smallBlob);
    return url;
  });
  const extraLargeUrls = Array.from({ length: 40 }, (_, i) => {
    const url = `https://raw.githubusercontent.com/enterprise20020924-web/-/main/llm1/huge-portrait-${i}.png`;
    blobsByUrl.set(url, hugeBlob);
    return url;
  });

  const cache = imageCacheMod.createPersistentImageCache([], {
    store: Promise.resolve({
      kind: 'memory',
      location: 'test',
      async keys() { return Array.from(stored.keys()); },
      async read(key) { return stored.get(key) ?? null; },
      async write(key, blob) { stored.set(key, blob); },
    }),
    async fetchImage(source) {
      const blob = blobsByUrl.get(source);
      if (!blob) throw new Error('missing mock blob: ' + source);
      return blob;
    },
    async validateImage() {},
    createObjectUrl: () => `blob:test-${++urlSeq}`,
    revokeObjectUrl: url => revoked.add(url),
  });

  try {
    const largeObjUrl = await cache.resolve(largeUrl);
    for (const url of smallUrls) {
      await cache.resolve(url);
    }
    // Wait a tick for idle persist slot completion and pool settling
    await new Promise(resolve => setTimeout(resolve, 20));
    assert.equal(cache.peek(largeUrl), largeObjUrl, '170 small avatars must not evict the cached large portrait');
    assert.equal(revoked.has(largeObjUrl), false);
    const liveSmallCount = smallUrls.filter(url => Boolean(cache.peek(url))).length;
    assert.ok(liveSmallCount <= 160, `small pool should stay capped at 160 (got ${liveSmallCount})`);
    assert.ok(liveSmallCount >= 150, `small pool should retain recent avatars (got ${liveSmallCount})`);

    const pinnedSmallUrl = smallUrls[smallUrls.length - 1];
    const pinnedSmallObjUrl = cache.peek(pinnedSmallUrl);
    assert.ok(pinnedSmallObjUrl);

    for (const url of extraLargeUrls) {
      await cache.resolve(url);
    }
    await new Promise(resolve => setTimeout(resolve, 20));
    // 40 * 2 MB = 80 MB exceeds the 72 MB large pool cap, so oldest large images evict while small pool stays intact
    const liveHugeCount = extraLargeUrls.filter(url => Boolean(cache.peek(url))).length;
    assert.ok(liveHugeCount <= 36, `large pool should enforce the 72 MB byte cap (got ${liveHugeCount} x 2 MB)`);
    assert.equal(cache.peek(pinnedSmallUrl), pinnedSmallObjUrl, 'large pool eviction must not touch the small pool');
  } finally {
    cache.dispose();
  }
});

test('bindForkImageCache reference-counts shared windows so unmounting one consumer preserves interception', () => {
  const previousHash = globalThis.__webpack_hash__;
  const previousWindow = globalThis.window;
  globalThis.__webpack_hash__ = 'test-refcount';
  class MockImage {
    constructor() {
      this._src = '';
    }
    get src() { return this._src; }
    set src(value) { this._src = value; }
    setAttribute(name, value) { if (name === 'src') this._src = value; }
    removeAttribute(name) { if (name === 'src') this._src = ''; }
    decode() { return Promise.resolve(); }
  }
  const originalSetAttribute = MockImage.prototype.setAttribute;
  const listeners = new Map();
  const mockWindow = {
    document: {},
    HTMLImageElement: MockImage,
    Image: MockImage,
    Event: class MockEvent { constructor(type) { this.type = type; } },
    URL: { createObjectURL: () => 'blob:ref', revokeObjectURL: () => {} },
    localStorage: { getItem: () => null, setItem: () => {} },
    setTimeout,
    clearTimeout,
    addEventListener(type, fn) { listeners.set(type, fn); },
    removeEventListener(type, fn) { if (listeners.get(type) === fn) listeners.delete(type); },
  };
  globalThis.window = mockWindow;
  try {
    const runtimeMod = load('assets/image-preload-runtime.ts');

    const stopFullscreen = runtimeMod.bindForkImageCache(mockWindow, mockWindow);
    const patchedSetAttribute = MockImage.prototype.setAttribute;
    assert.notEqual(patchedSetAttribute, originalSetAttribute, 'first bind should intercept HTMLImageElement');

    const stopDockedPhone = runtimeMod.bindForkImageCache(mockWindow, mockWindow);
    assert.equal(MockImage.prototype.setAttribute, patchedSetAttribute, 'second bind should share existing interceptor');

    stopDockedPhone();
    assert.equal(MockImage.prototype.setAttribute, patchedSetAttribute, 'releasing docked phone must keep fullscreen interception active');

    stopDockedPhone();
    assert.equal(MockImage.prototype.setAttribute, patchedSetAttribute, 'idempotent second release must not decrement refs twice');

    stopFullscreen();
    assert.equal(MockImage.prototype.setAttribute, originalSetAttribute, 'final release must restore original prototype methods');
  } finally {
    if (previousHash === undefined) delete globalThis.__webpack_hash__;
    else globalThis.__webpack_hash__ = previousHash;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('CG unlock store blocks legacy flat-key broadcast, isolates male/female slots, enforces exact names, and supports full reset', async () => {
  const previousWindow = globalThis.window;
  const storageMap = new Map();
  const characterVars = {};
  const dispatchedEvents = [];
  let currentChatId = 'chat-opening-1';

  const mockStorage = {
    get length() {
      return storageMap.size;
    },
    key(index) {
      return [...storageMap.keys()][index] ?? null;
    },
    getItem(key) {
      return storageMap.has(key) ? storageMap.get(key) : null;
    },
    setItem(key, value) {
      storageMap.set(key, String(value));
    },
    removeItem(key) {
      storageMap.delete(key);
    },
  };

  globalThis.window = {
    localStorage: mockStorage,
    SillyTavern: {
      getCurrentChatId: () => currentChatId,
    },
    getVariables(option) {
      return option?.type === 'character' ? characterVars : {};
    },
    insertOrAssignVariables(values, option) {
      if (option?.type === 'character') {
        Object.assign(characterVars, values);
      }
      return characterVars;
    },
    dispatchEvent(event) {
      dispatchedEvents.push(event);
      return true;
    },
  };

  try {
    const localPrefs = load('phone/terminal/shared/localPreferences.ts');
    const cgStore = load('phone/terminal/shared/cgUnlockStore.ts');

    // 1. Ambiguous legacy keys in localStorage must NOT fan out across characters; unambiguous key migrates once and cleans up
    mockStorage.setItem(
      'unlocked_cgs',
      JSON.stringify(['victory_reward-0', 'footjob_milking-0', 'shoe_foot_torture_male-0', 'leather_shoe_squeeze-0']),
    );
    mockStorage.setItem('xuedou_unlocked_cgs:global', JSON.stringify(['anal_development-0']));

    const migrated = await cgStore.migrateLegacyCGUnlocksToCharacterVariables();
    assert.equal(migrated.changed, true);
    assert.deepEqual(migrated.characters, ['星野光']);
    assert.equal(migrated.unlockedCount, 1);
    assert.deepEqual(characterVars[cgStore.CHARACTER_CG_UNLOCKS_VARIABLE_KEY], {
      星野光: ['male:defeat:leather_shoe_squeeze-0'],
    });
    assert.equal(mockStorage.getItem('unlocked_cgs'), null, 'legacy unlocked_cgs must be deleted after migration');
    assert.equal(mockStorage.getItem('xuedou_unlocked_cgs:global'), null, 'global CG bucket must be cleaned up');
    assert.equal(mockStorage.getItem(localPrefs.LEGACY_CG_MIGRATED_STORAGE_KEY), '1');

    // Switching to a new chat never recreates xuedou_unlocked_cgs:<chatId> or writes to :global when chatId is missing
    currentChatId = '';
    assert.equal(localPrefs.getResolvedChatScope(), null);
    localPrefs.saveUnlockedCGKeys(['victory_reward-0']);
    assert.equal(mockStorage.getItem('xuedou_unlocked_cgs:global'), null);

    currentChatId = 'chat-opening-2';
    const afterChatSwitch = await cgStore.getAllUnlockedCGKeysByCharacter();
    assert.deepEqual(afterChatSwitch, { 星野光: ['male:defeat:leather_shoe_squeeze-0'] });
    assert.equal(mockStorage.getItem('xuedou_unlocked_cgs:chat-opening-2'), null);

    // 2. Scoped slot keys isolate same-character male/female pools while remaining compatible with older flat keys
    const maleVictoryKey = cgStore.getCGSlotKey('male', 'victory', 'victory_reward', 0);
    assert.equal(await cgStore.unlockCharacterCGKey('星野光', maleVictoryKey), true);
    const hoshinoKeys = await cgStore.getCharacterUnlockedCGKeys('星野光');
    assert.equal(cgStore.isCGSlotUnlocked(hoshinoKeys, 'male', 'victory', 'victory_reward', 0), true);
    assert.equal(cgStore.isCGSlotUnlocked(hoshinoKeys, 'female', 'victory', 'victory_reward', 0), false);

    // Legacy flat key already in character variable remains readable
    characterVars[cgStore.CHARACTER_CG_UNLOCKS_VARIABLE_KEY]['沐芯兰'] = ['victory_reward-0'];
    const muxinlanKeys = await cgStore.getCharacterUnlockedCGKeys('沐芯兰');
    assert.equal(cgStore.isCGSlotUnlocked(muxinlanKeys, 'male', 'victory', 'victory_reward', 0), true);

    // 3. Exact name resolution blocks substring/generic collisions and keeps valid full names / aliases working
    for (const nonMatch of [
      '布伦希尔德',
      '格里芬斯通',
      '星野母亲',
      '高坂美咲',
      '鬼族少女',
      '鬼族',
      '色欲',
      '贪婪',
      '堕落风音',
      '堕落铃音',
      '光',
    ]) {
      assert.equal(cgStore.getCGConfigForCharacter(nonMatch), null, `${nonMatch} must not match any CG character`);
    }
    assert.equal(cgStore.getCGConfigForCharacter('雪莉·克里姆希尔德')?.characterName, '雪莉克里姆希尔德');
    assert.equal(cgStore.getCGConfigForCharacter('沐芯兰_2')?.characterName, '沐芯兰');
    assert.equal(cgStore.getCGConfigForCharacter('茉莉')?.characterName, '沐芯兰');
    assert.equal(cgStore.getCGConfigForCharacter('Vespera')?.characterName, '薇丝佩菈');

    // Max-favor auto-unlock ignores unrelated NPCs and <100 affection, and unlocks all 22 scoped slots for 艾琳海德 at 100
    const noUnlock = await cgStore.unlockMaxFavorCharacterCGsFromMvuData({
      stat_data: {
        关系系统: {
          星野母亲: { 好感度: 100 },
          高坂美咲: { 好感度: 100 },
          布伦希尔德: { 好感度: 100 },
          鬼族: { 好感度: 100 },
          白川千夏: { 好感度: 75 },
        },
      },
    });
    assert.equal(noUnlock.changed, false);
    assert.equal(noUnlock.unlockedCount, 0);

    const eileenUnlock = await cgStore.unlockMaxFavorCharacterCGsFromMvuData({
      stat_data: {
        关系系统: {
          '艾琳·海德': { 好感度: 100 },
        },
      },
    });
    assert.equal(eileenUnlock.changed, true);
    assert.deepEqual(eileenUnlock.characters, ['艾琳海德']);
    assert.equal(eileenUnlock.unlockedCount, 22);
    assert.equal(characterVars[cgStore.CHARACTER_CG_UNLOCKS_VARIABLE_KEY]['艾琳海德'].length, 22);

    // 4. Full reset clears character variable and local caches, and never resurrects on subsequent loads
    mockStorage.setItem('unlocked_cgs', JSON.stringify(['leather_shoe_squeeze-0']));
    const cleared = await cgStore.clearAllCGUnlockRecords();
    assert.equal(cleared, true);
    assert.deepEqual(characterVars[cgStore.CHARACTER_CG_UNLOCKS_VARIABLE_KEY], {});
    assert.equal(mockStorage.getItem('unlocked_cgs'), null);
    assert.equal(dispatchedEvents.some(e => e?.type === cgStore.CG_UNLOCK_RECORDS_UPDATED_EVENT), true);
    assert.deepEqual(await cgStore.getAllUnlockedCGKeysByCharacter(), {});
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('shared host MVU transaction lock serializes concurrent callers across windows and semver comparator works offline', async () => {
  const previousWindow = globalThis.window;
  const hostWin = {};
  globalThis.window = hostWin;
  try {
    const txLock = load('state/mvu-transaction-lock.ts');
    const order = [];
    const first = txLock.runSharedLatestMvuTransaction('t1', async () => {
      order.push('start-1');
      await new Promise(resolve => setTimeout(resolve, 20));
      order.push('end-1');
      return 'r1';
    });
    const second = txLock.runSharedLatestMvuTransaction('t2', async () => {
      order.push('start-2');
      order.push('end-2');
      return 'r2';
    });
    assert.deepEqual(await Promise.all([first, second]), ['r1', 'r2']);
    assert.deepEqual(order, ['start-1', 'end-1', 'start-2', 'end-2']);

    const semver = load('../../性斗学园/shared/semverCompare.ts');
    assert.equal(semver.compareSemver('4.8.5', '4.8.4', '>'), true);
    assert.equal(semver.compareSemver('4.8.4', '4.8.4', '>'), false);
    assert.equal(semver.compareSemver('4.10.0', '4.8.4', '>'), true);
    assert.equal(semver.compareSemver('3.7.4', '3.7.4', '>='), true);
    assert.equal(semver.compareSemver('3.7.3', '3.7.4', '>='), false);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test('Plan B maintenance-installer soft-disables duplicate legacy maintenance and CDN schema scripts without deleting or touching unrelated cards', () => {
  const prevGetScriptTrees = globalThis.getScriptTrees;
  const prevUpdateScriptTreesWith = globalThis.updateScriptTreesWith;
  const treesByScope = {
    character: [
      {
        type: 'script',
        id: 'amami-experience-maintenance-v1',
        name: '天海学园 · 成长与状态结算',
        enabled: true,
        content: '// AMAMI_EXPERIENCE_MAINTENANCE abc\nconsole.log(1);',
        info: 'old',
      },
      {
        type: 'script',
        id: 'legacy-schema-cdn',
        name: '性斗学园变量结构',
        enabled: true,
        content: "import 'https://cdn.example/性斗学园正式版/变量结构/index.js';",
        info: 'old schema',
      },
      {
        type: 'folder',
        id: 'folder-1',
        name: '旧脚本夹',
        enabled: true,
        scripts: [
          {
            type: 'script',
            id: 'inline-zod-academy',
            name: '内联Zod',
            enabled: true,
            content:
              "import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js'; // 性斗学园 角色基础 性斗系统",
            info: '',
          },
          {
            type: 'script',
            id: 'unrelated-other-card-zod',
            name: '别的卡的Schema',
            enabled: true,
            content:
              "import { registerMvuSchema } from 'https://testingcf.jsdelivr.net/gh/StageDog/tavern_resource/dist/util/mvu_zod.js'; const Schema = z.object({ hp: z.number() });",
            info: 'keep enabled',
          },
        ],
      },
    ],
    global: [
      {
        type: 'script',
        id: 'already-disabled-maintenance',
        name: '旧维护已停用',
        enabled: false,
        content: "import 'https://cdn.example/性斗学园/性斗学园脚本/index.js';",
        info: 'already off',
      },
    ],
    preset: [],
  };

  let updateCalls = 0;
  globalThis.getScriptTrees = ({ type }) => treesByScope[type] ?? [];
  globalThis.updateScriptTreesWith = (updater, { type }) => {
    updateCalls += 1;
    treesByScope[type] = updater(treesByScope[type] ?? []);
    return treesByScope[type];
  };

  try {
    const installer = load('progression/maintenance-installer.ts');
    assert.equal(installer.isLegacyCdnSchemaScript(treesByScope.character[1]), true);
    assert.equal(installer.isLegacyCdnSchemaScript(treesByScope.character[2].scripts[0]), true);
    assert.equal(installer.isLegacyCdnSchemaScript(treesByScope.character[2].scripts[1]), false);

    // First run soft-disables the 3 enabled academy duplicates, keeps all scripts intact (no deletion),
    // skips the already-disabled global script, and leaves the unrelated card's mvu_zod script enabled.
    const first = installer.retireDuplicateCharacterScripts();
    assert.equal(first.disabledCount, 3);
    assert.deepEqual(first.disabledIds, ['amami-experience-maintenance-v1', 'legacy-schema-cdn', 'inline-zod-academy']);
    assert.deepEqual(first.updatedTrees, ['character']);
    assert.equal(updateCalls, 1);
    assert.equal(treesByScope.character.length, 3);
    assert.equal(treesByScope.character[0].enabled, false);
    assert.equal(treesByScope.character[1].enabled, false);
    assert.equal(treesByScope.character[2].scripts[0].enabled, false);
    assert.equal(treesByScope.character[2].scripts[1].enabled, true);

    // Second run performs zero script-tree writes (no hot-reload churn on subsequent opens).
    const second = installer.retireDuplicateCharacterScripts();
    assert.equal(second.disabledCount, 0);
    assert.equal(updateCalls, 1);
  } finally {
    if (prevGetScriptTrees === undefined) delete globalThis.getScriptTrees;
    else globalThis.getScriptTrees = prevGetScriptTrees;
    if (prevUpdateScriptTreesWith === undefined) delete globalThis.updateScriptTreesWith;
    else globalThis.updateScriptTreesWith = prevUpdateScriptTreesWith;
  }
});

test('local MVU schema registrar supports takeover and clean disposal on reload', () => {
  const prevWindow = globalThis.window;
  const prevZ = globalThis.z;
  const prevLodash = globalThis._;
  const prevEventOn = globalThis.eventOn;
  const prevRegisterVarSchema = globalThis.registerVariableSchema;

  const hostWin = { SillyTavern: {} };
  const listeners = new Map();
  let registeredSchemas = 0;

  globalThis.window = hostWin;
  globalThis.z = z;
  globalThis._ = {
    get: (obj, p, def) => (p === 'stat_data' ? (obj?.stat_data ?? def) : def),
    set: (obj, p, val) => {
      obj[p] = val;
    },
    unset: (obj, p) => {
      delete obj[p];
    },
    sortBy: arr => arr,
    toPath: p => String(p).split('.'),
    pullAt: () => {},
    isPlainObject: v => Boolean(v) && typeof v === 'object' && !Array.isArray(v),
    isEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b),
    pick: (obj, keys) => Object.fromEntries(keys.map(k => [k, obj[k]])),
    has: (obj, p) => p in obj,
    dropRight: arr => arr.slice(0, -1),
    last: arr => arr[arr.length - 1],
    assign: Object.assign,
    update: () => {},
  };
  globalThis.eventOn = (name, fn) => {
    const set = listeners.get(name) ?? new Set();
    set.add(fn);
    listeners.set(name, set);
    return {
      stop() {
        set.delete(fn);
      },
    };
  };
  globalThis.registerVariableSchema = () => {
    registeredSchemas += 1;
  };

  try {
    const registrar = load('../../性斗学园/shared/mvuSchemaRegistrar.ts');
    const localSchema = load('engine/mvu-calibration-local-schema.ts');
    const schema = localSchema.createLocalMvuCalibrationSchema(z);

    const first = registrar.registerMvuSchemaWithDisposer(schema);
    assert.equal(first.registered, true);
    assert.equal(listeners.get('mag_variable_initialized')?.size, 1);

    // Duplicate registration without takeover is skipped.
    const dup = registrar.registerMvuSchemaWithDisposer(schema);
    assert.equal(dup.registered, false);
    assert.equal(listeners.get('mag_variable_initialized')?.size, 1);

    // Takeover cleanly stops previous listeners before installing the built-in instance.
    const takeover = registrar.registerMvuSchemaWithDisposer(schema, { takeover: true });
    assert.equal(takeover.registered, true);
    assert.equal(listeners.get('mag_variable_initialized')?.size, 1);

    // Disposing clears host flag and listeners so a subsequent reload registers cleanly.
    takeover.stop();
    assert.equal(listeners.get('mag_variable_initialized')?.size, 0);
    assert.equal(hostWin.__amamiMvuSchemaRegisteredV1, undefined);

    const afterReload = registrar.registerMvuSchemaWithDisposer(schema);
    assert.equal(afterReload.registered, true);
    assert.ok(registeredSchemas >= 3);
    afterReload.stop();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    if (prevZ === undefined) delete globalThis.z;
    else globalThis.z = prevZ;
    if (prevLodash === undefined) delete globalThis._;
    else globalThis._ = prevLodash;
    if (prevEventOn === undefined) delete globalThis.eventOn;
    else globalThis.eventOn = prevEventOn;
    if (prevRegisterVarSchema === undefined) delete globalThis.registerVariableSchema;
    else globalThis.registerVariableSchema = prevRegisterVarSchema;
  }
});

test('Plan A slimmed initvar parses identically to full default schema seed', () => {
  const initvarPath = path.join(root, '写卡工坊/src/性斗学园/05_MVU与输出格式规则/10_initvar（停用）.md');
  const raw = fs.readFileSync(initvarPath, 'utf8');
  const yamlBody = raw.replace(/^---[\s\S]*?---\r?\n/, '');
  assert.ok(Buffer.byteLength(yamlBody, 'utf8') < 700, 'Slimmed [initvar] YAML should stay compact (< 700 bytes)');

  const slimInput = YAML.parse(yamlBody);
  const localSchema = load('engine/mvu-calibration-local-schema.ts');
  const schema = localSchema.createLocalMvuCalibrationSchema(z);

  const emptyEquipSlot = {
    名称: '',
    等级: 'C',
    加成属性: {
      魅力加成: 0,
      幸运加成: 0,
      基础性斗力加成: 0,
      基础性斗力成算: 0,
      基础忍耐力加成: 0,
      基础忍耐力成算: 0,
      闪避率加成: 0,
      暴击率加成: 0,
    },
    描述: '',
  };
  const legacyFullInput = {
    角色基础: { _等级: 1, _姓名: '未定义', 经验值: 0, 声望: 0, _段位: '无段位', 难度: '普通', 性别: '女' },
    核心状态: { $属性点: 0, $技能点: 0, $最大耐力: 100, $耐力: 100, $最大快感: 100, $快感: 0, 堕落度: 0, _潜力: 5.0 },
    基础属性: { _魅力: 10, _幸运: 10, _闪避率: 0, _暴击率: 0 },
    临时状态: { 状态列表: {} },
    永久状态: { 状态列表: {} },
    性斗系统: { 对手名称: '', 性斗类型: '无', 胜负规则: { 高潮次数上限: 1, 允许认输: true } },
    关系系统: { 在场人物: [] },
    任务系统: {
      主线任务: { 名称: '', 描述: '', 状态: '进行中', 目标: {}, 奖励: '', 期限: '无' },
      支线任务: {},
      已完成记录: [],
    },
    物品系统: {
      学园金币: 100,
      背包: {},
      _装备栏: {
        主装备: emptyEquipSlot,
        副装备: emptyEquipSlot,
        饰品1: emptyEquipSlot,
        饰品2: emptyEquipSlot,
        特殊装备: emptyEquipSlot,
      },
    },
    位置系统: { 坐标: '[1-1]', 楼层: 1, 地点名称: '初始点' },
    时间系统: { 日期: '2025-3-17', 星期: 1, 时间: '08:00' },
    势力声望: { 学生会: 0, 女权协会: 0, BF社: 0, 体育联盟: 0, 研究会: 0, 地下联盟: 0, 男性自保联盟: 0, 雌堕会: 0 },
    技能系统: { 主动技能: {}, $天赋: {} },
  };

  const parsedSlim = schema.parse(slimInput);
  const parsedLegacy = schema.parse(legacyFullInput);
  assert.deepEqual(parsedSlim, parsedLegacy);
  assert.equal(parsedSlim.角色基础._姓名, '未定义');
  assert.equal(parsedSlim.物品系统._天海信用点, 100);
  assert.deepEqual(Object.keys(parsedSlim.物品系统._装备栏), ['主装备', '副装备', '饰品1', '饰品2', '特殊装备']);
  assert.equal(Object.keys(parsedSlim.势力声望).length, 8);
});

test('RC-01/04: missing experience ledger in active story saves and progressionPruned rollbacks recovers safely without double-granting stats or illegal points', () => {
  const aiExperience = load('progression/ai-experience.ts');

  // 1. Floor 0 before entering story stays uninitialized (does not interfere with opening character creation).
  const floor0Host = createMockHost([
    { is_user: false, mes: '开局', swipe_id: 0, swipes: ['开局'], extra: {}, variables: [{}] },
  ]);
  try {
    const floor0Data = { stat_data: makeBaseStatData({ 角色基础: { _等级: 1, _姓名: '未定义', 经验值: 0, 难度: '普通', 性别: '女', 身份: '' } }) };
    const res0 = experience.settleExperience(floor0Data);
    assert.equal(res0.requiresInitialization, true);
    assert.equal(floor0Data._amamiState?.experience, undefined);
  } finally {
    floor0Host.cleanup();
  }

  // 2. Damaged mid-game Lv.22 save (chat.length > 1) with AI-inflated 3600 XP and existing money + attributeGrowth:
  //    recovers to Lv.22 floor (1995 XP), preserves existing attributeGrowth without wiping/double-granting,
  //    awards 0 illegal points, honors legitimate _.add on recovery turn, and levels up cleanly to Lv.23.
  const storyHost = createMockHost([
    { is_user: false, mes: '开局', swipe_id: 0, swipes: ['开局'], extra: {}, variables: [{}] },
    { is_user: true, mes: '继续推进', swipe_id: 0, swipes: ['继续推进'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第2楼剧情', swipe_id: 0, swipes: ['第2楼剧情'], extra: {}, variables: [{}] },
  ]);
  try {
    const existingGrowth = {
      version: attrGrowth.ATTRIBUTE_GROWTH_VERSION,
      origin: 'new-character',
      baseline: {
        '核心状态.$最大耐力': 100,
        '核心状态.$最大快感': 100,
        '基础属性._魅力': 10,
        '基础属性._幸运': 10,
        '基础属性._闪避率': 0,
        '基础属性._暴击率': 0,
      },
      spentPoints: {
        '核心状态.$最大耐力': 3,
        '核心状态.$最大快感': 0,
        '基础属性._魅力': 0,
        '基础属性._幸运': 0,
        '基础属性._闪避率': 0,
        '基础属性._暴击率': 0,
      },
      appliedGrowth: attrGrowth.getAttributeGrowthTargets(22, 8.0),
      awardedLevelPoints: 42,
    };
    const damaged = {
      stat_data: makeBaseStatData({
        角色基础: { _等级: 22, _姓名: '老玩家', 经验值: 3600, 难度: '普通', 性别: '女', 身份: '' },
        核心状态: { $属性点: 5, $技能点: 4, $最大耐力: 290, $耐力: 290, $最大快感: 260, $快感: 0, _潜力: 8.0 },
      }),
      _amamiState: { version: 1, attributeGrowth: structuredClone(existingGrowth) },
    };
    moneyLedger.ensureMoney(damaged);
    const staminaBefore = damaged.stat_data.核心状态.$最大耐力;

    const settled = experience.settleExperience(damaged);
    assert.equal(settled.requiresInitialization, undefined);
    assert.equal(settled.levelsGained, 0);
    assert.equal(damaged.stat_data.角色基础._等级, 22);
    assert.equal(damaged.stat_data.角色基础.经验值, 1995);
    assert.equal(damaged._amamiState.experience.settledExperience, 1995);
    assert.equal(damaged._amamiState.experience.rewardedLevel, 22);
    assert.equal(damaged.stat_data.核心状态.$属性点, 5);
    assert.equal(damaged.stat_data.核心状态.$技能点, 4);
    assert.equal(damaged.stat_data.核心状态.$最大耐力, staminaBefore);
    assert.equal(damaged._amamiState.attributeGrowth.spentPoints['核心状态.$最大耐力'], 3);

    // Next two turns earn +100 and +20 XP -> 1995 + 120 = 2115 >= 2110 -> levels up to Lv.23!
    const prevTurn = structuredClone(damaged);
    aiExperience.settleAiExperienceCommands(damaged, prevTurn, [{ type: 'add', args: ['角色基础.经验值', '150'] }]);
    assert.equal(damaged._amamiState.experience.settledExperience, 2095); // capped at 100 per turn
    assert.equal(damaged.stat_data.角色基础._等级, 22);

    const prevTurn2 = structuredClone(damaged);
    aiExperience.settleAiExperienceCommands(damaged, prevTurn2, [{ type: 'add', args: ['角色基础.经验值', '20'] }]);
    assert.equal(damaged._amamiState.experience.settledExperience, 2115);
    assert.equal(damaged.stat_data.角色基础._等级, 23);
    assert.equal(damaged._amamiState.experience.rewardedLevel, 23);
    assert.ok(damaged.stat_data.核心状态.$技能点 > 4);
    assert.ok(damaged.stat_data.核心状态.$属性点 > 5);

    // 3. Pre-V1.98 pure legacy save (no money / no attributeGrowth) preserves legitimate per-level remainder (< 125)
    //    and initializes attributeGrowth as restored snapshot without double-boosting Lv.22 stats.
    const legacy = {
      stat_data: makeBaseStatData({
        角色基础: { _等级: 22, _姓名: '纯旧档', 经验值: 60, 难度: '普通', 性别: '女', 身份: '' },
        核心状态: { $属性点: 0, $技能点: 0, $最大耐力: 250, $耐力: 250, $最大快感: 250, $快感: 0, _潜力: 5.0 },
      }),
    };
    const legacyRes = experience.settleExperience(legacy);
    assert.equal(legacyRes.levelsGained, 0);
    assert.equal(legacy.stat_data.角色基础._等级, 22);
    assert.equal(legacy._amamiState.experience.settledExperience, 1995 + Math.floor((60 / 125) * 115));
    assert.equal(legacy.stat_data.核心状态.$最大耐力, 250);
    assert.equal(legacy._amamiState.attributeGrowth.origin, 'restored-snapshot');

    // 4. First recovery turn with AI _.add honors the add (capped at 100), while stale _.set(3600) is ignored.
    const recoveryAddPrev = { stat_data: makeBaseStatData({ 角色基础: { _等级: 22, _姓名: 'A', 经验值: 3500, 难度: '普通', 性别: '女', 身份: '' } }) };
    const recoveryAddNext = structuredClone(recoveryAddPrev);
    aiExperience.settleAiExperienceCommands(recoveryAddNext, recoveryAddPrev, [{ type: 'add', args: ['角色基础.经验值', '120'] }]);
    assert.equal(recoveryAddNext._amamiState.experience.settledExperience, 2095);

    const recoverySetPrev = { stat_data: makeBaseStatData({ 角色基础: { _等级: 22, _姓名: 'B', 经验值: 3500, 难度: '普通', 性别: '女', 身份: '' } }) };
    const recoverySetNext = structuredClone(recoverySetPrev);
    aiExperience.settleAiExperienceCommands(recoverySetNext, recoverySetPrev, [{ type: 'set', args: ['角色基础.经验值', '3600'] }]);
    assert.equal(recoverySetNext._amamiState.experience.settledExperience, 1995);
    assert.equal(recoverySetNext.stat_data.角色基础._等级, 22);
  } finally {
    storyHost.cleanup();
  }

  // 5. RC-04: progressionPruned: 1 rollback recovers cleanly even without chat context, clears pr:1, and unlocks level-up.
  const prunedFloor = {
    stat_data: makeBaseStatData({
      角色基础: { _等级: 22, _姓名: '裁剪回退档', 经验值: 3400, 难度: '普通', 性别: '女', 身份: '' },
      核心状态: { $属性点: 0, $技能点: 0, $最大耐力: 280, $耐力: 280, $最大快感: 280, $快感: 0, _潜力: 7.0 },
    }),
    _amamiState: { version: 1, progressionPruned: 1 },
  };
  const prunedRes = experience.settleExperience(prunedFloor);
  assert.equal(prunedRes.requiresInitialization, undefined);
  assert.equal(prunedFloor._amamiState.progressionPruned, undefined);
  assert.equal(prunedFloor._amamiState.experience.settledExperience, 1995);
  assert.equal(prunedFloor.stat_data.角色基础.经验值, 1995);
  assert.equal(prunedFloor.stat_data.核心状态.$最大耐力, 280);
  experience.grantExperience(prunedFloor, 120);
  assert.equal(prunedFloor.stat_data.角色基础._等级, 23);
});

test('RC-02: seedExperienceLevel updates level threshold without double-stacking attribute growth on repeated opening clicks', () => {
  const draft = {
    stat_data: makeBaseStatData({
      角色基础: { _等级: 1, _姓名: '开局草稿', 经验值: 0, 难度: '普通', 性别: '女', 身份: '' },
      核心状态: { $属性点: 0, $技能点: 0, $最大耐力: 150, $耐力: 150, $最大快感: 100, $快感: 0, _潜力: 8.0 },
    }),
  };

  experience.seedExperienceLevel(draft, 5);
  experience.seedExperienceLevel(draft, 12);
  experience.seedExperienceLevel(draft, 22);

  assert.equal(draft.stat_data.角色基础._等级, 22);
  assert.equal(draft.stat_data.角色基础.经验值, 1995);
  assert.equal(draft._amamiState.experience.settledExperience, 1995);
  assert.equal(draft._amamiState.experience.rewardedLevel, 22);
  // Stamina must stay at the player's Step-3 base value (150) rather than double-stacking growth on each click.
  assert.equal(draft.stat_data.核心状态.$最大耐力, 150);
  assert.equal(draft._amamiState.attributeGrowth, undefined);
});

test('RC-03: V2 ledger promotes experience anchors to checkpoints and sinks orphaned checkpoints into surviving delta floors on deletion', () => {
  const host = createMockHost([
    { is_user: false, mes: '开局', swipe_id: 0, swipes: ['开局'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第1楼只含资金', swipe_id: 0, swipes: ['第1楼只含资金'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第2楼补建经验', swipe_id: 0, swipes: ['第2楼补建经验'], extra: {}, variables: [{}] },
    { is_user: false, mes: '第3楼仅津贴变动', swipe_id: 0, swipes: ['第3楼仅津贴变动'], extra: {}, variables: [{}] },
  ]);

  try {
    ledgerStore.setLegacyShittimFloorFlagNeededForTests(false);

    // Floor 1 has money only (no e)
    const f1 = { stat_data: makeBaseStatData() };
    moneyLedger.ensureMoney(f1);
    persistence.commitAmamiStateForMessage(f1, 1, 0);

    // Floor 2 establishes e (Lv.22 = 1995 XP): must be promoted to a full checkpoint because upstream has no e!
    const f2 = { stat_data: makeBaseStatData() };
    persistence.hydrateAmamiState(f2, 2);
    experience.initializeExperience(f2, 22);
    persistence.commitAmamiStateForMessage(f2, 2, 0);

    const store = host.chatMetadata.amami_ledger_v2;
    const f2Key = `${host.chat[2].extra.amami_nid}:0`;
    assert.ok(store.checkpoints[f2Key]?.e, 'Floor introducing e on top of e-less upstream must be stored as a checkpoint');

    // Floor 3 only changes money (allowance) -> stored as delta entry
    const f3 = { stat_data: makeBaseStatData() };
    persistence.hydrateAmamiState(f3, 3);
    moneyLedger.creditMoney(f3, 500, 'allowance');
    persistence.commitAmamiStateForMessage(f3, 3, 0);

    const f3Key = `${host.chat[3].extra.amami_nid}:0`;
    assert.ok(store.entries[f3Key], 'Floor 3 should initially be a compact delta entry');

    // Simulate deleting Floor 0, 1, and 2 (leaving only Floor 3, whose sole upstream checkpoint was Floor 2)
    host.chat.splice(0, 3);
    ledgerStore.pruneOrphanLedgerEntries();

    assert.ok(store.checkpoints[f3Key]?.e, 'Orphaned checkpoint with e must sink down into surviving unanchored Floor 3');
    const resolved = ledgerStore.resolveLedgerStateAt(0);
    assert.equal(resolved.experience.settledExperience, 1995);
    assert.equal(resolved.experience.rewardedLevel, 22);
    assert.equal(moneyLedger.moneyBalance(resolved.money), 5500);
  } finally {
    host.cleanup();
  }
});

test('RC-05: installCoreExperienceRuntime synchronously captures and settles AI experience before async maintenance loads', () => {
  const prevEventOn = globalThis.eventOn;
  const prevGetVariables = globalThis.getVariables;
  const listeners = new Map();

  globalThis.eventOn = (name, fn) => {
    const bucket = listeners.get(name) ?? new Set();
    bucket.add(fn);
    listeners.set(name, bucket);
    return { stop: () => bucket.delete(fn) };
  };
  globalThis.getVariables = () => ({});

  try {
    const expRuntime = load('progression/experience-runtime.ts');
    const stop = expRuntime.installCoreExperienceRuntime();
    assert.equal(listeners.get('mag_command_parsed')?.size, 1);
    assert.equal(listeners.get('mag_variable_update_ended')?.size, 1);
    assert.equal(listeners.get('mag_before_message_update')?.size, 1);

    const before = { stat_data: makeBaseStatData() };
    experience.initializeExperience(before, 22);
    const after = structuredClone(before);
    after.stat_data.角色基础.经验值 = 2200; // AI proposed +205 (should cap at +100 -> 2095)

    for (const fn of listeners.get('mag_command_parsed')) {
      fn(after, [{ type: 'add', args: ['角色基础.经验值', '205'] }]);
    }
    for (const fn of listeners.get('mag_variable_update_ended')) {
      fn(after, before);
    }
    assert.equal(after._amamiState.experience.settledExperience, 2095);
    assert.equal(after.stat_data.角色基础.经验值, 2095);
    assert.equal(after.stat_data.角色基础._等级, 22);

    stop();
    assert.equal(listeners.get('mag_command_parsed')?.size, 0);
    assert.equal(listeners.get('mag_variable_update_ended')?.size, 0);
    assert.equal(listeners.get('mag_before_message_update')?.size, 0);
  } finally {
    if (prevEventOn === undefined) delete globalThis.eventOn;
    else globalThis.eventOn = prevEventOn;
    if (prevGetVariables === undefined) delete globalThis.getVariables;
    else globalThis.getVariables = prevGetVariables;
  }
});

function createMemoryStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(String(key), String(value));
    },
    removeItem(key) {
      map.delete(String(key));
    },
    clear() {
      map.clear();
    },
  };
}

function createArchiveTestEnv({ charVars = {}, globalVars = {}, localItems = {}, mirrorInit = null } = {}) {
  const scoped = {
    chat: {},
    character: structuredClone(charVars),
    global: structuredClone(globalVars),
  };
  const storage = createMemoryStorage(localItems);
  let mirrorRecord = mirrorInit ? structuredClone(mirrorInit) : null;
  const mirrorBackend = {
    kind: 'memory',
    async read() {
      return mirrorRecord ? structuredClone(mirrorRecord) : null;
    },
    async write(snapshot) {
      mirrorRecord = structuredClone(snapshot);
      return true;
    },
  };

  hostCtx.setHostContextOverrideForTests({
    context: { chat: [], chatMetadata: { variables: {} } },
    getVariables: option => scoped[option?.type] ?? {},
    insertOrAssignVariables: (vars, option) => {
      const bucket = scoped[option?.type];
      if (bucket && vars && typeof vars === 'object') Object.assign(bucket, structuredClone(vars));
      return bucket ?? {};
    },
  });
  const archive = load('state/local-archive-snapshot.ts');
  archive.setArchiveLocalStorageOverrideForTests(storage);
  archive.setArchiveMirrorBackendForTests(mirrorBackend);

  return {
    archive,
    scoped,
    storage,
    getMirror: () => mirrorRecord,
    setMirror: value => {
      mirrorRecord = value ? structuredClone(value) : null;
    },
    cleanup() {
      archive.setArchiveLocalStorageOverrideForTests(null);
      archive.setArchiveMirrorBackendForTests(null);
      hostCtx.setHostContextOverrideForTests(null);
    },
  };
}

test('Archive Snapshot: seeds global mirror, excludes secrets/local media, and auto-restores after card reinstall & cache clear', async () => {
  const env = createArchiveTestEnv({
    charVars: {
      性斗学园CG解锁记录: { 樱岛麻衣: ['male:victory:event1-0', 'female:defeat:event2-1'] },
      性斗学园头像差分记录: { 樱岛麻衣: { unlocked: ['低好感', '高好感'], selected: '高好感' } },
      正文美化配置: { 字体颜色: '#e8f4ff' },
    },
    localItems: {
      xuedou_player_presets: JSON.stringify({
        version: 2,
        presets: {
          我的开局: { savedAt: '2026-12-06T10:00:00.000Z', data: { name: '天海遥', gender: '女', age: 18 } },
        },
      }),
      'fatria-status-phone-preferences-v1': JSON.stringify({
        theme: 'midnight',
        wallpaperPreset: 'night',
        wallpaperUrl: 'indexeddb:phone-wallpaper:global',
        fontFamily: 'rounded',
      }),
      'bp-narrative-chat-theme': 'midnight',
      'amami-narrative-text-size:v1': 'large',
      'fatria-backstreet-secondary-api-v1': JSON.stringify({ enabled: true, apiKey: 'sk-secret-must-never-export' }),
    },
  });

  try {
    const seeded = await env.archive.reconcileLocalArchiveSnapshotOnStartup();
    assert.equal(seeded.action, 'seeded');
    assert.ok(env.scoped.global[env.archive.GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY]);

    const exported = env.archive.exportLocalArchiveSnapshotJson();
    assert.doesNotMatch(exported.json, /sk-secret-must-never-export/);
    assert.doesNotMatch(exported.json, /indexeddb:/);
    assert.equal(exported.snapshot.preferences.phonePreferences.wallpaperUrl, '');
    assert.equal(exported.snapshot.preferences.phonePreferences.theme, 'midnight');

    // 模拟玩家删除旧角色卡重导新卡（角色变量归零）并清空浏览器缓存（localStorage 清零），仅酒馆全局变量存活
    env.scoped.character = {};
    env.storage.clear();

    const restored = await env.archive.reconcileLocalArchiveSnapshotOnStartup();
    assert.equal(restored.action, 'restored');
    assert.equal(restored.restoredCgCount, 2);
    assert.equal(restored.restoredAvatarCount, 2);
    assert.equal(restored.restoredPresetCount, 1);
    assert.ok(restored.restoredPreferenceCount >= 3);
    assert.deepEqual(env.scoped.character.性斗学园CG解锁记录, {
      樱岛麻衣: ['female:defeat:event2-1', 'male:victory:event1-0'],
    });
    assert.deepEqual(env.scoped.character.性斗学园头像差分记录, {
      樱岛麻衣: { unlocked: ['低好感', '高好感'], selected: '高好感' },
    });
    assert.deepEqual(env.scoped.character.正文美化配置, { 字体颜色: '#e8f4ff' });
    assert.equal(env.storage.getItem('bp-narrative-chat-theme'), 'midnight');
    assert.equal(env.storage.getItem('amami-narrative-text-size:v1'), 'large');
    const restoredPresets = JSON.parse(env.storage.getItem('xuedou_player_presets'));
    assert.equal(restoredPresets.presets.我的开局.data.name, '天海遥');
  } finally {
    env.cleanup();
  }
});

test('Archive Snapshot: merge import unions CGs/avatars/presets and preserves local uploaded wallpaper, while replace overwrites cleanly', () => {
  const env = createArchiveTestEnv({
    charVars: {
      性斗学园CG解锁记录: { 樱岛麻衣: ['male:victory:a-0'] },
      性斗学园头像差分记录: { 樱岛麻衣: { unlocked: ['低好感'], selected: '低好感' } },
    },
    localItems: {
      xuedou_player_presets: JSON.stringify({
        version: 2,
        presets: {
          本机预设: { savedAt: '2026-12-06T08:00:00.000Z', data: { name: '本地主角' } },
          同名预设: { savedAt: '2026-12-06T12:00:00.000Z', data: { name: '较新版本' } },
        },
      }),
      'fatria-status-phone-preferences-v1': JSON.stringify({
        theme: 'aqua',
        wallpaperPreset: 'aqua',
        wallpaperUrl: 'indexeddb:phone-wallpaper:global',
      }),
    },
  });

  try {
    const incomingSnap = env.archive.buildLocalArchiveSnapshot({
      meta: {
        cgUnlocks: { 樱岛麻衣: ['male:victory:b-0'], 白川千夏: ['female:victory:c-0'] },
        avatarVariations: { 樱岛麻衣: { unlocked: ['高好感'], selected: '高好感' } },
        playerPresets: {
          跨设备预设: { savedAt: '2026-12-06T09:00:00.000Z', data: { name: '新设备主角' } },
          同名预设: { savedAt: '2026-12-06T07:00:00.000Z', data: { name: '较旧版本' } },
        },
        textAppearance: { 字体颜色: '#ffffff' },
      },
      preferences: {
        phonePreferences: { theme: 'midnight', wallpaperPreset: 'night', wallpaperUrl: '' },
        narrativeChatTheme: 'midnight',
      },
    });

    const mergeResult = env.archive.importLocalArchiveSnapshot(JSON.stringify(incomingSnap), 'merge');
    assert.equal(mergeResult.ok, true);
    assert.deepEqual(env.scoped.character.性斗学园CG解锁记录, {
      樱岛麻衣: ['male:victory:a-0', 'male:victory:b-0'],
      白川千夏: ['female:victory:c-0'],
    });
    assert.deepEqual(env.scoped.character.性斗学园头像差分记录.樱岛麻衣, {
      unlocked: ['低好感', '高好感'],
      selected: '低好感',
    });
    const mergedPresets = JSON.parse(env.storage.getItem('xuedou_player_presets')).presets;
    assert.equal(mergedPresets.本机预设.data.name, '本地主角');
    assert.equal(mergedPresets.跨设备预设.data.name, '新设备主角');
    assert.equal(mergedPresets.同名预设.data.name, '较新版本');
    const mergedPhone = JSON.parse(env.storage.getItem('fatria-status-phone-preferences-v1'));
    assert.equal(mergedPhone.theme, 'midnight');
    assert.equal(mergedPhone.wallpaperUrl, 'indexeddb:phone-wallpaper:global');

    const replaceResult = env.archive.importLocalArchiveSnapshot(JSON.stringify(incomingSnap), 'replace');
    assert.equal(replaceResult.ok, true);
    assert.deepEqual(env.scoped.character.性斗学园CG解锁记录, {
      樱岛麻衣: ['male:victory:b-0'],
      白川千夏: ['female:victory:c-0'],
    });
    const replacedPresets = JSON.parse(env.storage.getItem('xuedou_player_presets')).presets;
    assert.equal(replacedPresets.本机预设, undefined);
    assert.equal(replacedPresets.同名预设.data.name, '较旧版本');
    const replacedPhone = JSON.parse(env.storage.getItem('fatria-status-phone-preferences-v1'));
    assert.equal(replacedPhone.wallpaperUrl, '');
  } finally {
    env.cleanup();
  }
});

test('Archive Snapshot: rejects tampered checksum or invalid schema without mutating live data', () => {
  const env = createArchiveTestEnv({
    charVars: { 性斗学园CG解锁记录: { 樱岛麻衣: ['male:victory:keep-0'] } },
  });

  try {
    const valid = env.archive.exportLocalArchiveSnapshotJson();
    const tampered = JSON.parse(valid.json);
    tampered.meta.cgUnlocks.樱岛麻衣.push('male:victory:forged-9');

    const badChecksum = env.archive.importLocalArchiveSnapshot(JSON.stringify(tampered), 'replace');
    assert.equal(badChecksum.ok, false);
    assert.match(badChecksum.error, /校验码/);
    assert.deepEqual(env.scoped.character.性斗学园CG解锁记录, { 樱岛麻衣: ['male:victory:keep-0'] });

    const badSchema = env.archive.parseLocalArchiveSnapshotJson(JSON.stringify({ schema: 'other', version: 1 }));
    assert.equal(badSchema.ok, false);
  } finally {
    env.cleanup();
  }
});

test('Archive Snapshot: explicit CG clear and preset deletion never resurrect on subsequent startup reconcile', async () => {
  const env = createArchiveTestEnv({
    charVars: { 性斗学园CG解锁记录: { 樱岛麻衣: ['male:victory:x-0'] } },
    localItems: {
      xuedou_player_presets: JSON.stringify({
        version: 2,
        presets: {
          旧预设: { savedAt: '2026-12-06T08:00:00.000Z', data: { name: '旧角色' } },
        },
      }),
    },
  });

  try {
    await env.archive.reconcileLocalArchiveSnapshotOnStartup();

    // 模拟玩家在 CG 页主动清空全部 CG，并在开局页删除旧预设
    env.scoped.character.性斗学园CG解锁记录 = {};
    env.archive.syncLocalArchiveSnapshot({ forceReplace: true, cgCleared: true, reason: 'cg-clear' });
    env.storage.setItem('xuedou_player_presets', JSON.stringify({ version: 2, presets: {} }));
    env.archive.syncLocalArchiveSnapshot({ presetChanged: true, reason: 'player-preset' });

    const nextBoot = await env.archive.reconcileLocalArchiveSnapshotOnStartup();
    assert.equal(nextBoot.restoredCgCount, 0);
    assert.equal(nextBoot.restoredPresetCount, 0);
    assert.deepEqual(env.scoped.character.性斗学园CG解锁记录, {});
    assert.deepEqual(JSON.parse(env.storage.getItem('xuedou_player_presets')).presets, {});
  } finally {
    env.cleanup();
  }
});

test('Archive Snapshot: recovers from secondary cold mirror when global variable is wiped', async () => {
  const env = createArchiveTestEnv();
  try {
    const mirrorSnap = env.archive.buildLocalArchiveSnapshot(
      {
        meta: {
          cgUnlocks: { 蓝原结衣: ['female:victory:m-0'] },
          avatarVariations: {},
          playerPresets: {},
          textAppearance: {},
        },
        preferences: { narrativeChatTheme: 'midnight' },
      },
      { revision: 3 },
    );
    env.setMirror(mirrorSnap);

    const restored = await env.archive.reconcileLocalArchiveSnapshotOnStartup();
    assert.equal(restored.action, 'restored');
    assert.equal(restored.restoredCgCount, 1);
    assert.deepEqual(env.scoped.character.性斗学园CG解锁记录, { 蓝原结衣: ['female:victory:m-0'] });
    assert.equal(env.storage.getItem('bp-narrative-chat-theme'), 'midnight');
    assert.ok(env.scoped.global[env.archive.GLOBAL_ARCHIVE_SNAPSHOT_VARIABLE_KEY]);
  } finally {
    env.cleanup();
  }
});

test('Battle Flow: combatLog handles 3-way outcomes, preserves key mechanics, compacts long fights, and formats V1.99 content blocks', () => {
  const combatLog = load('../性斗（Battle Fuck）/combat/combatLog.ts');

  const drawLogs = [
    { id: '1', turn: 1, source: 'system', type: 'info', message: '--- 第 1 回合 ---' },
    { id: '2', turn: 1, source: 'player', type: 'info', message: '发动装备技【净心】驱散异常状态' },
    { id: '3', turn: 1, source: 'system', type: 'info', message: '完全闪避了攻击!' },
    { id: '4', turn: 1, source: 'system', type: 'info', message: '山田花子的快感从 40/100 增加到 100/100' },
    { id: '5', turn: 1, source: 'system', type: 'critical', message: '山田花子不敌，选择了先行撤离。' },
    { id: '6', turn: 1, source: 'enemy', type: 'info', message: '“对、对不起！下次我不会再装作普通人了！”' },
    { id: '7', turn: 1, source: 'system', type: 'victory', message: '【首胜经验】击败 樱岛麻衣，获得 120 经验' },
  ];

  const drawPrompt = combatLog.buildCombatNarrationPrompt({
    logs: drawLogs,
    playerName: '天海遥',
    enemyName: '山田花子',
    playerLevel: 12,
    enemyLevel: 15,
    totalTurns: 1,
    outcome: 'draw_escape',
    cgDescription: '不应出现的普通调教事件',
    formatForV199Stage: true,
  });
  assert.match(drawPrompt, /平局撤离/);
  assert.match(drawPrompt, /先行撤离/);
  assert.match(drawPrompt, /发动装备技【净心】/);
  assert.match(drawPrompt, /下次我不会再装作普通人了/);
  assert.match(drawPrompt, /<content>\.\.\.<\/content>/);
  assert.doesNotMatch(drawPrompt, /调教\/羞辱/);
  assert.doesNotMatch(drawPrompt, /不应出现的普通调教事件/);
  assert.doesNotMatch(drawPrompt, /的快感从 40\/100 增加到/);

  // 模拟 20 回合长战，验证自动折叠并保留第 1 回合、中间关键转阶段与最后 5 回合
  const longLogs = [];
  for (let t = 1; t <= 20; t += 1) {
    longLogs.push({ id: `h-${t}`, turn: t, source: 'system', type: 'info', message: `--- 第 ${t} 回合 ---` });
    longLogs.push({ id: `p-${t}`, turn: t, source: 'player', type: 'info', message: `使用了普通技巧，造成 15 点快感` });
    if (t === 8) {
      longLogs.push({ id: 'boss-8', turn: 8, source: 'system', type: 'critical', message: '【阶段切换】沐芯兰 进入了新形态！' });
    }
  }
  const compacted = combatLog.collectCombatLogText(longLogs, '天海遥', '沐芯兰');
  assert.match(compacted, /--- 第 1 回合 ---/);
  assert.match(compacted, /【阶段切换】沐芯兰 进入了新形态！/);
  assert.match(compacted, /--- 第 20 回合 ---/);
  assert.match(compacted, /普通拉锯回合已省略/);
  assert.ok(compacted.length <= 2800);

  // formatCombatAssistantMessage：空串返回空、裸文本自动包裹 <content>、标准正文原样保留
  assert.equal(combatLog.formatCombatAssistantMessage('   ', { formatForV199Stage: true }), '');
  assert.equal(
    combatLog.formatCombatAssistantMessage('这是一段纯文本战后描写。', { formatForV199Stage: true }),
    '<content>\n这是一段纯文本战后描写。\n</content>',
  );
  const fullStageMsg = '<think>思路</think>\n<content>标准战后剧情</content>\n<option>A. 继续</option>';
  assert.equal(combatLog.formatCombatAssistantMessage(fullStageMsg, { formatForV199Stage: true }), fullStageMsg);
});

test('Battle Flow: manual battle narration prompt adds lightweight ~500/350-char prelude without touching choice E, fixes <option>, and avoids <fight>/secret leaks', () => {
  const combatLog = load('../性斗（Battle Fuck）/combat/combatLog.ts');
  const sampleLogs = [
    { id: '1', turn: 1, source: 'system', type: 'info', message: '--- 第 1 回合 ---' },
    { id: '2', turn: 1, source: 'player', type: 'info', message: '使用了 极速手技！' },
    { id: '3', turn: 1, source: 'enemy', type: 'info', message: '克莉丝汀_2 使用了 完美束缚！' },
  ];

  // 1. 手动发起 · 不在场 · 带垃圾话/起因 · 多阶段 Boss 名字归一化
  const absentManualPrompt = combatLog.buildCombatNarrationPrompt({
    logs: sampleLogs,
    playerName: '天海遥',
    enemyName: '克莉丝汀_2',
    canonicalEnemyName: '克莉丝汀',
    playerLevel: 50,
    enemyLevel: 68,
    totalTurns: 5,
    outcome: 'victory',
    cgDescription: '你战胜了克莉丝汀，顺势掌控了局面。',
    formatForV199Stage: true,
    origin: 'manual',
    wasPresent: false,
    preBattleTime: '12:25',
    preBattleLocation: '第一教学楼二楼教室',
    presentCharacters: ['白石响子'],
    challengeNote: '午休去旧校舍天台讨教两招，输了请喝冰咖啡',
  });
  assert.match(absentManualPrompt, /\[战前背景\]/);
  assert.match(absentManualPrompt, /约 500 字/);
  assert.match(absentManualPrompt, /经学园决斗系统向「克莉丝汀」终端发出约战/);
  assert.match(absentManualPrompt, /向同场的白石响子自然道别或脱身/);
  assert.match(absentManualPrompt, /午休去旧校舍天台讨教两招，输了请喝冰咖啡/);
  assert.match(absentManualPrompt, /日志中的「克莉丝汀_2」即「克莉丝汀」/);
  assert.match(absentManualPrompt, /<option>/);
  assert.doesNotMatch(absentManualPrompt, /<choices>/i);
  assert.doesNotMatch(absentManualPrompt, /<\/?fight\b/i);
  assert.doesNotMatch(absentManualPrompt, /什亭之匣/);

  // 2. 手动发起 · 已在场 · 无附言
  const presentManualPrompt = combatLog.buildCombatNarrationPrompt({
    logs: sampleLogs,
    playerName: '天海遥',
    enemyName: '响木天音',
    canonicalEnemyName: '响木天音',
    playerLevel: 50,
    enemyLevel: 90,
    totalTurns: 4,
    outcome: 'defeat',
    formatForV199Stage: true,
    origin: 'manual',
    wasPresent: true,
    preBattleTime: '15:40',
    preBattleLocation: '保健室',
    presentCharacters: ['响木天音', '白石响子'],
  });
  assert.match(presentManualPrompt, /\[战前背景\]/);
  assert.match(presentManualPrompt, /约 350 字/);
  assert.match(presentManualPrompt, /当面提出性斗/);
  assert.match(presentManualPrompt, /带过同场的白石响子反应/);
  assert.match(presentManualPrompt, /<option>/);
  assert.doesNotMatch(presentManualPrompt, /<choices>/i);
  assert.doesNotMatch(presentManualPrompt, /<\/?fight\b/i);

  // 3. 选项 E（非手动）保持简洁，不注入战前背景与 500/350 字起因补写，同时修正为 <option>
  const choiceEPrompt = combatLog.buildCombatNarrationPrompt({
    logs: sampleLogs,
    playerName: '天海遥',
    enemyName: '白石响子',
    playerLevel: 20,
    enemyLevel: 20,
    totalTurns: 3,
    outcome: 'victory',
    formatForV199Stage: true,
  });
  assert.doesNotMatch(choiceEPrompt, /\[战前背景\]/);
  assert.doesNotMatch(choiceEPrompt, /约 500 字|约 350 字/);
  assert.match(choiceEPrompt, /<option>/);
  assert.doesNotMatch(choiceEPrompt, /<choices>/i);
  assert.doesNotMatch(choiceEPrompt, /<\/?fight\b/i);
});

test('Manual Duel Preferences: defaults enabled, persists disable/reset, notifies listeners, and integrates with archive snapshot allowlist', () => {
  const env = createArchiveTestEnv();
  const prevWindow = globalThis.window;
  const listeners = new Map();
  const dispatched = [];
  globalThis.window = {
    localStorage: env.storage,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent(event) {
      dispatched.push(event?.type);
      for (const fn of listeners.get(event?.type) ?? []) fn(event);
      return true;
    },
  };
  try {
    const manualPrefs = load('battle/manual-duel-preferences.ts');
    assert.equal(manualPrefs.isManualDuelNotePromptEnabled(), true);

    const observed = [];
    const stop = manualPrefs.subscribeManualDuelNotePromptSetting(enabled => observed.push(enabled));

    assert.equal(manualPrefs.setManualDuelNotePromptEnabled(false), true);
    assert.equal(manualPrefs.isManualDuelNotePromptEnabled(), false);
    assert.equal(env.storage.getItem(manualPrefs.MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY), '1');
    assert.deepEqual(observed, [false]);
    assert.ok(dispatched.includes('amami:archive-snapshot-dirty'));

    const collected = env.archive.collectLiveArchivePayload();
    assert.equal(collected.preferences.manualDuelNoteDisabled, '1');

    assert.equal(manualPrefs.setManualDuelNotePromptEnabled(true), true);
    assert.equal(manualPrefs.isManualDuelNotePromptEnabled(), true);
    assert.equal(env.storage.getItem(manualPrefs.MANUAL_DUEL_NOTE_DISABLED_STORAGE_KEY), null);
    assert.deepEqual(observed, [false, true]);
    stop();
  } finally {
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
    env.cleanup();
  }
});

test('Chat Bubble Split: separates inline narration and dialogue in the same paragraph into distinct rows with unique IDs', () => {
  const splitter = load('engine/dialogue-splitter.ts');
  const narrativeChat = load('engine/narrative-chat.ts');

  const content = [
    '神崎凛腰身微颤，呼吸乱了半拍。“哟，运气不错嘛。”',
    '“大家早上好！”星野光向台下挥手。',
    '午后的海风吹过教室窗台，纱帘轻轻晃动。',
  ].join('\n\n');

  const res = splitter.splitDialogueSource({
    id: 'chat-split-test',
    messageId: '10',
    content,
    knownCharacters: ['神崎凛', '星野光'],
    userAliases: ['你', '我'],
    primaryUserName: '天海遥',
    secondaryUserNames: [],
    dialogueMap: [
      { i: 1, p: 1, kind: 'speech', speaker: '神崎凛', focus: '神崎凛', anchor: '哟，运气不错嘛。' },
      { i: 2, p: 2, kind: 'speech', speaker: '星野光', focus: '星野光', anchor: '大家早上好！' },
    ],
    speakerInferenceMode: 'normal',
  });

  const rows = narrativeChat.buildNarrativeChatRows(res.chatParagraphs, {
    resolveSpeakerName: seg => seg.speaker || '角色',
    resolveAffiliation: () => null,
    resolveAvatarCandidates: () => [],
  });

  // 段落 1 拆为：旁白条 + 神崎凛气泡；段落 2 拆为：星野光气泡 + 旁白条；段落 3 保持单条旁白
  assert.equal(rows.length, 5);
  assert.equal(rows[0].kind, 'narration');
  assert.equal(rows[0].text, '神崎凛腰身微颤，呼吸乱了半拍。');
  assert.equal(rows[1].kind, 'dialogue');
  assert.equal(rows[1].speaker, '神崎凛');
  assert.equal(rows[1].text, '“哟，运气不错嘛。”');
  assert.equal(rows[2].kind, 'dialogue');
  assert.equal(rows[2].speaker, '星野光');
  assert.equal(rows[2].text, '“大家早上好！”');
  assert.equal(rows[3].kind, 'narration');
  assert.equal(rows[3].text, '星野光向台下挥手。');
  assert.equal(rows[4].kind, 'narration');
  assert.equal(rows[4].text, '午后的海风吹过教室窗台，纱帘轻轻晃动。');

  const uniqueIds = new Set(rows.map(row => row.id));
  assert.equal(uniqueIds.size, rows.length, 'every chat row must have a unique key');
});

test('Gal Keyboard: supports ArrowRight/ArrowLeft/Enter/Space, hold-Ctrl skip, Ctrl+C abort, and ignores editable inputs', async () => {
  const galKb = load('desktop/gal-keyboard.ts');
  const prevWindow = globalThis.window;
  const listeners = new Map();
  const mockDoc = {
    activeElement: null,
    querySelectorAll: () => [],
  };
  const mockWin = {
    document: mockDoc,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      listeners.get(type)?.delete(fn);
    },
  };
  mockDoc.defaultView = mockWin;
  globalThis.window = mockWin;

  const fire = (type, init) => {
    let prevented = false;
    const evt = {
      key: '',
      code: '',
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      metaKey: false,
      repeat: false,
      isComposing: false,
      defaultPrevented: false,
      target: { tagName: 'BODY', ownerDocument: mockDoc, closest: () => null },
      currentTarget: mockWin,
      preventDefault() {
        prevented = true;
      },
      ...init,
    };
    for (const fn of listeners.get(type) ?? []) fn(evt);
    return prevented;
  };

  let idx = 0;
  let toggles = 0;
  const total = 6;
  const stop = galKb.installGalKeyboardNavigation({
    messageId: () => 5,
    fullscreen: () => true,
    canHandle: () => true,
    isAtEnd: () => idx >= total - 1,
    toggleDisplay: () => { toggles++; return true; },
    getRootElement: () => ({ ownerDocument: mockDoc, contains: () => false }),
    advance: () => {
      if (idx < total - 1) idx += 1;
    },
    retreat: () => {
      if (idx > 0) idx -= 1;
    },
  });

  try {
    assert.equal(fire('keydown', { key: 'h' }), true);
    assert.equal(fire('keydown', { key: 'H', repeat: true }), false);
    assert.equal(fire('keydown', { key: 'h', ctrlKey: true }), false);
    assert.equal(fire('keydown', { key: 'h', target: { tagName: 'TEXTAREA', ownerDocument: mockDoc } }), false);
    assert.equal(toggles, 1);
    assert.equal(idx, 0);
    assert.equal(fire('keydown', { key: 'ArrowRight' }), true);
    assert.equal(idx, 1);
    assert.equal(fire('keydown', { key: 'Enter' }), true);
    assert.equal(idx, 2);
    assert.equal(fire('keydown', { key: 'ArrowLeft' }), true);
    assert.equal(idx, 1);

    // 输入框内敲方向键/回车必须完全放行
    assert.equal(
      fire('keydown', {
        key: 'ArrowRight',
        target: { tagName: 'TEXTAREA', ownerDocument: mockDoc, closest: () => null },
      }),
      false,
    );
    assert.equal(idx, 1);

    // Ctrl+C 组合键必须立刻中止快进，不推进段落
    fire('keydown', { key: 'Control', ctrlKey: true });
    fire('keydown', { key: 'c', ctrlKey: true });
    await new Promise(resolve => setTimeout(resolve, 210));
    assert.equal(idx, 1);
    fire('keyup', { key: 'Control' });

    // 长按 Control 进入快进，推到末尾自动停住
    fire('keydown', { key: 'Control', ctrlKey: true });
    await new Promise(resolve => setTimeout(resolve, 420));
    fire('keyup', { key: 'Control' });
    assert.ok(idx >= 3, `expected Ctrl hold to skip forward, got idx=${idx}`);
  } finally {
    stop();
    if (prevWindow === undefined) delete globalThis.window;
    else globalThis.window = prevWindow;
  }
});

test('Battle Flow: Kanzaki Rin curated skill narration guide attaches used skills, battle momentum, and tactical duel guidance', () => {
  const combatLog = load('../性斗（Battle Fuck）/combat/combatLog.ts');
  const journal = load('../性斗（Battle Fuck）/combat/arena39/record.ts').createMatchRecord();
  const fighter = currentPleasure => ({ stats: { currentPleasure, maxPleasure: 100 } });
  journal.observe(fighter(65), fighter(90), 1);
  journal.observe(fighter(99), fighter(72), 2);
  journal.observe(fighter(99), fighter(100), 2);
  journal.capture({
    turn: 2, actor: '天海遥', side: 'player', type: 'escape', title: '挣脱',
    detail: '解除束缚', framing: 'bust', priority: 39,
  });
  journal.speak('神崎凛', '继续。');
  journal.record.stance = '留些情面';
  journal.settle(2, false);
  const rinLogs = [
    { id: '1', turn: 1, source: 'system', type: 'info', message: '--- 第 1 回合 ---' },
    { id: '2', turn: 1, source: 'player', type: 'info', message: '天海遥 使用了 指尖挑逗！' },
    { id: '3', turn: 1, source: 'enemy', type: 'info', message: '神崎凛 使用了 完美束缚！' },
    { id: '4', turn: 2, source: 'system', type: 'info', message: '--- 第 2 回合 ---' },
    { id: '5', turn: 2, source: 'enemy', type: 'info', message: '神崎凛 使用了 丝袜束缚！' },
    { id: '6', turn: 2, source: 'enemy', type: 'info', message: '神崎凛 使用了 射精管理！' },
  ];

  const prompt = combatLog.buildCombatNarrationPrompt({
    logs: rinLogs,
    match: journal.record,
    playerName: '天海遥',
    enemyName: '神崎凛',
    canonicalEnemyName: '神崎凛',
    playerLevel: 60,
    enemyLevel: 72,
    totalTurns: 2,
    outcome: 'victory',
    formatForV199Stage: true,
    origin: 'manual',
    wasPresent: false,
    preBattleLocation: '教学楼走廊',
    playerSkills: [
      { name: '指尖挑逗', description: '用灵巧的指尖在对方敏感处轻柔游走' },
      { name: '深吻', description: '未使用的技能不应混入' },
    ],
    playerClimaxCount: 0,
    enemyClimaxCount: 1,
  });

  assert.match(prompt, /\[招式描写参考\]/);
  assert.match(prompt, /完美束缚（绳艺系）：以肉眼难以捕捉的手法甩出特制麻绳/);
  assert.match(prompt, /丝袜束缚（私物束缚）：当面褪下自己刚穿过/);
  assert.match(prompt, /射精管理（调教系）：专挑对手小腹痉挛/);
  assert.doesNotMatch(prompt, /乳首绳缚/);
  assert.match(prompt, /指尖挑逗：用灵巧的指尖在对方敏感处轻柔游走/);
  assert.doesNotMatch(prompt, /未使用的技能不应混入/);
  assert.match(prompt, /【战局态势】.*99%.*100%.*第 2 回合.*反转.*险胜/);
  assert.doesNotMatch(prompt, /全程占据上风/);
  assert.match(prompt, /【关键一手】第 2 回合，天海遥「挣脱」，解除束缚/);
  assert.match(prompt, /【场上对白】神崎凛\s+继续。/);
  assert.match(prompt, /【战后态度】.*留些情面/);
  journal.record.stance = '';
  assert.doesNotMatch(combatLog.buildBattleMomentumLine('victory',journal.record), /战后态度/);
  assert.match(prompt, /当作「性术回战」来写/);
  assert.match(prompt, /起手预判、距离拉扯、拆招解缚、借力反制/);
  assert.doesNotMatch(prompt, /<\/?fight\b/i);

  // 对手被一回合秒杀未及出招时，仍附招牌起手体系供描写打断与反制
  const oneTurnLogs = [
    { id: '1', turn: 1, source: 'system', type: 'info', message: '--- 第 1 回合 ---' },
    { id: '2', turn: 1, source: 'player', type: 'info', message: '天海遥 使用了 指尖挑逗！' },
  ];
  const zeroActionPrompt = combatLog.buildCombatNarrationPrompt({
    logs: oneTurnLogs,
    playerName: '天海遥',
    enemyName: '神崎凛',
    playerLevel: 99,
    enemyLevel: 72,
    totalTurns: 1,
    outcome: 'victory',
    formatForV199Stage: true,
    playerClimaxCount: 0,
  });
  assert.match(zeroActionPrompt, /本场对手未及施展即受压制/);
  assert.match(zeroActionPrompt,/【战局态势】主角取胜/);
  assert.doesNotMatch(zeroActionPrompt,/全程占据上风|战后态度|快感峰值/);
  assert.match(zeroActionPrompt, /完美束缚（绳艺系）/);

  // 未纳入清洗库的对手不强行拼接招式参考块
  const otherPrompt = combatLog.buildCombatNarrationPrompt({
    logs: oneTurnLogs,
    playerName: '天海遥',
    enemyName: '白石响子',
    playerLevel: 20,
    enemyLevel: 20,
    totalTurns: 1,
    outcome: 'victory',
    formatForV199Stage: true,
  });
  assert.doesNotMatch(otherPrompt, /\[招式描写参考\]/);
});

test('Second User Story Input: skips floor #3 when it is a battle log request so manual combat on #2 is never hijacked', () => {
  const storyPrompt = load('engine/second-user-story-prompt.ts');
  const normalFloor3 = [
    { message_id: 0, role: 'assistant', message: 'opening' },
    { message_id: 1, role: 'user', message: 'admission' },
    { message_id: 2, role: 'assistant', message: 'first reply' },
    { message_id: 3, role: 'user', message: '前往学院正门' },
  ];
  assert.equal(storyPrompt.resolveSecondUserStoryGenerationMessage(normalFloor3)?.message_id, 3);

  const battleLogFloor3 = [
    { message_id: 0, role: 'assistant', message: 'opening' },
    { message_id: 1, role: 'user', message: 'admission' },
    { message_id: 2, role: 'assistant', message: 'first reply' },
    {
      message_id: 3,
      role: 'user',
      message: '请根据以下战前背景与战斗日志生成胜利剧情',
      extra: { bp_battle_log_request: true, bp_battle_outcome: 'victory' },
    },
  ];
  assert.equal(storyPrompt.resolveSecondUserStoryGenerationMessage(battleLogFloor3), null);
  assert.equal(
    storyPrompt.resolveSecondUserStoryGenerationMessage([
      ...battleLogFloor3,
      { message_id: 4, role: 'assistant', message: '' },
    ]),
    null,
  );
});

test('Magic Girl Transformation, EX Slash & Ultimate: locked 90% hit rate, full stamina + halved cost/pleasure, <50 dismantle with margin remap, EX Moonshadow Slash, and Blazar Starburst', () => {
  const ult = load('../性斗（Battle Fuck）/combat/magicGirlUltimate.ts');
  const combatCalc = load('../性斗（Battle Fuck）/combat/combatCalculator.ts');
  const playerActions = load('../性斗（Battle Fuck）/combat/combatPlayerActions.ts');
  const enemyAttack = load('../性斗（Battle Fuck）/combat/combatEnemyAttack.ts');
  const combatLog = load('../性斗（Battle Fuck）/combat/combatLog.ts');

  // 1. 身份识别兼容 identityId、角色基础.身份与旧档永久状态，普通身份不解锁
  assert.equal(ult.isMagicGirlUltimateOwner({ identityId: 'f_magic_girl', statData: {} }), true);
  assert.equal(ult.isMagicGirlUltimateOwner({ identityId: '', statData: { 角色基础: { 身份: '魔装影姬' } } }), true);
  assert.equal(
    ult.isMagicGirlUltimateOwner({
      identityId: null,
      statData: { 永久状态: { 状态列表: { 光与暗交融的魔法少女: { 加成: {} } } } },
    }),
    true,
  );
  assert.equal(
    ult.isMagicGirlUltimateOwner({ identityId: 'f_gyaru', statData: { 角色基础: { 身份: '黑皮辣妹' } } }),
    false,
  );

  // 2. 变身形态加成：初始 0 羁绊仅获基础形态加成；每 10 点羁绊提升 1 阶（最高 100 羁绊 = 10 阶）
  const bond0 = ult.calculateMagicGirlTransformBonuses(0);
  assert.equal(bond0.bondValue, 0);
  assert.equal(bond0.bondTiers, 0);
  assert.equal(bond0.totalBonus.基础性斗力成算, 25);
  assert.equal(bond0.totalBonus.基础忍耐力成算, 25);
  assert.equal(bond0.totalBonus.暴击率加成, 10);
  assert.equal(bond0.totalBonus.闪避率加成, 8);
  assert.equal(bond0.totalBonus.魅力加成, 0);
  assert.equal(bond0.totalBonus.幸运加成, 0);

  const bond50 = ult.calculateMagicGirlTransformBonuses(50);
  assert.equal(bond50.bondTiers, 5);
  assert.equal(bond50.totalBonus.基础性斗力成算, 50);
  assert.equal(bond50.totalBonus.基础忍耐力成算, 50);
  assert.equal(bond50.totalBonus.暴击率加成, 15);
  assert.equal(bond50.totalBonus.闪避率加成, 13);
  assert.equal(bond50.totalBonus.魅力加成, 15);
  assert.equal(bond50.totalBonus.幸运加成, 15);

  const bondCap = ult.calculateMagicGirlTransformBonuses(150);
  assert.equal(bondCap.bondValue, 100);
  assert.equal(bondCap.bondTiers, 10);
  assert.equal(bondCap.totalBonus.基础性斗力成算, 75);
  assert.equal(bondCap.totalBonus.基础忍耐力成算, 75);
  assert.equal(bondCap.totalBonus.暴击率加成, 20);
  assert.equal(bondCap.totalBonus.闪避率加成, 18);
  assert.equal(bondCap.totalBonus.魅力加成, 30);
  assert.equal(bondCap.totalBonus.幸运加成, 30);

  // 3. 变身计划：刷满体力、锁命 90%、双减半；距高潮 < 50 / 已解体 / 束缚 / 已变身均拦截
  const transformReady = ult.resolveMagicGirlTransformPlan({
    isTransformed: false,
    transformUsed: false,
    playerBoundTurns: 0,
    playerCurrentPleasure: 100,
    playerMaxPleasure: 500,
    playerCurrentEndurance: 120,
    playerMaxEndurance: 400,
    bondValue: 20,
  });
  assert.equal(transformReady.canTransform, true);
  assert.equal(transformReady.staminaRefillAmount, 280);
  assert.equal(transformReady.lockedHitRate, 90);
  assert.equal(transformReady.staminaCostMultiplier, 0.5);
  assert.equal(transformReady.pleasureGainMultiplier, 0.5);
  assert.equal(transformReady.dismantleMargin, 50);
  assert.equal(transformReady.bonuses.bondTiers, 2);

  assert.equal(
    ult.resolveMagicGirlTransformPlan({
      isTransformed: false,
      transformUsed: false,
      playerBoundTurns: 0,
      playerCurrentPleasure: 451,
      playerMaxPleasure: 500,
      playerMaxEndurance: 400,
      bondValue: 0,
    }).reason,
    'low_margin',
  );
  assert.equal(
    ult.resolveMagicGirlTransformPlan({
      isTransformed: false,
      transformUsed: true,
      playerBoundTurns: 0,
      playerCurrentPleasure: 0,
      playerMaxPleasure: 500,
      playerMaxEndurance: 400,
      bondValue: 0,
    }).reason,
    'dismantled',
  );
  assert.equal(
    ult.resolveMagicGirlTransformPlan({
      isTransformed: true,
      transformUsed: true,
      playerBoundTurns: 0,
      playerCurrentPleasure: 0,
      playerMaxPleasure: 500,
      playerMaxEndurance: 400,
      bondValue: 0,
    }).reason,
    'already_transformed',
  );
  assert.equal(
    ult.resolveMagicGirlTransformPlan({
      isTransformed: false,
      transformUsed: false,
      playerBoundTurns: 1,
      playerCurrentPleasure: 0,
      playerMaxPleasure: 500,
      playerMaxEndurance: 400,
      bondValue: 0,
    }).reason,
    'bound',
  );

  // 4. 强制解体判定与解体后快感映射：距高潮 < 50 触发解体，且严格保留剩余容错与星爆 1 点保底
  assert.equal(
    ult.shouldDismantleMagicGirlTransform({ isTransformed: true, playerCurrentPleasure: 450, playerMaxPleasure: 500 }).shouldDismantle,
    false,
  );
  const dismantleCheck = ult.shouldDismantleMagicGirlTransform({
    isTransformed: true,
    playerCurrentPleasure: 451,
    playerMaxPleasure: 500,
  });
  assert.equal(dismantleCheck.shouldDismantle, true);
  assert.equal(dismantleCheck.remainingMargin, 49);
  assert.equal(
    ult.remapPleasureAfterDismantle({ beforePleasure: 460, beforeMaxPleasure: 500, afterMaxPleasure: 400 }),
    360,
  );
  assert.equal(
    ult.remapPleasureAfterDismantle({ beforePleasure: 499, beforeMaxPleasure: 500, afterMaxPleasure: 400 }),
    399,
  );

  // 5. 专属 EX 小技能「月影剑魔力斩击」+ 体力消耗减半 + 快感增长减半 + 90% 绝对锁命
  const slashSkill = ult.createMoonshadowManaSlashSkill();
  assert.equal(slashSkill.id, 'u_moonshadow_mana_slash');
  assert.equal(slashSkill.name, '月影剑魔力斩击');
  assert.equal(slashSkill.cost, 50);
  assert.equal(slashSkill.data?.rarity, 'EX');
  assert.equal(slashSkill.data?.powerCoeff, 200);
  assert.equal(ult.calculateMoonshadowBonusTrueDamage(400), 100);
  assert.equal(ult.calculateMoonshadowBonusTrueDamage(399), 99);
  assert.equal(playerActions.calculateSkillDisplayCost(slashSkill, {}), 50);
  assert.equal(playerActions.calculateSkillDisplayCost(slashSkill, { staminaCostMultiplier: 0.5 }), 25);
  assert.equal(
    enemyAttack.calculateIncomingPlayerDamage({
      totalDamage: 121,
      talent: null,
      talentContext: null,
      incomingDamageMultiplier: 0.5,
    }),
    60,
  );

  const originalRandom = Math.random;
  try {
    const dummyAttacker = {
      id: 'p',
      name: '小夜月静夜',
      avatarUrl: '',
      isPlayer: true,
      skills: [],
      items: [],
      statusEffects: [],
      stats: {
        maxEndurance: 400,
        currentEndurance: 400,
        maxPleasure: 500,
        currentPleasure: 0,
        climaxCount: 0,
        maxClimaxCount: 1,
        sexPower: 300,
        baseEndurance: 200,
        evasion: 0,
        dodgeProfileEvasion: 0,
        crit: 0,
        charm: 100,
        luck: 0,
        level: 30,
      },
    };
    const ultraEvadeEnemy = {
      ...dummyAttacker,
      id: 'e',
      name: '高闪对手',
      isPlayer: false,
      stats: { ...dummyAttacker.stats, evasion: 999, dodgeProfileEvasion: 70 },
    };
    // 锁死 90% 命中：roll < 0.10 判定未命中，roll >= 0.10 必定全额命中（无部分闪避），无视 999 闪避与 0 技能命中
    const zeroAccSkill = { ...slashSkill.data, accuracy: 1 };
    Math.random = () => 0.09;
    const missRes = combatCalc.executeAttack(dummyAttacker, ultraEvadeEnemy, zeroAccSkill, true, {
      lockedHitRate: 90,
      guaranteedHit: true,
    });
    assert.equal(missRes.isDodged, true);

    Math.random = () => 0.101;
    const hitRes = combatCalc.executeAttack(dummyAttacker, ultraEvadeEnemy, zeroAccSkill, true, {
      lockedHitRate: 90,
    });
    assert.equal(hitRes.isDodged, false);
    assert.equal(hitRes.hits[0].isPartiallyDodged, false);
    assert.ok(hitRes.totalDamage > 0);
  } finally {
    Math.random = originalRandom;
  }

  // 6. 前置校验：未变身时耀变体究极星爆锁定；变身后留 1 点保底并等额轰出不可回避真伤
  const lockedPlan = ult.resolveBlazarStarburstPlan({
    isTransformed: false,
    playerCurrentPleasure: 0,
    playerMaxPleasure: 500,
    remainingUses: 1,
    playerBoundTurns: 0,
  });
  assert.equal(lockedPlan.canCast, false);
  assert.equal(lockedPlan.reason, 'not_transformed');

  const fullPlan = ult.resolveBlazarStarburstPlan({
    isTransformed: true,
    playerCurrentPleasure: 0,
    playerMaxPleasure: 500,
    remainingUses: 1,
    playerBoundTurns: 0,
  });
  assert.equal(fullPlan.canCast, true);
  assert.equal(fullPlan.targetPleasure, 499);
  assert.equal(fullPlan.sacrificedPleasure, 499);
  assert.equal(fullPlan.trueDamage, 499);

  const midPlan = ult.resolveBlazarStarburstPlan({
    isTransformed: true,
    playerCurrentPleasure: 180,
    playerMaxPleasure: 500,
    remainingUses: 1,
    playerBoundTurns: 0,
  });
  assert.equal(midPlan.canCast, true);
  assert.equal(midPlan.targetPleasure, 499);
  assert.equal(midPlan.trueDamage, 319);

  assert.equal(
    ult.resolveBlazarStarburstPlan({
      isTransformed: true,
      playerCurrentPleasure: 499,
      playerMaxPleasure: 500,
      remainingUses: 1,
      playerBoundTurns: 0,
    }).reason,
    'no_margin',
  );
  assert.equal(
    ult.resolveBlazarStarburstPlan({
      isTransformed: true,
      playerCurrentPleasure: 0,
      playerMaxPleasure: 500,
      remainingUses: 0,
      playerBoundTurns: 0,
    }).reason,
    'used',
  );
  assert.equal(
    ult.resolveBlazarStarburstPlan({
      isTransformed: true,
      playerCurrentPleasure: 0,
      playerMaxPleasure: 500,
      remainingUses: 1,
      playerBoundTurns: 2,
    }).reason,
    'bound',
  );

  // 7. 视图预告：变身前奥义锁定但变身可用；变身后解封并判断预计击破；解体后显示 dismantled；未解锁返回 null
  const preView = ult.buildMagicGirlUltimateView({
    unlocked: true,
    isTransformed: false,
    transformUsed: false,
    bondValue: 0,
    playerCurrentPleasure: 50,
    playerMaxPleasure: 500,
    playerCurrentEndurance: 100,
    playerMaxEndurance: 400,
    enemyCurrentPleasure: 100,
    enemyMaxPleasure: 500,
    remainingUses: 1,
    playerBoundTurns: 0,
  });
  assert.ok(preView);
  assert.equal(preView.transformed, false);
  assert.equal(preView.dismantled, false);
  assert.equal(preView.transformSkill.canCast, true);
  assert.equal(preView.canCast, false);
  assert.equal(preView.willBreak, false);
  assert.match(preView.transformedPortraitUrl, /%E5%B0%8F%E5%A4%9C%E6%9C%88%E9%9D%99%E5%A4%9C_%E9%AD%94%E8%A3%85%E5%BD%B1%E5%A7%AC\.png$/);

  const postView = ult.buildMagicGirlUltimateView({
    unlocked: true,
    isTransformed: true,
    transformUsed: true,
    bondValue: 40,
    playerCurrentPleasure: 50,
    playerMaxPleasure: 500,
    playerCurrentEndurance: 400,
    playerMaxEndurance: 400,
    enemyCurrentPleasure: 100,
    enemyMaxPleasure: 500,
    remainingUses: 1,
    playerBoundTurns: 0,
  });
  assert.ok(postView);
  assert.equal(postView.transformed, true);
  assert.equal(postView.lockedHitRate, 90);
  assert.equal(postView.bondValue, 40);
  assert.equal(postView.bondTiers, 4);
  assert.equal(postView.transformSkill.canCast, false);
  assert.equal(postView.canCast, true);
  assert.equal(postView.trueDamage, 449);
  assert.equal(postView.willBreak, true);

  const dismantledView = ult.buildMagicGirlUltimateView({
    unlocked: true,
    isTransformed: false,
    transformUsed: true,
    bondValue: 40,
    playerCurrentPleasure: 360,
    playerMaxPleasure: 400,
    playerCurrentEndurance: 300,
    playerMaxEndurance: 400,
    enemyCurrentPleasure: 100,
    enemyMaxPleasure: 500,
    remainingUses: 1,
    playerBoundTurns: 0,
  });
  assert.ok(dismantledView);
  assert.equal(dismantledView.dismantled, true);
  assert.equal(dismantledView.transformSkill.canCast, false);
  assert.equal(dismantledView.canCast, false);

  assert.equal(
    ult.buildMagicGirlUltimateView({
      unlocked: false,
      isTransformed: false,
      transformUsed: false,
      bondValue: 0,
      playerCurrentPleasure: 0,
      playerMaxPleasure: 500,
      playerCurrentEndurance: 400,
      playerMaxEndurance: 400,
      enemyCurrentPleasure: 0,
      enemyMaxPleasure: 500,
      remainingUses: 1,
      playerBoundTurns: 0,
    }),
    null,
  );

  // 8. 战报保真与招式参考：变身、EX 月影剑魔力斩击、魔装解体与星爆奥义均会保留并附带描写参考
  const ultimateLogs = [
    { id: '1', turn: 1, source: 'system', type: 'info', message: '--- 第 1 回合 ---' },
    { id: '2', turn: 1, source: 'player', type: 'buff', message: '小夜月静夜 发动变身，使用了 魔装显现·塞蕾娜克西娅！' },
    { id: '3', turn: 1, source: 'player', type: 'info', message: '小夜月静夜 使用了 月影剑魔力斩击！' },
    { id: '4', turn: 2, source: 'player', type: 'critical', message: '小夜月静夜 发动奥义，使用了 耀变体究极星爆！' },
    {
      id: '5',
      turn: 2,
      source: 'system',
      type: 'critical',
      message: '【耀变体究极星爆】燃烧全部快感余量（自身快感 0 → 499/500，仅留 1 点保底），造成 499 点不可回避真实伤害！',
    },
    { id: '6', turn: 2, source: 'system', type: 'danger', message: '【魔装解体】小夜月静夜 距高潮阈值仅剩 1 点（低于 50 点），【魔装影姬塞蕾娜克西娅】形态强制解除！' },
  ];
  const prompt = combatLog.buildCombatNarrationPrompt({
    logs: ultimateLogs,
    playerName: '小夜月静夜',
    enemyName: '白石响子',
    playerLevel: 30,
    enemyLevel: 35,
    totalTurns: 2,
    outcome: 'victory',
    formatForV199Stage: true,
    playerClimaxCount: 0,
    enemyClimaxCount: 1,
  });
  assert.match(prompt, /魔装显现·塞蕾娜克西娅/);
  assert.match(prompt, /打个响指变身为塞蕾娜克西娅/);
  assert.match(prompt, /月影剑魔力斩击/);
  assert.match(prompt, /高举月影剑于头顶/);
  assert.match(prompt, /耀变体究极星爆/);
  assert.match(prompt, /展开光翼快速飞行至目标眼前/);
  assert.match(prompt, /魔装解体/);
  assert.match(prompt, /\[招式描写参考\]/);
  assert.match(prompt, /仅留 1 点保底/);
});
