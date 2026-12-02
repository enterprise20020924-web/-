import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const ignoredSegments = new Set(['node_modules', 'dist', 'build', '.vite', 'coverage', '_backups']);

function isIgnoredSourcePath(file) {
  return file
    .split(/[\\/]/)
    .some(
      segment =>
        ignoredSegments.has(segment) || segment.includes('备份') || segment.toLowerCase().includes('backup'),
    );
}

function commonPath(lhs, rhs) {
  const lhsParts = lhs.split(path.sep);
  const rhsParts = rhs.split(path.sep);
  for (let i = 0; i < Math.min(lhsParts.length, rhsParts.length); i++) {
    if (lhsParts[i] !== rhsParts[i]) return lhsParts.slice(0, i).join(path.sep);
  }
  return lhsParts.join(path.sep);
}

export function discoverActiveEntries(respectNoCi = process.env.CI === 'true') {
  const files = [];
  for (const file of fs.globSync('src/**/index.{ts,tsx,js,jsx}', { cwd: root })) {
    if (isIgnoredSourcePath(file)) continue;
    const dir = path.dirname(file);
    let handled = false;
    for (let i = 0; i < files.length; i++) {
      const existingDir = path.dirname(files[i]);
      const common = commonPath(existingDir, dir);
      if (common === existingDir) {
        handled = true;
        break;
      }
      if (common === dir) {
        files.splice(i, 1, file);
        handled = true;
        break;
      }
    }
    if (!handled) files.push(file);
  }
  const activeFiles = respectNoCi
    ? files.filter(file => !fs.readFileSync(path.join(root, file), 'utf8').includes('@no-ci'))
    : files;
  return activeFiles
    .map(file => {
      const target = path.dirname(file).replace(/^[^\\/]+[\\/]/, '').replaceAll('\\', '/');
      const source = fs.readFileSync(path.join(root, file), 'utf8');
      const styleSync = path.join(root, path.dirname(file), 'engine/style-sync.ts');
      const isV199 =
        source.includes('@narrative-v199') ||
        (fs.existsSync(styleSync) && fs.readFileSync(styleSync, 'utf8').includes('narrativeSheets'));
      return { file: file.replaceAll('\\', '/'), target, isV199 };
    })
    .sort((a, b) => a.target.localeCompare(b.target));
}

function changedFilesBetween(beforeSha, afterSha) {
  const output = execFileSync(
    'git',
    ['-c', 'core.quotepath=false', 'diff', '--name-only', beforeSha, afterSha],
    { cwd: root, encoding: 'utf8' },
  );
  return output
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean);
}

const GLOBAL_BUILD_FILES = new Set([
  'package.json',
  'pnpm-lock.yaml',
  'tsconfig.json',
  'postcss.config.js',
  'tailwind.css',
]);

const V199_SHARED_PREFIXES = [
  'tools/',
  '天赋星盘预览/',
  '性斗学园/',
  'src/性斗（Battle Fuck）/',
  'src/性斗学园测试版/',
];

const V199_SHARED_FILES = new Set(['webpack.config.ts', '.github/workflows/bundle.yaml']);

function selectTargets() {
  const entries = discoverActiveEntries();
  const byTarget = new Map(entries.map(entry => [entry.target, entry]));
  const v199Targets = entries.filter(entry => entry.isV199).map(entry => entry.target);

  const manualRaw = (process.env.MANUAL_ENTRIES ?? '').trim();
  const fullRebuild = (process.env.FULL_REBUILD ?? '').toLowerCase() === 'true';
  const beforeSha = (process.env.BEFORE_SHA ?? '').trim();
  const afterSha = (process.env.AFTER_SHA ?? 'HEAD').trim();

  if (fullRebuild) {
    return { mode: 'full', buildEntries: [], verifyV199: v199Targets, hasWork: entries.length > 0 };
  }

  if (manualRaw) {
    const requested = [
      ...new Set(
        manualRaw
          .split(/[\r\n,]+/)
          .map(item => item.trim().replaceAll('\\', '/'))
          .filter(Boolean),
      ),
    ];
    const missing = requested.filter(target => !byTarget.has(target));
    if (missing.length) {
      throw new Error(`Unknown or @no-ci entry target(s): ${missing.join(', ')}`);
    }
    return {
      mode: 'manual',
      buildEntries: requested,
      verifyV199: requested.filter(target => byTarget.get(target)?.isV199),
      hasWork: requested.length > 0,
    };
  }

  if (!beforeSha || /^0+$/.test(beforeSha)) {
    return { mode: 'full', buildEntries: [], verifyV199: v199Targets, hasWork: entries.length > 0 };
  }

  let changed;
  try {
    changed = changedFilesBetween(beforeSha, afterSha);
  } catch (error) {
    console.warn(`[select-build-entries] git diff failed (${error.message}), falling back to full build.`);
    return { mode: 'full', buildEntries: [], verifyV199: v199Targets, hasWork: entries.length > 0 };
  }

  if (changed.some(file => GLOBAL_BUILD_FILES.has(file))) {
    return { mode: 'full', buildEntries: [], verifyV199: v199Targets, hasWork: entries.length > 0 };
  }

  const selected = new Set();
  const touchesV199Shared = changed.some(
    file => V199_SHARED_FILES.has(file) || V199_SHARED_PREFIXES.some(prefix => file.startsWith(prefix)),
  );
  if (touchesV199Shared) {
    for (const target of v199Targets) selected.add(target);
  }

  for (const file of changed) {
    if (!file.startsWith('src/')) continue;
    for (const entry of entries) {
      const prefix = `src/${entry.target}/`;
      if (file.startsWith(prefix)) selected.add(entry.target);
    }
  }

  const buildEntries = [...selected].sort();
  if (buildEntries.length === 0) {
    return { mode: 'skip', buildEntries: [], verifyV199: [], hasWork: false };
  }

  return {
    mode: 'incremental',
    buildEntries,
    verifyV199: buildEntries.filter(target => byTarget.get(target)?.isV199),
    hasWork: true,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = selectTargets();
  console.info(
    `[select-build-entries] mode=${result.mode} build_entries=${result.buildEntries.join(',') || '(all/none)'} verify_v199=${result.verifyV199.join(',') || '(none)'}`,
  );
  const githubOutput = process.env.GITHUB_OUTPUT;
  if (githubOutput) {
    const lines = [
      `mode=${result.mode}`,
      `has_work=${result.hasWork}`,
      `build_entries=${result.buildEntries.join(',')}`,
      `verify_v199=${result.verifyV199.join(',')}`,
    ];
    fs.appendFileSync(githubOutput, lines.join('\n') + '\n');
  }
}
