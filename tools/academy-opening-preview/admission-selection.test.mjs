import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import ts from 'typescript';

const project = fileURLToPath(new URL('../../src/性斗学园测试版/', import.meta.url));

function createModules(variables = {}) {
  const cache = new Map();
  const host = { getVariables: () => structuredClone(variables) };
  function load(relativePath) {
    const filename = path.resolve(project, relativePath);
    if (cache.has(filename)) return cache.get(filename);
    const module = { exports: {} };
    cache.set(filename, module.exports);
    const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    }).outputText;
    vm.runInNewContext(compiled, {
      module,
      exports: module.exports,
      window: host,
      structuredClone,
      console,
      require: specifier => load(path.relative(project, path.resolve(path.dirname(filename), `${specifier}.ts`))),
    });
    return module.exports;
  }
  return load;
}

function createWorkflow(variables = {}) {
  const load = createModules(variables);
  const types = load('开局/types.ts');
  const selection = load('开局/utils/admissionCharacterSelection.ts');
  const store = load('shared/playerPresetStore.ts');
  // 这四个函数现在住在 useAdmissionFlow.ts 里，而且是 useAdmissionFlow 内部的嵌套声明，
  // 所以不能只看顶层语句，要递归遍历语法树。
  const script = fs.readFileSync(path.join(project, '开局/useAdmissionFlow.ts'), 'utf8');
  const parsed = ts.createSourceFile('opening.ts', script, ts.ScriptTarget.Latest, true);
  const names = [
    'rememberCustomAdmissionDraft',
    'showAdmissionCharacterSelection',
    'handleCustomAdmissionChoice',
    'handleAdmissionIdentityChoice',
  ];
  const findDeclaration = (node, name) => {
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) return node;
    if (
      ts.isVariableStatement(node) &&
      node.declarationList.declarations.some(declaration => declaration.name.getText(parsed) === name)
    ) {
      return node;
    }
    let found;
    ts.forEachChild(node, child => {
      if (found) return true;
      found = findDeclaration(child, name);
      return !!found;
    });
    return found;
  };
  const declarations = names.map(name => {
    const statement = findDeclaration(parsed, name);
    assert.ok(statement, `Missing workflow function: ${name}`);
    return statement.getText(parsed);
  });
  const ref = value => ({ value });
  const context = vm.createContext({
    ...selection,
    Gender: types.Gender,
    characterData: ref(selection.createCustomAdmissionCharacter(types.Gender.FEMALE)),
    admissionSelectedPresetName: ref(''),
    admissionSelectedArchetypeId: ref(null),
    admissionSelectionGender: ref(types.Gender.FEMALE),
    admissionIdentityStage: ref('choose'),
    customAdmissionDrafts: new Map(),
    identityAdmissionDrafts: new Map(),
    selectedPlayerPresetName: ref(''),
    playerPresets: ref(store.listPlayerPresets()),
    selectedNpc: ref(null),
    isLifeSimMode: ref(false),
    isUsingTavernUserPersona: ref(false),
    pendingUserPersonaOverwriteName: ref(''),
    userPersonaMessage: ref(''),
    userPersonaMessageType: ref('success'),
    sanitizeCharacterData: data => data,
    refreshPlayerPresets: () => {},
    loadPlayerPreset: store.loadPlayerPreset,
    getAvailableArchetypes: load('开局/constants.ts').getAvailableArchetypes,
    getSelectedIdentity: load('开局/data/identityDatabase.ts').getSelectedIdentity,
    toastr: { warning() {}, success() {} },
  });
  const compiled = ts.transpileModule(declarations.join('\n') + `\nglobalThis.actions = { ${names.join(', ')} };`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInContext(compiled, context);
  return { context, types, selection, store };
}

test('saved metadata produces gender-filtered cards, including legacy and nonbinary records', () => {
  const load = createModules({
    性斗学园玩家预设: {
      version: 2,
      presets: {
        male: { savedAt: '', data: { name: 'M', gender: '男', age: 20 } },
        female: { savedAt: '', data: { name: 'F', gender: '女', age: 19 } },
        other: { savedAt: '', data: { name: 'N', gender: '非二元', age: 18 } },
      },
    },
  });
  const types = load('开局/types.ts');
  const selection = load('开局/utils/admissionCharacterSelection.ts');
  const presets = load('shared/playerPresetStore.ts').listPlayerPresets();
  assert.equal(presets.find(preset => preset.name === 'male').characterName, 'M');
  assert.equal(presets.find(preset => preset.name === 'male').age, 20);
  assert.deepEqual(
    [...selection.filterAdmissionPresets(presets, types.Gender.MALE)].map(preset => preset.name),
    ['male', 'other'],
  );
  assert.deepEqual(
    [...selection.filterAdmissionPresets(presets, types.Gender.FEMALE)].map(preset => preset.name),
    ['female', 'other'],
  );
  assert.equal(selection.filterAdmissionPresets([{ name: 'legacy', savedAt: '' }], types.Gender.FEMALE).length, 1);
});

test('custom characters have independent default attributes and matching gender configuration', () => {
  const load = createModules();
  const { Gender, INITIAL_CHARACTER_DATA } = load('开局/types.ts');
  const { createCustomAdmissionCharacter } = load('开局/utils/admissionCharacterSelection.ts');
  const male = createCustomAdmissionCharacter(Gender.MALE);
  const female = createCustomAdmissionCharacter(Gender.FEMALE);
  assert.equal(male.configFeatures.hasPenis, true);
  assert.equal(male.configFeatures.hasBreasts, false);
  assert.equal(female.configFeatures.hasBreasts, true);
  male.attributes.角色基础._等级 = 99;
  male.initialActiveSkills.push('fixture');
  assert.equal(female.attributes.角色基础._等级, 1);
  assert.equal(INITIAL_CHARACTER_DATA.attributes.角色基础._等级, 1);
  assert.equal(female.initialActiveSkills.length, 0);
});

test('returning to selection keeps separate male and female custom drafts', () => {
  const { context, types } = createWorkflow();
  context.characterData.value.name = 'female-draft';
  context.actions.handleCustomAdmissionChoice(types.Gender.FEMALE);
  assert.equal(context.admissionIdentityStage.value, 'edit');
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleCustomAdmissionChoice(types.Gender.MALE);
  assert.equal(context.characterData.value.name, '');
  context.characterData.value.name = 'male-draft';
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleCustomAdmissionChoice(types.Gender.FEMALE);
  assert.equal(context.characterData.value.name, 'female-draft');
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleCustomAdmissionChoice(types.Gender.MALE);
  assert.equal(context.characterData.value.name, 'male-draft');
});

test('preset selection loads the saved record without replacing the custom draft', () => {
  const { context, types } = createWorkflow({
    性斗学园玩家预设: {
      version: 2,
      presets: { fixture: { savedAt: '', data: { name: 'preset-character', gender: '女', age: 21 } } },
    },
  });
  context.characterData.value.name = 'custom-draft';
  context.actions.handleAdmissionIdentityChoice({ gender: '女', archetypeId: 'f_onee', presetName: 'fixture' });
  assert.equal(context.characterData.value.name, 'preset-character');
  assert.equal(context.characterData.value.age, 21);
  assert.equal(context.admissionSelectedPresetName.value, 'fixture');
  assert.equal(context.admissionIdentityStage.value, 'edit');
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleCustomAdmissionChoice(types.Gender.FEMALE);
  assert.equal(context.characterData.value.name, 'custom-draft');
  assert.equal(context.admissionSelectedPresetName.value, '');
});

test('missing presets leave selection open and do not erase the current draft', () => {
  const { context } = createWorkflow();
  context.characterData.value.name = 'existing-draft';
  context.actions.handleAdmissionIdentityChoice({ gender: '女', archetypeId: 'f_onee', presetName: 'missing' });
  assert.equal(context.admissionIdentityStage.value, 'choose');
  assert.equal(context.characterData.value.name, 'existing-draft');
});

test('legacy saved presets expose normalized card metadata without writing variables', () => {
  const store = createModules({
    性斗学园玩家预设: { version: 1, savedAt: 'fixture', data: { name: 'legacy', gender: '男', age: 22 } },
  })('shared/playerPresetStore.ts');
  const [preset] = store.listPlayerPresets();
  assert.equal(preset.name, 'legacy');
  assert.equal(preset.gender, '男');
  assert.equal(preset.age, 22);
});

test('identity cards follow the campus identity list rather than saved character names', () => {
  const load = createModules();
  const selection = load('开局/utils/admissionCharacterSelection.ts');
  const cards = selection.createAdmissionCharacterDeck([{ name: 'fixture-name', gender: '女', savedAt: '' }], '女');
  assert.equal(cards[0].kind, 'custom');
  assert.equal(cards[1].name, '小夜月静夜');
  assert.equal(cards[1].archetypeId, 'f_magic_girl');
  assert.equal(cards[1].characterName, '小夜月静夜');
  assert.deepEqual([...cards.slice(2, 6)].map(card => card.key), ['f_gyaru', 'f_chuuni', 'f_bimbo', 'f_mesugaki']);
  assert.equal(cards[2].name, '黑皮辣妹');
  assert.equal(cards[2].preset, undefined);
  const onee = cards.find(card => card.key === 'f_onee');
  assert.equal(onee.name, '成熟御姐');
  assert.equal(onee.preset.name, 'fixture-name');
  assert.ok(cards.every((card, index) => card.position === index + 1));
  assert.equal(cards.length, 12);
  assert.equal(selection.createAdmissionCharacterDeck([], '男')[1].name, '冷酷学霸');
  assert.equal(selection.createAdmissionCharacterDeck([], '男').length, 12);
});

test('Shizuya uses the existing named magic-girl identity and keeps her draft separate', () => {
  const { context, types } = createWorkflow();
  context.actions.handleCustomAdmissionChoice(types.Gender.FEMALE);
  context.characterData.value.name = '我的自定义角色';
  context.actions.handleAdmissionIdentityChoice({ gender: '女', archetypeId: 'f_magic_girl' });
  assert.equal(context.characterData.value.name, '小夜月静夜');
  assert.equal(context.characterData.value.archetypeId, 'f_magic_girl');
  assert.equal(context.admissionIdentityStage.value, 'edit');
  assert.ok(context.getAvailableArchetypes(context.characterData.value).some(item => item.id === 'f_magic_girl'));
  context.characterData.value.appearance = '保存的静夜档案';
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleCustomAdmissionChoice(types.Gender.FEMALE);
  assert.equal(context.characterData.value.name, '我的自定义角色');
  context.actions.handleAdmissionIdentityChoice({ gender: '女', archetypeId: 'f_magic_girl' });
  assert.equal(context.characterData.value.appearance, '保存的静夜档案');
});

test('Shizuya presets attach to her fixed second slot without taking a generic identity slot', () => {
  const load = createModules();
  const selection = load('开局/utils/admissionCharacterSelection.ts');
  const cards = selection.createAdmissionCharacterDeck(
    [
      { name: '静夜存档', characterName: '小夜月静夜', gender: '女', savedAt: '' },
      { name: '普通存档', characterName: '测试角色', gender: '女', savedAt: '' },
      { name: '辣妹存档', archetypeId: 'f_gyaru', gender: '女', savedAt: '' },
    ],
    '女',
  );
  assert.equal(cards[1].preset.name, '静夜存档');
  assert.equal(cards[2].preset.name, '辣妹存档');
  assert.equal(cards.find(card => card.key === 'f_onee').preset.name, '普通存档');
  assert.equal(cards.filter(card => card.preset?.name === '静夜存档').length, 1);
  const data = selection.createAdmissionIdentityCharacter(
    { gender: '女', archetypeId: 'f_magic_girl' },
    {
      ...selection.createCustomAdmissionCharacter('女'),
      archetypeId: 'f_magic_girl',
      name: '其他姓名',
      age: 22,
      appearance: '保存的外貌',
    },
  );
  assert.equal(data.name, '其他姓名');
  assert.equal(data.archetypeId, 'f_magic_girl');
  const renamed = selection.createAdmissionCharacterDeck(
    [{ name: '改名存档', archetypeId: data.archetypeId, characterName: data.name, gender: data.gender, savedAt: '' }],
    '女',
  );
  assert.equal(renamed[1].preset.name, '改名存档');
  assert.equal(data.age, 22);
  assert.equal(data.appearance, '保存的外貌');
  assert.equal(
    selection.createAdmissionCharacterDeck([], '男').some(card => card.archetypeId === 'f_magic_girl'),
    false,
  );
});

test('identity selection preselects the matching identity and preserves the separate custom draft', () => {
  const { context, types } = createWorkflow();
  context.characterData.value.name = 'custom-draft';
  context.actions.handleAdmissionIdentityChoice({ gender: '女', archetypeId: 'f_sweet' });
  assert.equal(context.characterData.value.archetypeId, 'f_sweet');
  assert.equal(context.characterData.value.name, '');
  context.characterData.value.name = 'identity-draft';
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleCustomAdmissionChoice(types.Gender.FEMALE);
  assert.equal(context.characterData.value.name, 'custom-draft');
  assert.equal(context.characterData.value.archetypeId, null);
  context.actions.showAdmissionCharacterSelection();
  context.actions.handleAdmissionIdentityChoice({ gender: '女', archetypeId: 'f_sweet' });
  assert.equal(context.characterData.value.name, 'identity-draft');
});
