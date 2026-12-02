'use client';
import { useState, type CSSProperties } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Sun,
  ListOrdered,
} from 'lucide-react';
import { useJournal } from '@/features/journal/journal-provider';
import { PageHeading } from '@/components/ui/page-heading';
import { StatCard, StatIcon } from '@/components/ui/stat-card';
import { Panel, PanelHeader } from '@/components/ui/panel';
import { buttonClass, iconButtonClass } from '@/components/ui/button';
import { formFooter } from '@/components/ui/form';
import { headingActions } from '@/components/ui/page-heading';
import { mono } from '@/components/ui/styles';
import { cn } from '@/lib/cn';
import { TradeTable } from '@/features/trades/components/trade-table';
import { Modal } from '@/components/ui/modal';
import { CountUp } from '@/components/effects/motion';
import { localDay, signedMoney } from '@/lib/format';

type Outcome = 'positive' | 'negative' | 'flat';
type CalendarView = 'day' | 'week' | 'month' | 'year';
const views: CalendarView[] = ['day', 'week', 'month', 'year'];
const periodLabels: Record<CalendarView, string> = {
  day: 'Daily',
  week: 'Weekly',
  month: 'Monthly',
  year: 'Yearly',
};
/** Day tint by outcome; brightness scales with the inline --heat (0-1). */
const outcomeCell: Record<Outcome, string> = {
  positive:
    'border-[rgb(74_222_128/calc(0.14_+_var(--heat)*0.3))] bg-[linear-gradient(160deg,rgb(74_222_128/calc(0.1_+_var(--heat)*0.28)),rgb(74_222_128/calc(0.03_+_var(--heat)*0.08)))] text-[#6ee7a0]',
  negative:
    'border-[rgb(255_92_108/calc(0.14_+_var(--heat)*0.3))] bg-[linear-gradient(160deg,rgb(255_92_108/calc(0.1_+_var(--heat)*0.28)),rgb(255_92_108/calc(0.03_+_var(--heat)*0.08)))] text-[#ff98a2]',
  flat: 'border-[#ffffff1a] bg-[#ffffff0c] text-[#c3bdd0]',
};
const legendItem = 'flex items-center gap-[7px]';
const legendDot = 'size-2 rounded-[3px]';
export function TradeCalendar() {
  const { summary, trades, openTrade } = useJournal();
  const [view, setView] = useState<CalendarView>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [selected, setSelected] = useState<string | null>(null);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const date = cursor.getDate();
  const first = new Date(year, month, 1);
  const rangeStart =
    view === 'year'
      ? new Date(year, 0, 1)
      : view === 'month'
        ? first
        : new Date(year, month, view === 'week' ? date - cursor.getDay() : date);
  const rangeEnd =
    view === 'year'
      ? new Date(year + 1, 0, 1)
      : view === 'month'
        ? new Date(year, month + 1, 1)
        : new Date(
            rangeStart.getFullYear(),
            rangeStart.getMonth(),
            rangeStart.getDate() + (view === 'week' ? 7 : 1),
          );
  const start = view === 'week' ? rangeStart : new Date(year, month, 1 - first.getDay());
  const cells = Array.from(
    { length: view === 'week' ? 7 : 42 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  );
  const days = summary?.dailyPnl || [];
  const startKey = localDay(rangeStart);
  const endKey = localDay(rangeEnd);
  const periodDays = days.filter((d) => d.date >= startKey && d.date < endKey);
  const dayTrades = trades.filter((t) => t.date === startKey);
  const net = periodDays.reduce((a, d) => a + d.pnl, 0);
  const peak = Math.max(1, ...periodDays.map((d) => Math.abs(d.pnl)));
  const lastDay = new Date(rangeEnd.getFullYear(), rangeEnd.getMonth(), rangeEnd.getDate() - 1);
  const heading =
    view === 'year'
      ? String(year)
      : view === 'week'
        ? `${rangeStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(rangeStart.getFullYear() !== lastDay.getFullYear() ? { year: 'numeric' as const } : {}) })} – ${lastDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
        : cursor.toLocaleDateString('en-US', {
            month: 'long',
            year: 'numeric',
            ...(view === 'day' ? { day: 'numeric' as const } : {}),
          });
  const months = Array.from({ length: 12 }, (_, index) => {
    const monthDate = new Date(year, index, 1);
    const prefix = localDay(monthDate).slice(0, 7);
    const monthDays = periodDays.filter((d) => d.date.startsWith(prefix));
    return {
      date: monthDate,
      pnl: monthDays.reduce((sum, d) => sum + d.pnl, 0),
      count: monthDays.reduce((sum, d) => sum + d.count, 0),
      activeDays: monthDays.length,
    };
  });
  const monthPeak = Math.max(1, ...months.map((m) => Math.abs(m.pnl)));
  function move(delta: number) {
    setCursor(
      view === 'year'
        ? new Date(
            year + delta,
            month,
            Math.min(date, new Date(year + delta, month + 1, 0).getDate()),
          )
        : view === 'month'
          ? new Date(
              year,
              month + delta,
              Math.min(date, new Date(year, month + delta + 1, 0).getDate()),
            )
          : new Date(year, month, date + delta * (view === 'week' ? 7 : 1)),
    );
  }
  return (
    <>
      <PageHeading
        eyebrow="ONE DAY AT A TIME"
        title="Trade Calendar"
        description="See the rhythm of your trading. Make every session count."
        actions={
          <button className={buttonClass()} onClick={() => openTrade()}>
            <Plus size={17} />
            Log trade
          </button>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-[#ffffff03] p-3">
        <div className="px-1">
          <p className="text-sm font-semibold text-[#e5def5]">Calendar view</p>
          <p className="mt-1 text-xs text-muted">
            Review your trading by day, week, month or year.
          </p>
        </div>
        <div
          role="group"
          aria-label="Calendar view"
          className="flex rounded-xl border border-line bg-[#09080f80] p-1 max-[500px]:w-full"
        >
          {views.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn(
                'rounded-lg px-5 py-2 text-sm font-semibold capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 max-[500px]:flex-1 max-[500px]:px-3',
                view === option
                  ? 'bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)] text-white shadow-[0_3px_14px_#8b5cf633]'
                  : 'text-muted hover:bg-[#ffffff08] hover:text-white',
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(4,1fr)] gap-3.5 max-[900px]:grid-cols-[repeat(2,minmax(0,1fr))] max-[700px]:gap-2.5">
        <StatCard
          index={0}
          label={`${periodLabels[view]} net P&L`}
          icon={net >= 0 ? TrendingUp : TrendingDown}
          tone={net >= 0 ? 'green' : 'red'}
          valueTone={net >= 0 ? 'green' : 'red'}
          value={<CountUp value={net} format={signedMoney} />}
        />
        <StatCard
          index={1}
          label="Green days"
          icon={Sun}
          tone="green"
          value={periodDays.filter((d) => d.pnl > 0).length}
        />
        <StatCard
          index={2}
          label="Red days"
          icon={TrendingDown}
          tone="red"
          value={periodDays.filter((d) => d.pnl < 0).length}
        />
        <StatCard
          index={3}
          label="Trades logged"
          icon={ListOrdered}
          value={periodDays.reduce((a, d) => a + d.count, 0)}
        />
      </div>
      <Panel
        index={4}
        className="overflow-hidden p-0 pt-[22px] max-[1200px]:p-[19px] max-[700px]:p-0 max-[700px]:pt-4 max-[700px]:[&_h2]:text-[15px]"
      >
        <PanelHeader className="flex-wrap px-[22px] max-[700px]:px-3">
          <h2 aria-live="polite">
            <StatIcon tone="purple" className="max-[700px]:size-7 max-[700px]:[&_svg]:w-3.5">
              <CalendarDays size={16} />
            </StatIcon>
            {heading}
          </h2>
          <div className={headingActions}>
            <button
              className={buttonClass({ variant: 'secondary', size: 'sm' })}
              onClick={() => setCursor(new Date())}
            >
              Today
            </button>
            <button
              aria-label={`Previous ${view}`}
              className={iconButtonClass({ bordered: true })}
              onClick={() => move(-1)}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              aria-label={`Next ${view}`}
              className={iconButtonClass({ bordered: true })}
              onClick={() => move(1)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </PanelHeader>
        {view === 'day' ? (
          <div className="border-t border-line p-4 max-[700px]:p-3">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                {dayTrades.length} trade{dayTrades.length === 1 ? '' : 's'} logged for this day
              </p>
              <button
                className={buttonClass({ variant: 'secondary', size: 'sm' })}
                onClick={() => openTrade(undefined, startKey)}
              >
                <Plus size={16} /> Log trade for this day
              </button>
            </div>
            {dayTrades.length ? (
              <TradeTable trades={dayTrades} />
            ) : (
              <div className="rounded-xl border border-dashed border-line px-4 py-14 text-center">
                <CalendarDays className="mx-auto mb-3 text-violet-400" size={30} />
                <h3 className="text-base font-semibold">No trades for this day</h3>
                <p className="mt-2 text-sm text-muted">
                  Choose another day or log a trade to start your daily review.
                </p>
              </div>
            )}
          </div>
        ) : view === 'year' ? (
          <div className="grid grid-cols-4 gap-3 border-t border-line p-4 max-[1100px]:grid-cols-3 max-[700px]:grid-cols-2 max-[700px]:gap-2 max-[700px]:p-3">
            {months.map((item) => (
              <button
                key={item.date.getMonth()}
                data-testid="calendar-month"
                className={cn(
                  'flex min-h-[150px] flex-col items-start justify-between gap-4 rounded-[14px] border p-4 text-left transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-violet-400',
                  item.count
                    ? outcomeCell[item.pnl > 0 ? 'positive' : item.pnl < 0 ? 'negative' : 'flat']
                    : 'border-line bg-[#ffffff04] text-muted',
                )}
                style={{ '--heat': Math.abs(item.pnl) / monthPeak } as CSSProperties}
                aria-label={`${item.date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}, ${item.count} trades, net ${signedMoney(item.pnl)}`}
                onClick={() => {
                  setCursor(item.date);
                  setView('month');
                }}
              >
                <span className="text-sm font-semibold">
                  {item.date.toLocaleDateString('en-US', { month: 'long' })}
                </span>
                <div>
                  <strong className={cn(mono, 'text-lg max-[700px]:text-base')}>
                    {signedMoney(item.pnl)}
                  </strong>
                  <p className="mt-1 text-xs opacity-75">
                    {item.count} trade{item.count === 1 ? '' : 's'} · {item.activeDays} active day
                    {item.activeDays === 1 ? '' : 's'}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-[repeat(7,minmax(0,1fr))] border-t border-line py-3 text-center font-mono text-[10px] leading-[normal] font-semibold tracking-[0.08em] text-[#8f8ca5] max-[700px]:text-[8.5px]">
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
            <div
              className="grid grid-cols-[repeat(7,minmax(0,1fr))] gap-1.5 px-3.5 pb-1.5 max-[900px]:gap-1 max-[900px]:px-2 max-[700px]:gap-[3px] max-[700px]:px-[5px] max-[700px]:pb-[5px]"
              key={heading}
            >
              {cells.map((date, i) => {
                const key = localDay(date),
                  day = days.find((d) => d.date === key);
                const outcome: Outcome | undefined = day
                  ? day.pnl > 0
                    ? 'positive'
                    : day.pnl < 0
                      ? 'negative'
                      : 'flat'
                  : undefined;
                const outside = view === 'month' && date.getMonth() !== month;
                return (
                  <button
                    key={key}
                    data-testid="calendar-cell"
                    data-outcome={outcome}
                    className={cn(
                      'relative flex min-h-[108px] animate-[cell-pop_0.5s_calc(var(--i,0)*12ms)_var(--ease-smooth)_backwards] flex-col justify-between gap-3 rounded-[14px] border p-2.5 text-left hover:z-[1] hover:-translate-y-[3px] hover:shadow-[0_14px_30px_#00000066,0_0_0_1px_#a78bfa55]',
                      'max-[1200px]:min-h-[92px] max-[1200px]:p-2 max-[900px]:min-h-[82px] max-[900px]:rounded-[10px] max-[700px]:min-h-[66px] max-[700px]:gap-1 max-[700px]:rounded-lg max-[700px]:px-1 max-[700px]:py-[5px]',
                      // Outside-month styling overrides the outcome tint; the hover border only shows on plain days.
                      view === 'week' && 'min-h-[160px]',
                      outside
                        ? 'border-dashed border-[#ffffff06] bg-transparent text-[#ffffff30] [&>div]:opacity-40'
                        : outcome
                          ? outcomeCell[outcome]
                          : 'border-[#ffffff08] bg-[#ffffff04] text-[#a59cb6] hover:border-[#a78bfa88]',
                    )}
                    style={
                      { '--i': i, '--heat': day ? Math.abs(day.pnl) / peak : 0 } as CSSProperties
                    }
                    onClick={() => setSelected(key)}
                    aria-label={`${key}${day ? `, ${day.count} trades, net ${signedMoney(day.pnl)}` : ', no trades'}`}
                  >
                    <span
                      className={cn(
                        'grid size-[26px] place-items-center rounded-full font-mono text-[12px] leading-[normal] font-semibold max-[700px]:size-[21px] max-[700px]:text-[10px]',
                        key === localDay() &&
                          'animate-[pulse-dot_2s_infinite] bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)] text-white shadow-[0_0_0_0_#8b5cf6aa]',
                      )}
                    >
                      {date.getDate()}
                    </span>
                    {view === 'week' && (
                      <span className="text-xs opacity-70 max-[700px]:text-[9px]">
                        {date.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                    )}
                    {day && (
                      <div>
                        <strong
                          className={cn(
                            mono,
                            'text-[13.5px] tracking-[-0.04em] max-[1200px]:text-[12px] max-[900px]:text-[10.5px] max-[700px]:text-[8.5px] max-[700px]:tracking-[-0.06em]',
                          )}
                        >
                          {signedMoney(day.pnl)}
                        </strong>
                        <small className="mt-0.5 block text-[10px] opacity-70 max-[700px]:hidden">
                          {day.count} trade{day.count > 1 ? 's' : ''}
                        </small>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
        <div className="flex items-center gap-[18px] px-[22px] py-4 text-[11px] text-[#9b91ab] max-[700px]:flex-wrap max-[700px]:gap-3 max-[700px]:p-3.5 max-[700px]:text-[9.5px]">
          <span className={legendItem}>
            <i className={cn(legendDot, 'bg-gain shadow-[0_0_8px_var(--color-gain)]')} />
            Profitable
          </span>
          <span className={legendItem}>
            <i className={cn(legendDot, 'bg-loss shadow-[0_0_8px_var(--color-loss)]')} />
            Loss
          </span>
          <span className={legendItem}>
            <i className={cn(legendDot, 'bg-[#858098]')} />
            Breakeven
          </span>
          <small className="ml-auto text-[10.5px] max-[900px]:hidden">
            {view === 'year'
              ? 'Click any month to explore its trading days'
              : view === 'day'
                ? 'Review your trades or log another execution for this day'
                : 'Brighter days are bigger days · click any day to review or log a trade'}
          </small>
        </div>
      </Panel>
      {selected && (
        <Modal
          title={new Date(`${selected}T12:00:00`).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
          onClose={() => setSelected(null)}
        >
          <TradeTable trades={trades.filter((t) => t.date === selected)} />
          <div className={cn(formFooter, 'max-[700px]:flex-wrap')}>
            <button
              className={buttonClass()}
              onClick={() => {
                openTrade(undefined, selected);
                setSelected(null);
              }}
            >
              <Plus size={16} />
              Log trade for this day
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
