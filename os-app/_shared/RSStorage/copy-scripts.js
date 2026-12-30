// Copies rs.js and its storage widget to where the pages load them from, as
// plain scripts: window.RemoteStorage and window.Widget. Call it at the end of
// package-postinstall.js, because OLSKAssetsCopyAssetsFromTo empties __external.
const fs = require('fs');
const path = require('path');

module.exports = function (root) {
	const target = path.join(root, 'os-app/_shared/__external/RSStorage');
	fs.mkdirSync(target, { recursive: true });

	Object.entries({
		'remotestorage.js': 'node_modules/remotestoragejs/release/remotestorage.js',
		'widget.js': 'node_modules/remotestorage-widget/build/widget.js',
		'atomic-sdk-loader.js': 'os-app/_shared/RSStorage/atomic-sdk-loader.js',
	}).forEach(function ([name, source]) {
		// The source maps are not copied
		fs.writeFileSync(path.join(target, name), fs.readFileSync(path.join(root, source), 'utf8').replace(/\n\/\/# sourceMappingURL=.*\s*$/, '\n'));
	});
};
