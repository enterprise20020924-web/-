// 由 tools/sync-narrative-core-data.mjs 从根目录性斗学园 3.3.2 生成。
export { default as CHARACTER_STATS_URL } from './character-stats.bin?asset-url';
export { default as CHARACTER_SKILLS_URL } from './character-skills.bin?asset-url';
export const CORE_CHARACTER_DATA_META = {
  "sourceRoot": "性斗学园",
  "sourceVersion": "3.3.2",
  "characterStatsCount": 174,
  "characterSkillGroupCount": 233,
  "uniqueSkillCount": 1411,
  "sourceHashes": {
    "版本号.txt": "b2feb5033a05b8eb41a8012af833d345ee809b721e288273e387f6cbafe3996c",
    "战斗界面/enemyDatabase.ts": "a2e3ac0678881fa120a4a5d83e718469656a895addde158305ef4a40ec0f065a",
    "战斗界面/enemySkillDatabase.ts": "892ccfb77050efd457c29a6bd0b94d22d1ae2c447e508ab18453d96db1e201c5",
    "战斗界面/exorcismEnemySkills.ts": "1b2330e2077db276ff8117ee7629cd89ee7e9f64c9620ea666686e5cd8e5b055",
    "变量结构/schema.ts": "9c51dc7e5437e29a17caefb216f2758e0668bd372f82ac0bda29f5089d4617d9"
  },
  "payloads": {
    "stats": {
      "jsonBytes": 36419,
      "gzipBytes": 8320
    },
    "skills": {
      "jsonBytes": 253009,
      "gzipBytes": 31418
    }
  }
} as const;
