import { expect, test } from '@playwright/test';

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
