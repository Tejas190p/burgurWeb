// Tiny static server with no dependencies, so `npm run dev` works without `npm install`
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4' };
let port = Number(process.env.PORT) || 5173;

const server = http.createServer((req, res) => {
  const name = req.url.split('?')[0];
  const file = path.join(__dirname, path.normalize(name === '/' ? '/index.html' : name));
  const type = TYPES[path.extname(file)];
  fs.stat(file, (err, stat) => {
    if (err || !type || !stat.isFile() || !file.startsWith(__dirname + path.sep)) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    let start = 0, end = stat.size - 1, status = 200;
    // Browsers request videos in pieces ("Range"), and Safari requires it
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range && (range[1] || range[2])) {
      if (range[1]) { start = Number(range[1]); if (range[2]) end = Math.min(Number(range[2]), end); }
      else start = Math.max(0, stat.size - Number(range[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); return res.end(); }
      status = 206;
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    headers['Content-Length'] = end - start + 1;
    res.writeHead(status, headers);
    fs.createReadStream(file, { start, end }).pipe(res);
  });
});

// If the port is busy, try the next one
server.on('error', e => { if (e.code === 'EADDRINUSE') server.listen(++port); else throw e; });
server.on('listening', () => {
  console.log(`\n  EMBER is running (Ctrl+C to stop)\n\n  Local:   http://localhost:${port}/`);
  Object.values(os.networkInterfaces()).flat()
    .filter(n => n.family === 'IPv4' && !n.internal)
    .forEach(n => console.log(`  Network: http://${n.address}:${port}/`));
});
server.listen(port);
