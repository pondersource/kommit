// What a person does in Kommit, for both sets of tests.
const deckItem = (page, name) => page.locator('.KOMReviewMasterListItem', { hasText: name });

module.exports = {

	deckItem,

	async open (page) {
		await page.goto('/review');
		await page.locator('.KOMReview:not(.OLSKIsLoading)').waitFor();
	},

	async createDeck (page, name) {
		page.once('dialog', (e) => e.accept(name));
		await page.locator('.KOMReviewMasterCreateButton').click();
		await deckItem(page, name).waitFor();
	},

	async openCards (page, deck) {
		await deckItem(page, deck).click();
		await page.locator('.KOMReviewDetailToolbarCardsButton').click();
	},

	async createCard (page, front, rear) {
		await page.locator('.KOMBrowseCreateButton').click();
		await page.locator('.KOMBrowseInfoFormFrontTextField').fill(front);
		await page.locator('.KOMBrowseInfoFormRearTextField').fill(rear);
	},

	async closeCards (page) {
		await page.locator('.KOMBrowseCloseButton').click();
		await page.locator('.KOMReviewDetail').waitFor();
	},

	// Answers one question and stops
	async answer (page) {
		await page.locator('.KOMReviewDetailPlayButton').click();
		await page.waitForTimeout(300); // Kommit draws the first card again after 200 ms
		await page.locator('.KOMPlayFlipButton').click();
		await page.locator('.KOMPlayResponseButtonNext').click();
		await page.locator('.KOMPlayToolbarDoneButton').click();
		await page.locator('.KOMReviewDetail').waitFor();
	},

};
