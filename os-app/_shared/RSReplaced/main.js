// When a document was changed here and on another device before the two synced,
// rs.js keeps the version of the storage and emits a `conflict` event. This
// remembers the version that was made here, so that the person can take it back.
// It stays in this browser, also after a reload.
//
// The same folder is used in pondersource/joybox and pondersource/kommit.

const kStorageKey = 'RSReplaced';

const mod = {

	_RSReplacedContent (inputData) {
		return JSON.stringify(Object.keys(inputData).filter(function (e) {
			return e[0] !== '$' && !e.match('ModificationDate');
		}).sort().map(function (e) {
			return [e, inputData[e]];
		}));
	},

	RSReplacedList (storage = window.localStorage) {
		try {
			return JSON.parse(storage.getItem(kStorageKey)) || [];
		} catch {
			return [];
		}
	},

	_RSReplacedWrite (inputData, storage) {
		if (inputData.length) {
			storage.setItem(kStorageKey, JSON.stringify(inputData));
		} else {
			storage.removeItem(kStorageKey);
		}

		return inputData;
	},

	// `mine` and `now` are the two versions, and empty when that side removed the document.
	RSReplacedAdd ({ key, name, mine, now }, storage = window.localStorage) {
		if (typeof key !== 'string' || !key) {
			throw new Error('RSErrorInputNotValid');
		}

		if (!mine && !now) {
			return mod.RSReplacedList(storage);
		}

		// Both sides made the same change, so nothing was lost.
		if (mine && now && mod._RSReplacedContent(mine) === mod._RSReplacedContent(now)) {
			return mod.RSReplacedList(storage);
		}

		// A later conflict on the same document has the latest edit made here.
		return mod._RSReplacedWrite(mod.RSReplacedList(storage).filter(function (e) {
			return e.key !== key;
		}).concat({
			key,
			name: name || '',
			mine: mine || null,
			now: now || null,
		}), storage);
	},

	RSReplacedForget (key, storage = window.localStorage) {
		return mod._RSReplacedWrite(mod.RSReplacedList(storage).filter(function (e) {
			return e.key !== key;
		}), storage);
	},

};

export default mod;
