const { deepEqual, throws } = require('assert');

const mod = require('./main.js').default;

const uStorage = function (data = {}) {
	return {
		getItem: (e) => e in data ? data[e] : null,
		setItem: (key, value) => data[key] = value,
		removeItem: (e) => delete data[e],
	};
};

describe('RSReplacedAdd', function test_RSReplacedAdd() {

	it('throws if no key', function () {
		throws(function () {
			mod.RSReplacedAdd({ mine: {} }, uStorage());
		}, /RSErrorInputNotValid/);
	});

	it('remembers both versions', function () {
		const storage = uStorage();
		mod.RSReplacedAdd({ key: 'a', name: 'alfa', mine: { Notes: '1' }, now: { Notes: '2' } }, storage);
		deepEqual(mod.RSReplacedList(storage), [{ key: 'a', name: 'alfa', mine: { Notes: '1' }, now: { Notes: '2' } }]);
	});

	it('uses null for a removed version', function () {
		deepEqual(mod.RSReplacedAdd({ key: 'a', name: 'alfa', mine: { Notes: '1' }, now: undefined }, uStorage())[0].now, null);
		deepEqual(mod.RSReplacedAdd({ key: 'a', name: 'alfa', mine: false, now: { Notes: '1' } }, uStorage())[0].mine, null);
	});

	it('skips if only the modification date differs', function () {
		deepEqual(mod.RSReplacedAdd({
			key: 'a',
			mine: { Notes: '1', XYZModificationDate: 1, $local: true },
			now: { XYZModificationDate: 2, Notes: '1' },
		}, uStorage()), []);
	});

	it('replaces an earlier one with the same key', function () {
		const storage = uStorage();
		mod.RSReplacedAdd({ key: 'a', mine: { Notes: '1' }, now: { Notes: '2' } }, storage);
		mod.RSReplacedAdd({ key: 'a', mine: { Notes: '3' }, now: { Notes: '4' } }, storage);
		deepEqual(mod.RSReplacedList(storage).map((e) => e.mine.Notes), ['3']);
	});

});

describe('RSReplacedForget', function test_RSReplacedForget() {

	it('removes only that key', function () {
		const storage = uStorage();
		mod.RSReplacedAdd({ key: 'a', mine: { Notes: '1' }, now: null }, storage);
		mod.RSReplacedAdd({ key: 'b', mine: { Notes: '1' }, now: null }, storage);
		deepEqual(mod.RSReplacedForget('a', storage).map((e) => e.key), ['b']);
	});

});

describe('RSReplacedList', function test_RSReplacedList() {

	it('is empty if the stored text is broken', function () {
		deepEqual(mod.RSReplacedList(uStorage({ RSReplaced: '{' })), []);
	});

});
