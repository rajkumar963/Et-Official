import {
  lessonProviders,
  paymentNetworks,
  products,
  type AdminInsights,
  type InsightMetric,
  type InsightPoint,
  type InsightRange,
  type LessonProvider,
  type OrderStatus,
  type PaymentNetwork,
} from '@et-trader/shared';
import { Lesson } from '../../models/Lesson';
import { Order } from '../../models/Order';
import { Trade } from '../../models/Trade';
import { User } from '../../models/User';

const DAY = 86_400_000;
const dayCount: Record<Exclude<InsightRange, '12m'>, number> = { '7d': 7, '30d': 30, '90d': 90 };

export interface InsightPeriod {
  bucket: 'day' | 'month';
  /** Current period [from, to) and the same-length period before it [prevFrom, from). */
  prevFrom: Date;
  from: Date;
  to: Date;
  /** Bucket keys of the current period, oldest first. */
  keys: string[];
  /** $dateToString format producing those keys (UTC). */
  format: string;
}

const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const monthKey = (d: Date) => d.toISOString().slice(0, 7);

/** Works out the UTC buckets for a range. The current day/month is always the last bucket. */
export function insightPeriod(range: InsightRange, now = new Date()): InsightPeriod {
  if (range === '12m') {
    const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const from = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() - 12, 1));
    const prevFrom = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - 12, 1));
    const keys = Array.from({ length: 12 }, (_, i) =>
      monthKey(new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + i, 1))),
    );
    return { bucket: 'month', prevFrom, from, to, keys, format: '%Y-%m' };
  }
  const n = dayCount[range];
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1));
  const from = new Date(to.getTime() - n * DAY);
  const prevFrom = new Date(from.getTime() - n * DAY);
  const keys = Array.from({ length: n }, (_, i) => dayKey(new Date(from.getTime() + i * DAY)));
  return { bucket: 'day', prevFrom, from, to, keys, format: '%Y-%m-%d' };
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const pct = (part: number, whole: number) => (whole ? round2((part / whole) * 100) : 0);
const metric = (value: number, previous: number): InsightMetric => ({
  value: round2(value),
  previous: round2(previous),
});

type Bucketed<T> = { _id: string } & T;

export async function buildInsights(range: InsightRange, now = new Date()): Promise<AdminInsights> {
  const p = insightPeriod(range, now);
  const window = { $gte: p.prevFrom, $lt: p.to };
  const current = { $gte: p.from, $lt: p.to };
  const bucketOf = (field: string) => ({ $dateToString: { format: p.format, date: field } });
  const fromKey = p.keys[0];
  // Keys sort lexicographically in time order, so a key decides which period a row belongs to.
  const isCurrent = (key: string) => key >= fromKey;

  const [
    sales,
    orders,
    signups,
    trades,
    traders,
    byProduct,
    byNetwork,
    reviewed,
    pendingReview,
    lessonsAdded,
    lessonTotals,
    students,
  ] = await Promise.all([
      Order.aggregate<Bucketed<{ revenue: number; sales: number }>>([
        { $match: { status: 'approved', reviewedAt: window } },
        {
          $group: {
            _id: bucketOf('$reviewedAt'),
            revenue: { $sum: '$amount' },
            sales: { $sum: 1 },
          },
        },
      ]),
      Order.aggregate<{ _id: { key: string; status: OrderStatus }; count: number }>([
        { $match: { createdAt: window } },
        {
          $group: {
            _id: { key: bucketOf('$createdAt'), status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
      User.aggregate<Bucketed<{ count: number }>>([
        { $match: { createdAt: window } },
        { $group: { _id: bucketOf('$createdAt'), count: { $sum: 1 } } },
      ]),
      Trade.aggregate<Bucketed<{ count: number }>>([
        { $match: { createdAt: current } },
        { $group: { _id: bucketOf('$createdAt'), count: { $sum: 1 } } },
      ]),
      Trade.aggregate<{ _id: boolean; count: number }>([
        { $match: { createdAt: window } },
        {
          $group: {
            _id: { current: { $gte: ['$createdAt', p.from] }, user: '$userId' },
          },
        },
        { $group: { _id: '$_id.current', count: { $sum: 1 } } },
      ]),
      Order.aggregate<Bucketed<{ revenue: number; sales: number }>>([
        { $match: { status: 'approved', reviewedAt: current } },
        { $group: { _id: '$productId', revenue: { $sum: '$amount' }, sales: { $sum: 1 } } },
      ]),
      Order.aggregate<Bucketed<{ revenue: number; sales: number }>>([
        { $match: { status: 'approved', reviewedAt: current } },
        { $group: { _id: '$network', revenue: { $sum: '$amount' }, sales: { $sum: 1 } } },
      ]),
      Order.find({
        status: { $in: ['approved', 'rejected'] },
        reviewedAt: current,
        submittedAt: { $ne: null },
      })
        .select('submittedAt reviewedAt')
        .lean(),
      Order.countDocuments({ status: 'submitted' }),
      Lesson.aggregate<{ _id: { key: string; productId: string }; count: number }>([
        { $match: { createdAt: current } },
        {
          $group: {
            _id: { key: bucketOf('$createdAt'), productId: '$productId' },
            count: { $sum: 1 },
          },
        },
      ]),
      Lesson.aggregate<{
        _id: { productId: string; provider: LessonProvider };
        count: number;
        last: Date;
      }>([
        {
          $group: {
            _id: { productId: '$productId', provider: '$provider' },
            count: { $sum: 1 },
            last: { $max: '$createdAt' },
          },
        },
      ]),
      Order.aggregate<{ _id: string; count: number }>([
        { $match: { status: 'approved', accessRevoked: { $ne: true } } },
        { $group: { _id: { productId: '$productId', user: '$userId' } } },
        { $group: { _id: '$_id.productId', count: { $sum: 1 } } },
      ]),
    ]);

  const series = new Map<string, InsightPoint>(
    p.keys.map((date) => [
      date,
      { date, revenue: 0, sales: 0, orders: 0, signups: 0, trades: 0, lessons: 0 },
    ]),
  );
  const totals = {
    cur: { revenue: 0, sales: 0, started: 0, approvedOfStarted: 0, signups: 0 },
    prev: { revenue: 0, sales: 0, started: 0, approvedOfStarted: 0, signups: 0 },
  };
  const funnel = { started: 0, submitted: 0, approved: 0, rejected: 0 };

  for (const row of sales) {
    const t = isCurrent(row._id) ? totals.cur : totals.prev;
    t.revenue += row.revenue;
    t.sales += row.sales;
    const point = series.get(row._id);
    if (point) {
      point.revenue = round2(point.revenue + row.revenue);
      point.sales += row.sales;
    }
  }
  for (const row of orders) {
    const { key, status } = row._id;
    const cur = isCurrent(key);
    const t = cur ? totals.cur : totals.prev;
    t.started += row.count;
    if (status === 'approved') t.approvedOfStarted += row.count;
    const point = series.get(key);
    if (point) point.orders += row.count;
    if (cur) {
      funnel.started += row.count;
      if (status !== 'awaiting_payment') funnel.submitted += row.count;
      if (status === 'approved') funnel.approved += row.count;
      if (status === 'rejected') funnel.rejected += row.count;
    }
  }
  for (const row of signups) {
    (isCurrent(row._id) ? totals.cur : totals.prev).signups += row.count;
    const point = series.get(row._id);
    if (point) point.signups += row.count;
  }
  for (const row of trades) {
    const point = series.get(row._id);
    if (point) point.trades += row.count;
  }
  const addedByCourse = new Map<string, number>();
  for (const row of lessonsAdded) {
    const point = series.get(row._id.key);
    if (point) point.lessons += row.count;
    addedByCourse.set(row._id.productId, (addedByCourse.get(row._id.productId) ?? 0) + row.count);
  }
  const studentsByCourse = new Map(students.map((r) => [r._id, r.count]));
  const activeTraders = {
    cur: traders.find((t) => t._id === true)?.count ?? 0,
    prev: traders.find((t) => t._id === false)?.count ?? 0,
  };

  const productRows = new Map(byProduct.map((r) => [r._id, r]));
  const networkRows = new Map(byNetwork.map((r) => [r._id, r]));
  const aov = (t: typeof totals.cur) => (t.sales ? t.revenue / t.sales : 0);

  return {
    range,
    bucket: p.bucket,
    from: p.from.toISOString(),
    to: p.to.toISOString(),
    kpis: {
      revenue: metric(totals.cur.revenue, totals.prev.revenue),
      sales: metric(totals.cur.sales, totals.prev.sales),
      signups: metric(totals.cur.signups, totals.prev.signups),
      conversionRate: metric(
        pct(totals.cur.approvedOfStarted, totals.cur.started),
        pct(totals.prev.approvedOfStarted, totals.prev.started),
      ),
      averageOrderValue: metric(aov(totals.cur), aov(totals.prev)),
      activeTraders: metric(activeTraders.cur, activeTraders.prev),
    },
    pendingReview,
    medianReviewHours: (() => {
      const hours = median(
        reviewed.map(
          (o) =>
            (new Date(o.reviewedAt as Date).getTime() - new Date(o.submittedAt as Date).getTime()) /
            3_600_000,
        ),
      );
      return hours === null ? null : round2(hours);
    })(),
    series: [...series.values()],
    funnel,
    // Every catalog product on sale (even at zero, so the chart's rows stay stable), plus any
    // other product that still sold in the period.
    byProduct: products
      .filter(
        (product) =>
          (product.price > 0 && !product.comingSoon) || productRows.has(product.id),
      )
      .map((product) => ({
        productId: product.id,
        title: product.title,
        type: product.type,
        revenue: round2(productRows.get(product.id)?.revenue ?? 0),
        sales: productRows.get(product.id)?.sales ?? 0,
      }))
      .sort((a, b) => b.revenue - a.revenue || b.sales - a.sales),
    byNetwork: paymentNetworks.map((network: PaymentNetwork) => ({
      network,
      revenue: round2(networkRows.get(network)?.revenue ?? 0),
      sales: networkRows.get(network)?.sales ?? 0,
    })),
    courses: products
      .filter((product) => product.type === 'course')
      .map((product) => {
        const rows = lessonTotals.filter((r) => r._id.productId === product.id);
        const lessons = Object.fromEntries(
          lessonProviders.map((provider) => [
            provider,
            rows.find((r) => r._id.provider === provider)?.count ?? 0,
          ]),
        ) as Record<LessonProvider, number>;
        const last = rows.reduce<Date | null>(
          (latest, r) => (!latest || r.last > latest ? r.last : latest),
          null,
        );
        return {
          productId: product.id,
          title: product.title,
          price: product.price,
          lessons,
          lessonsAddedInPeriod: addedByCourse.get(product.id) ?? 0,
          lastLessonAt: last ? new Date(last).toISOString() : null,
          students: product.price === 0 ? null : (studentsByCourse.get(product.id) ?? 0),
        };
      }),
  };
}
