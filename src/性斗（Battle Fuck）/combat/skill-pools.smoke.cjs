require('ts-node').register({
  transpileOnly: true,
  compilerOptions: { module: 'CommonJS', moduleResolution: 'Node' },
});
const assert = require('node:assert/strict');
const { loadEnemySkill, loadEnemySkills, loadFallbackEnemySkills } = require('./skills/loadEnemySkills.ts');
const { packByPool } = require('./skills/poolRoutes.ts');

async function main() {
  const firstPool = '白川千夏';
  const [first, same] = await Promise.all([loadEnemySkills(firstPool), loadEnemySkills(firstPool)]);
  assert.ok(first.length);
  assert.equal(first, same);
  assert.equal(require.cache[require.resolve('./enemySkillDatabase.ts')], undefined);
  for (const other of new Set(packByPool.values())) {
    if (other !== packByPool.get(firstPool))
      assert.equal(require.cache[require.resolve('./skills/' + other)], undefined);
  }

  const catalog = require('./enemySkillDatabase.ts');
  for (const pack of new Set(packByPool.values())) {
    const { pools } = require('./skills/' + pack);
    for (const name of Object.keys(pools)) assert.equal(packByPool.get(name), pack, name);
  }
  for (const [name, ids] of Object.entries(catalog.ENEMY_SKILL_MAP)) {
    const skills = await loadEnemySkills(name);
    assert.deepEqual(
      skills.map(skill => skill.id),
      ids,
      name,
    );
    assert.deepEqual(await loadEnemySkills('赛场「' + name + '」', name), skills);
  }
  for (const [id, data] of Object.entries(catalog.ENEMY_SKILLS)) assert.equal(await loadEnemySkill(id), data, id);
  assert.deepEqual(await loadEnemySkills('临时挑战者'), []);
  assert.deepEqual(await loadFallbackEnemySkills('临时挑战者'), catalog.getFallbackEnemySkills('临时挑战者'));
  console.log('skill-pools smoke: all pool routes, forced skills, concurrent loads and seeded fallback passed');
}
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
