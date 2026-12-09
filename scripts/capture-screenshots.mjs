import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const ORIGIN = (process.env.RHEA_SCREENSHOT_ORIGIN ?? 'http://localhost:3000').replace(/\/$/, '');
const SITES = [
  { slug: 'rhea-home', url: `${ORIGIN}/` },
  { slug: 'rhea-choose', url: `${ORIGIN}/choose` },
  { slug: 'rhea-workspace', url: `${ORIGIN}/workspace`, demoLogin: true },
];
const OUT = path.resolve(process.cwd(), 'public/showcase');
const MAX_FILE_BYTES = 150 * 1024;
const DEVICES = {
  desktop: {
    viewport: { width: 1440, height: 900 },
    output: { width: 1440, height: 900 },
    isMobile: false,
  },
  mobile: {
    viewport: { width: 390, height: 844 },
    output: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  },
};

async function encodeScreenshot(png, outputPath, outputSize) {
  let quality = 78;
  let image;
  do {
    image = await sharp(png)
      .resize(outputSize.width, outputSize.height, { fit: 'cover', position: 'top' })
      .webp({ quality, effort: 5 })
      .toBuffer();
    quality -= 6;
  } while (image.byteLength > MAX_FILE_BYTES && quality >= 48);

  if (image.byteLength > MAX_FILE_BYTES) {
    throw new Error(`Screenshot exceeds ${MAX_FILE_BYTES} bytes after optimization.`);
  }
  await fs.writeFile(outputPath, image);
}

async function main() {
  await fs.mkdir(OUT, { recursive: true });
  const browser = await chromium.launch();
  const manifest = [];
  const failures = [];

  try {
    for (const [deviceName, device] of Object.entries(DEVICES)) {
      const context = await browser.newContext({
        viewport: device.viewport,
        deviceScaleFactor: 1,
        isMobile: device.isMobile,
        hasTouch: device.hasTouch ?? false,
        reducedMotion: 'reduce',
      });

      for (const site of SITES) {
        const page = await context.newPage();
        const file = `${site.slug}-${deviceName}.webp`;
        try {
          if (site.demoLogin) {
            const response = await page.request.post(`${ORIGIN}/api/auth/login`, {
              data: {
                email: 'client@bakery.co',
                password: 'rhea-demo-user',
                name: 'Maya (Client)',
                role: 'client',
              },
            });
            if (!response.ok()) {
              throw new Error(`Demo sign-in failed with status ${response.status()}.`);
            }
          }

          await page.goto(site.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
          await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
          await page.waitForTimeout(1200);
          const png = await page.screenshot({ type: 'png' });
          const outputPath = path.join(OUT, file);
          await encodeScreenshot(png, outputPath, device.output);
          manifest.push({
            slug: site.slug,
            url: site.url,
            device: deviceName,
            src: `/showcase/${file}`,
            width: device.output.width,
            height: device.output.height,
            license: 'First-party Rhea Notebook content',
          });
          console.log(`saved ${file}`);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          failures.push(`${site.url} (${deviceName}): ${message}`);
          console.error(`FAILED ${site.url} (${deviceName}): ${message}`);
        } finally {
          await page.close();
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  await fs.writeFile(
    path.join(OUT, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
  );
  console.log(`Done. ${manifest.length} images, manifest written.`);
  if (failures.length) {
    throw new Error(`Screenshot capture failed:\n${failures.join('\n')}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
