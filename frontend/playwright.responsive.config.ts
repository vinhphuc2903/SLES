import { defineConfig } from '@playwright/test'
export default defineConfig({
 testDir: './e2e/responsive', outputDir: 'test-results/responsive', workers: 1, retries: 0, timeout: 30000,
 reporter: [['list'], ['html', { outputFolder: 'playwright-report/responsive', open: 'never' }]],
 use: { baseURL: 'http://127.0.0.1:5187', browserName: 'chromium', hasTouch: true, screenshot: 'only-on-failure' },
 webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort', url: 'http://127.0.0.1:5187', reuseExistingServer: false },
 projects: [[320,568],[375,667],[390,844],[414,896],[440,956],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080]].map(([width,height])=>({name:`${width}x${height}`,use:{viewport:{width,height}}})),
})
