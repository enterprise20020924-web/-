import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import webpack from 'webpack';
import { createEntryConfig } from '../webpack.config.ts';

export const DEFAULT_TARGET = '正文前端V1.99';
export const projectRoot = path.resolve(import.meta.dirname, '..');

export function resolveStagingDir(target = DEFAULT_TARGET) {
  return target === DEFAULT_TARGET
    ? path.join(projectRoot, '.codex-artifacts/narrative-v199')
    : path.join(projectRoot, '.codex-artifacts/narrative', target);
}

export function resolveReleaseRoot(target = DEFAULT_TARGET) {
  return path.join(projectRoot, 'dist', target);
}

export function entryNameForTarget(target = DEFAULT_TARGET) {
  return 'src__' + target.replace(/[\\/]+/g, '__') + '__index';
}

export function narrativeTargetReplacementPlugin(target = DEFAULT_TARGET) {
  if (target === DEFAULT_TARGET) return null;
  return new webpack.NormalModuleReplacementPlugin(/正文前端V1\.99(?=[\\/])/, resource => {
    resource.request = resource.request.replace(/正文前端V1\.99(?=[\\/])/, target);
  });
}

export const staging = resolveStagingDir(DEFAULT_TARGET);
export const releaseRoot = resolveReleaseRoot(DEFAULT_TARGET);

export function stageConfig(config, name, stagingDir = staging) {
  config.mode = 'production';
  config.devtool = false;
  config.output = {
    ...config.output,
    path: path.join(stagingDir, name),
    publicPath: 'auto',
    clean: false,
    filename: '[name].[contenthash:12].js',
    chunkFilename: '[name].[contenthash:12].js',
    module: true,
    chunkFormat: 'module',
    chunkLoading: 'import',
  };
  config.performance = { hints: false };
  return config;
}

export function releaseGroup(stats, name, prefix) {
  const group = stats.compilation.entrypoints.get(name);
  const files = group.getFiles();
  const relative = file => prefix + '/' + file;
  return {
    entry: relative([...group.getEntrypointChunk().files].find(file => file.endsWith('.js'))),
    css: (name === 'opening' || name === 'battle' ? stats.compilation.getAssets().map(asset => asset.name) : files)
      .filter(file => file.endsWith('.css'))
      .map(relative),
  };
}

export function recordRelease(stats, name, entries, stagingDir = staging) {
  const files = stats.compilation.getAssets().map(asset => asset.name);
  const manifest = { files, ...entries };
  const destination = path.join(stagingDir, name + '.json');
  const bytes = JSON.stringify(manifest);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  if (!fs.existsSync(destination) || fs.readFileSync(destination, 'utf8') !== bytes) {
    const next = destination + '.' + process.pid + '.tmp';
    fs.writeFileSync(next, bytes);
    fs.renameSync(next, destination);
  }
  return manifest;
}

export async function compile(config, onBuilt, watch = false) {
  const compiler = webpack(config);
  let firstResolve, firstReject;
  const ready = new Promise((resolve, reject) => {
    firstResolve = resolve;
    firstReject = reject;
  });
  function done(error, stats) {
    try {
      if (error || stats.hasErrors())
        throw error ?? new Error(stats.toString({ all: false, errors: true, errorDetails: true }));
      console.info(stats.toString({ all: false, assets: true, timings: true, warnings: true, assetsSpace: 8 }));
      firstResolve(onBuilt?.(stats));
    } catch (cause) {
      if (watch) console.error(cause);
      firstReject(cause);
    }
  }
  if (watch) {
    const watcher = compiler.watch({ aggregateTimeout: 250 }, done);
    return {
      ready,
      close: () => new Promise((resolve, reject) => watcher.close(error => (error ? reject(error) : resolve()))),
    };
  }
  compiler.run(done);
  try {
    return await ready;
  } finally {
    await new Promise((resolve, reject) => compiler.close(error => (error ? reject(error) : resolve())));
  }
}

export function createCrossDistanceConfig(embedded = false, target = DEFAULT_TARGET) {
  const config = createEntryConfig('src__性斗（Battle Fuck）__index', embedded ? 'frame' : 'standalone');
  config.mode = 'production';
  config.performance = { hints: false };
  if (!embedded) return config;
  const stagingDir = resolveStagingDir(target);
  stageConfig(config, 'battle', stagingDir);
  const entriesDir = path.join(stagingDir, 'entries');
  fs.mkdirSync(entriesDir, { recursive: true });
  const cgEntry = path.join(entriesDir, 'cg-config-entry.mjs');
  const cgSource = JSON.stringify(
    path.join(projectRoot, 'src/性斗（Battle Fuck）/combat/data/cgConfig.ts').replaceAll('\\', '/'),
  );
  const cgEntryCode = `export * from ${cgSource};\n`;
  if (!fs.existsSync(cgEntry) || fs.readFileSync(cgEntry, 'utf8') !== cgEntryCode) {
    fs.writeFileSync(cgEntry, cgEntryCode);
  }
  config.entry = {
    battle: config.entry,
    'cg-config': cgEntry,
  };
  const replacement = narrativeTargetReplacementPlugin(target);
  if (replacement) config.plugins.push(replacement);
  config.optimization.splitChunks = {
    chunks: 'all',
    minSize: 0,
    cacheGroups: {
      default: false,
      defaultVendors: false,
      cgData: {
        name: 'cg-data',
        test: /[\\/]combat[\\/](?:data[\\/]cgConfig|enemyDatabase)\.ts$/,
        chunks: 'all',
        enforce: true,
        usedExports: false,
      },
      sharedByConsumers: { name: false, minChunks: 2, reuseExistingChunk: true },
    },
  };
  return config;
}

function publishBattle(stats, target = DEFAULT_TARGET) {
  return recordRelease(
    stats,
    'battle',
    {
      page: releaseGroup(stats, 'battle', 'battle'),
      cg: releaseGroup(stats, 'cg-config', 'battle').entry,
    },
    resolveStagingDir(target),
  );
}

export const buildCrossDistance = (embedded = false, target = DEFAULT_TARGET) =>
  compile(
    createCrossDistanceConfig(embedded, target),
    embedded ? stats => publishBattle(stats, target) : undefined,
  );
export const watchCrossDistance = (onBuilt = () => {}, target = DEFAULT_TARGET) =>
  compile(
    createCrossDistanceConfig(true, target),
    stats => onBuilt(publishBattle(stats, target)),
    true,
  );

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv.find(arg => arg.startsWith('--frontend='))?.slice('--frontend='.length) ?? DEFAULT_TARGET;
  await buildCrossDistance(process.argv.includes('--embed'), target);
}
