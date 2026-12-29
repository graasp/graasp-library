import { expect, test } from '@playwright/test';

// the tests scroll to 1000px, the content can still move a little while loading
const MIN_SCROLL = 900;
const COLLECTION_PATH = '/collections/47238afb-5e21-4cf8-b2b1-5904af82a155';

// a timezone and a language that differ from the ones of the server
test.describe('Hydration', () => {
  test.use({ timezoneId: 'Asia/Kolkata', locale: 'fr-FR' });

  for (const path of ['/', '/search', COLLECTION_PATH]) {
    test(`${path} matches the server render`, async ({ page }) => {
      const reactErrors: string[] = [];
      page.on('pageerror', ({ message }) => {
        if (/Minified React error|hydrat/i.test(message)) {
          reactErrors.push(message);
        }
      });

      await page.goto(path);
      await page.waitForLoadState('load');
      // let react finish hydrating
      await page.waitForTimeout(2000);

      expect(reactErrors).toEqual([]);
    });
  }
});

test('Concurrent requests are rendered in their own language', async ({
  request,
}) => {
  const titles = {
    en: 'Browse and Discover',
    fr: 'Bibliothèque Graasp',
    es: 'Biblioteca Graasp',
  };
  const requests = Array.from({ length: 5 }, () =>
    Object.entries(titles),
  ).flat();

  const pages = await Promise.all(
    requests.map(async ([lang, title]) => {
      const response = await request.get('/', {
        headers: { 'Accept-Language': lang },
      });
      return { title, html: await response.text() };
    }),
  );

  for (const { title, html } of pages) {
    expect(html).toContain(title);
  }
});

test('Hydration keeps the scroll position', async ({ page }) => {
  // hold the scripts back to be able to scroll before the hydration
  let releaseScripts = () => {};
  const scriptsReleased = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route('**/assets/*.js', async (route) => {
    await scriptsReleased;
    await route.continue();
  });

  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.getByRole('link', { name: 'Start Here' })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 1000));
  releaseScripts();
  // let react finish hydrating
  await page.waitForTimeout(3000);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(MIN_SCROLL);

  // navigating to another page still resets the scroll position
  await page
    .getByRole('link', { name: 'Browse All Resources' })
    .evaluate((link: HTMLElement) => link.click());
  await page.waitForURL('**/search**');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

test('Reloading keeps the scroll position', async ({ page, browserName }) => {
  test.skip(
    browserName === 'firefox',
    'The scroll position is not restored in Firefox',
  );
  await page.goto('/');
  await page.waitForTimeout(2000);
  await page.evaluate(() => window.scrollTo(0, 1000));
  // the router saves the scroll position with a delay
  await page.waitForTimeout(500);

  await page.reload();
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(MIN_SCROLL);
  // it stays there once hydrated
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(MIN_SCROLL);
});
