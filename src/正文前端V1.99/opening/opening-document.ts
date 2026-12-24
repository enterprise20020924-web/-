declare const __OPENING_PAGE__: { entry: string; css: string[] };
const page = __OPENING_PAGE__;
const absolute = (file: string) => new URL(file, __webpack_public_path__).href;
const links = page.css.map(file => `<link rel="stylesheet" href="${absolute(file)}">`).join('');
const script = absolute(page.entry);
const html =
  '<!doctype html><html><head><meta charset="utf-8">' +
  links +
  '<style>html,body{margin:0;padding:0;overflow-x:hidden}#app{display:flow-root}</style></head>' +
  `<body><div id="app"></div><script type="module" src="${script}" onerror="frameElement?.__bpOpeningContext?.failed?.(new Error(this.src))"></script></body></html>`;

export const getOpeningDocument = () => html;
