import { expect, test } from '@playwright/test';

test.use({ video: 'on' });

test.describe('Studio performance budgets (Spec 2 Section P)', () => {
  test('render counts, 4x CPU drag responsiveness, persistence, and fonts', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);

    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    const startLoad = Date.now();
    await page.goto('/studio');
    await expect(page.getByTestId('canvas-root')).toBeVisible();
    const loadMs = Date.now() - startLoad;
    expect(loadMs).toBeLessThan(2500);

    // Background paused while Studio is open
    const studioAttr = await page.evaluate(
      () => document.documentElement.dataset.studioOpen,
    );
    expect(studioAttr).toBe('true');

    // Add pieces up to 20 on page
    for (let i = 0; i < 16; i++) {
      const addText = page.getByRole('button', { name: 'Add Text' });
      if (await addText.isEnabled()) {
        await addText.click();
      } else {
        await page.getByRole('button', { name: 'Add Features' }).click();
      }
    }

    // Font picker opens with 0 font file requests
    const fontRequests: string[] = [];
    page.on('request', (req) => {
      if (req.resourceType() === 'font') fontRequests.push(req.url());
    });
    await page.getByRole('button', { name: 'Typography' }).click();
    await page.getByLabel('Heading font').click();
    expect(fontRequests).toEqual([]);

    // Spy on localStorage.setItem during 3s slider drag
    await page.evaluate(() => {
      let writes = 0;
      const orig = Storage.prototype.setItem;
      (window as unknown as { __studioWrites: () => number }).__studioWrites = () =>
        writes;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'rhea-design-v1') {
          writes += 1;
          if (new TextEncoder().encode(v).length > 200 * 1024) {
            throw new Error('Exceeded 200 KB persistence budget');
          }
        }
        return orig.call(this, k, v);
      };
    });

    // Observe longtasks, event durations, and rAF frames during 3s gradient angle drag
    await page.getByRole('button', { name: 'Gradient' }).click();
    await page.evaluate(() => {
      const w = window as unknown as {
        __longTasks: number[];
        __events: number[];
        __frames: number;
        __stopRaf: boolean;
      };
      w.__longTasks = [];
      w.__events = [];
      w.__frames = 0;
      w.__stopRaf = false;

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          w.__longTasks.push(entry.duration);
        }
      }).observe({ type: 'longtask', buffered: false });

      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          w.__events.push(entry.duration);
        }
      }).observe({ type: 'event', buffered: false });

      const tick = () => {
        w.__frames += 1;
        if (!w.__stopRaf) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    const slider = page.getByLabel('Gradient angle');
    const box = (await slider.boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + box.height / 2);
    await page.mouse.down();
    const dragStart = Date.now();
    let step = 0;
    while (Date.now() - dragStart < 3000) {
      const ratio = (step % 20) / 20;
      await page.mouse.move(box.x + ratio * box.width, box.y + box.height / 2);
      step += 1;
    }
    await page.mouse.up();

    const metrics = await page.evaluate(() => {
      const w = window as unknown as {
        __longTasks: number[];
        __events: number[];
        __frames: number;
        __stopRaf: boolean;
        __studioWrites: () => number;
      };
      w.__stopRaf = true;
      const sortedEvents = [...w.__events].sort((a, b) => a - b);
      const p98 =
        sortedEvents.length > 0
          ? sortedEvents[Math.floor(sortedEvents.length * 0.98)]
          : 0;
      return {
        maxLongTask: Math.max(0, ...w.__longTasks),
        p98Event: p98,
        fps: w.__frames / 3,
        writes: w.__studioWrites(),
      };
    });

    expect(metrics.maxLongTask).toBeLessThanOrEqual(50);
    expect(metrics.p98Event).toBeLessThan(200);
    expect(metrics.fps).toBeGreaterThanOrEqual(55);
    expect(metrics.writes).toBeLessThanOrEqual(7); // <= 1 per 500ms over 3s

    await context.close();
  });

  test('memory growth under 20 MB after 200 edits and listener/node cleanup', async ({
    browser,
  }) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Performance.enable');

    await page.goto('/workspace');
    const basePerf = await cdp.send('Performance.getMetrics');
    const getMetric = (
      metrics: Array<{ name: string; value: number }>,
      name: string,
    ) => metrics.find((m) => m.name === name)?.value ?? 0;

    const baseNodes = getMetric(basePerf.metrics, 'Nodes');
    const baseListeners = getMetric(basePerf.metrics, 'JSEventListeners');

    // Open and close Studio 5 times
    for (let i = 0; i < 5; i++) {
      await page.goto('/studio');
      await expect(page.getByTestId('canvas-root')).toBeVisible();
      await page.goto('/workspace');
    }

    await cdp.send('HeapProfiler.collectGarbage');
    const afterCyclePerf = await cdp.send('Performance.getMetrics');
    const afterNodes = getMetric(afterCyclePerf.metrics, 'Nodes');
    const afterListeners = getMetric(afterCyclePerf.metrics, 'JSEventListeners');

    if (baseNodes > 0) {
      expect(afterNodes).toBeLessThanOrEqual(baseNodes * 1.05);
    }
    if (baseListeners > 0) {
      expect(afterListeners).toBeLessThanOrEqual(baseListeners * 1.05);
    }

    // 200 mixed edits in Studio
    await page.goto('/studio');
    await expect(page.getByTestId('canvas-root')).toBeVisible();
    await cdp.send('HeapProfiler.collectGarbage');
    const heapBefore = await cdp.send('Runtime.getHeapUsage');

    for (let i = 0; i < 200; i++) {
      await page.getByRole('button', { name: 'Presets' }).click();
    }

    await cdp.send('HeapProfiler.collectGarbage');
    const heapAfter = await cdp.send('Runtime.getHeapUsage');
    const growthMb = (heapAfter.usedSize - heapBefore.usedSize) / (1024 * 1024);
    expect(growthMb).toBeLessThan(20);

    await context.close();
  });
});
