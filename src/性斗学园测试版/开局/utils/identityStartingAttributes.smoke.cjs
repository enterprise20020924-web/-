require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' },
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const ts = require('typescript');
const vue = require('vue');
const { parse, compileScript, compileTemplate } = require('vue/compiler-sfc');
const { renderToString } = require('vue/server-renderer');
globalThis._ = require('lodash');

const { Gender, INITIAL_ATTRIBUTES } = require('../types.ts');
const { MAGIC_GIRL_ARCHETYPE_ID } = require('../constants.ts');
const { IDENTITY_DATABASE, getIdentityById } = require('../data/identityDatabase.ts');
const { createAdmissionIdentityCharacter, createCustomAdmissionCharacter } = require('./admissionCharacterSelection.ts');
const {
  applyIdentityStartingAttributes, getIdentityInitialAttributes, getIdentityStartingUpdates, isIdentityAttributeLocked,
} = require('./identityStartingAttributes.ts');
const { initializeExperience, settleExperience, getLevelThreshold } = require('../../../正文前端V1.99/progression/experience.ts');

function assertFixed(data) {
  assert.equal(data.attributes.角色基础._等级, 30);
  assert.equal(data.attributes.角色基础._段位, 'A');
  assert.equal(data.attributes.核心状态._潜力, 10);
}

const identity = getIdentityById(MAGIC_GIRL_ARCHETYPE_ID);
assert.ok(Object.keys(IDENTITY_DATABASE).length > 1, 'database indexes all campus identities');
assert.deepEqual(identity.fixedStart, { level: 30, rank: 'A', potential: 10 });
assert.deepEqual(identity.permanentState.bonus, {
  魅力加成: 30, 幸运加成: 30, 基础性斗力加成: 0, 基础性斗力成算: 50,
  基础忍耐力加成: 0, 基础忍耐力成算: 50, 闪避率加成: 15, 暴击率加成: 15,
}, 'all existing bonuses are retained');

const choice = { gender: Gender.FEMALE, archetypeId: MAGIC_GIRL_ARCHETYPE_ID };
const selected = createAdmissionIdentityCharacter(choice);
assertFixed(selected);
assert.equal(selected.name, '小夜月静夜');
selected.name = '自定义姓名';
assertFixed(applyIdentityStartingAttributes(selected));
const { canSelectConstitution, getConstitutionById } = require('../data/constitutions.ts');
const constitution = getConstitutionById('c_xiaoyeyue_light_dark_magic_girl');
assert.equal(canSelectConstitution(constitution, selected), true, 'identity grants exclusive constitution after rename');
assert.equal(canSelectConstitution(constitution, { ...selected, name: '小夜月静夜', archetypeId: 'f_gyaru' }), false);
assert.equal(INITIAL_ATTRIBUTES.角色基础._等级, 1, 'base defaults are not mutated');

const oldPreset = structuredClone(selected);
oldPreset.attributes.角色基础._等级 = 80;
oldPreset.attributes.角色基础._段位 = 'SS';
oldPreset.attributes.核心状态._潜力 = 6;
oldPreset.attributes.基础属性._魅力 = 25;
const restored = createAdmissionIdentityCharacter(choice, oldPreset);
assertFixed(restored);
assert.equal(restored.name, '自定义姓名', 'loading a renamed identity does not force the old name');
assert.equal(restored.attributes.基础属性._魅力, 25);
assert.equal(oldPreset.attributes.角色基础._等级, 80, 'loading does not overwrite the saved preset');
assertFixed({ ...restored, attributes: getIdentityInitialAttributes(restored) });

const switched = applyIdentityStartingAttributes({ ...restored, archetypeId: 'f_gyaru' }, restored);
assert.equal(switched.attributes.角色基础._等级, 1);
assert.equal(switched.attributes.角色基础._段位, 'B');
assert.equal(switched.attributes.核心状态._潜力, 5);
assert.equal(switched.attributes.基础属性._魅力, 25);
assert.equal(isIdentityAttributeLocked(switched, '角色基础._等级'), false);
assert.equal(getIdentityStartingUpdates(switched)['角色基础._段位'], 'B');

const switchedToCustom = applyIdentityStartingAttributes({ ...switched, archetypeId: null }, switched);
assert.equal(switchedToCustom.attributes.角色基础._段位, 'D');
assert.equal(getIdentityStartingUpdates(switchedToCustom)['角色基础.身份'], '泛泛之辈');
assert.equal(getIdentityStartingUpdates(switchedToCustom)['角色基础._段位'], 'D');

const mesugaki = createAdmissionIdentityCharacter({ gender: Gender.FEMALE, archetypeId: 'f_mesugaki' });
assert.equal(mesugaki.attributes.角色基础._段位, 'D');
assert.equal(getIdentityStartingUpdates(mesugaki)['角色基础._段位'], 'D');

const bimbo = createAdmissionIdentityCharacter({ gender: Gender.FEMALE, archetypeId: 'f_bimbo' });
assert.equal(bimbo.attributes.角色基础._段位, 'D');
assert.equal(getIdentityStartingUpdates(bimbo)['角色基础._段位'], 'D');

// Compile the real Vue form to exercise its handler, point accounting and rendered disabled controls.
const filename = path.resolve(__dirname, '../components/Step3_Attributes.vue');
const { descriptor } = parse(fs.readFileSync(filename, 'utf8'), { filename });
const script = compileScript(descriptor, { id: 'identity-start-test' });
const template = compileTemplate({
  source: descriptor.template.content, filename, id: 'identity-start-test',
  compilerOptions: { bindingMetadata: script.bindings },
});
assert.deepEqual(template.errors, []);
const writes = [];
const localRequire = createRequire(filename);
function evaluateModule(source) {
  const module = { exports: {} };
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, { module, exports: module.exports, console, require: name =>
    name === '../../shared/mvuStore' ? { updateLatestStatData: async update => writes.push(update) } : localRequire(name),
  }, { filename });
  return module.exports;
}
const component = evaluateModule(script.content).default;
component.render = evaluateModule(template.code).render;

async function run() {
  const props = vue.reactive({ data: selected, cheatMode: false });
  const form = component.setup(props, {
    expose() {},
    emit(_event, fields) { props.data = applyIdentityStartingAttributes({ ...props.data, ...fields }, props.data); },
  });
  assert.equal(form.remaining.value, 200, 'fixed level and potential do not cost allocation points');
  for (const delta of [-1, 1]) {
    await form.handleStatChange('角色基础._等级', delta);
    await form.handleStatChange('核心状态._潜力', delta);
  }
  form.x10Mode.value = true;
  await form.handleStatChange('角色基础._等级', 1);
  await form.handleStatChange('核心状态._潜力', -1);
  assertFixed(props.data);
  assert.equal(writes.length, 0, 'locked controls cannot emit MVU changes');
  form.x10Mode.value = false;
  await form.handleStatChange('基础属性._魅力', 1);
  assert.equal(form.remaining.value, 199);
  assert.equal(props.data.attributes.基础属性._魅力, 11);

  const fixedHtml = await renderToString(vue.createSSRApp(component, { data: selected }));
  assert.match(fixedHtml, /30 级.*A-rank.*10 潜力/s);
  assert.equal((fixedHtml.match(/<button(?=[^>]*\sdisabled(?:\s|=|>))/g) || []).length, 8, 'both fixed fields render disabled +/-');
  const custom = createCustomAdmissionCharacter(Gender.FEMALE);
  const normalHtml = await renderToString(vue.createSSRApp(component, { data: custom }));
  assert.equal((normalHtml.match(/<button(?=[^>]*\sdisabled(?:\s|=|>))/g) || []).length, 6, 'ordinary identities retain editable plus buttons');

  const saved = { stat_data: structuredClone(INITIAL_ATTRIBUTES) };
  for (const [key, value] of Object.entries(getIdentityStartingUpdates(selected))) _.set(saved.stat_data, key, value);
  initializeExperience(saved, selected.attributes.角色基础._等级);
  settleExperience(saved);
  assert.equal(saved.stat_data.角色基础._等级, 30);
  assert.equal(saved.stat_data.角色基础.经验值, getLevelThreshold(30));
  assert.equal(saved.stat_data.角色基础._段位, 'A');
  assert.equal(saved.stat_data.核心状态._潜力, 10);
  console.log('identity start smoke: registry, preserved bonuses, presets, switching, point budget, Vue controls and initial save passed');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
