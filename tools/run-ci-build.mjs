import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverActiveEntries } from './select-build-entries.mjs';

const root = path.resolve(import.meta.dirname, '..');
const webpackCli = path.join(root, 'node_modules/webpack-cli/bin/cli.js');

function precleanTargets(entries) {
  for (const target of entries) {
    fs.rmSync(path.join(root, 'dist', target), { recursive: true, force: true });
  }
}

function runWebpack(entries, label) {
  precleanTargets(entries);
  console.info(`\n[ci-build] Building ${label} (${entries.length} entries): ${entries.join(', ')}`);
  execFileSync(process.execPath, [webpackCli, '--mode', 'production'], {
    cwd: root,
    stdio: 'inherit',
    env: {
      ...process.env,
      BUILD_ENTRIES: entries.join(','),
    },
  });
}

function main() {
  const active = discoverActiveEntries();
  const byTarget = new Map(active.map(entry => [entry.target, entry]));
  const rawFilter = (process.env.BUILD_ENTRIES ?? '').trim();
  const selectedTargets = rawFilter
    ? [
        ...new Set(
          rawFilter
            .split(/[\r\n,]+/)
            .map(item => item.trim().replaceAll('\\', '/'))
            .filter(Boolean),
        ),
      ]
    : active.map(entry => entry.target);

  if (selectedTargets.length === 0) {
    console.info('[ci-build] No entries selected.');
    return;
  }

  const missing = selectedTargets.filter(target => !byTarget.has(target));
  if (missing.length > 0) {
    throw new Error(`Unknown or @no-ci build target(s): ${missing.join(', ')}`);
  }

  const legacyTargets = selectedTargets.filter(target => !byTarget.get(target)?.isV199);
  const v199Targets = selectedTargets.filter(target => byTarget.get(target)?.isV199);

  if (legacyTargets.length > 0) {
    runWebpack(legacyTargets, 'standard entries');
  }

  for (const target of v199Targets) {
    runWebpack([target], `V1.99 entry "${target}"`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
