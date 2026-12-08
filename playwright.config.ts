import { defineConfig, devices } from '@playwright/test';

// E2E_PORT, falls 4173 schon belegt ist (z. B. durch ein anderes Projekt)
const PORT = Number(process.env.E2E_PORT ?? 4173);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/typenhebel/`,
    trace: 'retain-on-failure',
  },
  // Firefox ist die Hauptplattform im Alltag (Fedora), Chromium deckt Chrome/Edge unter Windows ab.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
  },
});
