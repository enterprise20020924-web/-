// Webpack evaluates both sources so changes to the roster or combat database rebuild the opening.
module.exports = async function () {
  const [{ NPC_CHARACTERS }, { ENEMY_SKILL_MAP, ENEMY_SKILLS }] = await Promise.all([
    this.importModule(require.resolve('./npcCharacters.ts')),
    this.importModule(this.resourcePath),
  ]);
  const pools = {};
  const rows = [];
  const indexById = new Map();
  const fieldsByLayout = [];
  const layoutByKeys = new Map();

  for (const { skillKey } of NPC_CHARACTERS) {
    if (Object.hasOwn(pools, skillKey)) continue;
    pools[skillKey] = [];
    for (const id of ENEMY_SKILL_MAP[skillKey] ?? []) {
      const skill = ENEMY_SKILLS[id];
      if (!skill) continue;
      if (!indexById.has(id)) {
        const fields = Object.keys(skill);
        const key = JSON.stringify(fields);
        if (!layoutByKeys.has(key)) {
          layoutByKeys.set(key, fieldsByLayout.length);
          fieldsByLayout.push(fields);
        }
        indexById.set(id, rows.length);
        rows.push([layoutByKeys.get(key), ...fields.map(field => skill[field])]);
      }
      pools[skillKey].push(indexById.get(id));
    }
  }

  // Only materialize the chosen NPC's records. Field layouts and shared skills are stored once.
  return `
    const fields = ${JSON.stringify(fieldsByLayout)};
    const rows = ${JSON.stringify(rows)};
    const pools = ${JSON.stringify(pools)};
    export function getNpcStartingSkills(key) {
      return (pools[key] ?? []).map(index => {
        const [layout, ...values] = rows[index];
        return Object.fromEntries(fields[layout].map((field, column) => [field, values[column]]));
      });
    }
  `;
};
