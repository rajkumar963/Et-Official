import { expect, test, type Page } from '@playwright/test';
import { computeAnalytics } from '../../backend/src/modules/analytics/calculations';

test.use({ reducedMotion: 'reduce' });

async function learnerSession(page: Page) {
  await page
    .context()
    .addCookies([
      { name: 'tj_refresh', value: 'course-test', url: test.info().project.use.baseURL! },
    ]);
  await page.route('**/auth/me', (route) =>
    route.fulfill({
      json: {
        data: {
          id: 'learner',
          name: 'Learner',
          email: 'learner@example.com',
          providers: [],
          startingBalance: 1000,
          isAdmin: false,
        },
      },
    }),
  );
  await page.route('**/trades', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/withdrawals', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/orders', (route) => route.fulfill({ json: { data: [] } }));
  await page.route('**/analytics/summary', (route) =>
    route.fulfill({ json: { data: computeAnalytics([], 1000) } }),
  );
}

test('free video course shows 0 USDT and sends guests to sign in without payment', async ({
  page,
}) => {
  await page.goto('/courses/trading-foundations');
  await expect(
    page.getByRole('heading', { name: 'Trading Foundations', exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel('Enroll in this course')).toContainText('0 USDT');
  await expect(page.getByText('How to start trading', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Check your understanding', { exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Start free course' }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard%2Fcourses%2Ftrading-foundations/);
});

test('free course is in My courses without a purchase and shows the video empty state', async ({
  page,
}) => {
  await learnerSession(page);
  await page.route('**/courses/trading-foundations/content', (route) =>
    route.fulfill({
      json: {
        data: { productId: 'trading-foundations', title: 'Trading Foundations', lessons: [] },
      },
    }),
  );
  await page.goto('/dashboard/courses');
  await page.getByRole('link', { name: 'Watch lessons' }).click();
  await expect(page.getByRole('heading', { name: 'Lessons are on the way' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'This course is locked' })).toHaveCount(0);
});

test('free course opens uploaded videos through the existing lesson player', async ({ page }) => {
  await learnerSession(page);
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ body: '<html><body>Video provider</body></html>', contentType: 'text/html' }),
  );
  await page.route('**/courses/trading-foundations/content', (route) =>
    route.fulfill({
      json: {
        data: {
          productId: 'trading-foundations',
          title: 'Trading Foundations',
          lessons: [
            {
              id: 'one',
              title: 'Getting started video',
              order: 0,
              provider: 'youtube',
              embedUrl: 'https://www.youtube-nocookie.com/embed/abcdefghijk',
            },
            {
              id: 'two',
              title: 'Money management video',
              order: 1,
              provider: 'youtube',
              embedUrl: 'https://www.youtube-nocookie.com/embed/lmnopqrstuv',
            },
          ],
        },
      },
    }),
  );
  await page.goto('/checkout/trading-foundations');
  await expect(page).toHaveURL('/dashboard/courses/trading-foundations');
  await expect(page.locator('iframe[title="Getting started video"]')).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('iframe[title="Money management video"]')).toHaveAttribute(
    'src',
    /lmnopqrstuv/,
  );
  await expect(page.getByRole('button', { name: 'Next', exact: true })).toBeDisabled();
});
