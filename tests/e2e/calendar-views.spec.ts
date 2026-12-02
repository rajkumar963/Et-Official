import { test, expect, type Page } from '@playwright/test';
import { computeAnalytics } from '../../backend/src/modules/analytics/calculations';
import type { TradeDto } from '@et-trader/shared';

test.use({ reducedMotion: 'reduce', timezoneId: 'Asia/Kolkata' });

const trades: TradeDto[] = [
  ['2025-12-31', 'PRIOR', 50],
  ['2026-01-01', 'JAN', 25],
  ['2026-11-29', 'NOV', -20],
  ['2026-12-01', 'DEC', 100],
  ['2026-12-05', 'SAT', -30],
  ['2026-12-06', 'NEXT', 10],
  ['2027-01-01', 'FUTURE', 500],
].map(([date, symbol, pnl], i) => ({
  id: String(i),
  date: String(date),
  symbol: String(symbol),
  pnl: Number(pnl),
  side: 'long',
  strategy: '',
  notes: '',
  tags: [],
  createdAt: '2026-12-01T06:00:00Z',
  updatedAt: '2026-12-01T06:00:00Z',
}));

async function openCalendar(page: Page, now = '2026-12-01T12:00:00') {
  await page.clock.setFixedTime(new Date(`${now}+05:30`));
  await page
    .context()
    .addCookies([
      { name: 'tj_refresh', value: 'calendar-test', url: test.info().project.use.baseURL! },
    ]);
  await page.route('**/auth/me', (route) =>
    route.fulfill({
      json: {
        data: {
          id: 'calendar-test',
          name: 'Calendar Tester',
          email: 'calendar@example.com',
          providers: [],
          startingBalance: 1000,
          isAdmin: false,
        },
      },
    }),
  );
  await page.route('**/trades', (route) => route.fulfill({ json: { data: trades } }));
  await page.route('**/analytics/summary', (route) =>
    route.fulfill({ json: { data: computeAnalytics(trades, 1000) } }),
  );
  await page.route('**/withdrawals', (route) => route.fulfill({ json: { data: [] } }));
  await page.goto('/dashboard/calendar');
  await expect(page.getByRole('heading', { name: 'Trade Calendar', exact: true })).toBeVisible();
}

async function totals(
  page: Page,
  label: string,
  pnl: string,
  green: number,
  red: number,
  count: number,
) {
  await expect(page.locator('article').filter({ hasText: label }).locator('strong')).toHaveText(
    pnl,
  );
  for (const [label, value] of [
    ['Green days', green],
    ['Red days', red],
    ['Trades logged', count],
  ]) {
    await expect(
      page
        .locator('article')
        .filter({ hasText: String(label) })
        .locator('strong'),
    ).toHaveText(String(value));
  }
}

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
}

test('calendar views filter totals, navigate, drill down and log for the chosen day', async ({
  page,
}) => {
  await openCalendar(page);
  const view = page.getByRole('group', { name: 'Calendar view' });
  await expect(view.getByRole('button', { name: 'month', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByTestId('calendar-cell')).toHaveCount(42);
  await totals(page, 'Monthly net P&L', '+$80.00', 2, 1, 3);
  await fits(page);
  await page.screenshot({ path: test.info().outputPath('month.png'), fullPage: true });

  await view.getByRole('button', { name: 'week', exact: true }).click();
  await expect(page.getByTestId('calendar-cell')).toHaveCount(7);
  await expect(page.getByRole('heading', { name: 'Nov 29 – Dec 5, 2026' })).toBeVisible();
  await totals(page, 'Weekly net P&L', '+$50.00', 1, 2, 3);
  await fits(page);
  await page.getByRole('button', { name: 'Previous week' }).click();
  await totals(page, 'Weekly net P&L', '$0.00', 0, 0, 0);
  await page.getByRole('button', { name: 'Today', exact: true }).click();

  await view.getByRole('button', { name: 'day', exact: true }).click();
  await totals(page, 'Daily net P&L', '+$100.00', 1, 0, 1);
  await expect(page.getByRole('button', { name: 'Inspect DEC', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Inspect SAT', exact: true })).toHaveCount(0);
  await fits(page);
  await page.getByRole('button', { name: 'Previous day' }).click();
  await expect(page.getByRole('heading', { name: 'November 30, 2026' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'No trades for this day' })).toBeVisible();
  await page.getByRole('button', { name: 'Log trade for this day', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Trading date')).toHaveValue('2026-11-30');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Today', exact: true }).click();

  await view.getByRole('button', { name: 'year', exact: true }).click();
  await expect(page.getByTestId('calendar-month')).toHaveCount(12);
  await totals(page, 'Yearly net P&L', '+$85.00', 3, 2, 5);
  await fits(page);
  await page.screenshot({ path: test.info().outputPath('year.png'), fullPage: true });
  await page.getByRole('button', { name: 'Next year' }).click();
  await totals(page, 'Yearly net P&L', '+$500.00', 1, 0, 1);
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: /^November 2026,/ }).click();
  await expect(view.getByRole('button', { name: 'month', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await totals(page, 'Monthly net P&L', '-$20.00', 0, 1, 1);
  await page.getByRole('button', { name: /^2026-11-29,/ }).click();
  await expect(
    page.getByRole('dialog').getByRole('button', { name: 'Inspect NOV', exact: true }),
  ).toBeVisible();
});

test('weeks span years and month navigation clamps to leap day', async ({ page }) => {
  await openCalendar(page, '2026-01-01T12:00:00');
  const view = page.getByRole('group', { name: 'Calendar view' });
  await view.getByRole('button', { name: 'week', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dec 28, 2025 – Jan 3, 2026' })).toBeVisible();
  await totals(page, 'Weekly net P&L', '+$75.00', 2, 0, 2);
  await page.clock.setFixedTime(new Date('2028-01-31T12:00:00+05:30'));
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await view.getByRole('button', { name: 'month', exact: true }).click();
  await page.getByRole('button', { name: 'Next month' }).click();
  await view.getByRole('button', { name: 'day', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'February 29, 2028' })).toBeVisible();
  await view.getByRole('button', { name: 'year', exact: true }).click();
  await page.getByRole('button', { name: 'Next year' }).click();
  await view.getByRole('button', { name: 'day', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'February 28, 2029' })).toBeVisible();
});
