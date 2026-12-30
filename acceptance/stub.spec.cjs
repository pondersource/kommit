// Without a storage server: rs-stub/ takes the place of rs.js.
const { test: base, expect } = require('@playwright/test');
const { fixtures } = require('./rs-stub/playwright.cjs');
const { answer, closeCards, createCard, createDeck, deckItem, open, openCards } = require('./kommit.cjs');

const test = base.extend(fixtures);

test.use({ rsScript: '**/RSStorage/remotestorage.js' });

const cards = (storage) => storage.paths('/kommit/').filter((e) => e.match(/kom_cards\/.*\/main$/));
const spacings = (storage) => storage.paths('/kommit/').filter((e) => e.match(/\/spacing-/));

async function start (page, storage) {
	await open(page);
	await createDeck(page, 'French');
	await openCards(page, 'French');
	await createCard(page, 'bonjour', 'hello');
	await expect.poll(() => cards(storage).map((e) => storage.json(e).KOMCardRearText)).toEqual(['hello']);
}

test('a deck and a card are saved and show on another device', async ({ page, storage, newDevice }) => {
	await start(page, storage);
	expect(storage.contentType(cards(storage)[0])).toContain('application/json');

	const other = await newDevice();
	await open(other);
	await openCards(other, 'French');
	await other.locator('.OLSKCollectionItem', { hasText: 'bonjour' }).click();
	await expect(other.locator('.KOMBrowseInfoFormRearTextField')).toHaveValue('hello');
});

test('an edit from another device shows in the list and in the open card', async ({ page, storage }) => {
	await start(page, storage);
	await createCard(page, 'merci', 'thanks');
	await expect.poll(() => cards(storage).map((e) => storage.json(e).KOMCardRearText).sort()).toEqual(['hello', 'thanks']);

	for (const path of cards(storage)) {
		const card = storage.json(path);
		await storage.write(path, { ...card, KOMCardFrontText: card.KOMCardFrontText + '!', KOMCardRearText: card.KOMCardRearText + '!' });
	}

	await expect(page.locator('.OLSKCollectionItem', { hasText: 'bonjour!' })).toBeVisible();
	await expect(page.locator('.OLSKCollectionItem', { hasText: 'merci!' })).toBeVisible();
	await expect(page.locator('.KOMBrowseInfoFormRearTextField')).toHaveValue('thanks!');
});

test('an answer reaches a device that has the deck open', async ({ page, storage, newDevice }) => {
	await start(page, storage);
	await closeCards(page);

	const other = await newDevice();
	await open(other);
	await deckItem(other, 'French').click();
	await expect(other.locator('.KOMReviewToday')).toHaveCount(0);

	await answer(page);
	// The next question can be saved too, without an answer
	await expect.poll(() => spacings(storage).flatMap((e) => storage.json(e).KOMSpacingChronicles).length).toBe(1);
	await expect(other.locator('.KOMReviewToday')).toBeVisible();
});

test('a card that another device changed too shows that version and offers mine', async ({ page, storage, newDevice }) => {
	await start(page, storage);
	const [path] = cards(storage);

	storage.offline = true;
	await page.locator('.KOMBrowseInfoFormRearTextField').fill('mine');
	await page.waitForTimeout(1000);
	storage.offline = false;
	await storage.write(path, { ...storage.json(path), KOMCardRearText: 'theirs' });

	await expect(page.locator('.RSReplacedText')).toContainText('bonjour');
	await expect(page.locator('.KOMBrowseInfoFormRearTextField')).toHaveValue('theirs');

	await page.locator('.RSReplacedRestoreButton').click();
	await expect(page.locator('.RSReplaced')).toHaveCount(0);
	await expect(page.locator('.KOMBrowseInfoFormRearTextField')).toHaveValue('mine');
	await expect.poll(() => storage.json(path).KOMCardRearText).toBe('mine');
});

test('answers given on two devices at the same time are both kept', async ({ page, storage }) => {
	await start(page, storage);
	await closeCards(page);

	const date = '2026-01-02T12:00:00.000Z';
	const card = cards(storage)[0];
	const sides = ['forward', 'backward'].map((e) => card.replace(/main$/, 'spacing-' + e));

	storage.offline = true;
	await answer(page);
	await page.waitForTimeout(500);
	storage.offline = false;

	// Kommit picks which side it asks first
	for (const path of sides) {
		await storage.write(path, {
			KOMSpacingID: `${ storage.json(card).KOMCardID }-${ path.split('-').pop() }`,
			KOMSpacingChronicles: [{
				KOMChronicleDrawDate: date, KOMChronicleFlipDate: date, KOMChronicleResponseDate: date, KOMChronicleResponseType: 'RESPONSE_GOOD',
			}],
		});
	}

	await expect.poll(() => sides.map((e) => storage.json(e).KOMSpacingChronicles.length).sort()).toEqual([1, 2]);

	const both = sides.map((e) => storage.json(e)).find((e) => e.KOMSpacingChronicles.length === 2);
	expect(both.KOMSpacingChronicles[0].KOMChronicleResponseDate).toBe(date);
	expect(both.KOMSpacingIsLearning).toBe(true);
	await expect(page.locator('.RSReplaced')).toHaveCount(0);
});

test('a deck removed elsewhere disappears', async ({ page, storage }) => {
	await start(page, storage);
	await closeCards(page);
	await page.locator('.KOMReviewDetailToolbarBackButton').click();

	for (const path of storage.paths('/kommit/')) {
		await storage.remove(path);
	}

	await expect(deckItem(page, 'French')).toHaveCount(0);
});

test('disconnecting removes the decks from this device only', async ({ page, storage }) => {
	await start(page, storage);
	await closeCards(page);
	await page.locator('.OLSKAppToolbarCloudButton').click();
	await page.locator('.rs-box-connected .rs-disconnect').click();

	await expect(page.locator('.KOMReviewMasterListItem')).toHaveCount(0);
	await expect(page.locator('.rs-box-choose')).toBeVisible();
	expect(cards(storage)).toHaveLength(1);
});

test('the cloud button opens and closes the storage chooser', async ({ page }) => {
	await open(page);
	await page.locator('.OLSKAppToolbarCloudButton').click();
	await expect(page.locator('.rs-choose-solid')).toBeVisible();
	await page.locator('.OLSKAppToolbarCloudButton').click();
	await expect(page.locator('.RSStorage')).toBeHidden();
});
