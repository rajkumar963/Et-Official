'use client';
import { useId, type ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminInsights, PaymentNetwork } from '@et-trader/shared';
import { cn } from '@/lib/cn';
import { mono } from '@/components/ui/styles';

/**
 * Categorical slots for the admin dashboard, validated on the panel surface (#11111b):
 * lightness band, chroma, CVD and normal-vision separation, 3:1 contrast all pass.
 * Assign in this order; never cycle or generate more.
 */
export const series = {
  violet: '#9887ef',
  aqua: '#00a888',
  orange: '#e76624',
  blue: '#338ced',
} as const;

/** Colour follows the network (entity), never its rank in a sorted list. */
export const networkColor: Record<PaymentNetwork, string> = {
  TRC20: series.violet,
  BEP20: series.aqua,
  ERC20: series.orange,
};

export type Bucket = AdminInsights['bucket'];

const surface = '#11111b';
const grid = 'rgba(255,255,255,0.06)';
const axisTick = { fill: '#8f8ca5', fontSize: 11 };
const chartBox = 'h-[260px] w-full max-[700px]:h-[220px]';
const useSafeId = () => `g${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

/** Bucket keys are UTC days (YYYY-MM-DD) or months (YYYY-MM). */
export function bucketLabel(key: string, bucket: Bucket, long = false) {
  const date = new Date(bucket === 'month' ? `${key}-01T00:00:00Z` : `${key}T00:00:00Z`);
  return date.toLocaleDateString(
    'en-US',
    bucket === 'month'
      ? { month: long ? 'long' : 'short', year: long ? 'numeric' : '2-digit', timeZone: 'UTC' }
      : long
        ? { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }
        : { month: 'short', day: 'numeric', timeZone: 'UTC' },
  );
}

export const compact = (n: number) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
export const whole = (n: number) => new Intl.NumberFormat('en-US').format(n);
export const usdtShort = (n: number) =>
  `${new Intl.NumberFormat('en-US', { maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n)} USDT`;

type SeriesDef = { key: string; name: string; color: string };
type TooltipRow = { name?: unknown; value?: unknown; color?: string; dataKey?: unknown };

/** One tooltip for every series at the hovered X: value leads, series name follows. */
function ChartTooltip({
  active,
  payload,
  label,
  bucket,
  defs,
  format,
}: {
  active?: boolean;
  payload?: readonly TooltipRow[];
  label?: unknown;
  bucket: Bucket;
  defs: SeriesDef[];
  format: (n: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="min-w-[150px] rounded-xl border border-[#a78bfa4d] bg-[#12101eeb] px-3 py-2 shadow-[0_16px_40px_rgba(0,0,0,.5)] backdrop-blur-md">
      <p className="mb-1.5 text-[11px] text-muted">{bucketLabel(String(label), bucket, true)}</p>
      {defs.map((def) => {
        const row = payload.find((p) => p.dataKey === def.key);
        return (
          <p key={def.key} className="flex items-center gap-2 text-[12px] leading-[1.6]">
            <span
              className="inline-block h-0.5 w-3 rounded-full"
              style={{ background: def.color }}
              aria-hidden="true"
            />
            <strong className={cn(mono, 'text-[13px] text-fg')}>
              {format(Number(row?.value ?? 0))}
            </strong>
            <span className="text-muted">{def.name}</span>
          </p>
        );
      })}
    </div>
  );
}

/** A single series over time: area with a crosshair that snaps to the nearest bucket. */
export function TrendArea({
  data,
  bucket,
  def,
  format,
  axisFormat = compact,
}: {
  data: AdminInsights['series'];
  bucket: Bucket;
  def: SeriesDef;
  format: (n: number) => string;
  axisFormat?: (n: number) => string;
}) {
  const id = useSafeId();
  return (
    <div className={chartBox}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={def.color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={def.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={grid} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => bucketLabel(String(v), bucket)}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            tickFormatter={(v) => axisFormat(Number(v))}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            width={48}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ stroke: 'rgba(196,181,253,0.45)', strokeWidth: 1 }}
            content={({ active, payload, label }) => (
              <ChartTooltip
                active={active}
                payload={payload as readonly TooltipRow[]}
                label={label}
                bucket={bucket}
                defs={[def]}
                format={format}
              />
            )}
          />
          <Area
            type="monotone"
            dataKey={def.key}
            name={def.name}
            stroke={def.color}
            strokeWidth={2}
            fill={`url(#${id}-fill)`}
            animationDuration={900}
            activeDot={{ r: 4, fill: def.color, stroke: surface, strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Counts over time; one or more series of the same unit share the one axis. */
export function CountBars({
  data,
  bucket,
  defs,
}: {
  data: AdminInsights['series'];
  bucket: Bucket;
  defs: SeriesDef[];
}) {
  return (
    <div className={chartBox}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }} barGap={2}>
          <CartesianGrid stroke={grid} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={(v) => bucketLabel(String(v), bucket)}
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            tick={axisTick}
            axisLine={false}
            tickLine={false}
            width={36}
            allowDecimals={false}
          />
          <Tooltip
            cursor={{ fill: 'rgba(167,139,250,0.08)' }}
            content={({ active, payload, label }) => (
              <ChartTooltip
                active={active}
                payload={payload as readonly TooltipRow[]}
                label={label}
                bucket={bucket}
                defs={defs}
                format={whole}
              />
            )}
          />
          {defs.map((def) => (
            <Bar
              key={def.key}
              dataKey={def.key}
              name={def.name}
              fill={def.color}
              radius={[4, 4, 0, 0]}
              maxBarSize={defs.length > 1 ? 14 : 22}
              animationDuration={800}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Legend keys mirror the mark: a rect for bars/areas. */
export function Legend({ defs }: { defs: SeriesDef[] }) {
  return (
    <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
      {defs.map((def) => (
        <li key={def.key} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-[3px]" style={{ background: def.color }} aria-hidden />
          {def.name}
        </li>
      ))}
    </ul>
  );
}

/**
 * Horizontal bars in plain HTML, each directly labelled with its value, so nothing depends on
 * hovering or on colour. `share` is the bar length as a fraction of the largest row.
 */
export function BarList({
  rows,
  empty,
}: {
  rows: { key: string; label: ReactNode; value: string; detail?: string; share: number; color: string }[];
  empty?: string;
}) {
  if (empty && rows.every((r) => r.share === 0))
    return <p className="py-8 text-center text-[13px] text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map((row) => (
        <li key={row.key} title={row.detail ? `${row.value} · ${row.detail}` : row.value}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px]">
            <span className="min-w-0 truncate text-[#d8d4e5]">{row.label}</span>
            <span className="shrink-0 text-right">
              <strong className={cn(mono, 'text-fg')}>{row.value}</strong>
              {row.detail && <span className="ml-1.5 text-[11.5px] text-muted">{row.detail}</span>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#ffffff0a]">
            <div
              className="h-full rounded-full transition-[width] duration-700 ease-smooth"
              style={{
                width: `${Math.max(row.share * 100, row.share > 0 ? 1.5 : 0)}%`,
                background: row.color,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Horizontal stacked bars in plain HTML: one row per item, split into segments with a 2px
 * surface gap. The row total is labelled directly; segment values live in the tooltip/table.
 */
export function StackedBarList({
  rows,
  empty,
}: {
  rows: {
    key: string;
    label: ReactNode;
    total: string;
    detail?: string;
    segments: { name: string; value: number; color: string }[];
  }[];
  empty?: string;
}) {
  const max = Math.max(
    ...rows.map((r) => r.segments.reduce((sum, s) => sum + s.value, 0)),
    0,
  );
  if (empty && max === 0) return <p className="py-8 text-center text-[13px] text-muted">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3.5">
      {rows.map((row) => {
        const sum = row.segments.reduce((acc, s) => acc + s.value, 0);
        const breakdown = row.segments.map((s) => `${s.name} ${s.value}`).join(' · ');
        return (
          <li key={row.key} title={breakdown}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[12.5px]">
              <span className="min-w-0 truncate text-[#d8d4e5]">{row.label}</span>
              <span className="shrink-0 text-right">
                <strong className={cn(mono, 'text-fg')}>{row.total}</strong>
                {row.detail && (
                  <span className="ml-1.5 text-[11.5px] text-muted">{row.detail}</span>
                )}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[#ffffff0a]">
              <div
                className="flex h-full gap-[2px] transition-[width] duration-700 ease-smooth"
                style={{ width: max ? `${(sum / max) * 100}%` : '0%' }}
              >
                {row.segments
                  .filter((s) => s.value > 0)
                  .map((s) => (
                    <span
                      key={s.name}
                      className="h-full rounded-full"
                      style={{ flexGrow: s.value, background: s.color }}
                    />
                  ))}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The accessible alternative to every chart: the same numbers as a table. */
export function DataTable({
  columns,
  rows,
}: {
  columns: { key: string; label: string; align?: 'right' }[];
  rows: Record<string, ReactNode>[];
}) {
  return (
    <div className="max-h-[300px] overflow-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-[12.5px]">
        <thead className="sticky top-0 bg-panel-solid">
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn(
                  'border-b border-line px-3 py-2 text-left text-[10.5px] font-semibold tracking-[0.06em] text-muted uppercase',
                  c.align === 'right' && 'text-right',
                )}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="hover:bg-[#ffffff05]">
              {columns.map((c) => (
                <td
                  key={c.key}
                  className={cn(
                    'border-b border-[#ffffff07] px-3 py-2 text-[#d8d4e5]',
                    c.align === 'right' && cn(mono, 'text-right'),
                  )}
                >
                  {row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
