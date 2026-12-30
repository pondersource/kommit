// Atomic needs an SDK that is large, so it is only fetched when someone picks
// Atomic. The published site has it at /atomic-sdk/ (see .github/workflows).
window.RSStorageLoadAtomicSDK = function () {
	return import(new URL('/atomic-sdk/index.mjs', window.location.origin).href);
};
