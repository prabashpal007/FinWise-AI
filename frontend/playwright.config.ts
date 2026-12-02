import { defineConfig, chromium } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

function resolveBrowserLaunchOptions() {
  if (fs.existsSync(chromium.executablePath())) {
    return {}
  }
  const cacheDir = path.join(process.env.LOCALAPPDATA ?? '', 'ms-playwright')
  if (fs.existsSync(cacheDir)) {
    const dirs = fs
      .readdirSync(cacheDir)
      .filter((d) => d.startsWith('chromium-'))
      .sort()
      .reverse()
    for (const dir of dirs) {
      for (const sub of ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe']) {
        const candidate = path.join(cacheDir, dir, sub)
        if (fs.existsSync(candidate)) {
          return { executablePath: candidate }
        }
      }
    }
  }
  return { channel: 'msedge' as const }
}

export default defineConfig({
  testDir: './tests',
  testMatch: /.*\.spec\.ts/,
  reporter: 'list',
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:5174',
    headless: true,
    viewport: { width: 1440, height: 900 },
    launchOptions: resolveBrowserLaunchOptions(),
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174',
    port: 5174,
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
