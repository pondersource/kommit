#!/usr/bin/env node
// Saves the site that `npm start` serves as plain files, so that any static
// host (GitHub Pages) can serve it. Run after `npm run build`:
//
//   node tools/static-export.js [folder]      (default: dist)
//
// It starts the app's own server on a free port, asks for every GET route in
// every language, follows the scripts, styles and images those pages use, and
// writes what it gets. Routes with a parameter, hidden routes, component previews (/stub/) and the routes in
// OLSK_EXPORT_SKIP (comma separated paths, default /proxy) are left out.
//
// The same file is used in pondersource/joybox and pondersource/kommit.

const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'production';

const root = process.cwd();
const output = path.resolve(root, process.argv[2] || 'dist');
const skip = (process.env.OLSK_EXPORT_SKIP || '/proxy').split(',');

const routes = function () {
	return require('glob').globSync('os-app/**/controller.js', {
		cwd: root,
		ignore: ['**/node_modules/**', '**/__*/**'],
		absolute: true,
	}).reduce(function (coll, file) {
		const controller = require(file);
		return !controller.OLSKControllerRoutes ? coll : coll.concat(Object.values(controller.OLSKControllerRoutes()));
	}, []).filter(function (e) {
		return e.OLSKRouteMethod === 'get' && !e.OLSKRoutePath.startsWith('/stub/') && !e.OLSKRouteIsHidden && !e.OLSKRouteRedirect && !e.OLSKRoutePath.includes(':') && !skip.includes(e.OLSKRoutePath);
	});
};

const targets = function (url, type) {
	if (path.extname(url) || !type.includes('html')) {
		return [url];
	}

	// Hosts differ in how they serve /play and /play/, so there is a file for both.
	return url === '/' ? ['/index.html'] : [`${ url }.html`, `${ url }/index.html`];
};

const references = function (url, type, body) {
	const found = [];
	const collect = function (pattern) {
		for (const match of body.matchAll(pattern)) {
			found.push(match[1]);
		}
	};

	if (type.includes('html')) {
		collect(/<(?:script|img|source|iframe)\b[^>]*?\bsrc=["']([^"']+)["']/g);
		collect(/<link\b(?=[^>]*\brel=["'](?:stylesheet|icon|manifest|apple-touch-icon)["'])[^>]*?\bhref=["']([^"']+)["']/g);
	}

	if (type.includes('css') || type.includes('html')) {
		collect(/url\(\s*["']?([^"')]+)["']?\s*\)/g);
		collect(/@import\s+["']([^"']+)["']/g);
	}

	return found.filter(function (e) {
		return !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(e);
	}).map(function (e) {
		return new URL(e.replace(/&amp;/g, '&'), `http://export.invalid${ url }`).pathname;
	});
};

const main = async function () {
	const pages = routes();

	if (!pages.length) {
		throw new Error(`No routes found under ${ root }/os-app`);
	}

	const app = require('OLSKExpress').OLSKExpressStart(root, {
		OLSKOptionSkipServer: true,
		OLSKOptionSkipCleanup: true,
	});
	const server = await new Promise(function (res, rej) {
		const item = app.listen(0, '127.0.0.1', function () {
			return res(item);
		}).on('error', rej);
	});
	const origin = `http://127.0.0.1:${ server.address().port }`;

	const required = pages.reduce(function (coll, e) {
		return coll.concat(e.OLSKRoutePath, (e.OLSKRouteLanguageCodes || []).map(function (language) {
			return `/${ language }${ e.OLSKRoutePath === '/' ? '' : e.OLSKRoutePath }`;
		}));
	}, []);
	const queue = required.slice();
	const seen = new Set(queue);
	const missing = [];

	fs.rmSync(output, { recursive: true, force: true });

	while (queue.length) {
		const url = queue.shift();
		// The server sends other languages to /<language>/..., which needs English here.
		const response = await fetch(origin + url, { headers: { 'Accept-Language': 'en' }, redirect: 'manual' });

		if (response.status !== 200) {
			missing.push(`${ response.status } ${ url }`);
			continue;
		}

		const type = response.headers.get('content-type') || '';
		const data = Buffer.from(await response.arrayBuffer());

		targets(url, type).forEach(function (e) {
			const file = path.join(output, decodeURIComponent(e));

			if (!file.startsWith(output + path.sep)) {
				throw new Error(`Outside the output folder: ${ e }`);
			}

			fs.mkdirSync(path.dirname(file), { recursive: true });
			fs.writeFileSync(file, data);
		});

		references(url, type, data.toString('utf8')).forEach(function (e) {
			if (!seen.has(e)) {
				seen.add(e);
				queue.push(e);
			}
		});
	}

	server.close();

	if (missing.length) {
		throw new Error(`Not found while exporting:\n${ missing.join('\n') }`);
	}

	// Without this, GitHub Pages leaves out folders that start with an underscore.
	fs.writeFileSync(path.join(output, '.nojekyll'), '');

	console.info(`${ seen.size } addresses saved in ${ path.relative(root, output) || output }`);
};

main().then(function () {
	process.exit(0);
}, function (error) {
	console.error(error.message);
	process.exit(1);
});
