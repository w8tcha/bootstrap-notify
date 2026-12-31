import { defineConfig } from 'vitest/config';
import { playwright } from '@vitest/browser-playwright';

// Use the installed browser, so that no browser needs to be downloaded
const channel = process.platform === 'win32' ? 'msedge' : 'chrome';

export default defineConfig({
	optimizeDeps: {
		include: ['bootstrap']
	},
	test: {
		include: ['test/**/*.test.ts'],
		browser: {
			enabled: true,
			headless: true,
			screenshotFailures: false,
			provider: playwright({ launchOptions: { channel } }),
			instances: [{ browser: 'chromium' }]
		},
		coverage: {
			provider: 'v8',
			include: ['src/**/*.ts'],
			reporter: ['text', 'html', 'json-summary']
		}
	}
});
