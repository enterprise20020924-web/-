import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack';
import ts from 'typescript';
import { createEntryConfig } from '../webpack.config.ts';
import {
  buildCrossDistance,
  compile,
  DEFAULT_TARGET,
  entryNameForTarget,
  narrativeTargetReplacementPlugin,
  projectRoot as root,
  recordRelease,
  releaseGroup,
  resolveReleaseRoot,
  resolveStagingDir,
  stageConfig,
} from './build-cross-distance.mjs';
import { buildMomoEventChunks, getEventInputs } from './build-momotalk-events-chunks.mjs';

const spec = file => JSON.stringify(file.replaceAll('\\', '/'));

function adapter(inputDir, name, code) {
  fs.mkdirSync(inputDir, { recursive: true });
  const file = path.join(inputDir, name + '.mjs');
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== code) fs.writeFileSync(file, code);
  return file;
}

function createPhoneConfig(target = DEFAULT_TARGET) {
  const stagingDir = resolveStagingDir(target);
  const narrative = path.join(root, 'src', target);
  const terminal = path.join(narrative, 'phone/terminal');
  const feature = path.join(terminal, '性斗学园脚本');
  const input = path.join(stagingDir, 'entries');
  const eventInputs = getEventInputs(target);
  const makeAdapter = (name, code) => adapter(input, name, code);

  const config = stageConfig(createEntryConfig(entryNameForTarget(target), 'phone'), 'phone', stagingDir);
  const catalog = spec(path.join(feature, 'momotalk/data/eventCatalog.ts'));
  config.name = 'narrative-phone';
  config.entry = {
    phone: makeAdapter(
      'phone',
      [
        'export { mountPhone, mountDockedPhone } from ' + spec(path.join(terminal, 'entry.ts')),
        'export { registerStyleRoot } from ' + spec(path.join(narrative, 'engine/style-sync.ts')),
        'export { configureMomoEvents } from ' + catalog,
      ].join('\n'),
    ),
  };
  const listCatalog = makeAdapter(
    'phone-event-index',
    'export * from ' + catalog + '\nexport { loadMomoEventIndex as loadMomoEventCatalog } from ' + catalog,
  );
  const wrappers = new Map();
  for (const [name, prop] of [
    ['MomoInvitationHub', 'evaluation'],
    ['MomoChatView', 'invitations'],
  ]) {
    wrappers.set(
      './' + name + '.vue',
      makeAdapter(
        name,
        [
          'import View from ' + spec(path.join(feature, 'momotalk/components', name + '.vue')),
          'import { withMomoRoleDetails } from ' + catalog,
          'export default withMomoRoleDetails(View, ' + JSON.stringify(prop) + ')',
        ].join('\n'),
      ),
    );
  }
  const cg = makeAdapter(
    'phone-cg',
    `const cg = await import(/* webpackIgnore: true */ __webpack_public_path__ + '../' + __BATTLE_CG__);
export const { CG_CONFIGS, getCGConfigByCharacter, selectCGEvent } = cg;`,
  );
  const battleManifest = path.join(stagingDir, 'battle.json');
  const client = spec(path.join(feature, 'phone/novelAiImageClient.ts'));
  const imageClient = makeAdapter(
    'phone-images',
    ['generateNovelAiImage', 'testNovelAiImageConnection']
      .map(
        name =>
          `export async function ${name}(...args) { return (await import(/* webpackChunkName: "phone-images" */ ${client})).${name}(...args) }`,
      )
      .join('\n'),
  );
  const promptService = makeAdapter(
    'phone-prompt-service',
    [
      'import { momoChatStore } from ' + spec(path.join(feature, 'momotalk/store/momoStorage.ts')),
      'import { buildActiveInvitationPromptInjection } from ' +
        spec(path.join(feature, 'momotalk/services/invitationBridge.ts')),
      'let service;',
      'export const backstreetService = {',
      '  invalidateMainScene() { service?.invalidateMainScene(); },',
      '  async buildMainChatInjection(messages) {',
      '    await momoChatStore.ensureReady();',
      '    const counts = momoChatStore.getPromptThreadCounts();',
      '    if (!counts.private && !counts.group) return buildActiveInvitationPromptInjection();',
      '    service ??= (await import(/* webpackChunkName: "phone-backstreet" */ ' +
        spec(path.join(feature, 'phone/backstreetService.ts')) +
        ')).backstreetService;',
      '    return service.buildMainChatInjection(messages);',
      '  }',
      '};',
    ].join('\n'),
  );
  const inheritedExternals = config.externals;
  config.externals = (data, callback) => {
    if (data.request === 'fflate') return callback(null, 'import https://testingcf.jsdelivr.net/npm/fflate/+esm');
    if (data.request === 'jsonrepair') return callback();
    return inheritedExternals(data, callback);
  };
  config.module.rules.unshift({
    test: /momotalk[\\/]store[\\/]momoStorage\.ts$/,
    enforce: 'pre',
    loader: fileURLToPath(import.meta.url),
  });
  const replacement = narrativeTargetReplacementPlugin(target);
  if (replacement) config.plugins.push(replacement);
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(/^\.\.\/data\/eventCatalog$/, listCatalog),
    new webpack.NormalModuleReplacementPlugin(/^\.\/backstreetService$/, resource => {
      if (resource.contextInfo.issuer === path.join(feature, 'phone/mainPromptInjector.ts'))
        resource.request = promptService;
    }),
    new webpack.DefinePlugin({
      __MOMO_BROWSER__: true,
      __MOMO_STATS__: webpack.DefinePlugin.runtimeValue(
        () => JSON.stringify(JSON.parse(fs.readFileSync(eventInputs[0], 'utf8')).stats),
        [eventInputs[0]],
      ),
      __BATTLE_CG__: webpack.DefinePlugin.runtimeValue(
        () => JSON.stringify(JSON.parse(fs.readFileSync(battleManifest, 'utf8')).cg),
        [battleManifest],
      ),
    }),
    new webpack.NormalModuleReplacementPlugin(/^\.\/(MomoInvitationHub|MomoChatView)\.vue$/, resource => {
      if (resource.context === path.join(feature, 'momotalk/components'))
        resource.request = wrappers.get(resource.request);
    }),
    new webpack.NormalModuleReplacementPlugin(/^\.\/novelAiImageClient$/, imageClient),
    new webpack.NormalModuleReplacementPlugin(/性斗（Battle Fuck）[\\/]combat[\\/]data[\\/]cgConfig$/, cg),
    new webpack.NormalModuleReplacementPlugin(/generated[\\/]amami-vector-data(?:\.ts)?$/, resource => {
      resource.request = path.join(narrative, 'vector/embedded-amami-vector-data.ts');
    }),
    compiler =>
      compiler.hooks.thisCompilation.tap('MomoTalkEvents', compilation => {
        for (const file of eventInputs) compilation.fileDependencies.add(file);
        compilation.hooks.processAssets.tap(
          { name: 'MomoTalkEvents', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONAL },
          () => {
            const { directory, assets } = buildMomoEventChunks(target);
            for (const [name, bytes] of assets)
              compilation.emitAsset(directory + '/' + name, new webpack.sources.RawSource(bytes));
          },
        );
      }),
  );
  return config;
}

function publishPhone(stats, target = DEFAULT_TARGET) {
  const index = stats.compilation.getAssets().find(asset => asset.name.endsWith('/events.idx')).name;
  return recordRelease(
    stats,
    'phone',
    { page: releaseGroup(stats, 'phone', 'phone'), index: 'phone/' + index },
    resolveStagingDir(target),
  );
}
export const buildNarrativePhone = (target = DEFAULT_TARGET) =>
  compile(createPhoneConfig(target), stats => publishPhone(stats, target));
export const watchNarrativePhone = (onBuilt = () => {}, target = DEFAULT_TARGET) =>
  compile(createPhoneConfig(target), stats => onBuilt(publishPhone(stats, target)), true);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv.find(arg => arg.startsWith('--frontend='))?.slice('--frontend='.length) ?? DEFAULT_TARGET;
  const stagingDir = resolveStagingDir(target);
  await buildCrossDistance(true, target);
  const manifest = await buildNarrativePhone(target);
  for (const file of ['battle', 'phone']) {
    const release = file === 'phone' ? manifest : JSON.parse(fs.readFileSync(path.join(stagingDir, 'battle.json')));
    for (const name of release.files) {
      const destination = path.join(resolveReleaseRoot(target), file, name);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.copyFileSync(path.join(stagingDir, file, name), destination);
    }
  }
}

// The legacy world-book decoder is private to the asynchronous migration loop in the shared store.
export default function legacyParserLoader(source) {
  const file = ts.createSourceFile(this.resourcePath, source, ts.ScriptTarget.Latest, true);
  const parserImport = file.statements.find(
    node => ts.isImportDeclaration(node) && node.moduleSpecifier.text.endsWith('/xmlToolCall'),
  );
  const helper = file.statements.find(node => ts.isFunctionDeclaration(node) && node.name.text === 'parseWrappedJson');
  function migrationLoop(node) {
    if (ts.isForOfStatement(node) && node.expression.getText(file) === 'entries') return node;
    return ts.forEachChild(node, migrationLoop);
  }
  const loop = migrationLoop(file).getStart(file);
  const lazy =
    'const { parseJsonBlock } = await import(/* webpackChunkName: "phone-json" */ ' +
    parserImport.moduleSpecifier.getText(file) +
    ');\n';
  return (
    source.slice(0, parserImport.getStart(file)) +
    source.slice(parserImport.end, helper.getStart(file)) +
    source.slice(helper.end, loop) +
    lazy +
    helper.getText(file) +
    '\n' +
    source.slice(loop)
  );
}
