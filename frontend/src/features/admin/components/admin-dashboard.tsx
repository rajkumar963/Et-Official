'use client';
import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  CircleDollarSign,
  Clock3,
  Download,
  LineChart,
  Minus,
  Percent,
  PlaySquare,
  ReceiptText,
  RotateCw,
  Table2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  insightRanges,
  type AdminInsights,
  type InsightMetric,
  type InsightRange,
} from '@et-trader/shared';
import { adminService } from '@/features/admin/admin.api';
import { useAdminQuery } from '@/features/admin/use-admin-query';
import { PageHeading, headingActions } from '@/components/ui/page-heading';
import { Panel, PanelHeader } from '@/components/ui/panel';
import { StatCard, type Tone } from '@/components/ui/stat-card';
import { buttonClass, textLinkClass } from '@/components/ui/button';
import { Sparkline } from '@/components/charts/journal-charts';
import { mono } from '@/components/ui/styles';
import { cn } from '@/lib/cn';
import { LoadError } from './admin-states';
import { Loading } from './order-ui';
import {
  BarList,
  CountBars,
  DataTable,
  Legend,
  StackedBarList,
  TrendArea,
  bucketLabel,
  networkColor,
  series,
  usdtShort,
  whole,
} from './dashboard-charts';

const rangeLabel: Record<InsightRange, { short: string; long: string }> = {
  '7d': { short: '7D', long: 'last 7 days' },
  '30d': { short: '30D', long: 'last 30 days' },
  '90d': { short: '90D', long: 'last 90 days' },
  '12m': { short: '12M', long: 'last 12 months' },
};

const pctText = (n: number) => `${n.toFixed(n >= 10 ? 0 : 1)}%`;

/** Change vs the previous period, with an arrow so direction never relies on colour. */
function Delta({ metric, range }: { metric: InsightMetric; range: InsightRange }) {
  const { value, previous } = metric;
  const vs = `vs previous ${rangeLabel[range].long.replace('last ', '')}`;
  if (previous === 0) {
    return (
      <span className="flex items-center gap-1 text-[11.5px] text-muted">
        <Minus size={13} aria-hidden />
        {value === 0 ? 'No activity yet' : `New · nothing in the previous period`}
      </span>
    );
  }
  const change = ((value - previous) / Math.abs(previous)) * 100;
  const flat = Math.abs(change) < 0.05;
  const up = change > 0;
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="flex flex-wrap items-center gap-1 text-[11.5px]">
      <span
        className={cn(
          mono,
          'inline-flex items-center gap-0.5 font-semibold',
          flat ? 'text-muted' : up ? 'text-gain' : 'text-loss',
        )}
      >
        <Icon size={13} aria-hidden />
        <span className="sr-only">{flat ? 'Unchanged' : up ? 'Up' : 'Down'}</span>
        {flat ? '0%' : pctText(Math.abs(change))}
      </span>
      <span className="text-muted">{vs}</span>
    </span>
  );
}

function Kpi({
  index,
  label,
  icon,
  tone,
  value,
  metric,
  range,
  trend,
  color,
}: {
  index: number;
  label: string;
  icon: LucideIcon;
  tone: Tone;
  value: string;
  metric: InsightMetric;
  range: InsightRange;
  trend?: number[];
  color?: string;
}) {
  return (
    <StatCard index={index} label={label} icon={icon} tone={tone} value={value}>
      <Delta metric={metric} range={range} />
      {trend && trend.some(Boolean) && (
        <Sparkline values={trend} color={color} className="mt-auto h-8" />
      )}
    </StatCard>
  );
}

/** A chart panel with a Chart / Table switch so every number is reachable without hovering. */
function ChartCard({
  index,
  title,
  description,
  headline,
  className,
  chart,
  table,
}: {
  index: number;
  title: string;
  description: string;
  headline?: ReactNode;
  className?: string;
  chart: ReactNode;
  table: ReactNode;
}) {
  const [view, setView] = useState<'chart' | 'table'>('chart');
  return (
    <Panel index={index} className={cn('flex flex-col', className)}>
      <PanelHeader className="mb-4 items-start">
        <div className="min-w-0">
          <h2>{title}</h2>
          <p>{description}</p>
          {headline && (
            <div className={cn(mono, 'mt-2 text-[22px] font-bold tracking-[-0.04em] text-fg')}>
              {headline}
            </div>
          )}
        </div>
        <div
          className="flex shrink-0 rounded-[9px] border border-line bg-[#ffffff05] p-0.5"
          role="group"
          aria-label={`${title} view`}
        >
          {(
            [
              ['chart', LineChart, 'Chart'],
              ['table', Table2, 'Table'],
            ] as const
          ).map(([key, Icon, name]) => (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              title={`Show as ${name.toLowerCase()}`}
              onClick={() => setView(key)}
              className={cn(
                'inline-flex items-center gap-1 rounded-[7px] px-2 py-1 text-[11px] font-semibold text-muted hover:text-fg',
                view === key && 'bg-[#a78bfa1f] text-violet-3',
              )}
            >
              <Icon size={13} aria-hidden /> {name}
            </button>
          ))}
        </div>
      </PanelHeader>
      <div className="min-h-0 flex-1">{view === 'chart' ? chart : table}</div>
    </Panel>
  );
}

function downloadCsv(data: AdminInsights) {
  const header = [
    'period',
    'revenue_usdt',
    'sales',
    'orders_started',
    'new_users',
    'trades_logged',
    'videos_added',
  ];
  const lines = data.series.map((p) =>
    [p.date, p.revenue, p.sales, p.orders, p.signups, p.trades, p.lessons].join(','),
  );
  const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `et-dashboard-${data.range}-${data.to.slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminDashboard() {
  const [range, setRange] = useState<InsightRange>('30d');
  const query = useAdminQuery(() => adminService.insights(range), range);
  const d = query.data;

  return (
    <>
      <PageHeading
        eyebrow="DASHBOARD"
        title="Business dashboard"
        description="Revenue, sales, signups and platform activity at a glance, compared with the period before."
        actions={
          <div className={headingActions}>
            <button
              className={buttonClass({ variant: 'secondary' })}
              onClick={() => d && downloadCsv(d)}
              disabled={!d}
            >
              <Download size={15} /> Export CSV
            </button>
            <button
              className={buttonClass({ variant: 'secondary' })}
              onClick={() => void query.reload()}
              disabled={query.loading}
            >
              <RotateCw size={15} className={cn(query.loading && 'animate-spin')} /> Refresh
            </button>
          </div>
        }
      />

      {/* Filters: one row, above everything they scope. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex rounded-[11px] border border-line-strong bg-[#ffffff06] p-1"
            role="group"
            aria-label="Date range"
          >
            {insightRanges.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                title={rangeLabel[r].long}
                onClick={() => setRange(r)}
                className={cn(
                  mono,
                  'rounded-[8px] px-3 py-1.5 text-[12px] font-semibold text-muted transition-colors hover:text-fg',
                  range === r &&
                    'bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)] text-white shadow-[0_4px_14px_#7c3aed55]',
                )}
              >
                {rangeLabel[r].short}
              </button>
            ))}
          </div>
          <span className="text-[12px] text-muted">
            Showing the {rangeLabel[range].long} (UTC)
            {d &&
              ` · ${bucketLabel(d.series[0].date, d.bucket)} – ${bucketLabel(
                d.series.at(-1)!.date,
                d.bucket,
              )}`}
          </span>
        </div>
        {d && (
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <Link
              href="/admin/orders?status=submitted"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1',
                d.pendingReview
                  ? 'border-[#fbbf2440] bg-[#fbbf2412] text-amber'
                  : 'border-line text-muted',
              )}
            >
              <Clock3 size={13} aria-hidden />
              {d.pendingReview
                ? `${d.pendingReview} payment${d.pendingReview === 1 ? '' : 's'} need review`
                : 'No payments waiting'}
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-muted">
              <BadgeCheck size={13} aria-hidden />
              Median review time{' '}
              <strong className={cn(mono, 'text-fg')}>
                {d.medianReviewHours === null
                  ? '—'
                  : d.medianReviewHours < 1
                    ? `${Math.round(d.medianReviewHours * 60)}m`
                    : `${d.medianReviewHours.toFixed(1)}h`}
              </strong>
            </span>
          </div>
        )}
      </div>

      {query.error && !d ? (
        <LoadError message={query.error} onRetry={() => void query.reload()} />
      ) : !d ? (
        <Loading label="Loading dashboard…" />
      ) : (
        // Refetching keeps the previous render, dimmed, so nothing jumps.
        <div
          className={cn(
            'flex flex-col gap-[18px] transition-opacity duration-300',
            query.loading && 'pointer-events-none opacity-60',
          )}
          aria-busy={query.loading}
        >
          {query.error && <LoadError message={query.error} onRetry={() => void query.reload()} />}
          <Dashboard d={d} range={range} />
        </div>
      )}
    </>
  );
}

function Dashboard({ d, range }: { d: AdminInsights; range: InsightRange }) {
  const k = d.kpis;
  const s = d.series;
  const period = d.bucket === 'month' ? 'Month' : 'Day';
  const maxProduct = Math.max(...d.byProduct.map((p) => p.revenue), 0);
  const maxNetwork = Math.max(...d.byNetwork.map((n) => n.revenue), 0);
  const funnelRows = [
    { key: 'started', label: 'Checkout started', value: d.funnel.started },
    { key: 'submitted', label: 'Payment submitted', value: d.funnel.submitted },
    { key: 'approved', label: 'Approved', value: d.funnel.approved },
  ];
  const ordersDefs = [
    { key: 'orders', name: 'Checkouts started', color: series.violet },
    { key: 'sales', name: 'Sales approved', color: series.aqua },
  ];

  return (
    <>
      <div className="grid grid-cols-3 gap-3.5 max-[1000px]:grid-cols-2">
        <Kpi
          index={0}
          label="REVENUE"
          icon={CircleDollarSign}
          tone="purple"
          value={usdtShort(k.revenue.value)}
          metric={k.revenue}
          range={range}
          trend={s.map((p) => p.revenue)}
          color={series.violet}
        />
        <Kpi
          index={1}
          label="SALES"
          icon={ReceiptText}
          tone="green"
          value={whole(k.sales.value)}
          metric={k.sales}
          range={range}
          trend={s.map((p) => p.sales)}
          color={series.aqua}
        />
        <Kpi
          index={2}
          label="AVG. ORDER VALUE"
          icon={CircleDollarSign}
          tone="cyan"
          value={usdtShort(k.averageOrderValue.value)}
          metric={k.averageOrderValue}
          range={range}
        />
        <Kpi
          index={3}
          label="CONVERSION RATE"
          icon={Percent}
          tone="amber"
          value={pctText(k.conversionRate.value)}
          metric={k.conversionRate}
          range={range}
        />
        <Kpi
          index={4}
          label="NEW USERS"
          icon={UserPlus}
          tone="cyan"
          value={whole(k.signups.value)}
          metric={k.signups}
          range={range}
          trend={s.map((p) => p.signups)}
          color={series.blue}
        />
        <Kpi
          index={5}
          label="ACTIVE TRADERS"
          icon={Users}
          tone="purple"
          value={whole(k.activeTraders.value)}
          metric={k.activeTraders}
          range={range}
          trend={s.map((p) => p.trades)}
          color={series.orange}
        />
      </div>

      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-[18px] max-[1100px]:grid-cols-1">
        <ChartCard
          index={6}
          title="Revenue"
          description="USDT from approved payments, by approval date."
          headline={usdtShort(k.revenue.value)}
          chart={
            <TrendArea
              data={s}
              bucket={d.bucket}
              def={{ key: 'revenue', name: 'Revenue', color: series.violet }}
              format={usdtShort}
            />
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: period },
                { key: 'revenue', label: 'Revenue (USDT)', align: 'right' },
                { key: 'sales', label: 'Sales', align: 'right' },
              ]}
              rows={[...s].reverse().map((p) => ({
                date: bucketLabel(p.date, d.bucket, true),
                revenue: whole(p.revenue),
                sales: p.sales,
              }))}
            />
          }
        />
        <ChartCard
          index={7}
          title="Checkout funnel"
          description="Orders started in this period and how far they got."
          headline={`${pctText(k.conversionRate.value)} converted`}
          chart={
            <>
              <BarList
                empty="No checkouts in this period."
                rows={funnelRows.map((row) => ({
                  key: row.key,
                  label: row.label,
                  value: whole(row.value),
                  detail: d.funnel.started
                    ? `${pctText((row.value / d.funnel.started) * 100)}`
                    : undefined,
                  share: d.funnel.started ? row.value / d.funnel.started : 0,
                  color: series.violet,
                }))}
              />
              {d.funnel.rejected > 0 && (
                <p className="mt-4 text-[12px] text-muted">
                  <strong className={cn(mono, 'text-loss')}>{whole(d.funnel.rejected)}</strong>{' '}
                  rejected after review.
                </p>
              )}
            </>
          }
          table={
            <DataTable
              columns={[
                { key: 'stage', label: 'Stage' },
                { key: 'orders', label: 'Orders', align: 'right' },
                { key: 'share', label: '% of started', align: 'right' },
              ]}
              rows={[
                ...funnelRows,
                { key: 'rejected', label: 'Rejected', value: d.funnel.rejected },
              ].map((row) => ({
                stage: row.label,
                orders: whole(row.value),
                share: d.funnel.started ? pctText((row.value / d.funnel.started) * 100) : '—',
              }))}
            />
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-[18px] max-[1100px]:grid-cols-1">
        <ChartCard
          index={8}
          title="Orders"
          description="Checkouts opened next to payments approved."
          chart={
            <>
              <Legend defs={ordersDefs} />
              <CountBars data={s} bucket={d.bucket} defs={ordersDefs} />
            </>
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: period },
                { key: 'orders', label: 'Started', align: 'right' },
                { key: 'sales', label: 'Approved', align: 'right' },
              ]}
              rows={[...s].reverse().map((p) => ({
                date: bucketLabel(p.date, d.bucket, true),
                orders: p.orders,
                sales: p.sales,
              }))}
            />
          }
        />
        <ChartCard
          index={9}
          title="New users"
          description="Accounts created."
          headline={whole(k.signups.value)}
          chart={
            <CountBars
              data={s}
              bucket={d.bucket}
              defs={[{ key: 'signups', name: 'New users', color: series.blue }]}
            />
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: period },
                { key: 'signups', label: 'New users', align: 'right' },
              ]}
              rows={[...s].reverse().map((p) => ({
                date: bucketLabel(p.date, d.bucket, true),
                signups: p.signups,
              }))}
            />
          }
        />
      </div>

      <div className="grid grid-cols-2 gap-[18px] max-[1100px]:grid-cols-1">
        <ChartCard
          index={10}
          title="Revenue by product"
          description="Approved sales in this period."
          chart={
            <BarList
              empty="No sales in this period."
              rows={d.byProduct.map((p) => ({
                key: p.productId,
                label: (
                  <>
                    {p.title}
                    <span className="ml-1.5 text-[10.5px] tracking-[0.06em] text-dim uppercase">
                      {p.type === 'ebook' ? 'E-book' : 'Course'}
                    </span>
                  </>
                ),
                value: usdtShort(p.revenue),
                detail: `${whole(p.sales)} sale${p.sales === 1 ? '' : 's'}`,
                share: maxProduct ? p.revenue / maxProduct : 0,
                color: series.violet,
              }))}
            />
          }
          table={
            <DataTable
              columns={[
                { key: 'title', label: 'Product' },
                { key: 'sales', label: 'Sales', align: 'right' },
                { key: 'revenue', label: 'Revenue (USDT)', align: 'right' },
              ]}
              rows={d.byProduct.map((p) => ({
                title: p.title,
                sales: whole(p.sales),
                revenue: whole(p.revenue),
              }))}
            />
          }
        />
        <ChartCard
          index={11}
          title="Payment networks"
          description="Where approved USDT payments arrived."
          chart={
            <BarList
              empty="No sales in this period."
              rows={d.byNetwork.map((n) => ({
                key: n.network,
                label: n.network,
                value: usdtShort(n.revenue),
                detail: `${whole(n.sales)} sale${n.sales === 1 ? '' : 's'}`,
                share: maxNetwork ? n.revenue / maxNetwork : 0,
                color: networkColor[n.network],
              }))}
            />
          }
          table={
            <DataTable
              columns={[
                { key: 'network', label: 'Network' },
                { key: 'sales', label: 'Sales', align: 'right' },
                { key: 'revenue', label: 'Revenue (USDT)', align: 'right' },
              ]}
              rows={d.byNetwork.map((n) => ({
                network: n.network,
                sales: whole(n.sales),
                revenue: whole(n.revenue),
              }))}
            />
          }
        />
      </div>

      <CourseContent d={d} period={period} />

      <ChartCard
        index={15}
        title="Journal activity"
        description={`Trades logged by users · ${whole(k.activeTraders.value)} active trader${
          k.activeTraders.value === 1 ? '' : 's'
        } in this period.`}
        headline={`${whole(s.reduce((sum, p) => sum + p.trades, 0))} trades`}
        chart={
          <CountBars
            data={s}
            bucket={d.bucket}
            defs={[{ key: 'trades', name: 'Trades logged', color: series.orange }]}
          />
        }
        table={
          <DataTable
            columns={[
              { key: 'date', label: period },
              { key: 'trades', label: 'Trades logged', align: 'right' },
            ]}
            rows={[...s].reverse().map((p) => ({
              date: bucketLabel(p.date, d.bucket, true),
              trades: p.trades,
            }))}
          />
        }
      />

      <p className="text-[11px] leading-[1.7] text-[#7f7a92]">
        All figures are in UTC. Revenue counts a payment on the day it was approved. Conversion is
        approved ÷ checkouts started in the period. For traffic and visitor analytics, see{' '}
        <Link href="/admin/analytics" className={textLinkClass}>
          Analytics
        </Link>
        .
      </p>
    </>
  );
}

const providerDefs = [
  { key: 'drive', name: 'Google Drive', color: series.violet },
  { key: 'youtube', name: 'YouTube', color: series.aqua },
] as const;

const shortDay = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function CourseContent({ d, period }: { d: AdminInsights; period: string }) {
  const courses = d.courses.map((c) => ({ ...c, total: c.lessons.drive + c.lessons.youtube }));
  const totalVideos = courses.reduce((sum, c) => sum + c.total, 0);
  const added = d.series.reduce((sum, p) => sum + p.lessons, 0);
  const withVideos = courses.filter((c) => c.total > 0).length;

  return (
    <>
      <div className="grid grid-cols-2 gap-[18px] max-[1100px]:grid-cols-1">
        <ChartCard
          index={12}
          title="Videos per course"
          description={`${withVideos} of ${courses.length} courses have videos · by where each video is hosted.`}
          headline={`${whole(totalVideos)} video${totalVideos === 1 ? '' : 's'}`}
          chart={
            <>
              <Legend defs={[...providerDefs]} />
              <StackedBarList
                empty="No videos uploaded yet."
                rows={courses.map((c) => ({
                  key: c.productId,
                  label: c.title,
                  total: `${whole(c.total)} video${c.total === 1 ? '' : 's'}`,
                  detail: c.lessonsAddedInPeriod ? `+${c.lessonsAddedInPeriod} new` : undefined,
                  segments: providerDefs.map((p) => ({
                    name: p.name,
                    value: c.lessons[p.key],
                    color: p.color,
                  })),
                }))}
              />
            </>
          }
          table={
            <DataTable
              columns={[
                { key: 'title', label: 'Course' },
                { key: 'drive', label: 'Drive', align: 'right' },
                { key: 'youtube', label: 'YouTube', align: 'right' },
                { key: 'total', label: 'Total', align: 'right' },
              ]}
              rows={courses.map((c) => ({
                title: c.title,
                drive: c.lessons.drive,
                youtube: c.lessons.youtube,
                total: c.total,
              }))}
            />
          }
        />
        <ChartCard
          index={13}
          title="Videos uploaded"
          description="Lessons added to any course in this period."
          headline={`+${whole(added)}`}
          chart={
            <CountBars
              data={d.series}
              bucket={d.bucket}
              defs={[{ key: 'lessons', name: 'Videos added', color: series.violet }]}
            />
          }
          table={
            <DataTable
              columns={[
                { key: 'date', label: period },
                { key: 'lessons', label: 'Videos added', align: 'right' },
              ]}
              rows={[...d.series].reverse().map((p) => ({
                date: bucketLabel(p.date, d.bucket, true),
                lessons: p.lessons,
              }))}
            />
          }
        />
      </div>

      <Panel index={14}>
        <PanelHeader>
          <div>
            <h2>
              <PlaySquare size={17} className="text-violet-3" aria-hidden /> Courses at a glance
            </h2>
            <p>Content and students for every course, as of now.</p>
          </div>
          <Link href="/admin/lessons" className={textLinkClass}>
            Manage lessons <ArrowUpRight size={14} />
          </Link>
        </PanelHeader>
        <DataTable
          columns={[
            { key: 'title', label: 'Course' },
            { key: 'price', label: 'Price', align: 'right' },
            { key: 'videos', label: 'Videos', align: 'right' },
            { key: 'added', label: 'Added in period', align: 'right' },
            { key: 'students', label: 'Students', align: 'right' },
            { key: 'last', label: 'Last upload', align: 'right' },
          ]}
          rows={courses.map((c) => ({
            title: c.title,
            price: c.price ? usdtShort(c.price) : 'Free',
            videos: c.total ? (
              whole(c.total)
            ) : (
              <span className="text-amber">0 · none yet</span>
            ),
            added: c.lessonsAddedInPeriod ? `+${c.lessonsAddedInPeriod}` : '—',
            students: c.students === null ? 'Open to all' : whole(c.students),
            last: c.lastLessonAt ? shortDay(c.lastLessonAt) : '—',
          }))}
        />
      </Panel>
    </>
  );
}
