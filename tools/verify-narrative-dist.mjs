import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { discoverActiveEntries } from './select-build-entries.mjs';

const root = path.resolve(import.meta.dirname, '..');
const REQUIRED_DIRS = ['styles', 'chunks', 'payloads', 'phone', 'battle', 'opening', 'astrolabe', 'maintenance'];
const REQUIRED_SHEET_GROUPS = ['main', 'desktop-app', 'mobile-app'];

function extractObjectLiteral(source, anchor) {
  const start = source.indexOf(anchor);
  if (start < 0) return null;
  let brace = source.indexOf('{', start + anchor.length);
  if (brace < 0) return null;
  let depth = 0;
  let quote = null;
  let escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch;
    } else if (ch === '{') {
      depth++;
    } else if (ch === '}') {
      depth--;
      if (depth === 0) return source.slice(brace, i + 1);
    }
  }
  return null;
}

function assertNonEmptyFile(distDir, relPath, errors) {
  const full = path.join(distDir, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`missing file: ${relPath}`);
    return;
  }
  const stat = fs.statSync(full);
  if (!stat.isFile() || stat.size === 0) {
    errors.push(`empty or non-file: ${relPath}`);
  }
}

export function verifyNarrativeTarget(target) {
  const distDir = path.join(root, 'dist', target);
  const errors = [];
  if (!fs.existsSync(distDir)) {
    return [`dist/${target} does not exist`];
  }

  const indexPath = path.join(distDir, 'index.js');
  if (!fs.existsSync(indexPath)) {
    return [`dist/${target}/index.js does not exist`];
  }
  const indexText = fs.readFileSync(indexPath, 'utf8');

  if (indexText.includes("'shared-async'") || indexText.includes('"shared-async"')) {
    errors.push('index.js contains legacy shared-async chunk (V1.99 splitChunks rule did not run)');
  }

  const sheetsLiteral = extractObjectLiteral(indexText, 'narrativeSheets=');
  if (!sheetsLiteral) {
    errors.push('index.js is missing narrativeSheets= stylesheet manifest injection');
  } else {
    let sheets;
    try {
      sheets = vm.runInNewContext(`(${sheetsLiteral})`);
    } catch (cause) {
      errors.push(`failed to parse narrativeSheets literal: ${cause.message}`);
    }
    if (sheets && typeof sheets === 'object') {
      const groupNames = new Set();
      const sheetFiles = new Set();
      for (const group of Object.values(sheets)) {
        if (group?.name) groupNames.add(group.name);
        for (const file of group?.files ?? []) sheetFiles.add(file);
      }
      for (const required of REQUIRED_SHEET_GROUPS) {
        if (!groupNames.has(required)) {
          errors.push(`narrativeSheets is missing required group "${required}"`);
        }
      }
      if (sheetFiles.size === 0) {
        errors.push('narrativeSheets declares zero CSS files');
      }
      for (const file of sheetFiles) {
        assertNonEmptyFile(distDir, file, errors);
      }
    }
  }

  for (const dir of REQUIRED_DIRS) {
    const dirPath = path.join(distDir, dir);
    if (!fs.existsSync(dirPath) || !fs.statSync(dirPath).isDirectory()) {
      errors.push(`missing required directory: ${dir}/`);
      continue;
    }
    const entries = fs.readdirSync(dirPath);
    if (entries.length === 0) {
      errors.push(`required directory is empty: ${dir}/`);
    }
  }

  const chunkImports = [...indexText.matchAll(/import\(['"]\.\/(chunks\/[^'"]+\.js)['"]\)/g)].map(m => m[1]);
  if (chunkImports.length === 0) {
    errors.push('index.js contains no async chunk imports under ./chunks/');
  }
  const allBundleTexts = [indexText];
  for (const chunk of new Set(chunkImports)) {
    assertNonEmptyFile(distDir, chunk, errors);
    const chunkPath = path.join(distDir, chunk);
    if (fs.existsSync(chunkPath)) {
      allBundleTexts.push(fs.readFileSync(chunkPath, 'utf8'));
    }
  }
  const combinedBundles = allBundleTexts.join('\n');

  const embeddedAssetRefs = [
    ...combinedBundles.matchAll(
      /['"]((?:phone|battle|opening|astrolabe|maintenance)\/[A-Za-z0-9._/-]+\.(?:js|css|idx))['"]/g,
    ),
  ].map(m => m[1]);
  const referencedGroups = new Set(embeddedAssetRefs.map(ref => ref.split('/')[0]));
  for (const group of ['phone', 'battle', 'opening', 'astrolabe', 'maintenance']) {
    if (!referencedGroups.has(group)) {
      errors.push(`bundles do not reference any embedded ${group}/ entry asset`);
    }
  }
  for (const asset of new Set(embeddedAssetRefs)) {
    assertNonEmptyFile(distDir, asset, errors);
  }

  return errors;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cliArg = process.argv.find(arg => arg.startsWith('--entries='))?.slice('--entries='.length);
  const raw = (cliArg ?? process.env.VERIFY_V199_ENTRIES ?? '').trim();
  const targets = raw
    ? raw
        .split(/[\r\n,]+/)
        .map(item => item.trim().replaceAll('\\', '/'))
        .filter(Boolean)
    : discoverActiveEntries().filter(entry => entry.isV199).map(entry => entry.target);

  if (targets.length === 0) {
    console.info('[verify-narrative-dist] No V1.99 entries to verify.');
    process.exit(0);
  }

  let failed = false;
  for (const target of targets) {
    const errors = verifyNarrativeTarget(target);
    if (errors.length > 0) {
      failed = true;
      console.error(`[verify-narrative-dist] FAILED for dist/${target}:`);
      for (const err of errors) console.error(`  - ${err}`);
    } else {
      console.info(`[verify-narrative-dist] OK: dist/${target} (manifest, styles, chunks, embedded apps verified)`);
    }
  }
  if (failed) process.exit(1);
}
