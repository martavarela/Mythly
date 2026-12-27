// Run: ADMIN_TOKEN=yourSecret node suggestion-server.js
// Suggestions are appended to private-suggestions.txt (git-ignored).
// Only you can read them: GET /suggestions?token=yourSecret (or read the file directly).
const http = require('http'), fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, 'private-suggestions.txt');
const TOKEN = process.env.ADMIN_TOKEN;
const PORT = process.env.PORT || 3000;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST' && url.pathname === '/suggest') {
    let body = '';
    req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      try {
        const text = String(JSON.parse(body).suggestion || '').trim().slice(0, 240).replace(/\s+/g, ' ');
        if (!text) throw 0;
        fs.appendFileSync(FILE, new Date().toISOString() + '\t' + text + '\n');
        res.writeHead(204).end();
      } catch (e) { res.writeHead(400).end(); }
    });
    return;
  }
  if (url.pathname === '/suggestions') {
    if (!TOKEN || url.searchParams.get('token') !== TOKEN) return res.writeHead(403).end();
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end(fs.existsSync(FILE) ? fs.readFileSync(FILE) : '');
  }
  const f = path.join(__dirname, path.normalize(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!f.startsWith(__dirname + path.sep) || path.basename(f).startsWith('private-') || !fs.existsSync(f) || !fs.statSync(f).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(PORT, () => console.log('Mythly on http://localhost:' + PORT));
