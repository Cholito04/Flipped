import styles from "../styles/cs.module.css";
import { useEffect, useState, type ReactNode } from "react";
import api from "../util/axios";
import StatsCharts from "../util/StatsCharts";
import PeriodFilter from "../util/PeriodFilter";
import ItemCard from "../util/ItemCard";
import { periodLabel, type Period } from "../util/periods";
import type { Item } from "../util/Types";
import { ProfitCharts, DaysCharts } from "../util/InsightCharts";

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

interface GroupStat {
  name: string;
  sold: number;
  avg_days: number | null;
  total_profit: number;
  avg_profit: number | null;
}
interface Insights {
  brand: GroupStat[];
  category: GroupStat[];
  platform: GroupStat[];
  stale: Item[];
  stale_days: number;
}

const money = (n: number) => `$${Number(n).toFixed(2)}`;

function Stat({
  label,
  value,
  description,
  color = "text-text-primary",
}: {
  label: string;
  value: string;
  description?: ReactNode;
  color?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card p-4 text-center">
      <p className="text-xs uppercase tracking-widest text-text-muted">
        {label}
      </p>
      <p className={`mt-1 truncate text-2xl font-black ${color}`} title={value}>
        {value}
      </p>
      {description && (
        <p className="mt-1 text-xs text-text-muted">{description}</p>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center gap-4">
        <h2 className="whitespace-nowrap text-xs font-semibold uppercase tracking-widest text-text-muted">
          {title}
        </h2>
        <div className="flex-1 border-t border-border" />
      </div>
      {children}
    </section>
  );
}

function Stats() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [period, setPeriod] = useState<Period>("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [relistError, setRelistError] = useState<string | null>(null);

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

  // Insights load separately, so a failure here never blocks the main stats
  useEffect(() => {
    let cancelled = false;
    api
      .get("/inventory/insights", { params: { period } })
      .then(({ data }) => {
        if (!cancelled) setInsights(data);
      })
      .catch(() => {
        if (!cancelled) setInsights(null);
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  async function relist(id: number) {
    setRelistError(null);
    try {
      await api.post(`/inventory/items/${id}/relist`);
      setInsights((prev) =>
        prev
          ? { ...prev, stale: prev.stale.filter((item) => item.id !== id) }
          : prev,
      );
    } catch {
      setRelistError("Couldn't mark that item as relisted.");
    }
  }

  const daysListed = (item: Item) =>
    Math.floor(
      (Date.now() - new Date(item.listed_at ?? item.created_at).getTime()) /
        86_400_000,
    );

  const topCard = (
    label: string,
    name: string | null,
    avgProfit: number | null,
    totalSold: number | null,
    emptyMessage: string,
  ) => (
    <div className="min-w-0 rounded-xl border border-border bg-card p-4">
      <p className="text-xs uppercase tracking-widest text-text-muted">
        {label}
      </p>
      {name ? (
        <>
          <p
            className="mt-1 truncate text-lg font-bold text-text-primary"
            title={name}
          >
            {name}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            <span
              className={
                (avgProfit ?? 0) >= 0 ? "text-status-sold" : "text-red-400"
              }
            >
              {avgProfit == null ? "—" : money(avgProfit)}
            </span>{" "}
            avg. profit · {totalSold ?? 0} sold
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm text-text-muted">{emptyMessage}</p>
      )}
    </div>
  );

  return (
    <div className="w-full">
      <div className="pt-24">
        <div className="border-b border-border bg-green-primary px-8 py-8 text-center">
          <h1
            className={`relative z-1 text-5xl font-extrabold lg:text-6xl ${styles.chrome}`}
          >
            Stats
          </h1>
          <p className="mt-2 text-sm text-silver-primary">
            Profits, inventory, and best performers
          </p>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <PeriodFilter value={period} onChange={setPeriod} />
          <p className="text-sm text-text-muted">
            Showing:{" "}
            <span className="font-medium text-text-primary">
              {periodLabel(period)}
            </span>
          </p>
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
            <Section title="Overview">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat
                  label="Realized profit"
                  value={money(stats.total_profit)}
                  color={
                    stats.total_profit >= 0
                      ? "text-status-sold"
                      : "text-red-400"
                  }
                  description="From items sold in this period"
                />
                <Stat
                  label="Revenue"
                  value={money(stats.total_revenue)}
                  description="From sales in this period"
                />
                <Stat
                  label="Items sold"
                  value={String(stats.items_sold)}
                  description="Completed sales"
                />
                <Stat
                  label="Sell-through"
                  value={`${Number(stats.sell_through_rate).toFixed(1)}%`}
                  description="Of items acquired in this period"
                />
              </div>
            </Section>

            <Section title="Top performers">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {topCard(
                  "Best brand",
                  stats.best_brand,
                  stats.best_brand_avg_profit,
                  stats.best_brand_total_sold,
                  "Sell at least 2 items from a brand to see your top performer.",
                )}
                {topCard(
                  "Best style",
                  stats.best_style,
                  stats.best_style_avg_profit,
                  stats.best_style_total_sold,
                  "Sell at least 2 items of a style to see your top performer.",
                )}
                {topCard(
                  "Best store",
                  stats.best_store,
                  stats.best_store_avg_profit,
                  stats.best_store_total_sold,
                  "Sell at least 2 items from a store to see your top performer.",
                )}
              </div>
            </Section>

            {insights && (
              <>
                <Section title="Profit breakdown">
                  <ProfitCharts insights={insights} />
                </Section>

                <Section title="Days to sell · fastest to slowest">
                  <DaysCharts insights={insights} />
                </Section>

                <Section title="Needs attention">
                  <p className="mb-4 text-sm text-text-muted">
                    These items have been listed for over {insights.stale_days}{" "}
                    days. Consider relisting them or reducing the price.
                  </p>
                  {relistError && (
                    <p className="mb-3 text-sm text-red-400">{relistError}</p>
                  )}
                  {insights.stale.length === 0 ? (
                    <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-text-muted">
                      Nothing has been listed longer than {insights.stale_days}{" "}
                      days.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      {insights.stale.map((item) => (
                        <div key={item.id} className="flex flex-col gap-2">
                          <ItemCard item={item} />
                          <div className="flex items-center justify-between px-1">
                            <span className="text-xs text-status-listed">
                              Listed {daysListed(item)} days
                            </span>
                            <button
                              type="button"
                              onClick={() => relist(item.id)}
                              className="text-xs font-semibold text-green-primary transition-all hover:text-green-hover"
                            >
                              Mark relisted
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Section>
              </>
            )}

            <Section title="Trends">
              <StatsCharts period={period} />
            </Section>
          </>
        )}
      </main>
    </div>
  );
}

export default Stats;
