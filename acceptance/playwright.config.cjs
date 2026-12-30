const { defineConfig } = require('@playwright/test');

// Tests the exported site, which is what gets published. Build it first:
// npm run build && npm run export
module.exports = defineConfig({
	testDir: '.',
	timeout: 60_000,
	forbidOnly: !!process.env.CI,
	use: {
		baseURL: 'http://localhost:8107',
		locale: 'en-US',
		serviceWorkers: 'block',
		actionTimeout: 10_000,
		trace: 'retain-on-failure',
		permissions: ['microphone'],
		launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
	},
	webServer: [
		{ command: 'node serve.cjs ../dist 8107', url: 'http://localhost:8107/review' },
		{
			command: 'node rs-stub/storage-server.cjs 8112',
			url: 'http://127.0.0.1:8112',
			gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
		},
	],
});
