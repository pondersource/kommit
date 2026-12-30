// Lets people choose where the app saves: remoteStorage (and Nextcloud), Solid,
// Linked Web Storage, Atomic, NextGraph, Dropbox, Google Drive or OneDrive.
// Uses the rs.js storage widget, in a panel that opens from the app's toolbar.
//
//   const storage = RSStorage.RSStorageSetup({ callbackPath: '/review' });
//   zerodatawrap.ZDRWrap({ ZDRParamLibrary: storage.library, ... });
//   storage.toggle();
//
// Needs the scripts from copy-scripts.js on the page, before the app's own.

// Public application IDs. An address only works after it was registered there.
const apiKeys = {
	googledrive: '682507954614-erhifm4fj4dt7ft6duto0smcp54fmi6i.apps.googleusercontent.com',
	dropbox: 'gaezgoax9khjilj',
	onedrive: '580dcb92-f05e-4ec9-ac33-48f005b8bd01',
};

const pendingKey = 'pondersource:pending-storage-provider';

const mod = {

	// Google and Dropbox return to one registered address, so sign-in starts from
	// there, also when the person is on another page such as /fr/review.
	_RSStorageCallback (rs, callbackPath, browser = window) {
		const done = new WeakSet();
		const providers = ['googledrive', 'dropbox'];

		const prepare = function () {
			providers.forEach(function (e) {
				const backend = rs[e];

				if (!backend || done.has(backend)) {
					return;
				}

				const connect = backend.connect.bind(backend);

				backend.connect = async function () {
					if (browser.location.pathname === callbackPath) {
						return connect(...arguments);
					}

					browser.sessionStorage.setItem(pendingKey, e);
					browser.location.assign(callbackPath);
				};

				done.add(backend);
			});
		};

		prepare();
		rs.on('features-loaded', prepare);
		rs.on('ready', function () {
			prepare();

			const pending = browser.sessionStorage.getItem(pendingKey);

			if (browser.location.pathname !== callbackPath || !providers.includes(pending)) {
				return;
			}

			browser.sessionStorage.removeItem(pendingKey);

			rs[pending] && Promise.resolve().then(function () {
				return rs[pending].connect();
			}).catch(console.error);
		});
	},

	RSStorageSetup (options = {}) {
		const RemoteStorage = window.RemoteStorage;

		if (RemoteStorage.Atomic) {
			RemoteStorage.Atomic.loadSDK = window.RSStorageLoadAtomicSDK;
		}

		const panel = document.createElement('div');
		panel.className = 'RSStorage';
		panel.hidden = true;
		Object.assign(panel.style, {
			position: 'fixed',
			right: '0',
			zIndex: 1000,
			width: '370px',
			maxWidth: '100%',
			overflow: 'auto',
			userSelect: 'text',
		});
		document.body.appendChild(panel);

		const outputData = {

			client: null,

			show () {
				panel.hidden = false;
				place();
			},

			hide () {
				panel.hidden = true;
			},

			toggle () {
				panel.hidden ? outputData.show() : outputData.hide();
			},

		};

		// Right above the toolbar button, so that the same button can close it
		const place = function () {
			const button = document.querySelector(options.button || '.OLSKAppToolbarCloudButton');
			const space = button ? Math.max(35, window.innerHeight - button.getBoundingClientRect().top + 5) : 35;

			panel.style.bottom = `${ space }px`;
			panel.style.maxHeight = `calc(100% - ${ space + 10 }px)`;
		};
		window.addEventListener('resize', place);

		window.addEventListener('keydown', function (event) {
			if (event.key === 'Escape' && !panel.hidden) {
				event.stopPropagation();
				outputData.hide();
			}
		}, true);

		// zerodatawrap constructs the library itself. The widget has to listen
		// before rs.js finishes loading, or it misses the 'connected' event.
		outputData.library = Object.assign(function (config) {
			const rs = outputData.client = new RemoteStorage(config);

			rs.setApiKeys(apiKeys);
			mod._RSStorageCallback(rs, options.callbackPath || '/');

			new window.Widget(rs, {
				solidProviders: { allowAnyProvider: true },
				leaveOpen: true,
				skipInitial: true,
				modalBackdrop: false,
			}).attach(panel);

			rs.on('pod-not-selected', outputData.show);
			rs.on('error', function (error) {
				if (!rs.connected || (error && error.name === 'Unauthorized')) {
					outputData.show();
				}
			});

			(options.onClient || function () {})(rs);

			return rs;
		}, {
			// zerodatawrap recognizes rs.js by this property
			Unauthorized: RemoteStorage.Unauthorized,
		});

		return outputData;
	},

};

export default mod;
