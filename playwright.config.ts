import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// On this Mac, Firefox could not set up its profile in the normal home folder,
// so it gets its own home folder inside the project.
const firefoxHome = path.join(__dirname, '.firefox-home');
mkdirSync(path.join(firefoxHome, 'Library', 'Application Support'), { recursive: true });
mkdirSync(path.join(firefoxHome, 'Library', 'Caches'), { recursive: true });

export default defineConfig({
  testDir: './tests',
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'firefox',
      use: {
        ...devices['Desktop Firefox'],
        launchOptions: {
          env: { ...process.env, HOME: firefoxHome, CFFIXED_USER_HOME: firefoxHome },
        },
      },
    },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Starts the app before the tests and stops it afterwards.
  webServer: {
    command: 'python3 -m http.server 4173 --directory app',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
});
