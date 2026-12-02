import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack';
import { watch as watchFiles } from 'chokidar';
import { createEntryConfig } from '../webpack.config.ts';
import {
  buildCrossDistance,
  compile,
  DEFAULT_TARGET,
  entryNameForTarget,
  projectRoot as root,
  resolveReleaseRoot,
  resolveStagingDir,
  watchCrossDistance,
} from './build-cross-distance.mjs';
import { buildNarrativeMaintenance, watchNarrativeMaintenance } from './build-narrative-maintenance.mjs';
import { buildNarrativeOpening, watchNarrativeOpening } from './build-narrative-opening.mjs';
import { buildNarrativePhone, watchNarrativePhone } from './build-narrative-phone.mjs';

export async function prepareNarrativeAssets(watching = false, target = DEFAULT_TARGET) {
  const staging = resolveStagingDir(target);
  const watchers = [];
  function generate(script, ...args) {
    const inputs = path.join(
      staging,
      path.basename(path.dirname(script)) + '-' + path.basename(script) + '-inputs.json',
    );
    const run = () =>
      execFileSync(process.execPath, [path.join(root, script), '--frontend=' + target, ...args], {
        stdio: 'inherit',
        env: watching ? { ...process.env, NARRATIVE_WATCH_INPUTS: inputs } : process.env,
      });
    run();
    if (!watching) return;
    const files = () => JSON.parse(fs.readFileSync(inputs, 'utf8'));
    const watcher = watchFiles(files(), { ignoreInitial: true });
    let timer;
    watcher.on('all', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          run();
          watcher.add(files());
        } catch (error) {
          console.error(error);
        }
      }, 200);
    });
    watchers.push({
      close() {
        clearTimeout(timer);
        return watcher.close();
      },
    });
  }

  async function buildPart(build, watch) {
    if (!watching) return build();
    const watcher = await watch();
    watchers.push(watcher);
    return watcher.ready;
  }

  fs.mkdirSync(staging, { recursive: true });
  generate('tools/sync-narrative-core-data.mjs', '--binary-payload', '--split-payload');
  generate('tools/build-narrative-preload-manifest.mjs', '--binary-payload');
  generate('天赋星盘预览/build.mjs', '--embed', '--native-embed', '--staging=' + staging);
  await Promise.all([
    buildPart(
      () => buildCrossDistance(true, target),
      () => watchCrossDistance(() => {}, target),
    ).then(() =>
      buildPart(
        () => buildNarrativePhone(target),
        () => watchNarrativePhone(() => {}, target),
      ),
    ),
    buildPart(
      () => buildNarrativeOpening(true, target),
      () => watchNarrativeOpening(() => {}, target),
    ),
    buildPart(
      () => buildNarrativeMaintenance(target),
      () => watchNarrativeMaintenance(() => {}, target),
    ),
  ]);

  return watchers;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target =
    process.argv.find(arg => arg.startsWith('--frontend='))?.slice('--frontend='.length) ?? DEFAULT_TARGET;
  const staging = resolveStagingDir(target);
  const releaseRoot = resolveReleaseRoot(target);
  const watching = process.argv.includes('--watch');
  const watchers = await prepareNarrativeAssets(watching, target);
  const config = createEntryConfig(entryNameForTarget(target), 'main');
  config.mode = 'production';
  config.output.path = releaseRoot;
  config.performance = { hints: false };
  if (watching) {
    const liveStateDirectory = path.join(root, '.codex-artifacts/tavern-live-preview');
    fs.mkdirSync(liveStateDirectory, { recursive: true });
    fs.writeFileSync(path.join(liveStateDirectory, 'watch.pid'), String(process.pid));
    const { startLivePreview } = await import('./tavern-live-preview/server.mjs');
    await startLivePreview({
      config,
      webpack,
      legacyTargets: ['正文前端V1.98-fork', '正文前端V1.98', '正文前端V1.97'],
      sourceProjects: [
        'src/' + target,
        'src/性斗（Battle Fuck）',
        'src/性斗学园测试版/开局',
        'src/性斗学园测试版/shared',
        '性斗学园/性斗学园脚本',
        '性斗学园/shared',
      ],
      onClose: () => Promise.all(watchers.map(watcher => watcher.close())),
    });
  } else {
    await compile(config, stats => {
      fs.accessSync(path.join(releaseRoot, 'index.js'));
      const groups = Object.fromEntries(
        [...stats.compilation.namedChunkGroups].map(([name, group]) => [name, group.getFiles()]),
      );
      fs.writeFileSync(path.join(staging, 'main-groups.json'), JSON.stringify(groups, null, 2));
    });
  }
}
