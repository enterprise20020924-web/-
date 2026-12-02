declare const __BATTLE_PAGE__: { entry: string; css: string[] };
const page = __BATTLE_PAGE__;
const absolute = (file: string) => new URL(file, __webpack_public_path__).href;
const links = page.css.map(file => `<link rel="stylesheet" href="${absolute(file)}">`).join('');
const script = absolute(page.entry);
const html =
  '<!doctype html><html><head><meta charset="utf-8">' +
  links +
  '<link rel="stylesheet" href="https://testingcf.jsdelivr.net/npm/@fortawesome/fontawesome-free/css/all.min.css">' +
  '<style>html,body{margin:0;padding:0;overflow-x:hidden}#app{display:flow-root}</style></head>' +
  `<body><div id="app"></div><script type="module" src="${script}" onerror="frameElement?.__crossDistanceContext?.failed?.(new Error(this.src))"></script></body></html>`;

let preloaded = false;
export function getBattleDocument() {
  if (!preloaded) {
    preloaded = true;
    const doc = document;
    for (const href of [script, ...page.css.map(absolute)]) {
      const link = doc.createElement('link');
      link.rel = href === script ? 'modulepreload' : 'preload';
      if (href !== script) link.as = 'style';
      link.href = href;
      doc.head.append(link);
    }
  }
  return html;
}
