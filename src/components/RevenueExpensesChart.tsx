import React, { useMemo, useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { ChartMode, CurrencyCode, MonthlyFinancialPoint, TimeframeOption } from '../types/business';
import { formatCompactCurrency, formatCurrency } from '../utils/formatters';

interface RevenueExpensesChartProps {
  data: MonthlyFinancialPoint[];
  timeframe: TimeframeOption;
  onChangeTimeframe: (timeframe: TimeframeOption) => void;
  canViewProfit: boolean;
  currency: CurrencyCode;
}

const CHART_WIDTH = 860;
const CHART_HEIGHT = 290;
const PAD_TOP = 20;
const PAD_RIGHT = 20;
const PAD_BOTTOM = 36;
const PAD_LEFT = 76;

export function RevenueExpensesChart({
  data,
  timeframe,
  onChangeTimeframe,
  canViewProfit,
  currency,
}: RevenueExpensesChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('bar');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [pinnedIndex, setPinnedIndex] = useState<number | null>(null);
  const [showRevenue, setShowRevenue] = useState(true);
  const [showExpenses, setShowExpenses] = useState(true);

  const visibleData = useMemo(() => {
    return timeframe === '6M' ? data.slice(-6) : data;
  }, [data, timeframe]);

  const activeIndex = hoveredIndex ?? pinnedIndex;
  const activePoint = activeIndex !== null && visibleData[activeIndex] ? visibleData[activeIndex] : null;

  const plotWidth = CHART_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const maxValue = useMemo(() => {
    const rawMax = visibleData.reduce((acc, item) => {
      const r = showRevenue ? item.revenue : 0;
      const e = showExpenses ? item.expenses : 0;
      return Math.max(acc, r, e);
    }, 10000);
    return Math.ceil(rawMax / 40000) * 40000;
  }, [visibleData, showRevenue, showExpenses]);

  const yTicks = useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => (maxValue / steps) * i);
  }, [maxValue]);

  const getY = (val: number) => PAD_TOP + plotHeight - (val / maxValue) * plotHeight;

  const slotWidth = plotWidth / Math.max(visibleData.length, 1);

  const getCenterX = (index: number) => {
    if (chartMode === 'area' && visibleData.length > 1) {
      return PAD_LEFT + (index / (visibleData.length - 1)) * plotWidth;
    }
    return PAD_LEFT + index * slotWidth + slotWidth / 2;
  };

  const buildSmoothPath = (points: { x: number; y: number }[]) => {
    if (points.length === 0) return '';
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i + 1];
      const cpX = (curr.x + next.x) / 2;
      d += ` C ${cpX} ${curr.y}, ${cpX} ${next.y}, ${next.x} ${next.y}`;
    }
    return d;
  };

  const revenuePoints = visibleData.map((d, i) => ({
    x: getCenterX(i),
    y: getY(d.revenue),
  }));

  const expensePoints = visibleData.map((d, i) => ({
    x: getCenterX(i),
    y: getY(d.expenses),
  }));

  const revenueLinePath = buildSmoothPath(revenuePoints);
  const expenseLinePath = buildSmoothPath(expensePoints);

  const buildAreaPath = (linePath: string, points: { x: number; y: number }[]) => {
    if (!linePath || points.length === 0) return '';
    const baseline = PAD_TOP + plotHeight;
    return `${linePath} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`;
  };

  const totalPeriodRevenue = visibleData.reduce((sum, d) => sum + d.revenue, 0);
  const totalPeriodExpenses = visibleData.reduce((sum, d) => sum + d.expenses, 0);
  const avgMargin =
    totalPeriodRevenue > 0
      ? ((totalPeriodRevenue - totalPeriodExpenses) / totalPeriodRevenue) * 100
      : 0;

  const handleToggleSeries = (series: 'revenue' | 'expenses') => {
    if (series === 'revenue') {
      if (showRevenue && !showExpenses) return;
      setShowRevenue((prev) => !prev);
    } else {
      if (showExpenses && !showRevenue) return;
      setShowExpenses((prev) => !prev);
    }
  };

  const handlePointClick = (index: number) => {
    setPinnedIndex((prev) => (prev === index ? null : index));
  };

  const barWidth = Math.min(24, Math.max(10, slotWidth * 0.28));
  const barGap = 4;

  // Tooltip horizontal percentage for smart left/right alignment
  const tooltipXPercent =
    activeIndex !== null
      ? ((getCenterX(activeIndex) - PAD_LEFT) / plotWidth) * 100
      : 50;

  return (
    <section
      aria-label="Monthly Revenue vs Expenses chart"
      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Chart Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Monthly Revenue vs Expenses
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono tabular-nums">
              {formatCurrency(totalPeriodRevenue, currency)} revenue
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totalPeriodExpenses, currency)} expenses
            </span>
            <span aria-hidden="true">·</span>
            {canViewProfit ? (
              <span className="font-mono tabular-nums text-indigo-600 dark:text-indigo-400 font-medium">
                {avgMargin.toFixed(1)}% avg margin
              </span>
            ) : (
              <span className="text-slate-400 dark:text-slate-500">
                Margin restricted (Staff)
              </span>
            )}
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Chart Mode Segmented Control */}
          <div
            className="inline-flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="Chart visualization mode"
          >
            <button
              type="button"
              onClick={() => setChartMode('bar')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                chartMode === 'bar'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>Bar</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode('area')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                chartMode === 'area'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Area</span>
            </button>
          </div>

          {/* Timeframe Segmented Control */}
          <div
            className="inline-flex items-center rounded-lg bg-slate-100 p-1 dark:bg-slate-800"
            role="group"
            aria-label="Chart date range"
          >
            {(['6M', '12M'] as TimeframeOption[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  onChangeTimeframe(option);
                  setPinnedIndex(null);
                  setHoveredIndex(null);
                }}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  timeframe === option
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-50'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {option === '6M' ? '6 Months' : '12 Months'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Series Legend */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => handleToggleSeries('revenue')}
            className={`inline-flex items-center gap-2 text-xs font-medium transition-opacity ${
              showRevenue ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 line-through opacity-60'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-400" />
            <span>Revenue</span>
          </button>

          <button
            type="button"
            onClick={() => handleToggleSeries('expenses')}
            className={`inline-flex items-center gap-2 text-xs font-medium transition-opacity ${
              showExpenses ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 line-through opacity-60'
            }`}
          >
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-400 dark:bg-slate-500" />
            <span>Expenses</span>
          </button>
        </div>

        {pinnedIndex !== null && visibleData[pinnedIndex] && (
          <button
            type="button"
            onClick={() => setPinnedIndex(null)}
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Pinned: {visibleData[pinnedIndex].fullMonth} · Clear
          </button>
        )}
      </div>

      {/* Responsive SVG Chart Container */}
      <div
        className="relative mt-4 w-full select-none"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="h-[260px] w-full sm:h-[290px]"
          role="img"
          aria-label="Interactive monthly revenue and expenses chart"
        >
          <defs>
            <linearGradient id="nexusRevenueAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="nexusExpenseAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748b" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#64748b" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-Axis Labels */}
          {yTicks.map((tick) => {
            const y = getY(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  x2={CHART_WIDTH - PAD_RIGHT}
                  y1={y}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={PAD_LEFT - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[11px] font-mono tabular-nums"
                >
                  {formatCompactCurrency(tick, currency)}
                </text>
              </g>
            );
          })}

          {/* Active Hover Column Band */}
          {activeIndex !== null && (
            <rect
              x={
                chartMode === 'bar'
                  ? PAD_LEFT + activeIndex * slotWidth + 4
                  : getCenterX(activeIndex) - 1
              }
              y={PAD_TOP}
              width={chartMode === 'bar' ? Math.max(0, slotWidth - 8) : 2}
              height={plotHeight}
              rx={chartMode === 'bar' ? 8 : 1}
              className={
                chartMode === 'bar'
                  ? 'fill-slate-100/80 dark:fill-slate-800/60'
                  : 'fill-indigo-500/25 dark:fill-indigo-400/25'
              }
            />
          )}

          {/* BAR MODE */}
          {chartMode === 'bar' &&
            visibleData.map((item, i) => {
              const centerX = getCenterX(i);
              const baseline = PAD_TOP + plotHeight;
              const isFocused = activeIndex === i;
              const isDimmed = activeIndex !== null && activeIndex !== i;

              const revHeight = Math.max(2, (item.revenue / maxValue) * plotHeight);
              const expHeight = Math.max(2, (item.expenses / maxValue) * plotHeight);

              const revX = showExpenses ? centerX - barWidth - barGap / 2 : centerX - barWidth / 2;
              const expX = showRevenue ? centerX + barGap / 2 : centerX - barWidth / 2;

              return (
                <g
                  key={item.month}
                  className="cursor-pointer transition-opacity duration-150"
                  style={{ opacity: isDimmed ? 0.55 : 1 }}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onClick={() => handlePointClick(i)}
                >
                  {/* Invisible full-column hit target */}
                  <rect
                    x={PAD_LEFT + i * slotWidth}
                    y={PAD_TOP}
                    width={slotWidth}
                    height={plotHeight}
                    fill="transparent"
                  />

                  {showRevenue && (
                    <rect
                      x={revX}
                      y={baseline - revHeight}
                      width={barWidth}
                      height={revHeight}
                      rx={4}
                      className={
                        isFocused
                          ? 'fill-indigo-600 dark:fill-indigo-400'
                          : 'fill-indigo-500 dark:fill-indigo-500'
                      }
                    />
                  )}

                  {showExpenses && (
                    <rect
                      x={expX}
                      y={baseline - expHeight}
                      width={barWidth}
                      height={expHeight}
                      rx={4}
                      className={
                        isFocused
                          ? 'fill-slate-500 dark:fill-slate-400'
                          : 'fill-slate-300 dark:fill-slate-600'
                      }
                    />
                  )}
                </g>
              );
            })}

          {/* AREA MODE */}
          {chartMode === 'area' && (
            <g>
              {showRevenue && (
                <>
                  <path
                    d={buildAreaPath(revenueLinePath, revenuePoints)}
                    fill="url(#nexusRevenueAreaGrad)"
                  />
                  <path
                    d={revenueLinePath}
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    className="stroke-indigo-600 dark:stroke-indigo-400"
                  />
                </>
              )}

              {showExpenses && (
                <>
                  <path
                    d={buildAreaPath(expenseLinePath, expensePoints)}
                    fill="url(#nexusExpenseAreaGrad)"
                  />
                  <path
                    d={expenseLinePath}
                    fill="none"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    className="stroke-slate-400 dark:stroke-slate-500"
                  />
                </>
              )}

              {/* Interactive Hit Zones & Nodes */}
              {visibleData.map((item, i) => {
                const cx = getCenterX(i);
                const isFocused = activeIndex === i;
                const hitWidth = plotWidth / Math.max(visibleData.length - 1, 1);

                return (
                  <g
                    key={item.month}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIndex(i)}
                    onClick={() => handlePointClick(i)}
                  >
                    <rect
                      x={cx - hitWidth / 2}
                      y={PAD_TOP}
                      width={hitWidth}
                      height={plotHeight}
                      fill="transparent"
                    />

                    {showRevenue && (
                      <circle
                        cx={cx}
                        cy={getY(item.revenue)}
                        r={isFocused ? 5.5 : 3.2}
                        className="fill-indigo-600 stroke-white dark:fill-indigo-400 dark:stroke-slate-900"
                        strokeWidth={isFocused ? 2.5 : 1.5}
                      />
                    )}

                    {showExpenses && (
                      <circle
                        cx={cx}
                        cy={getY(item.expenses)}
                        r={isFocused ? 5 : 3}
                        className="fill-slate-500 stroke-white dark:fill-slate-400 dark:stroke-slate-900"
                        strokeWidth={isFocused ? 2.5 : 1.5}
                      />
                    )}
                  </g>
                );
              })}
            </g>
          )}

          {/* X-Axis Month Labels */}
          {visibleData.map((item, i) => {
            const isFocused = activeIndex === i;
            return (
              <text
                key={item.month}
                x={getCenterX(i)}
                y={CHART_HEIGHT - 10}
                textAnchor="middle"
                className={`text-[11px] font-medium transition-colors ${
                  isFocused
                    ? 'fill-indigo-600 dark:fill-indigo-400 font-semibold'
                    : 'fill-slate-500 dark:fill-slate-400'
                }`}
              >
                {item.month}
              </text>
            );
          })}
        </svg>

        {/* Floating Interactive Tooltip */}
        {activePoint && (
          <div
            className="pointer-events-none absolute top-2 z-20 w-52 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95 transition-[left] duration-150"
            style={{
              left:
                tooltipXPercent > 62
                  ? `calc(${Math.max(12, tooltipXPercent)}% - 220px)`
                  : `calc(${Math.min(80, tooltipXPercent)}% + 18px)`,
            }}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                {activePoint.fullMonth}
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {activePoint.invoicesIssued} inv
              </span>
            </div>

            <dl className="mt-2 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <span className="h-2 w-2 rounded-xs bg-indigo-600 dark:bg-indigo-400" />
                  Revenue
                </dt>
                <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {formatCurrency(activePoint.revenue, currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <span className="h-2 w-2 rounded-xs bg-slate-400 dark:bg-slate-500" />
                  Expenses
                </dt>
                <dd className="font-mono font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatCurrency(activePoint.expenses, currency)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800">
                <dt className="font-medium text-slate-700 dark:text-slate-300">Net Profit</dt>
                {canViewProfit ? (
                  <dd className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(activePoint.revenue - activePoint.expenses, currency)}
                  </dd>
                ) : (
                  <dd className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                    Restricted
                  </dd>
                )}
              </div>
            </dl>
          </div>
        )}
      </div>
    </section>
  );
}
