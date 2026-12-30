const kDefaultRoute = require('./controller.js').OLSKControllerRoutes().shift();

const uLocalized = function (inputData) {
	return OLSKTestingLocalized(inputData, 'en');
};

describe('KOMReview_Cloud', function () {

	describe('OLSKAppToolbar', function test_OLSKAppToolbar() {

		before(function () {
			return browser.OLSKVisit(kDefaultRoute);
		});

		before(function () {
			return browser.OLSKLauncherRun('ZDRLauncherItemFakeDispatchConnected');
		});

		before(function () {
			return browser.OLSKLauncherRun('ZDRLauncherItemFakeDispatchOnline');
		});

		it('sets OLSKAppToolbarCloudOffline', function () {
			browser.assert.text('.OLSKAppToolbarCloudStatus', uLocalized('OLSKAppToolbarCloudStatusOnline'));
		});

		context('offline', function () {

			before(function () {
				return browser.OLSKLauncherRun('ZDRLauncherItemFakeDispatchOffline');
			});

			it('sets OLSKAppToolbarCloudOffline', function () {
				browser.assert.text('.OLSKAppToolbarCloudStatus', uLocalized('OLSKAppToolbarCloudStatusOffline'));
			});
		
		});

		context('error', function () {

			before(function () {
				return browser.OLSKLauncherRun('ZDRLauncherItemFakeDispatchError');
			});

			it('sets OLSKAppToolbarCloudError', function () {
				browser.assert.text('.OLSKAppToolbarCloudStatus', uLocalized('OLSKAppToolbarCloudStatusError'));
			});
		
		});
	
	});

	describe('RSStorage', function test_RSStorage() {

		before(function () {
			return browser.OLSKVisit(kDefaultRoute);
		});

		it('hides RSStorage', function () {
			browser.assert.elements('.RSStorage[hidden] .rs-widget', 1);
		});

		context('click OLSKAppToolbarCloudButton', function () {

			before(function () {
				return browser.pressButton('.OLSKAppToolbarCloudButton');
			});

			it('shows RSStorage', function () {
				browser.assert.elements('.RSStorage:not([hidden]) .rs-widget', 1);
			});

		});

		context('click again', function () {

			before(function () {
				return browser.pressButton('.OLSKAppToolbarCloudButton');
			});

			it('hides RSStorage', function () {
				browser.assert.elements('.RSStorage[hidden]', 1);
			});

		});

	});

});
