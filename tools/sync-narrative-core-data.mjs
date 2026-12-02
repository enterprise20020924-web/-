import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const target =
  process.argv.find(value => value.startsWith('--frontend='))?.slice('--frontend='.length) ?? '正文前端V1.98';
const binaryPayload = process.argv.includes('--binary-payload');
// 根目录无后缀的本体是数据来源，不使用 src 下的正式版或测试版副本。
const coreDirectory = path.join(root, '性斗学园');
const frontendDirectory = path.join(root, 'src', target);
const require = createRequire(import.meta.url);
require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' },
});

const corePath = relative => path.join(coreDirectory, relative);
const frontendPath = relative => path.join(frontendDirectory, relative);
const { ENEMY_DATABASE, NAME_ALIASES } = require(corePath('战斗界面/enemyDatabase.ts'));
const { ENEMY_SKILL_MAP, ENEMY_SKILLS } = require(corePath('战斗界面/enemySkillDatabase.ts'));
const { characterBattleStats: previousStats } = require(frontendPath('character-stats.ts'));
const { fullbodyPortraitProfiles } = require(frontendPath('portrait-registry.ts'));
const version = fs
  .readFileSync(corePath('版本号.txt'), 'utf8')
  .match(/^##\s+([^\r\n]+)/m)[1]
  .trim();
const frontendAliases = {
  艾格妮丝蔷薇: '艾格妮丝',
  青鸢: '青鸾',
  贝阿切丝特: '贝阿特丽切',
};
const aliases = { ...NAME_ALIASES, ...frontendAliases };
const normalizeName = name =>
  name
    .normalize('NFKC')
    .replace(/[{}·・•‧∙･．.\s_\-—–（）()[\]【】《》〈〉「」『』“”"']/g, '')
    .toLowerCase();
const nameLookup = new Map([
  ...Object.entries(aliases).map(([alias, name]) => [normalizeName(alias), name]),
  ...Object.keys(ENEMY_DATABASE).map(name => [normalizeName(name), name]),
]);
const canonicalName = name => nameLookup.get(normalizeName(name)) ?? name;
const metadataByName = new Map(previousStats.map(row => [canonicalName(row.name), row]));

function write(relative, content) {
  const destination = frontendPath(relative);
  if (fs.existsSync(destination) && fs.readFileSync(destination, 'utf8') === content) return;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, content, 'utf8');
}

const generatedComment = `// 由 tools/sync-narrative-core-data.mjs 从根目录性斗学园 ${version} 生成。\n`;
const statFieldMap = {
  level: '对手等级',
  charm: '对手魅力',
  luck: '对手幸运',
  evasion: '对手闪避率',
  critical: '对手暴击率',
  endurance: '对手最大耐力',
  pleasure: '对手最大快感',
  power: '对手性斗力',
  resilience: '对手忍耐力',
};
const characterStats = Object.entries(ENEMY_DATABASE).map(([name, data]) => {
  const metadata = metadataByName.get(name) ?? metadataByName.get(canonicalName(name.split('_')[0]));
  const portrait = fullbodyPortraitProfiles.find(profile => profile.names.some(alias => canonicalName(alias) === name));
  return {
    name,
    faction: metadata?.faction ?? portrait?.affiliation ?? '未分组',
    ...Object.fromEntries(Object.entries(statFieldMap).map(([field, source]) => [field, data[source]])),
    note: metadata?.note ?? '',
  };
});

const typeLabels = {
  physical: '物理',
  mental: '精神',
  charm: '魅惑',
  support: '辅助',
  control: '控制',
  ultimate: '终极',
  attack: '攻击',
  buff: '增益',
  debuff: '减益',
};
const damageLabels = { sex_power: '性斗力', charm: '魅力', luck: '幸运', fixed: '固定值', target_pleasure: '目标快感' };
const buffLabels = {
  atk_up: '性斗力↑',
  def_up: '忍耐力↑',
  atk_down: '性斗力↓',
  def_down: '忍耐力↓',
  sensitive: '敏感',
  bind: '束缚',
  dodge_up: '闪避↑',
  dodge_down: '闪避↓',
  crit_up: '暴击↑',
  crit_down: '暴击↓',
  luck_down: '幸运↓',
  charm_down: '魅力↓',
  focus: '集中',
  fatigue: '乏力',
  dot_lust: '持续快感',
  regen: '持续耐力',
};
const formatNumber = value => String(Number(Number(value).toFixed(6)));
function skillTuple(skill) {
  return [
    skill.name,
    typeLabels[skill.type] ?? skill.type,
    String(skill.staminaCost),
    String(skill.cooldown),
    `${formatNumber(skill.accuracy)}%`,
    String(skill.critModifier),
    String(skill.hitCount),
    skill.damageFormula
      .map(part => {
        const base = part.baseValue === 0 ? '' : `${part.baseValue < 0 ? '' : '+'}${formatNumber(part.baseValue)}`;
        return `${damageLabels[part.source] ?? part.source}*${formatNumber(part.coefficient * 100)}%${base}`;
      })
      .join(' + ') || '无',
    skill.buffs
      .map(buff => {
        const value = buff.value === 0 ? '' : ` ${formatNumber(buff.value)}${buff.isPercent ? '%' : ''}`;
        return `${buffLabels[buff.type] ?? buff.type}${value}(${buff.duration}回合)`;
      })
      .join('；') || '无',
    skill.effectDescription || skill.description,
  ];
}
const characterSkills = Object.entries(ENEMY_SKILL_MAP).map(([name, ids]) => [
  name,
  ids
    .map(id => ENEMY_SKILLS[id])
    .filter(Boolean)
    .map(skillTuple),
]);

const statsSource = fs.readFileSync(frontendPath('character-stats.ts'), 'utf8');
const statsType = statsSource
  .slice(
    statsSource.indexOf('export interface CharacterBattleStats'),
    statsSource.indexOf('export const characterBattleStats'),
  )
  .trim();
const skillsSource = fs.readFileSync(frontendPath('character-skills.ts'), 'utf8');
const skillsType = skillsSource
  .slice(
    skillsSource.indexOf('export interface CharacterSkillEntry'),
    skillsSource.indexOf('export const characterSkillEntries'),
  )
  .trim();
write(
  'character-stats.ts',
  `${generatedComment}${statsType}\n\nexport const characterBattleStats: CharacterBattleStats[] = [\n${characterStats.map(row => `  ${JSON.stringify(row)},`).join('\n')}\n];\n`,
);
write(
  'character-skills.ts',
  `${generatedComment}import { createCharacterSkillResolver } from './character-skills-runtime';\n\n${skillsType}\n\nexport const characterSkillEntries: Array<[string, CharacterSkillTuple[]]> = [\n${characterSkills.map(row => `  ${JSON.stringify(row)},`).join('\n')}\n];\n\nexport const resolveCharacterSkillEntries = createCharacterSkillResolver(characterSkillEntries);\n`,
);
write(
  'generated/core-character-aliases.ts',
  `${generatedComment}export const CORE_CHARACTER_NAMES: string[] = ${JSON.stringify(Object.keys(ENEMY_DATABASE), null, 2)};\nexport const CORE_CHARACTER_ALIASES: Record<string, string> = ${JSON.stringify(aliases, null, 2)};\n`,
);

const data = { characterStats, characterSkills };
const styleSyncPath = frontendPath('engine/style-sync.ts');
const splitPayload =
  binaryPayload &&
  (process.argv.includes('--split-payload') ||
    target === '正文前端V1.99' ||
    (fs.existsSync(styleSyncPath) && fs.readFileSync(styleSyncPath, 'utf8').includes('narrativeSheets')));
const json = splitPayload ? null : JSON.stringify(data);
const compressed = json === null ? null : gzipSync(json, { level: 9 });
const sourceFiles = [
  '版本号.txt',
  '战斗界面/enemyDatabase.ts',
  '战斗界面/enemySkillDatabase.ts',
  '战斗界面/exorcismEnemySkills.ts',
  '变量结构/schema.ts',
];
const metadata = {
  sourceRoot: '性斗学园',
  sourceVersion: version,
  characterStatsCount: characterStats.length,
  characterSkillGroupCount: characterSkills.length,
  uniqueSkillCount: new Set(Object.values(ENEMY_SKILL_MAP).flat()).size,
  ...(compressed && { jsonBytes: Buffer.byteLength(json), gzipBytes: compressed.length }),
  sourceHashes: Object.fromEntries(
    sourceFiles.map(file => [
      file,
      createHash('sha256')
        .update(fs.readFileSync(corePath(file)))
        .digest('hex'),
    ]),
  ),
};
if (splitPayload) {
  const sizes = {};
  for (const [name, rows] of [
    ['stats', characterStats],
    ['skills', characterSkills],
  ]) {
    const destination = frontendPath('generated/character-' + name + '.bin');
    const raw = JSON.stringify(rows);
    const bytes = gzipSync(raw, { level: 9 });
    sizes[name] = { jsonBytes: Buffer.byteLength(raw), gzipBytes: bytes.length };
    if (!fs.existsSync(destination) || !fs.readFileSync(destination).equals(bytes))
      fs.writeFileSync(destination, bytes);
  }
  write(
    'generated/core-character-data.ts',
    generatedComment +
      "export { default as CHARACTER_STATS_URL } from './character-stats.bin?asset-url';\n" +
      "export { default as CHARACTER_SKILLS_URL } from './character-skills.bin?asset-url';\n" +
      'export const CORE_CHARACTER_DATA_META = ' +
      JSON.stringify({ ...metadata, payloads: sizes }, null, 2) +
      ' as const;\n',
  );
} else if (binaryPayload) {
  const binPath = frontendPath('generated/core-character-data.bin');
  fs.mkdirSync(path.dirname(binPath), { recursive: true });
  if (!fs.existsSync(binPath) || !fs.readFileSync(binPath).equals(compressed)) {
    fs.writeFileSync(binPath, compressed);
  }
  write(
    'generated/core-character-data.ts',
    `${generatedComment}import payloadUrl from './core-character-data.bin?asset-url';\nexport const CORE_CHARACTER_DATA_URL: string = payloadUrl;\nexport const CORE_CHARACTER_DATA_META = ${JSON.stringify(metadata, null, 2)} as const;\n`,
  );
} else {
  write(
    'generated/core-character-data.ts',
    `${generatedComment}export const CORE_CHARACTER_DATA_PAYLOAD = ${JSON.stringify(compressed.toString('base64'))};\nexport const CORE_CHARACTER_DATA_META = ${JSON.stringify(metadata, null, 2)} as const;\n`,
  );
}

const schemaSource = fs.readFileSync(corePath('变量结构/schema.ts'), 'utf8');
const schemaBody = schemaSource
  .replace(/^\/\/ DON'T IMPORT[^\n]*\n\s*/, '')
  .replace('export const Schema', 'const Schema')
  .trim();
write(
  'engine/mvu-calibration-local-schema.ts',
  `${generatedComment}type LocalZodRuntime = typeof import('zod').z;\n\nexport function createLocalMvuCalibrationSchema(zodRuntime: unknown) {\n  const z = zodRuntime as LocalZodRuntime;\n${schemaBody
    .split('\n')
    .map(line => `  ${line}`)
    .join('\n')}\n  return Schema;\n}\n`,
);

globalThis.z = require('zod').z;
const { Schema } = require(corePath('变量结构/schema.ts'));
function unwrap(schema) {
  while (schema?._def) {
    if (schema._def.innerType) schema = schema._def.innerType;
    else if (schema._def.type === 'pipe')
      schema = schema._def.in?._def?.type === 'transform' ? schema._def.out : schema._def.in;
    else break;
  }
  return schema;
}
const shapeKeys = schema => Object.keys(unwrap(schema).shape ?? {});
const fixedChildren = Object.fromEntries(
  Object.entries(Schema.shape).map(([name, schema]) => [name, shapeKeys(schema)]),
);
const relation = unwrap(Schema.shape.关系系统);
const items = unwrap(Schema.shape.物品系统);
const equipment = unwrap(items.shape._装备栏);
const tasks = unwrap(Schema.shape.任务系统);
const schemaMetadata = {
  CORE_MVU_SCHEMA_ROOT_KEYS: Object.keys(Schema.shape),
  CORE_MVU_SCHEMA_FIXED_CHILDREN: fixedChildren,
  CORE_MVU_SCHEMA_RELATIONSHIP_FIELD_NAMES: shapeKeys(relation._def.catchall),
  CORE_MVU_SCHEMA_EQUIPMENT_SLOT_NAMES: shapeKeys(equipment),
  CORE_MVU_SCHEMA_EQUIPMENT_FIELD_NAMES: shapeKeys(equipment.shape.主装备),
  CORE_MVU_SCHEMA_MAIN_TASK_FIELD_NAMES: shapeKeys(tasks.shape.主线任务),
  CORE_MVU_SCHEMA_SIDE_TASK_FIELD_NAMES: shapeKeys(unwrap(tasks.shape.支线任务)._def.valueType),
};
write(
  'generated/core-schema-metadata.ts',
  generatedComment +
    Object.entries(schemaMetadata)
      .map(
        ([key, value]) =>
          `export const ${key}${Array.isArray(value) ? ': string[]' : ': Record<string, string[]>'} = ${JSON.stringify(value, null, 2)};`,
      )
      .join('\n') +
    '\n' +
    `export const CORE_MVU_SCHEMA_SOURCE_VERSION = ${JSON.stringify(version)};\n` +
    `export const CORE_MVU_SCHEMA_SOURCE_FINGERPRINT = ${JSON.stringify(metadata.sourceHashes['变量结构/schema.ts'])};\n`,
);
console.log(
  `[narrative-core] ${target} <- 性斗学园 ${version}: ${characterStats.length} 条属性，${characterSkills.length} 组技能映射，${metadata.uniqueSkillCount} 个技能；已同步名称别名和 MVU 本地结构。`,
);

if (process.env.NARRATIVE_WATCH_INPUTS) {
  const files = Object.keys(require.cache).filter(
    file => file.startsWith(root + path.sep) && !file.includes(path.sep + 'node_modules' + path.sep),
  );
  fs.writeFileSync(
    process.env.NARRATIVE_WATCH_INPUTS,
    JSON.stringify([...new Set([...files, import.meta.filename, ...sourceFiles.map(corePath)])]),
  );
}
