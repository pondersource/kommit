// With the real rs.js and a remoteStorage server on this computer.
const { test, expect } = require('@playwright/test');
const { signUp, connect } = require('./rs-stub/real.cjs');
const { answer, closeCards, createCard, createDeck, deckItem, open, openCards } = require('./kommit.cjs');

async function signIn (page, account) {
	await open(page);
	await page.locator('.OLSKAppToolbarCloudButton').click();
	await connect(page, account);
	await page.waitForURL('**/review**');
	await expect(page.locator('.OLSKAppToolbarCloudStatus')).toHaveText('Online');
}

test('cards, answers and a recording come back in a new browser', async ({ browser, page, request }) => {
	const account = await signUp(request, 'http://localhost:8112');

	// Made before connecting, so it has to be uploaded too
	await open(page);
	await createDeck(page, 'French');
	await signIn(page, account);

	await openCards(page, 'French');
	await createCard(page, 'bonjour', 'hello');
	await closeCards(page);
	await answer(page);
	await expect(page.locator('.KOMReviewToday')).toBeVisible();

	await page.locator('.KOMReviewDetailFormAudioIsEnabledFieldLabel').click();
	await page.locator('.KOMReviewDetailToolbarCardsButton').click();
	await page.locator('.OLSKCollectionItem', { hasText: 'bonjour' }).click();
	await page.locator('.KOMBrowseInfoFormFrontAudio .KOMBrowseInfoAudioUploadField').setInputFiles({
		name: 'bonjour.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from([0xff, 0xfb, 0x90, 0x00, 1, 2, 3, 4]),
	});
	await expect(page.locator('.KOMBrowseInfoFormFrontAudio .KOMBrowseInfoAudioPlaybackButton')).toBeVisible();

	await expect(async () => {
		const context = await browser.newContext();

		try {
			const other = await context.newPage();
			await signIn(other, account);
			await deckItem(other, 'French').click({ timeout: 10_000 });
			await expect(other.locator('.KOMReviewToday')).toBeVisible({ timeout: 10_000 });
			await other.locator('.KOMReviewDetailToolbarCardsButton').click();
			await other.locator('.OLSKCollectionItem', { hasText: 'bonjour' }).click({ timeout: 5_000 });
			await expect(other.locator('.KOMBrowseInfoFormRearTextField')).toHaveValue('hello');
			await expect(other.locator('.KOMBrowseInfoFormFrontAudio .KOMBrowseInfoAudioPlaybackButton')).toBeVisible();
		} finally {
			await context.close();
		}
	}).toPass({ timeout: 45_000 });
});
