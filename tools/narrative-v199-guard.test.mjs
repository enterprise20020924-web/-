import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { registerHooks, stripTypeScriptTypes } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const app = new URL('../src/正文前端V1.99/', import.meta.url);
const dist = fileURLToPath(new URL('../dist/正文前端V1.99/', import.meta.url));
const artifactTest = existsSync(dist) ? test : test.skip;
const source = name => readFileSync(new URL(name, app), 'utf8');

// V8 distinguishes module-level await from awaits inside functions, including arrow callbacks.
function inspectModule(name) {
  const program = [
    "import { readFileSync } from 'node:fs';",
    "import { stripTypeScriptTypes } from 'node:module';",
    "import { SourceTextModule } from 'node:vm';",
    "const parsed = new SourceTextModule(stripTypeScriptTypes(readFileSync(0, 'utf8'), { mode: 'transform' }));",
    'console.log(JSON.stringify({ async: parsed.hasTopLevelAwait(), imports: parsed.moduleRequests.map(r => r.specifier) }));',
  ].join('\n');
  return JSON.parse(execFileSync(process.execPath, ['--experimental-vm-modules', '--disable-warning=ExperimentalWarning',
    '--input-type=module', '-e', program], { input: source(name), encoding: 'utf8' }));
}

for (const name of ['character-stats.compact.ts', 'character-skills.compact.ts']) {
  test(name + ' loads its data on demand', () => {
    assert.equal(inspectModule(name).async, false, name + ' contains top-level await');
  });
}

test('the entry keeps compact data and maintenance off the initial render path', () => {
  for (const specifier of inspectModule('index.ts').imports) {
    assert.doesNotMatch(specifier, /(?:^|\/)compact-data(?:\.[cm]?[jt]s)?$/);
    assert.doesNotMatch(specifier, /(?:^|\/)local-archive-snapshot(?:\.[cm]?[jt]s)?$/);
  }
  const init = source('index.ts').match(/^(?:async\s+)?function\s+init\s*\(\s*\)\s*\{[\s\S]*?^\}/m);
  assert.ok(init, 'missing init()');
  if (init[0].startsWith('async')) {
    assert.doesNotMatch(init[0], /\bawait\s+(?:Promise\.all(?:Settled)?\s*\(\s*\[[^\]]*?)?\s*\(*\s*installExperienceMaintenance\s*\(/);
  }
});

test('display snapshots and dialogue parsing are shared by the desktop and mobile readers', async () => {
  for (const entry of ['App.vue', 'mobile/MobileApp.vue']) {
    assert.match(source(entry), /readDisplayDialogue\(context,/);
  }
  const runtime = await import(new URL('engine/tavern-variable-runtime.ts', app));
  const previous = globalThis.getVariables;
  let reads = 0;
  globalThis.getVariables = () => ({ revision: ++reads });
  try {
    const first = runtime.readDisplayVariables(17, 1);
    assert.equal(runtime.readDisplayVariables(17, 1), first);
    assert.notEqual(runtime.readDisplayVariables(17, 2), first);
    assert.equal(reads, 2);
    await Promise.resolve();
    runtime.readDisplayVariables(17, 2);
    assert.equal(reads, 3);
  } finally {
    if (previous === undefined) delete globalThis.getVariables;
    else globalThis.getVariables = previous;
  }
});

test('GAL camera direction and replay stay local to the displayed floor', () => {
  assert.deepEqual(inspectModule('engine/gal-camera.ts').imports, [], 'the shot planner must stay pure');
  assert.deepEqual(inspectModule('engine/story-director.ts').imports, []);
  for (const file of ['engine/gal-camera.ts', 'engine/story-director.ts', 'stage/DirectorTransport.vue', 'stage/CameraDeck.vue', 'stage/TidalRim.vue',
    'desktop/components/DesktopNarrativeStage.vue']) {
    assert.doesNotMatch(source(file),
      /\b(?:TavernHelper|SillyTavern|generate|generateRaw|generateQuietPrompt|triggerSlash|sendMessage|fetch|XMLHttpRequest|updateVariablesWith|createChatMessages|setChatMessages)\b/,
      file + ' must not make model requests or write to the host');
  }
  assert.match(source('stage/CameraDeck.vue'), /props\.index \+ 1 < props\.segments\.length/);
});

test('the docked wallpaper and home refresh follow foreground activity, with independent lock controls', () => {
  const dock = source('phone/terminal/性斗学园脚本/components/ShittimDockedScreen.vue');
  const status = source('phone/terminal/性斗学园脚本/components/StatusBar.vue');
  assert.match(dock, /surface\.value === 'locked' && !cleanMode\.value && lockMotionTimer === null/);
  assert.match(dock, /animateWallpaper = .* !isEnginePaused\(\)/);
  assert.match(dock, /homeActive\.value && surface\.value === 'unlocked'.*emit\('desktop-visible'/);
  assert.match(status, /homeVisible\.value && \(!props\.docked \|\| desktopVisible\.value\)/);
  assert.match(status, /onCleanup\(\(\) => window\.clearInterval\(interval\)\)/);
});

test('local archive snapshot stays off initial entry and wires maintenance auto-sync plus SettingsPage controls', () => {
  const maintRuntime = source('progression/maintenance-runtime.ts');
  assert.match(maintRuntime, /installLocalArchiveSnapshotRuntime\(\)/);
  const settingsPage = source('phone/terminal/性斗学园脚本/components/pages/SettingsPage.vue');
  assert.match(settingsPage, /exportLocalArchiveSnapshotJson/);
  assert.match(settingsPage, /importLocalArchiveSnapshot/);
  assert.match(settingsPage, /:global\(\.theme-midnight \.archive-snapshot-metric\)/);
});

test('sex battle flow enforces single-prompt narration, settled recovery, anti-deadlock unyielding, and safe entrance/inventory sync', () => {
  const combatApp = readFileSync(new URL('../src/性斗（Battle Fuck）/combat/app.vue', import.meta.url), 'utf8');
  const sendFnStart = combatApp.indexOf('async function sendCombatLogToLLM(');
  const sendFnEnd = combatApp.indexOf('async function handleSendCombatLogToLLM(');
  assert.ok(sendFnStart > 0 && sendFnEnd > sendFnStart, 'missing sendCombatLogToLLM');
  const sendFnBody = combatApp.slice(sendFnStart, sendFnEnd);
  const createIdx = sendFnBody.indexOf('await createChatMessages([');
  const triggerIdx = sendFnBody.indexOf("await triggerSlash('/trigger')");
  assert.ok(
    createIdx > 0 && triggerIdx > createIdx,
    'sendCombatLogToLLM must write the user battle-log floor before invoking /trigger so {{lastUserMessage}} and chat history include it',
  );
  assert.doesNotMatch(
    sendFnBody,
    /generate\(\s*\{\s*user_input\s*:\s*fullPrompt/,
    'sendCombatLogToLLM must not pass user_input: fullPrompt to generate() (causes stale {{lastUserMessage}} or duplicate prompt)',
  );
  assert.match(sendFnBody, /await generate\(\{\}\)/);
  assert.match(sendFnBody, /deleteChatMessages\(\[createdUserFloorId\]\)/);
  assert.doesNotMatch(sendFnBody, /\[战斗过程\]/);
  assert.match(combatApp, /settlementFinalizing\.value\s*=\s*true/);
  assert.match(combatApp, /if\s*\(settlementFinalizing\.value\s*\|\|\s*sendingCombatLog\.value\s*\|\|\s*combatLogSent\.value\)/);
  assert.match(combatApp, /async function checkAndHandleMagicGirlDismantle\(/);
  assert.match(combatApp, /async function handleMagicGirlTransform\(/);
  assert.match(combatApp, /async function handleMagicGirlUltimate\(/);
  assert.doesNotMatch(combatApp, /turnState\.phase\s*=\s*'gameOver'/);

  const persistence = readFileSync(new URL('../src/性斗（Battle Fuck）/combat/combatPersistence.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(persistence, /params\.items\.forEach/);

  const inlineBattle = source('battle/InlineBattleView.vue');
  const arena=readFileSync(new URL('../src/性斗（Battle Fuck）/combat/components/P3RColiseumStage.vue',import.meta.url),'utf8');
  assert.match(inlineBattle,/watch\(\s*\(\)\s*=>\s*props\.session\.visible,\s*syncVisibility/);
  assert.match(inlineBattle,/if\s*\(visible\)\s*api\?\.resume\(\);\s*else\s+api\?\.pause\(\)/);
  assert.match(inlineBattle,/playEntrance:\s*battleView\.playEntrance/);
  assert.match(inlineBattle,/function returnToStory\(\)\s*\{\s*hideInlineCombat\(props\.session\.sourceMessageId\);?\s*\}/);
  assert.match(arena,/await arenaClock\.awake\(\)/);
  assert.match(arena,/if\s*\(paused\.value\)\s*return;\s*opening\.value\s*=\s*false;/);
  assert.ok(combatApp.indexOf('await coliseumStageRef.value?.admit()') < combatApp.indexOf('BossSystem.setDialoguePlaybackPaused(false)'));
  assert.match(combatApp,/await coliseumStageRef\.value\?\.admit\(\)/);

  const entryIndex = source('index.ts');
  assert.match(entryIndex, /reconcileInlineCombatIndices\(\)/);
  assert.doesNotMatch(entryIndex, /if\s*\(isCombatNarrationInProgress\(\)\)\s*return true;/);

  const combatLogSrc = readFileSync(new URL('../src/性斗（Battle Fuck）/combat/combatLog.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(combatLogSrc, /<choices>/i);
  assert.doesNotMatch(combatLogSrc, /<\/?fight\b/i);
  const dossierSrc = source('modules/ShittimOpponentDossier.vue');
  assert.match(dossierSrc, /isManualDuelNotePromptEnabled/);
  assert.match(dossierSrc, /setManualDuelNotePromptEnabled/);
  const settingsSrc = source('phone/terminal/性斗学园脚本/components/pages/SettingsPage.vue');
  assert.match(settingsSrc, /toggleManualDuelNotePromptSetting/);
});

test('MomoTalk scopes the complete midnight selector globally', () => {
  const css = source('phone/terminal/性斗学园脚本/momotalk/components/MomoTalkApp.vue');
  assert.match(css, /:global\(\.theme-midnight \.momotalk-app\)\s*\{/);
  assert.doesNotMatch(css, /:global\(\.theme-midnight\)\s+\.momotalk-app\b/);
});

test('CG unlock store enforces exact matching, scoped keys, and non-resurrecting legacy cleanup', () => {
  const store = source('phone/terminal/shared/cgUnlockStore.ts');
  assert.doesNotMatch(store, /normalizedName\.includes\(/);
  assert.match(store, /UNIQUE_LEGACY_FLAT_KEY_OWNER/);
  assert.match(store, /clearAllCGUnlockRecords/);
  const prefs = source('phone/terminal/shared/localPreferences.ts');
  assert.match(prefs, /LEGACY_CG_MIGRATED_STORAGE_KEY/);
  const cgPage = source('phone/terminal/性斗学园脚本/components/pages/CGPage.vue');
  assert.match(cgPage, /:global\(\.theme-midnight \.cg-page\)\s*\{/);
  assert.doesNotMatch(cgPage, /:global\(\.theme-midnight\)\s+\.cg-/);
});

test('startup init path avoids CDN mvu_zod/compare-versions waterfalls, top-level awaits, and double worldbook saves', () => {
  const schemaEntry = readFileSync(new URL('../性斗学园/变量结构/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(schemaEntry, /testingcf\.jsdelivr\.net\/gh\/StageDog\/tavern_resource\/dist\/util\/mvu_zod\.js/);
  const envCheck = readFileSync(new URL('../src/性斗学园测试版/开局/useAdmissionEnvironmentCheck.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(envCheck, /from\s+['"]compare-versions['"]/);
  assert.match(envCheck, /VARIABLE_INITIALIZED/);
  const maintenanceEntry = readFileSync(new URL('../性斗学园/性斗学园脚本/index.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(maintenanceEntry, /^await\s+(?:enforcePotentialCapOnStartup|migrateLatestPermanentNumericBonuses|normalizeLatestCharacterNames|normalizeLatestBackpackEquipments)\(/m);
  const headlessMaintenance = readFileSync(new URL('../性斗学园/性斗学园脚本/headlessMaintenance.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(headlessMaintenance, /^await\s+/m);
  const wbSync = readFileSync(new URL('../性斗学园/shared/userWorldbookSync.ts', import.meta.url), 'utf8');
  assert.match(wbSync, /if\s*\(!worldbookUpdated\s*&&\s*typeof getWorldbook/);
  const stateRuntime = source('state/runtime.ts');
  assert.doesNotMatch(stateRuntime, /refreshLegacyShittimWorldbookNeed\(true\)/);
  const installer = source('progression/maintenance-installer.ts');
  assert.doesNotMatch(installer, /fetchGzipJson|MAINTENANCE_BUNDLE_URL|generated\/maintenance-bundle/);
  assert.match(installer, /amami-maintenance-runtime/);
  assert.match(installer, /retireDuplicateCharacterScripts/);
  assert.ok(
    installer.indexOf("import(\n    /* webpackChunkName: \"amami-maintenance-runtime\" */ './maintenance-runtime'") <
      installer.indexOf('retireDuplicateCharacterScripts();'),
    'maintenance-installer must load built-in runtime before retiring legacy scripts',
  );
  const schemaRegistrar = source('engine/mvu-schema-registrar.ts');
  assert.match(schemaRegistrar, /installCoreExperienceRuntime\(\)/);
  const auditRunner = source('desktop/jsonpatch-audit-runner.ts');
  assert.match(auditRunner, /runSharedLatestMvuTransaction/);
  assert.match(auditRunner, /else if\s*\(key === '角色基础\.经验值'\)\s*\{/);
  const battleMvuStore = readFileSync(new URL('../src/性斗（Battle Fuck）/shared/mvuStore.ts', import.meta.url), 'utf8');
  assert.match(battleMvuStore, /settleExperience\(mvuData\)/);
});

artifactTest('Plan B built-in maintenance and local schema chunks are emitted cleanly', () => {
  const chunkNames = readdirSync(path.join(dist, 'chunks')).filter(name => name.endsWith('.js'));
  assert.ok(chunkNames.some(name => name.startsWith('amami-maintenance-runtime.')), 'missing amami-maintenance-runtime chunk');
  assert.ok(chunkNames.some(name => name.startsWith('amami-mvu-schema.')), 'missing amami-mvu-schema chunk');
});

test('小夜月静夜 resolves to her Q avatar on each image host', async () => {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.startsWith(app.href) && specifier.startsWith('.') && !path.extname(specifier)) {
        return next(specifier + '.ts', context);
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (url.startsWith(app.href) && url.endsWith('.ts')) {
        const source = stripTypeScriptTypes(readFileSync(new URL(url), 'utf8'), { mode: 'transform' });
        return { format: 'module', source, shortCircuit: true };
      }
      return next(url, context);
    },
  });
  try {
    const { resolveRelationshipAvatarUrls } = await import(new URL('assets/relationship-avatar.ts', app));
    const urls = resolveRelationshipAvatarUrls('小夜月静夜');
    assert.ok(urls.length, 'missing avatar');
    for (const url of urls) assert.match(decodeURIComponent(new URL(url).pathname), /\/llm1\/Q版\/小夜月静夜\.png$/u);
  } finally {
    hooks.deregister();
  }
});

function checkEmoji(file) {
  const content = readFileSync(file, 'utf8');
  const emoji = /\p{Extended_Pictographic}|\p{Regional_Indicator}|[#*0-9]\uFE0F?\u20E3/u.exec(content);
  if (emoji) assert.fail(path.relative(process.cwd(), file) + ':' + content.slice(0, emoji.index).split('\n').length +
    ' contains U+' + emoji[0].codePointAt(0).toString(16).toUpperCase());
}

test('core frontend text contains no literal emoji', () => {
  const roots = [
    app,
    new URL('../src/性斗（Battle Fuck）/', import.meta.url),
    new URL('../src/性斗学园测试版/开局/', import.meta.url),
    new URL('../天赋星盘预览/', import.meta.url),
  ];
  for (const rootUrl of roots) {
    const rootPath = fileURLToPath(rootUrl);
    for (const file of readdirSync(rootPath, { recursive: true, withFileTypes: true })) {
      const rel = path.relative(rootPath, path.join(file.parentPath, file.name)).replace(/\\/g, '/');
      if (rel.startsWith('docs/') || rel.startsWith('node_modules/') || rel.startsWith('dist/')) continue;
      if (file.isFile() && /\.(?:vue|[cm]?[jt]sx?|s?css|html|json)$/i.test(file.name)) {
        checkEmoji(path.join(file.parentPath, file.name));
      }
    }
  }
  const extraFiles = [
    new URL('../性斗学园/性斗学园脚本/headlessMaintenance.ts', import.meta.url),
    new URL('../性斗学园/shared/cgUnlockFactory.ts', import.meta.url),
    new URL('../性斗学园/shared/avatarVariationCore.ts', import.meta.url),
    new URL('../性斗学园/shared/mvuSchemaRegistrar.ts', import.meta.url),
  ];
  for (const extraUrl of extraFiles) {
    checkEmoji(fileURLToPath(extraUrl));
  }
});

artifactTest('the first-render JavaScript groups fit their byte budgets', () => {
  const entry = path.join(dist, 'index.js');
  const runtime = readFileSync(entry, 'utf8');
  const chunkDir = path.join(dist, 'chunks');
  const chunks = readdirSync(chunkDir).filter(name => name.endsWith('.js')).map(name => {
    const file = path.join(chunkDir, name);
    const ids = readFileSync(file, 'utf8').match(/\b__webpack_esm_ids__\s*=\s*(\[[\d,\s]+\])/);
    assert.ok(ids, 'missing webpack chunk IDs in ' + name);
    return { name, ids: JSON.parse(ids[1]), bytes: statSync(file).size };
  });
  // Read the loader groups from this release. Each group also contains IDs for CSS-only chunks.
  const load = String.raw`[\w$]+\.e\(\s*\d+\s*\)`;
  const groupPattern = new RegExp(String.raw`Promise\.all\(\s*\[\s*${load}(?:\s*,\s*${load})*\s*\]\s*\)|${load}`, 'g');
  const groups = Array.from(runtime.matchAll(groupPattern), ([call]) =>
    Array.from(call.matchAll(/\.e\(\s*(\d+)\s*\)/g), match => Number(match[1])));
  const startup = Array.from(runtime.matchAll(/\.O\(\s*(?:void\s+0|undefined|0),\s*(\[[\d,\s]+\])\s*,/g),
    match => JSON.parse(match[1])).flat();

  // W4 raw-byte baselines were 499,974 for desktop and 456,127 for mobile.
  for (const [layout, budget] of [['desktop-app', 510_000], ['mobile-app', 465_000]]) {
    const chunk = chunks.find(file => file.name.startsWith(layout + '.'));
    assert.ok(chunk, 'missing ' + layout);
    const matching = groups.filter(ids => chunk.ids.some(id => ids.includes(id)));
    assert.ok(matching.length, 'missing loader group for ' + layout);
    const ids = new Set([...startup, ...matching.flat()]);
    const files = chunks.filter(file => file.ids.some(id => ids.has(id)));
    assert.ok(!files.some(file => file.name.startsWith('tide-film.')), layout + ' loads the stage film eagerly');
    const bytes = files.reduce((sum, file) => sum + file.bytes, statSync(entry).size);
    console.info('[V1.99]',layout,bytes,'B',files.length+1,'JS');
    assert.equal(files.length+1,3,'the first render uses the entry plus two chunks');
    assert.ok(!files.some(file => /^(inline-battle|battle|three-intro-runtime)\./.test(file.name)),layout+' contains an eager arena dependency');
    assert.ok(bytes <= budget, layout + ' ' + bytes + ' B > ' + budget + ' B (index.js, ' +
      files.map(file => file.name).join(', ') + ')');
  }
});

artifactTest('the stage film and still are published as separate assets', () => {
  const dir = path.join(dist, 'chunks');
  const film = readdirSync(dir).find(name => /^tide-film\..*\.js$/.test(name));
  assert.ok(film, 'missing stage film chunk');
  const player = readFileSync(path.join(dir, film), 'utf8');
  for (const name of ['amami-tide.webm', 'amami-tide.webp']) {
    const payload = 'payloads/' + name;
    assert.ok(player.includes(payload), 'player missing reference to ' + payload);
    const media = readFileSync(new URL('stage/' + name, app));
    assert.ok(media.length && readFileSync(path.join(dist, payload)).equals(media), 'incorrect ' + payload);
  }
});

artifactTest('the compiled MomoTalk midnight variables follow its daytime variables', () => {
  const dir = path.join(dist, 'phone/styles');
  const sheets = readdirSync(dir).filter(name => name.endsWith('.css')).map(name => readFileSync(path.join(dir, name), 'utf8'));
  const day = /(?:^|[{}])\s*\.momotalk-app\[data-v-[\w-]+\]\s*\{/g;
  const midnight = /(?:^|[{}])\s*\.theme-midnight\s+\.momotalk-app\s*\{/;
  const owners = sheets.filter(css => css.search(day) >= 0);
  assert.ok(owners.length, 'missing scoped MomoTalk root');
  for (const css of owners) {
    const lastDay = Array.from(css.matchAll(day)).at(-1).index;
    assert.ok(css.search(midnight) > lastDay, 'midnight root must follow the scoped root');
  }
});

artifactTest('published maintenance scripts contain no literal emoji', () => {
  const dir = path.join(dist, 'maintenance');
  const files = readdirSync(dir).filter(name => name.endsWith('.js'));
  assert.ok(files.length, 'missing maintenance script');
  for (const name of files) checkEmoji(path.join(dir, name));
});

test('image preload manifest covers core campus map, Arona COT, player defaults, and new chibi avatars', () => {
  const bin = readFileSync(new URL('assets/generated/image-preload-manifest.bin', app));
  const data = JSON.parse(gunzipSync(bin).toString('utf8'));
  const decodedPaths = new Set(
    data.r.map(([, prefixIdx, tail]) => decodeURIComponent(new URL(data.p[prefixIdx] + tail).pathname)),
  );
  const requiredSnippets = [
    '/天海校园地图.png',
    '/阿洛娜COT.png',
    '/男主_黑西装校服_普通学生.png',
    '/女主.png',
    '/伊甸恋Q版.png',
    '/墨柒Q版.png',
    '/风Q版.png',
    '/阿洛娜Q版.png',
    '/普拉娜_Q版立绘_v1.png',
    '/黑法老奈亚拉托提普Q版.png',
  ];
  for (const snippet of requiredSnippets) {
    assert.ok(
      Array.from(decodedPaths).some(p => p.endsWith(snippet)),
      'image-preload-manifest.bin missing expected asset: ' + snippet,
    );
  }
});

test('battle and opening sources drop blocking Google Fonts and external noise SVG', () => {
  const combatScss = readFileSync(new URL('../src/性斗（Battle Fuck）/combat/index.scss', import.meta.url), 'utf8');
  assert.doesNotMatch(combatScss, /fonts\.googleapis\.com/i);
  const floatingShapes = readFileSync(
    new URL('../src/性斗学园测试版/开局/components/FloatingShapes.vue', import.meta.url),
    'utf8',
  );
  assert.doesNotMatch(floatingShapes, /grainy-gradients\.vercel\.app/i);
});

test('Arena 39 previews are read-only and the session owns turn handoffs and the active projector', () => {
  const battle = name => readFileSync(new URL('../src/性斗（Battle Fuck）/combat/'+name, import.meta.url),'utf8');
  const runtime=battle('app.vue');
  const stage=battle('components/P3RColiseumStage.vue');
  const engine=battle('arena39/ArenaView.vue');
  const controls=battle('arena39/CommandOrbit.vue');
  const preview=battle('combatPlayerAttack.ts').split('function forecastPlayerAttack(')[1].split('export function')[0];
  assert.match(preview,/forecastAttack\(/);
  assert.doesNotMatch(preview,/createPlayerAttackPreparation|Math\.random|processTalentOnAttack/);
  assert.match(runtime,/await decrementBackpackItem\(item\.id\)/);
  assert.match(runtime,/createBattleSession\(/);
  assert.match(runtime,/<P3RColiseumStage/);
  assert.doesNotMatch(runtime,/setInterval\(|window\.setTimeout\(/);
  assert.match(runtime,/resolveDeviceMode\(window\)\s*===\s*'phone'/);
  assert.match(source('battle/InlineBattleView.vue'), /props\.session\.design\s*\?\?\s*\(battleView\.phone\s*\?\s*'stellar'/);
  assert.match(source('battle/inline-session.ts'), /phone\s*=\s*resolveHostDeviceMode\(\)\s*===\s*'phone'/);
  assert.match(source('battle/inline-session.ts'), /session\.entrancePending\s*&&\s*!phone/);
  assert.match(source('battle/battle-renderer.ts'), /playEntrance:\s*!phone/);
  assert.match(runtime, /initialEmbeddedContext\?\.playEntrance\s*\?\?\s*!phone/);
  assert.match(stage, /opening\s*=\s*ref\(props\.playEntrance\)/);
  assert.match(stage,/<CommandOrbit/);
  assert.match(stage,/<BroadcastDesk/);
  assert.match(stage,/<FighterDossier/);
  assert.doesNotMatch(battle('arena39/duelReading.ts'),/Math\.random|processTalentOnAttack/);
  assert.match(controls,/<OrbitRail/);
  assert.match(controls,/<StarMedallion/);
  assert.match(controls,/browsing\.value/);
  assert.match(stage,/<ArenaIntro/);
  assert.match(battle('arena39/ArenaIntro.vue'), /<EntryLaunch v-if="beat === 'release' && plan\.cinematic"/);
  assert.doesNotMatch(stage, /战斗音量|恢复音量|混音|静音/);
  for (const player of ['arena39/ArenaIntro.vue', 'arena39/EdenScreen.vue']) {
    const clips = battle(player).match(/<video\b[\s\S]*?\/>/g);
    assert.ok(clips?.length && clips.every(clip => /\smuted\s/.test(clip)), player + ' must stay muted');
  }
  assert.match(engine,/retainImage/);
  assert.match(engine,/createProjector\(/);
  assert.match(engine,/createPortraitSwitch\(/);
  assert.match(engine,/<CrownTicker/);
  assert.match(battle('announcer/CrownTicker.vue'),/pauseAnimations\(\)/);
  assert.match(battle('arena39/projector.ts'),/renderer\.dispose\(\)/);
  assert.match(battle('arena39/projector.ts'),/arenaClock\.paused\.value/);
  assert.match(battle('arena39/OrbitRail.vue'),/setPointerCapture\(/);
  assert.equal((engine.match(/<canvas\b/g)??[]).length,1);
  assert.match(controls,/setPointerCapture\(/);
  assert.match(controls,/pointercancel=/);
  assert.match(controls,/command\.kind\s*===\s*['"]skill['"]/);
  assert.match(battle('arena39/clock.ts'),/clearTimeout\(/);
  assert.doesNotMatch(battle('bossSystem.ts'),/setInterval\(/);
  assert.doesNotMatch(source('battle/InlineBattleView.vue'),/<BattleEntrance\b/);
});

const audioSource = /\b(?:webkitAudioContext|AudioContext)\b|new\s+Audio\(|<audio\b|data:audio\//;
artifactTest('Frame and standalone use the correct camera sets, with no video embedded in the single HTML.',t=>{
  const standalone=new URL('../dist/性斗（Battle Fuck）/index.html',import.meta.url);
  const html=existsSync(standalone)?readFileSync(standalone,'utf8'):undefined;
  if(html !== undefined){
    t.diagnostic('Standalone battle '+Buffer.byteLength(html)+' bytes. 2 MiB is a reference for the standalone version.');
    assert.doesNotMatch(html,/approach-(?:tall-)?(?:day|night|dusk)\.webm|last-star\.webm|payloads\/(?:court|entry|dome)-/);
    assert.doesNotMatch(html,/data:video\//);
    assert.ok(!audioSource.test(html), 'Standalone battle must stay silent');
    assert.ok((html.match(/data:image\/avif;base64,/g)??[]).length >= 8, 'four compact views, two bundled portraits and two device close-ups');
  }
  const cameras=['dome','entry','court'];
  let sourceBytes=0;
  for (const name of ['dome', 'court-day', 'court-dusk', 'court-night']) {
    const compact=new URL('../src/性斗（Battle Fuck）/combat/arena39/shots/'+name+'-sm.avif',import.meta.url);
    const plate=readFileSync(compact);
    sourceBytes+=plate.length;
    assert.equal(plate.toString('ascii',4,12),'ftypavif',name+' is not AVIF');
    if(html !== undefined) assert.ok(html.includes('data:image/avif;base64,'+plate.toString('base64')),'wrong embedded plate for '+name);
    assert.ok(!existsSync(path.join(dist,'battle','payloads',name+'-sm.avif')));
  }
  for(const name of cameras){
    for(const phase of ['day','dusk','night']){
      assert.ok(existsSync(path.join(dist,'battle','payloads',name+'-'+phase+'.webp')));
    }
  }
  t.diagnostic('Standalone arena images '+sourceBytes+' bytes');
  for (const period of ['day','dusk','night']) {
    for (const cut of ['approach-', 'approach-tall-']) {
      const name = cut + period + '.webm';
      const original = readFileSync(new URL('../src/性斗（Battle Fuck）/combat/arena39/shots/'+name, import.meta.url));
      assert.ok(readFileSync(path.join(dist,'battle','payloads',name)).equals(original), 'wrong camera sequence '+name);
    }
  }
  assert.ok(existsSync(path.join(dist,'battle','payloads','last-star.webm')));
});

artifactTest('built battle and opening bundles avoid blocking Google Fonts and reuse embedded Three.js', () => {
  const battleDir = path.join(dist, 'battle');
  let sawThreeRuntimeReuse = false;
  for (const file of readdirSync(battleDir, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !/\.(?:js|css)$/i.test(file.name)) continue;
    const text = readFileSync(path.join(file.parentPath, file.name), 'utf8');
    assert.ok(!audioSource.test(text), 'Audio in battle artifact ' + file.name);
    assert.doesNotMatch(text, /fonts\.googleapis\.com/i, 'battle artifact still references fonts.googleapis.com: ' + file.name);
    if (file.name.endsWith('.js') && text.includes('threeRuntimeUrl')) sawThreeRuntimeReuse = true;
  }
  assert.ok(sawThreeRuntimeReuse, 'battle JS artifact should read embedded threeRuntimeUrl before CDN fallback');

  const openingDir = path.join(dist, 'opening');
  for (const file of readdirSync(openingDir, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith('.js')) continue;
    const text = readFileSync(path.join(file.parentPath, file.name), 'utf8');
    assert.doesNotMatch(text, /grainy-gradients\.vercel\.app/i, 'opening JS still references external noise.svg: ' + file.name);
  }
});
