import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

import webpack from 'webpack';
import { createEntryConfig } from '../webpack.config.ts';
import {
  compile,
  DEFAULT_TARGET,
  narrativeTargetReplacementPlugin,
  projectRoot as root,
  recordRelease,
  releaseGroup,
  resolveStagingDir,
  stageConfig,
} from './build-cross-distance.mjs';
const require = createRequire(path.join(root, 'package.json'));
const postcss = require('postcss');
const postcssMinify = require('postcss-minify');
const OPENING_FONT_SCALE = 1.2;

// Scale typography in the fork's embedded document and safely deduplicate/minify CSS.
function scaleOpeningTypography(css) {
  const scaleLengths = value =>
    value.replace(
      /(?<![\w.-])(-?(?:\d*\.)?\d+)(px|rem|vw|vh|vmin|vmax|cqi|cqb|cqw|cqh|cqmin|cqmax|pt|pc|in|cm|mm)\b/g,
      (_, size, unit) => `${Number((Number(size) * OPENING_FONT_SCALE).toFixed(5))}${unit}`,
    );
  const stylesheet = postcss.parse(css);
  stylesheet.walkComments(comment => comment.remove());
  stylesheet.walkDecls(decl => {
    if (
      ['font', 'font-size', 'line-height'].includes(decl.prop) ||
      /^--text-(?:xs|sm|base|lg|\d*xl)$/.test(decl.prop)
    ) {
      // Tailwind's fixed line heights reference spacing rather than font size.
      decl.value =
        decl.prop === 'line-height' && /var\(--spacing\)/.test(decl.value)
          ? `calc(${decl.value} * ${OPENING_FONT_SCALE})`
          : scaleLengths(decl.value);
    }
  });
  stylesheet.walkRules(rule => {
    const seen = new Map();
    const decls = [];
    rule.walkDecls(decl => decls.push(decl));
    for (const decl of decls) {
      const key = `${decl.prop}|${decl.important ? '1' : '0'}`;
      if (seen.has(key) && !/(?:env\(|dvh|dvw|clamp\(|-webkit-|-moz-)/.test(decl.value)) {
        seen.get(key).remove();
      }
      seen.set(key, decl);
    }
  });
  const minified = postcss([postcssMinify()]).process(stylesheet.toString(), { from: undefined }).css;
  return minified;
}

function openingTypography(compiler) {
  compiler.hooks.thisCompilation.tap('OpeningTypography', compilation => {
    compilation.hooks.processAssets.tap(
      { name: 'OpeningTypography', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE },
      assets => {
        for (const [name, source] of Object.entries(assets)) {
          if (name.endsWith('.css'))
            compilation.updateAsset(
              name,
              new webpack.sources.RawSource(scaleOpeningTypography(source.source().toString())),
            );
        }
      },
    );
  });
}

export function createNarrativeOpeningConfig(embedded = true, target = DEFAULT_TARGET) {
  const config = createEntryConfig('src__性斗学园测试版__开局__index', embedded ? 'frame' : 'standalone');
  config.mode = 'production';
  if (!embedded) return config;
  stageConfig(config, 'opening', resolveStagingDir(target));
  config.entry = { opening: path.join(root, 'src', target, 'opening/embedded-entry.ts') };
  const unusedSlotStub = path.join(root, 'src', target, 'opening/unused-slot-stub.ts');
  const embeddedAmamiData = path.join(root, 'src', target, 'vector/embedded-amami-vector-data.ts');
  const openingAppDir = path.join(root, 'src/性斗学园测试版/开局');
  const replacement = narrativeTargetReplacementPlugin(target);
  if (replacement) config.plugins.push(replacement);
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(
      /^\.\/components\/(?:AdmissionHeaderVisual|AdmissionCharacterSelect)\.vue$/,
      resource => {
        if (path.resolve(resource.context) === openingAppDir) resource.request = unusedSlotStub;
      },
    ),
    new webpack.NormalModuleReplacementPlugin(/generated[\\/]amami-vector-data(?:\.ts)?$/, resource => {
      resource.request = embeddedAmamiData;
    }),
    { apply: openingTypography },
  );
  return config;
}

function publishOpening(stats, target = DEFAULT_TARGET) {
  return recordRelease(stats, 'opening', { page: releaseGroup(stats, 'opening', 'opening') }, resolveStagingDir(target));
}
export const buildNarrativeOpening = (embedded = true, target = DEFAULT_TARGET) =>
  compile(
    createNarrativeOpeningConfig(embedded, target),
    embedded ? stats => publishOpening(stats, target) : undefined,
  );
export const watchNarrativeOpening = (onBuilt = () => {}, target = DEFAULT_TARGET) =>
  compile(createNarrativeOpeningConfig(true, target), stats => onBuilt(publishOpening(stats, target)), true);

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv.find(arg => arg.startsWith('--frontend='))?.slice('--frontend='.length) ?? DEFAULT_TARGET;
  await buildNarrativeOpening(!process.argv.includes('--standalone'), target);
}
