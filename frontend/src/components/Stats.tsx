import styles from "../styles/cs.module.css";
import { useEffect, useState } from "react";
import api from "../util/axios";
import StatsCharts, { type StatsPeriod } from "../util/StatsCharts";

interface StatsData {
  total_invested: number;
  total_revenue: number;
  total_profit: number;
  items_sold: number;
  total_items: number;
  sell_through_rate: number;
  avg_sell_days: number | null;
  avg_profit_per_item: number;
  best_brand: string | null;
  best_brand_avg_profit: number | null;
  best_brand_total_sold: number | null;
  best_style: string | null;
  best_style_avg_profit: number | null;
  best_style_total_sold: number | null;
  best_store: string | null;
  best_store_avg_profit: number | null;
  best_store_total_sold: number | null;
}

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "3months", label: "3 months" },
  { value: "year", label: "This year" },
  { value: "all", label: "All time" },
];

function Stats() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [period, setPeriod] = useState<StatsPeriod>("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      setLoading(true);
      setError(null);

      try {
        const { data } = await api.get("/inventory/stats", {
          params: { period },
        });

        if (!cancelled) setStats(data);
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err.response?.status === 401 || err.response?.status === 404
              ? "Please log in again."
              : "Failed to load stats. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchStats();

    return () => {
      cancelled = true;
    };
  }, [period]);

  const periodLabel =
    PERIOD_OPTIONS.find((option) => option.value === period)?.label ??
    "This month";

  const sectionHeader = (title: string) => (
    <div className="flex items-center gap-4 mb-4 mt-8">
      <h2 className="text-text-muted text-xs font-semibold uppercase tracking-widest whitespace-nowrap">
        {title}
      </h2>
      <div className="flex-1 border-t border-border" />
    </div>
  );

  const insightCard = (
    label: string,
    name: string | null,
    avgProfit: number | null,
    totalSold: number | null,
    emptyMessage: string,
  ) => (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">
        {label}
      </p>

      {name ? (
        <>
          <p
            className="mt-3 truncate text-xl font-bold text-text-primary"
            title={name}
          >
            {name}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="text-text-muted">Avg. profit</span>
            <span
              className={`font-semibold ${
                (avgProfit ?? 0) >= 0 ? "text-status-sold" : "text-red-400"
              }`}
            >
              {avgProfit == null ? "—" : `$${Number(avgProfit).toFixed(2)}`}
            </span>
          </div>

          <p className="mt-1 text-xs text-text-muted">
            {totalSold ?? 0} items sold
          </p>
        </>
      ) : (
        <p className="mt-3 text-sm leading-relaxed text-text-muted">
          {emptyMessage}
        </p>
      )}
    </div>
  );

  return (
    <main className="mx-auto max-w-350 px-4 pb-12 pt-24 sm:px-6 lg:px-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-green-primary">
            Your business at a glance
          </p>
          <h1
            className={`text-5xl font-extrabold lg:text-6xl ${styles.chrome}`}
          >
            Stats
          </h1>
          <p className="mt-3 text-sm text-text-muted">
            Track your profits, inventory, and best-performing categories.
          </p>
        </div>

        <p className="text-sm text-text-muted">
          Showing:{" "}
          <span className="font-medium text-text-primary">{periodLabel}</span>
        </p>
      </div>

      <div className="mt-7 flex flex-wrap gap-2" aria-label="Stats time period">
        {PERIOD_OPTIONS.map((option) => {
          const active = period === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => setPeriod(option.value)}
              aria-pressed={active}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-green-hover bg-green-primary text-silver-primary"
                  : "border-border bg-card text-text-muted hover:border-green-hover hover:text-text-primary"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/5 p-4 text-sm text-red-400"
        >
          {error}
        </div>
      )}

      {loading && (
        <p className="mt-8 text-sm text-text-muted">Loading your stats…</p>
      )}

      {!loading && !error && stats && (
        <>
          {sectionHeader("Overview")}

          {/* Row 1: primary business metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-green-primary/30 bg-card p-5">
              <p className="text-sm text-text-muted">Realized profit</p>
              <p
                className={`mt-3 text-3xl font-bold tracking-tight ${
                  stats.total_profit >= 0 ? "text-status-sold" : "text-red-400"
                }`}
              >
                ${Number(stats.total_profit).toFixed(2)}
              </p>
              <p className="mt-2 text-xs text-text-muted">
                Profit on items sold during {periodLabel.toLowerCase()}
              </p>
            </div>

            {[
              {
                label: "Revenue",
                value: `$${Number(stats.total_revenue).toFixed(2)}`,
                description: "From sales in this period",
              },
              {
                label: "Items sold",
                value: String(stats.items_sold),
                description: "Completed sales in this period",
              },
              {
                label: "Sell-through",
                value: `${Number(stats.sell_through_rate).toFixed(1)}%`,
                description: "Items acquired in this period that are sold",
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="rounded-2xl border border-border bg-card p-5"
              >
                <p className="text-sm text-text-muted">{metric.label}</p>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-text-primary">
                  {metric.value}
                </p>
                <p className="mt-2 text-xs text-text-muted">
                  {metric.description}
                </p>
              </div>
            ))}
          </div>

          {sectionHeader("Top performers")}

          {/* Row 2: your original insights */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {insightCard(
              "Best brand",
              stats.best_brand,
              stats.best_brand_avg_profit,
              stats.best_brand_total_sold,
              "Sell at least 2 items from a brand to see your top performer.",
            )}

            {insightCard(
              "Best style",
              stats.best_style,
              stats.best_style_avg_profit,
              stats.best_style_total_sold,
              "Sell at least 2 items of a style to see your top performer.",
            )}

            {insightCard(
              "Best store",
              stats.best_store,
              stats.best_store_avg_profit,
              stats.best_store_total_sold,
              "Sell at least 2 items from a store to see your top performer.",
            )}
          </div>

          {sectionHeader("Trends")}
          <StatsCharts period={period} />
        </>
      )}
    </main>
  );
}

export default Stats;
