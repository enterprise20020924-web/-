import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const directory = path.join(path.dirname(fileURLToPath(import.meta.url)),'.preview');
const server = http.createServer((request,response) => {
  try {
    const url = new URL(request.url,'http://127.0.0.1');
    const target = path.resolve(directory,url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).slice(1));
    if (!target.startsWith(directory + path.sep)) { response.writeHead(403).end(); return; }
    fs.readFile(target,(error,content) => {
      if(error) { response.writeHead(404).end(); return; }
      const types = { '.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png' };
      response.writeHead(200,{'Content-Type':types[path.extname(target)] ?? 'application/octet-stream','Cache-Control':'no-store'}); response.end(content);
    });
  } catch { response.writeHead(400).end(); }
});
server.listen(8796,'127.0.0.1',() => console.log('天赋星盘预览：http://127.0.0.1:8796/'));
