// Serves a folder the way GitHub Pages does: node serve.cjs <folder> <port>
const { createServer } = require('node:http');
const { existsSync, readFileSync, statSync } = require('node:fs');
const { extname, join, normalize } = require('node:path');

const types = {
	'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
	'.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm',
};
const [folder, port] = process.argv.slice(2);

createServer(function (request, response) {
	const path = join(folder, normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname)));
	const file = [path, path + '.html', join(path, 'index.html')].find((e) => existsSync(e) && statSync(e).isFile());

	response.writeHead(file ? 200 : 404, { 'Content-Type': types[extname(file || '.html')] || 'application/octet-stream' });
	response.end(file && readFileSync(file));
}).listen(Number(port));
