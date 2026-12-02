import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const directory = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(directory, '../package.json'));
const webpack = require('webpack');
const { VueLoaderPlugin } = require('vue-loader');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');
const embedded = process.argv.includes('--embed');
const frontend = process.argv.find(arg => arg.startsWith('--frontend='))?.split('=')[1] ?? '正文前端V1.96';
const nativeEmbed = embedded && (process.argv.includes('--native-embed') || frontend === '正文前端V1.99');
const stagingArg = process.argv.find(arg => arg.startsWith('--staging='))?.slice('--staging='.length);
const stagingDir = stagingArg
  ? path.resolve(stagingArg)
  : path.resolve(directory, '../.codex-artifacts/narrative-v199');
const output = nativeEmbed
  ? path.join(stagingDir, 'astrolabe')
  : path.join(directory, embedded ? '.embedded' : '.preview');
const config = {
  mode: embedded ? 'production' : 'development',
  context: directory,
  entry: path.join(directory, embedded ? 'embedded.ts' : 'main.ts'),
  devtool: false,
  output: {
    path: output,
    filename: 'astrolabe.js',
    ...(embedded && { publicPath: '', library: { type: 'commonjs2' } }),
  },
  ...(nativeEmbed && {
    experiments: { outputModule: true },
    externals: { vue: 'var Vue' },
    output: {
      path: output,
      clean: false,
      filename: 'astrolabe.[contenthash:12].js',
      library: { type: 'module' },
      module: true,
    },
  }),
  module: {
    rules: [
      { test: /\.svg$/, type: 'asset/source' },
      { test: /\.(png|jpe?g|webp)$/i, resourceQuery: /url/, type: 'asset/inline' },
      { test: /\.vue$/, loader: require.resolve('vue-loader') },
      {
        test: /\.ts$/,
        loader: require.resolve('ts-loader'),
        options: {
          transpileOnly: true,
          configFile: path.join(directory, 'tsconfig.json'),
          appendTsSuffixTo: [/\.vue$/],
        },
      },
      {
        test: /\.css$/,
        use: [embedded ? MiniCssExtractPlugin.loader : require.resolve('style-loader'), require.resolve('css-loader')],
      },
    ],
  },
  resolve: { extensions: ['.ts', '.mjs', '.js', '.vue'] },
  plugins: [
    new webpack.NormalModuleReplacementPlugin(/src\/正文前端V1\.96\/vector\/AmamiMark\.vue$/, resource => {
      resource.request = path.resolve(directory, `../src/${frontend}/vector/AmamiMark.vue`);
    }),
    new webpack.NormalModuleReplacementPlugin(/src[\\/]正文前端V1\.99(?=[\\/])/, resource => {
      resource.request = resource.request.replace(/src[\\/]正文前端V1\.99(?=[\\/])/, `src/${frontend}`);
    }),
    new VueLoaderPlugin(),
    new webpack.DefinePlugin({
      __VUE_OPTIONS_API__: false,
      __VUE_PROD_DEVTOOLS__: false,
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
    }),
  ],
  performance: { hints: false },
};
if (embedded) {
  config.plugins.push(
    new MiniCssExtractPlugin({
      filename: nativeEmbed ? 'styles/[name].[contenthash:12].css' : 'astrolabe.css',
      runtime: false,
    }),
    new webpack.optimize.LimitChunkCountPlugin({ maxChunks: 1 }),
    new webpack.NormalModuleReplacementPlugin(/generated\/amami-vector-data(?:\.ts)?$/, resource => {
      resource.request = path.join(directory, 'embedded-amami-data.ts');
    }),
  );
}
if (nativeEmbed)
  config.plugins.push(compiler => {
    compiler.hooks.thisCompilation.tap('AstrolabeShadowStyles', compilation => {
      compilation.hooks.processAssets.tap(
        { name: 'AstrolabeShadowStyles', stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE },
        assets => {
          for (const [name, source] of Object.entries(assets)) {
            if (name.endsWith('.css'))
              compilation.updateAsset(
                name,
                new webpack.sources.RawSource(
                  source
                    .source()
                    .toString()
                    .replace(/:root\b/g, ':host, :root'),
                ),
              );
          }
        },
      );
    });
  });
const stats = await new Promise((resolve, reject) =>
  webpack(config, (error, stats) => {
    if (error || stats.hasErrors()) return reject(error ?? new Error(stats.toString({ all: false, errors: true })));
    console.log(stats.toString({ all: false, timings: true, assets: true, warnings: true }));
    resolve(stats);
  }),
);
fs.mkdirSync(output, { recursive: true });
if (nativeEmbed) {
  const files = stats.compilation.getAssets().map(asset => asset.name);
  const page = {
    entry: 'astrolabe/' + files.find(file => file.endsWith('.js')),
    css: files.filter(file => file.endsWith('.css')).map(file => 'astrolabe/' + file),
  };
  const list = JSON.stringify({ files, page });
  const manifest = path.join(output, '../astrolabe.json');
  if (!fs.existsSync(manifest) || fs.readFileSync(manifest, 'utf8') !== list) {
    const next = manifest + '.' + process.pid + '.tmp';
    fs.writeFileSync(next, list);
    fs.renameSync(next, manifest);
  }
  if (process.env.NARRATIVE_WATCH_INPUTS) {
    const inputs = [...stats.compilation.fileDependencies].filter(
      file => !file.includes(path.sep + 'node_modules' + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile(),
    );
    fs.writeFileSync(process.env.NARRATIVE_WATCH_INPUTS, JSON.stringify([...inputs, import.meta.filename]));
  }
} else if (embedded) {
  const bundle = {
    format: 'shadow-v2',
    code: fs.readFileSync(path.join(output, 'astrolabe.js'), 'utf8'),
    css: fs.readFileSync(path.join(output, 'astrolabe.css'), 'utf8').replace(/:root\b/g, ':host, :root'),
  };
  const destination = path.resolve(directory, `../src/${frontend}/talent/astrolabe-bundle.json`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, JSON.stringify(bundle));
  console.log('Embedded star chart generated: ' + destination);
} else {
  fs.writeFileSync(
    path.join(output, 'index.html'),
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#07142d"><link rel="icon" href="data:,"><title>天海学园 · 天赋星盘</title></head><body><div id="app"></div><script src="/astrolabe.js"></script></body></html>',
  );
}
