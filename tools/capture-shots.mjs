import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const urls = process.argv.slice(2);
if (urls.length === 0) {
  console.error('Pass one or more page URLs to capture.');
  process.exitCode = 1;
} else {
  const outputDirectory = path.resolve('public/shots/tiles');
  await fs.mkdir(outputDirectory, { recursive: true });

  const existingFiles = await fs.readdir(outputDirectory);
  const nextIndex =
    existingFiles.reduce((maximum, filename) => {
      const match = /^t(\d+)\.jpg$/.exec(filename);
      return match ? Math.max(maximum, Number(match[1])) : maximum;
    }, -1) + 1;
  let index = nextIndex;
  const browser = await chromium.launch();

  try {
    const page = await browser.newPage({
      viewport: { width: 560, height: 747 },
      deviceScaleFactor: 1,
    });

    for (const url of urls) {
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        const maxScroll = await page.evaluate(() =>
          Math.max(
            0,
            document.documentElement.scrollHeight - window.innerHeight,
          ),
        );

        for (const position of [0, 0.5, 1]) {
          await page.evaluate(
            ({ fraction, scrollDistance }) =>
              window.scrollTo(0, Math.round(scrollDistance * fraction)),
            { fraction: position, scrollDistance: maxScroll },
          );
          await page.waitForTimeout(500);
          const filename = `t${String(index++).padStart(2, '0')}.jpg`;
          await page.screenshot({
            path: path.join(outputDirectory, filename),
            type: 'jpeg',
            quality: 85,
            fullPage: false,
          });
        }
        console.log(`Captured ${url}`);
      } catch (cause) {
        const message =
          cause instanceof Error ? cause.message : 'Unknown capture error';
        console.warn(`Skipped ${url}: ${message}`);
      }
    }
  } finally {
    await browser.close();
  }
}
