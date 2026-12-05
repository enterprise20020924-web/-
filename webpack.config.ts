import { FSWatcher, watch } from 'chokidar';
import HtmlInlineScriptWebpackPlugin from 'html-inline-script-webpack-plugin';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import _ from 'lodash';
import MiniCssExtractPlugin from 'mini-css-extract-plugin';
import { ChildProcess, exec, spawn } from 'node:child_process';
import fs from 'node:fs';
<<<<<<< HEAD
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import postcss from 'postcss';
=======
import { createRequire } from 'node:module';
import path from 'node:path';
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
import RemarkHTML from 'remark-html';
import { Server } from 'socket.io';
import TerserPlugin from 'terser-webpack-plugin';
import TsconfigPathsPlugin from 'tsconfig-paths-webpack-plugin';
import unpluginAutoImport from 'unplugin-auto-import/webpack';
import { VueUseComponentsResolver, VueUseDirectiveResolver } from 'unplugin-vue-components/resolvers';
import unpluginVueComponents from 'unplugin-vue-components/webpack';
import { VueLoaderPlugin } from 'vue-loader';
import webpack from 'webpack';
import WebpackObfuscator from 'webpack-obfuscator';
const require = createRequire(import.meta.url);
const HTMLInlineCSSWebpackPlugin = require('html-inline-css-webpack-plugin').default;

interface Config {
  port: number;
  entries: Entry[];
}
interface Entry {
  script: string;
  html?: string;
}

<<<<<<< HEAD
const ignored_source_segments = new Set(['node_modules', 'dist', 'build', '.vite', 'coverage', '_backups']);

function is_ignored_source_path(file: string) {
  return file
    .split(/[\\/]/)
    .some(
      segment =>
        ignored_source_segments.has(segment) || segment.includes('备份') || segment.toLowerCase().includes('backup'),
    );
}

=======
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
function parse_entry(script_file: string) {
  const html = path.join(path.dirname(script_file), 'index.html');
  if (fs.existsSync(html)) {
    return { script: script_file, html };
  }
  return { script: script_file };
}

function common_path(lhs: string, rhs: string) {
  const lhs_parts = lhs.split(path.sep);
  const rhs_parts = rhs.split(path.sep);
  for (let i = 0; i < Math.min(lhs_parts.length, rhs_parts.length); i++) {
    if (lhs_parts[i] !== rhs_parts[i]) {
      return lhs_parts.slice(0, i).join(path.sep);
    }
  }
  return lhs_parts.join(path.sep);
}

<<<<<<< HEAD
function glob_script_files(respectNoCi = true) {
  const results: string[] = [];

  fs.globSync(`src/**/index.{ts,tsx,js,jsx}`)
    .filter(file => !is_ignored_source_path(file))
=======
function glob_script_files() {
  const results: string[] = [];

  fs.globSync(`{示例,src}/**/index.{ts,tsx,js,jsx}`)
    .filter(
      file => process.env.CI !== 'true' || !fs.readFileSync(path.join(import.meta.dirname, file)).includes('@no-ci'),
    )
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
    .forEach(file => {
      const file_dirname = path.dirname(file);
      for (const [index, result] of results.entries()) {
        const result_dirname = path.dirname(result);
        const common = common_path(result_dirname, file_dirname);
        if (common === result_dirname) {
          return;
        }
        if (common === file_dirname) {
          results.splice(index, 1, file);
          return;
        }
      }
      results.push(file);
    });

<<<<<<< HEAD
  if (!respectNoCi || process.env.CI !== 'true') {
    return results;
  }
  return results.filter(file => !fs.readFileSync(path.join(import.meta.dirname, file)).includes('@no-ci'));
}

const all_entries: Entry[] = glob_script_files(false).map(parse_entry);
const config: Config = {
  port: 6621,
  entries: glob_script_files(true).map(parse_entry),
=======
  return results;
}

const config: Config = {
  port: 6621,
  entries: glob_script_files().map(parse_entry),
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
};

let io: Server;
function watch_tavern_helper(compiler: webpack.Compiler) {
  if (compiler.options.watch) {
    if (!io) {
      const port = config.port ?? 6621;
      io = new Server(port, { cors: { origin: '*' } });
      console.info(`\x1b[36m[tavern_helper]\x1b[0m 已启动酒馆监听服务`);
      io.on('connect', socket => {
        console.info(`\x1b[36m[tavern_helper]\x1b[0m 成功连接到酒馆网页 '${socket.id}', 初始化推送...`);
        io.emit('iframe_updated');
        socket.on('disconnect', reason => {
          console.info(`\x1b[36m[tavern_helper]\x1b[0m 与酒馆网页 '${socket.id}' 断开连接: ${reason}`);
        });
      });
    }

    compiler.hooks.done.tap('watch_tavern_helper', () => {
      console.info('\n\x1b[36m[tavern_helper]\x1b[0m 检测到完成编译, 推送更新事件...');
      if (compiler.options.plugins.some(plugin => plugin instanceof HtmlWebpackPlugin)) {
        io.emit('message_iframe_updated');
      } else {
        io.emit('script_iframe_updated');
      }
    });
  }
}

let watcher: FSWatcher;
const dump = () => {
  exec('pnpm dump', { cwd: import.meta.dirname });
  console.info('\x1b[36m[schema_dump]\x1b[0m 已将所有 schema.ts 转换为 schema.json');
};
const dump_debounced = _.debounce(dump, 500, { leading: true, trailing: false });
function schema_dump(compiler: webpack.Compiler) {
  if (!compiler.options.watch) {
    dump_debounced();
    return;
  }
  if (!watcher) {
    watcher = watch('src', {
      awaitWriteFinish: true,
    }).on('all', (_event, path) => {
      if (path.endsWith('schema.ts')) {
        dump_debounced();
      }
    });
  }
}

let child_process: ChildProcess;
const bundle = () => {
  exec('pnpm sync bundle all', { cwd: import.meta.dirname });
  console.info('\x1b[36m[tavern_sync]\x1b[0m 已打包所有配置了的角色卡/世界书/预设');
};
const bundle_debounced = _.debounce(bundle, 500, { leading: true, trailing: false });
function tavern_sync(compiler: webpack.Compiler) {
  if (!compiler.options.watch) {
    bundle_debounced();
    return;
  }
  compiler.hooks.watchRun.tap('watch_tavern_sync', () => {
    if (!child_process) {
      child_process = spawn('pnpm', ['sync', 'watch', 'all', '-f'], {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        cwd: import.meta.dirname,
        env: { ...process.env, FORCE_COLOR: '1' },
      });
      child_process.stdout?.on('data', (data: Buffer) => {
        console.info(
          data
            .toString()
            .trimEnd()
            .split('\n')
            .map(string => (/^\s*$/s.test(string) ? string : `\x1b[36m[tavern_sync]\x1b[0m ${string}`))
            .join('\n'),
        );
      });
      child_process.stderr?.on('data', (data: Buffer) => {
        console.error(
          data
            .toString()
            .trimEnd()
            .split('\n')
            .map(string => (/^\s*$/s.test(string) ? string : `\x1b[36m[tavern_sync]\x1b[0m ${string}`))
            .join('\n'),
        );
      });
      child_process.on('error', error => {
        console.error(`\x1b[31m[tavern_sync]\x1b[0m Error: ${error.message}`);
      });
    }
  });
  compiler.hooks.watchClose.tap('watch_tavern_sync', () => {
    child_process?.kill();
  });
  ['SIGINT', 'SIGTERM'].forEach(signal => {
    process.on(signal, () => {
      child_process?.kill();
    });
  });
}

<<<<<<< HEAD
function entryName(entry: Entry) {
  return path
    .relative(import.meta.dirname, entry.script)
    .replace(/\.(t|j)sx?$/, '')
    .replace(/[\\/]+/g, '__');
}

function entryTargetDir(entry: Entry) {
  return path
    .relative(import.meta.dirname, path.dirname(entry.script))
    .replace(/^[^\\/]+[\\/]/, '')
    .replaceAll('\\', '/');
}

function isNarrativeV199Entry(entry: Entry, entry_source: string) {
  if (entry_source.includes('@narrative-v199')) return true;
  const styleSync = path.join(import.meta.dirname, path.dirname(entry.script), 'engine/style-sync.ts');
  return fs.existsSync(styleSync) && fs.readFileSync(styleSync, 'utf-8').includes('narrativeSheets');
}

const narrativeCssOptions = {
  filename: 'styles/[name].[contenthash:12].css',
  chunkFilename: 'styles/[name].[contenthash:12].css',
  runtime: false,
};

// The CSS loader runs in the script iframe. Its consumers can live in other documents and shadow roots.
class NarrativeStylesRuntime extends webpack.RuntimeModule {
  constructor() {
    super('narrative stylesheet URLs');
  }
  generate() {
    return '__webpack_require__.narrativeSheets = "__NARRATIVE_CSS_GROUPS__";';
  }
}

const cssRun = new WeakMap<webpack.Module, string>();
const workspaceSheet = (module: webpack.Module) =>
  /[\\/]fullscreen-workspace\.css(?:\?|!|\||$)/.test(module.identifier());

function orderedStyles(compilation: webpack.Compilation, group: webpack.ChunkGroup) {
  const unique = new Set<webpack.Module>();
  for (const chunk of group.chunks) {
    for (const module of compilation.chunkGraph.getChunkModulesIterableBySourceType(chunk, 'css/mini-extract') ?? [])
      unique.add(module);
  }
  return [...unique].sort((a, b) => {
    if (group.name === 'mobile-app') {
      const first = Number(workspaceSheet(b)) - Number(workspaceSheet(a));
      if (first) return first;
    }
    return (group.getModulePostOrderIndex(a) ?? Infinity) - (group.getModulePostOrderIndex(b) ?? Infinity);
  });
}

// Combine adjacent styles only when every consuming group uses the same sequence.
function planStyles(compilation: webpack.Compilation) {
  const positions = new Map<webpack.Module, Map<webpack.ChunkGroup, webpack.Module | undefined>>();
  for (const group of compilation.chunkGroups) {
    let previous: webpack.Module | undefined;
    for (const module of orderedStyles(compilation, group)) {
      let parents = positions.get(module);
      if (!parents) positions.set(module, (parents = new Map()));
      parents.set(group, previous);
      previous = module;
    }
  }
  for (const module of positions.keys()) {
    if (cssRun.has(module)) continue;
    const run = [module];
    let head = module;
    for (;;) {
      const uses = positions.get(head)!;
      const previous = uses.values().next().value;
      if (
        !previous ||
        workspaceSheet(head) ||
        workspaceSheet(previous) ||
        positions.get(previous)!.size !== uses.size ||
        [...uses.values()].some(item => item !== previous)
      )
        break;
      head = previous;
      run.push(head);
      if (cssRun.has(head)) break;
    }
    const name =
      cssRun.get(head) ??
      'sheet-' +
        createHash('sha256')
          .update(
            head
              .identifier()
              .split('!')
              .at(-1)!
              .replaceAll(import.meta.dirname, '')
              .replaceAll('\\', '/'),
          )
          .digest('hex')
          .slice(0, 8);
    for (const item of run) cssRun.set(item, name);
  }
}

function narrativeStyles(compiler: webpack.Compiler) {
  compiler.hooks.thisCompilation.tap('NarrativeStyles', compilation => {
    let planned = false;
    compilation.hooks.optimizeChunks.tap({ name: 'NarrativeStyles', before: 'SplitChunksPlugin', stage: 9 }, () => {
      if (!planned) {
        planned = true;
        for (const module of compilation.modules) cssRun.delete(module);
        planStyles(compilation);
      }
    });
    compilation.hooks.additionalTreeRuntimeRequirements.tap('NarrativeStyles', (chunk, requirements) => {
      requirements.add(webpack.RuntimeGlobals.ensureChunkHandlers);
      requirements.add(webpack.RuntimeGlobals.publicPath);
      compilation.addRuntimeModule(chunk, new NarrativeStylesRuntime());
    });
    compilation.hooks.processAssets.tap(
      { name: 'NarrativeStyles', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_PRE_PROCESS },
      () => {
        const groups: Record<string, { name: string; files: string[] }> = {};
        const fileOf = new Map<webpack.Module, string>();
        for (const chunk of compilation.chunks) {
          const file = [...chunk.files].find(name => name.endsWith('.css'));
          if (file)
            for (const m of compilation.chunkGraph.getChunkModulesIterableBySourceType(chunk, 'css/mini-extract') ?? [])
              fileOf.set(m, file);
        }
        for (const group of compilation.chunkGroups) {
          const files = [...new Set(orderedStyles(compilation, group).map(m => fileOf.get(m)!))];
          if (files.length) groups[String(group.chunks.at(-1)!.id)] = { name: group.name ?? '', files };
        }
        for (const entry of compilation.entrypoints.values()) {
          const file = [...entry.getRuntimeChunk()!.files].find(name => name.endsWith('.js'))!;
          const asset = compilation.getAsset(file)!;
          const token = '"__NARRATIVE_CSS_GROUPS__"';
          const pos = asset.source.source().toString().indexOf(token);
          const source = new webpack.sources.ReplaceSource(asset.source);
          source.replace(pos, pos + token.length - 1, JSON.stringify(groups));
          compilation.updateAsset(file, source);
        }
      },
    );
  });
}

let prepareNarrativeQueue: Promise<unknown> = Promise.resolve();

function v199Release(prepared: boolean, target: string) {
  return (compiler: webpack.Compiler) => {
    const root = import.meta.dirname;
    const source = path.join(root, 'src', target);
    const staging =
      target === '正文前端V1.99'
        ? path.join(root, '.codex-artifacts/narrative-v199')
        : path.join(root, '.codex-artifacts/narrative', target);
    const entries = path.join(staging, 'entries');
    const groups = ['battle', 'opening', 'phone', 'maintenance', 'astrolabe'];
    const manifestPath = (group: string) => path.join(staging, group + '.json');
    let releases: Record<string, Record<string, any>>;
    const value = (group: string, key: string) =>
      webpack.DefinePlugin.runtimeValue(() => JSON.stringify(releases[group][key]), [manifestPath(group)]);
    new webpack.DefinePlugin({
      __PHONE_INDEX__: value('phone', 'index'),
      __PHONE_PAGE__: value('phone', 'page'),
      __BATTLE_PAGE__: value('battle', 'page'),
      __OPENING_PAGE__: value('opening', 'page'),
      __ASTROLABE_PAGE__: value('astrolabe', 'page'),
      __MAINTENANCE_PAGE__: value('maintenance', 'page'),
      __MAINTENANCE_HASH__: value('maintenance', 'hash'),
    }).apply(compiler);

    compiler.hooks.thisCompilation.tap('PanelRootSelectors', compilation => {
      compilation.hooks.processAssets.tap(
        { name: 'PanelRootSelectors', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE },
        assets => {
          for (const [name, asset] of Object.entries(assets)) {
            if (!name.endsWith('.css')) continue;
            const css = asset.source().toString();
            if (!css.includes(':root')) continue;
            const sheet = postcss.parse(css);
            sheet.walkRules(rule => {
              rule.selector = rule.selector.replace(/:root\b/g, ':is(:root,:host)');
            });
            compilation.updateAsset(name, new webpack.sources.RawSource(sheet.toString()));
          }
        },
      );
    });

    const adapters = new Map<string, string>();
    for (const name of ['FullscreenRightSidebar', 'FullscreenReplyDeck', 'MobilePhoneOverlay']) {
      const entry = path.join(entries, name + '.mjs');
      const spec = (file: string) => JSON.stringify(file.replaceAll('\\', '/'));
      const group =
        'fullscreen-' +
        name
          .replace(/^Fullscreen/, '')
          .replace(/([a-z])([A-Z])/g, '$1-$2')
          .toLowerCase();
      adapters.set(
        entry,
        'import { defineSyncedAsyncComponent } from ' +
          spec(path.join(source, 'engine/style-sync.ts')) +
          '\nexport default defineSyncedAsyncComponent(() => import(/* webpackChunkName: "' +
          group +
          '" */ ' +
          spec(path.join(source, 'fullscreen', name + '.vue')) +
          '));',
      );
      new webpack.NormalModuleReplacementPlugin(new RegExp('^\\./fullscreen/' + name + '\\.vue$'), entry).apply(
        compiler,
      );
    }
    const panelAdapter = path.join(entries, 'standalone-panel.mjs');
    adapters.set(
      panelAdapter,
      [
        'import Panel from ' +
          JSON.stringify(path.join(source, 'modules/StandaloneSupportPanel.vue').replaceAll('\\', '/')),
        'import { withPanelStyles } from ' +
          JSON.stringify(path.join(source, 'engine/style-sync.ts').replaceAll('\\', '/')),
        'export default withPanelStyles(Panel);',
      ].join('\n'),
    );
    new webpack.NormalModuleReplacementPlugin(/^(?:\.\.\/)+modules\/StandaloneSupportPanel\.vue$/, panelAdapter).apply(
      compiler,
    );
    const maintenanceReader = path.join(entries, 'maintenance-reader.mjs');
    adapters.set(
      maintenanceReader,
      `export const MAINTENANCE_BUNDLE_HASH = __MAINTENANCE_HASH__;
export const MAINTENANCE_BUNDLE_URL = __webpack_public_path__ + __MAINTENANCE_PAGE__.entry;
export async function fetchGzipJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('HTTP ' + response.status + ': ' + url);
  return { code: await response.text(), hash: MAINTENANCE_BUNDLE_HASH };
}`,
    );
    new webpack.NormalModuleReplacementPlugin(
      /^(?:\.\.\/compressed-json|\.\/generated\/maintenance-bundle)$/,
      resource => {
        if (resource.contextInfo.issuer === path.join(source, 'progression/maintenance-installer.ts'))
          resource.request = maintenanceReader;
      },
    ).apply(compiler);
    if (!prepared) {
      let ready: Promise<Array<{ close(): Promise<unknown> }>> | undefined;
      compiler.hooks.beforeCompile.tapPromise('PrepareNarrativeRelease', async () => {
        if (!ready) {
          const run = prepareNarrativeQueue.then(() =>
            import('./tools/build-narrative-v199.mjs').then(module =>
              module.prepareNarrativeAssets(compiler.watchMode, target),
            ),
          );
          prepareNarrativeQueue = run.catch(() => {});
          ready = run;
        }
        await ready;
      });
      compiler.hooks.shutdown.tapPromise('CloseNarrativeRelease', async () => {
        await Promise.all(((await ready) ?? []).map(watcher => watcher.close()));
      });
    }
    compiler.hooks.beforeCompile.tap('NarrativeRelease', () => {
      releases = Object.fromEntries(
        groups.map(group => [group, JSON.parse(fs.readFileSync(manifestPath(group), 'utf8'))]),
      );
      fs.mkdirSync(entries, { recursive: true });
      for (const [file, content] of adapters) {
        if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content) fs.writeFileSync(file, content);
      }
    });
    compiler.hooks.thisCompilation.tap('NarrativeRelease', compilation => {
      compilation.hooks.processAssets.tap(
        { name: 'NarrativeRelease', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_REPORT },
        () => {
          for (const group of groups) {
            compilation.fileDependencies.add(manifestPath(group));
            for (const name of releases[group].files) {
              const bytes = fs.readFileSync(path.join(staging, group, name));
              compilation.emitAsset(group + '/' + name, new webpack.sources.RawSource(bytes), { minimized: true });
            }
          }
        },
      );
    });
  };
}

function parse_configuration(entry: Entry): (_env: any, argv: any) => webpack.Configuration {
  const entry_source = fs.readFileSync(path.join(import.meta.dirname, entry.script), 'utf-8');
  const should_obfuscate = entry_source.includes('@obfuscate');
  const should_disable_production_source_map = entry_source.includes('@no-production-source-map');
  const should_preserve_tavern_replacement_tokens = entry_source.includes('@tavern-regex-safe');
  const should_allow_async_chunks = entry_source.includes('@allow-async-chunks');
  const script_filepath = path.parse(entry.script);
  const config_name = entryName(entry);
  const target_dir = entryTargetDir(entry);
  const isV199 = isNarrativeV199Entry(entry, entry_source);

  return (env, argv) => {
    const embeddedFrame = env?.narrative === 'frame';
    const extract = isV199 || embeddedFrame;
    const dedicated = Boolean(env?.narrative);
    return {
      name: config_name,
      experiments: {
        outputModule: true,
      },
      devtool: argv.mode === 'production' && should_disable_production_source_map ? false : 'source-map',
      watchOptions: {
        ignored: [
          '**/dist/**',
          '**/node_modules/**',
          '**/build/**',
          '**/.vite/**',
          '**/coverage/**',
          '**/_backups/**',
          '**/*备份*/**',
          '**/*backup*/**',
        ],
=======
function parse_configuration(entry: Entry): (_env: any, argv: any) => webpack.Configuration {
  const should_obfuscate = fs
    .readFileSync(path.join(import.meta.dirname, entry.script), 'utf-8')
    .includes('@obfuscate');
  const script_filepath = path.parse(entry.script);

  return (_env, argv) => ({
    experiments: {
      outputModule: true,
    },
    devtool: argv.mode === 'production' ? 'source-map' : 'eval-source-map',
    watchOptions: {
      ignored: ['**/dist', '**/node_modules'],
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
      },
      entry: path.join(import.meta.dirname, entry.script),
      target: 'browserslist',
      output: {
        devtoolNamespace: 'tavern_helper_template',
        devtoolModuleFilenameTemplate: info => {
          const resource_path = decodeURIComponent(info.resourcePath.replace(/^\.\//, ''));
          const is_direct = info.allLoaders === '';
          const is_vue_script =
            resource_path.match(/\.vue$/) &&
            info.query.match(/\btype=script\b/) &&
            !info.allLoaders.match(/\bts-loader\b/);

          return `${is_direct === true ? 'src' : 'webpack'}://${info.namespace}/${resource_path}${is_direct || is_vue_script ? '' : '?' + info.hash}`;
        },
        filename: `${script_filepath.name}.js`,
        path: path.join(
          import.meta.dirname,
          'dist',
          path.relative(import.meta.dirname, script_filepath.dir).replace(/^[^\\/]+[\\/]/, ''),
        ),
<<<<<<< HEAD
        chunkFilename: should_allow_async_chunks
          ? 'chunks/[name].[contenthash:8].js'
          : `${script_filepath.name}.[contenthash].chunk.js`,
        asyncChunks: true,
        clean: true,
        publicPath: should_allow_async_chunks ? 'auto' : '',
=======
      chunkFilename: `${script_filepath.name}.[contenthash].chunk.js`,
      asyncChunks: true,
      clean: true,
      publicPath: '',
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
        library: {
          type: 'module',
        },
      },
      module: {
        rules: [
          {
            test: /\.vue$/,
            use: 'vue-loader',
            exclude: /node_modules/,
          },
          {
            oneOf: [
              {
<<<<<<< HEAD
                test: /json-data-worker\.ts$/,
                resourceQuery: /asset-url/,
                type: 'asset/resource',
                loader: 'ts-loader',
                options: { transpileOnly: true, compilerOptions: { sourceMap: false } },
                generator: { filename: 'payloads/[name].[contenthash:12].js' },
              },
              {
                test: /\.css$/,
                resourceQuery: /asset-url/,
                type: 'asset/resource',
                use: ['postcss-loader'],
                generator: { filename: 'styles/[name].[contenthash:12].css' },
              },
              {
                resourceQuery: /asset-url/,
                type: 'asset/resource',
                generator: {
                  filename: isV199
                    ? (data: webpack.PathData) =>
                        /\.bin(?:\?|$)/.test(data.filename ?? '')
                          ? 'payloads/[name].[contenthash:12][ext]'
                          : 'payloads/[name][ext]'
                    : 'payloads/[name][ext]',
                },
                exclude: /node_modules/,
              },
              {
=======
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
                test: /\.tsx?$/,
                loader: 'ts-loader',
                options: {
                  transpileOnly: true,
                  onlyCompileBundledFiles: true,
                  compilerOptions: {
                    noUnusedLocals: false,
                    noUnusedParameters: false,
                  },
                },
                resourceQuery: /raw/,
                type: 'asset/source',
                exclude: /node_modules/,
              },
              {
                test: /\.(sa|sc)ss$/,
                use: ['postcss-loader', 'sass-loader'],
                resourceQuery: /raw/,
                type: 'asset/source',
                exclude: /node_modules/,
              },
              {
                test: /\.css$/,
                use: ['postcss-loader'],
                resourceQuery: /raw/,
                type: 'asset/source',
                exclude: /node_modules/,
              },
              {
                resourceQuery: /raw/,
                type: 'asset/source',
                exclude: /node_modules/,
              },
              {
                test: /\.tsx?$/,
                loader: 'ts-loader',
                options: {
                  transpileOnly: true,
                  onlyCompileBundledFiles: true,
                  compilerOptions: {
                    noUnusedLocals: false,
                    noUnusedParameters: false,
                  },
                },
                resourceQuery: /url/,
                type: 'asset/inline',
                exclude: /node_modules/,
              },
              {
                test: /\.(sa|sc)ss$/,
                use: ['postcss-loader', 'sass-loader'],
                resourceQuery: /url/,
                type: 'asset/inline',
                exclude: /node_modules/,
              },
              {
                test: /\.css$/,
                use: ['postcss-loader'],
                resourceQuery: /url/,
                type: 'asset/inline',
                exclude: /node_modules/,
              },
              {
                resourceQuery: /url/,
                type: 'asset/inline',
                exclude: /node_modules/,
              },
              {
                test: /\.tsx?$/,
                loader: 'ts-loader',
                options: {
                  transpileOnly: true,
                  onlyCompileBundledFiles: true,
                  compilerOptions: {
                    noUnusedLocals: false,
                    noUnusedParameters: false,
                  },
                },
                exclude: /node_modules/,
              },
              {
                test: /\.html$/,
                use: 'html-loader',
<<<<<<< HEAD
                resourceQuery: { not: [/vue/] },
=======
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
                exclude: /node_modules/,
              },
              {
                test: /\.md$/,
                use: [
                  {
                    loader: 'html-loader',
                  },
                  {
                    loader: 'remark-loader',
                    options: {
                      remarkOptions: {
                        plugins: [RemarkHTML],
                      },
                    },
                  },
                ],
              },
              {
                test: /\.ya?ml$/,
                loader: 'yaml-loader',
                options: { asStream: true },
                resourceQuery: /stream/,
              },
              {
                test: /\.ya?ml$/,
                loader: 'yaml-loader',
              },
            ].concat(
<<<<<<< HEAD
              entry.html === undefined && !extract
=======
            entry.html === undefined
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
                ? ([
                    {
                      test: /\.vue\.s(a|c)ss$/,
                      use: [
                        { loader: 'vue-style-loader', options: { ssrId: true } },
                        { loader: 'css-loader', options: { url: false } },
                        'postcss-loader',
                        'sass-loader',
                      ],
                      exclude: /node_modules/,
                    },
                    {
                      test: /\.vue\.css$/,
                      use: [
                        { loader: 'vue-style-loader', options: { ssrId: true } },
                        { loader: 'css-loader', options: { url: false } },
                        'postcss-loader',
                      ],
                      exclude: /node_modules/,
                    },
                    {
                      test: /\.s(a|c)ss$/,
                      use: [
                        'style-loader',
                        { loader: 'css-loader', options: { url: false } },
                        'postcss-loader',
                        'sass-loader',
                      ],
                      exclude: /node_modules/,
                    },
                    {
                      test: /\.css$/,
                      use: ['style-loader', { loader: 'css-loader', options: { url: false } }, 'postcss-loader'],
                      exclude: /node_modules/,
                    },
                  ] as any[])
                : ([
                    {
                      test: /\.s(a|c)ss$/,
                      use: [
                        MiniCssExtractPlugin.loader,
                        { loader: 'css-loader', options: { url: false } },
                        'postcss-loader',
                        'sass-loader',
                      ],
                      exclude: /node_modules/,
                    },
                    {
                      test: /\.css$/,
                      use: [
                        MiniCssExtractPlugin.loader,
                        { loader: 'css-loader', options: { url: false } },
                        'postcss-loader',
                      ],
                      exclude: /node_modules/,
                    },
                  ] as any[]),
            ),
          },
        ],
      },
      resolve: {
        extensions: ['.ts', '.js', '.tsx', '.jsx', '.css'],
        plugins: [
          new TsconfigPathsPlugin({
            extensions: ['.ts', '.js', '.tsx', '.jsx'],
            configFile: path.join(import.meta.dirname, 'tsconfig.json'),
          }),
        ],
        alias: {},
      },
<<<<<<< HEAD
      plugins: (entry.html === undefined || embeddedFrame
        ? [new MiniCssExtractPlugin(extract ? narrativeCssOptions : {})]
=======
    plugins: (entry.html === undefined
      ? [new MiniCssExtractPlugin()]
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
        : [
            new HtmlWebpackPlugin({
              template: path.join(import.meta.dirname, entry.html),
              filename: path.parse(entry.html).base,
              scriptLoading: 'module',
              cache: false,
            }),
            new HtmlInlineScriptWebpackPlugin(),
            new MiniCssExtractPlugin(),
            new HTMLInlineCSSWebpackPlugin({
              styleTagFactory({ style }: { style: string }) {
                return `<style>${style}</style>`;
              },
            }),
          ]
      )
        .concat(
<<<<<<< HEAD
          ...(dedicated || process.env.CI === 'true'
            ? []
            : [{ apply: watch_tavern_helper }, { apply: schema_dump }, { apply: tavern_sync }]),
          ...(isV199 && env?.narrative !== 'maintenance' ? [{ apply: narrativeStyles }] : []),
          new VueLoaderPlugin(),
          unpluginAutoImport({
            dts: !dedicated && process.env.CI !== 'true',
=======
        { apply: watch_tavern_helper },
        { apply: schema_dump },
        { apply: tavern_sync },
        new VueLoaderPlugin(),
        unpluginAutoImport({
          dts: true,
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
            dtsMode: 'overwrite',
            imports: [
              'vue',
              'pinia',
              '@vueuse/core',
              { from: 'dedent', imports: [['default', 'dedent']] },
              { from: 'klona', imports: ['klona'] },
              { from: 'vue-final-modal', imports: ['useModal'] },
              { from: 'zod', imports: ['z'] },
<<<<<<< HEAD
            ],
          }),
          unpluginVueComponents({
            dts: !dedicated && process.env.CI !== 'true',
=======
            { from: 'type-fest', imports: [['*', 'TypeFest']], type: true },
          ],
        }),
        unpluginVueComponents({
          dts: true,
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
            syncMode: 'overwrite',
            // globs: ['src/panel/component/*.vue'],
            resolvers: [VueUseComponentsResolver(), VueUseDirectiveResolver()],
          }),
<<<<<<< HEAD
          ...(isV199 && (!dedicated || env.narrative === 'main') ? [v199Release(dedicated, target_dir)] : []),
          ...(should_allow_async_chunks || embeddedFrame
            ? []
            : [new webpack.optimize.LimitChunkCountPlugin({ maxChunks: 1 })]),
=======
        new webpack.optimize.LimitChunkCountPlugin({ maxChunks: 1 }),
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
          new webpack.DefinePlugin({
            __VUE_OPTIONS_API__: false,
            __VUE_PROD_DEVTOOLS__: process.env.CI !== 'true',
            __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
          }),
        )
        .concat(
          should_obfuscate
            ? [
                new WebpackObfuscator({
                  controlFlowFlattening: true,
                  numbersToExpressions: true,
                  selfDefending: true,
                  simplify: true,
                  splitStrings: true,
                  seed: 1,
                }),
              ]
            : [],
        ),
      optimization: {
<<<<<<< HEAD
        ...(should_preserve_tavern_replacement_tokens ? { mangleExports: false } : {}),
        ...(should_allow_async_chunks
          ? { moduleIds: 'deterministic', chunkIds: isV199 ? 'deterministic' : 'named', mangleExports: 'deterministic' }
          : {}),
=======
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
        minimize: true,
        minimizer: [
          argv.mode === 'production'
            ? new TerserPlugin({
                terserOptions: { format: { quote_style: 1 }, mangle: { reserved: ['_', 'toastr', 'YAML', '$', 'z'] } },
              })
            : new TerserPlugin({
                extractComments: false,
                terserOptions: {
                  format: { beautify: true, indent_level: 2 },
                  compress: false,
                  mangle: false,
                },
              }),
        ],
<<<<<<< HEAD
        splitChunks: (should_allow_async_chunks
          ? {
              chunks: 'async',
              minSize: 15000,
              minChunks: 2,
              maxAsyncRequests: 30,
              maxInitialRequests: 30,
              cacheGroups: {
                defaultVendors: false,
                ...(isV199
                  ? {
                      default: false,
                      narrativeCss: {
                        type: 'css/mini-extract',
                        chunks: 'all',
                        enforce: true,
                        priority: 100,
                        name: (module: webpack.Module) => cssRun.get(module),
                      },
                      sharedByConsumers: {
                        name: false,
                        minChunks: 2,
                        reuseExistingChunk: true,
                        priority: -20,
                      },
                    }
                  : {
                      default: {
                        name: 'shared-async',
                        minChunks: 2,
                        priority: -20,
                        reuseExistingChunk: true,
                      },
                    }),
              },
            }
          : {
=======
      splitChunks: {
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
              chunks: 'async',
              minSize: 20000,
              minChunks: 1,
              maxAsyncRequests: 30,
              maxInitialRequests: 30,
              cacheGroups: {
                vendor: {
                  name: 'vendor',
                  test: /[\\/]node_modules[\\/]/,
                  priority: -10,
                },
                default: {
                  name: 'default',
                  minChunks: 2,
                  priority: -20,
                  reuseExistingChunk: true,
                },
              },
<<<<<<< HEAD
            }) as NonNullable<webpack.Configuration['optimization']>['splitChunks'],
      },
      externals: ({ context, request }, callback) => {
        if (isV199) {
          // Webpack emits externals in index.js. Import the phone's native module when the intro runs.
          if (request === 'three') return callback(null, 'import ./payloads/shittim-three-runtime.js');
          if (request?.startsWith('three/addons/') || (request === 'gsap' && context?.endsWith('map'))) return callback();
        }
        if (!context || !request || ((isV199 || embeddedFrame) && request === 'klona')) {
=======
      },
    },
    externals: ({ context, request }, callback) => {
      if (!context || !request) {
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
          return callback();
        }

        if (
          request.startsWith('-') ||
          request.startsWith('.') ||
          request.startsWith('/') ||
          request.startsWith('!') ||
          request.startsWith('http') ||
          request.startsWith('@/') ||
          request.startsWith('@util/') ||
          path.isAbsolute(request) ||
          fs.existsSync(path.join(context, request)) ||
          fs.existsSync(request)
        ) {
          return callback();
        }

        if (
          ['vue', 'vue-router'].every(key => request !== key) &&
          ['pixi', 'react', 'vue'].some(key => request.includes(key))
        ) {
          return callback();
        }
        const global = {
          jquery: '$',
          lodash: '_',
          showdown: 'showdown',
          toastr: 'toastr',
          vue: 'Vue',
          'vue-router': 'VueRouter',
          yaml: 'YAML',
          zod: 'z',
        };
<<<<<<< HEAD
        const htmlEntryModule = {
          vue: 'https://testingcf.jsdelivr.net/npm/vue/+esm',
          'vue-router': 'https://testingcf.jsdelivr.net/npm/vue-router/+esm',
        };
        if (entry.html !== undefined && request in htmlEntryModule) {
          return callback(null, 'module-import ' + htmlEntryModule[request as keyof typeof htmlEntryModule]);
        }
=======
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
        if (request in global) {
          return callback(null, 'var ' + global[request as keyof typeof global]);
        }
        const cdn = {
          sass: 'https://jspm.dev/sass',
        };
<<<<<<< HEAD
        return callback(
          null,
          'module-import ' + (cdn[request as keyof typeof cdn] ?? `https://testingcf.jsdelivr.net/npm/${request}/+esm`),
        );
      },
    };
  };
}

export function createEntryConfig(name: string, narrative = 'standalone') {
  const entry = all_entries.find(candidate => entryName(candidate) === name);
  if (!entry) throw new Error(`Unknown Webpack entry: ${name}`);
  return parse_configuration(entry)({ narrative }, { mode: 'production' });
}

function selectActiveEntries() {
  const filter = process.env.BUILD_ENTRIES?.trim();
  if (!filter) return config.entries;
  const wanted = new Set(
    filter
      .split(/[\r\n,]+/)
      .map(item => item.trim().replaceAll('\\', '/'))
      .filter(Boolean),
  );
  if (wanted.size === 0) return config.entries;
  const selected = config.entries.filter(
    entry => wanted.has(entryTargetDir(entry)) || wanted.has(entryName(entry)),
  );
  if (selected.length === 0) {
    throw new Error(`No matching Webpack entries for BUILD_ENTRIES=${filter}`);
  }
  return selected;
}

export default selectActiveEntries().map(entry => (env: unknown, argv: unknown) => parse_configuration(entry)(env, argv));
=======
      const package_json = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'package.json'), 'utf-8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const package_versions = { ...package_json.devDependencies, ...package_json.dependencies };
      const version = package_versions[request]?.replace(/^[~^]/, '');
      const versioned_request = /^[.\d]+$/.test(version) ? `${request}@${version}` : request;
      return callback(
        null,
        'module-import ' +
          (cdn[request as keyof typeof cdn] ?? `https://testingcf.jsdelivr.net/npm/${versioned_request}/+esm`),
      );
    },
  });
}

export default config.entries.map(parse_configuration);
>>>>>>> 1b7b314c0c8f51c5bc72d52b2e50e584f5af1588
