import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import api from "../util/axios";
import { useItemActions } from "../util/useItemActions";
import type { Item } from "../util/Types";
import ItemCard from "../util/ItemCard";
import style from "../styles/cs.module.css";
import PeriodFilter from "../util/PeriodFilter";
import type { Period } from "../util/periods";
import GoalCard from "../util/GoalCard";

interface DashboardStats {
  total_invested: number;
  total_revenue: number;
  total_profit: number;
  items_sold: number;
  total_items: number;
  sell_through_rate: number;
  avg_sell_days: number | null;
  avg_profit_per_item: number;
  best_brand?: string | null;
  best_style?: string | null;
  best_store?: string | null;
}

const ADD_ACTIONS = [
  { to: "/additem", title: "Add item", sub: "Record a new find" },
  { to: "/bulkadd", title: "Add bulk item", sub: "Bins trip or wholesale" },
  { to: "/trips", title: "View all trips", sub: "Check out recent purchases" },
  {
    to: "/items",
    title: "View all items",
    sub: "View all current items and status",
  },
  { to: "/stats", title: "Statistics", sub: "Analyze data about items" },
];

const money = (value: number | string | null | undefined) =>
  `$${Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

function Stat({
  label,
  value,
  color = "text-text-primary",
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <div className="px-5 first:pl-0 border-l border-border first:border-l-0">
      <p className="text-text-muted text-sm uppercase tracking-wide">{label}</p>
      <p className={`text-m font-bold mt-1 ${color}`}>{value}</p>
    </div>
  );
}

function SectionHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-4 mb-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-text-muted">
        {title}
      </h2>
      <div className="flex-1 border-t border-border" />
      {children}
    </div>
  );
}

function Dashboard() {
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>("month");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const { menu, modal } = useItemActions(setItems, setError);
  const fetchStats = useCallback(async () => {
    setStatsError(null);
    try {
      const { data } = await api.get("/inventory/stats", {
        params: { period },
      });
      setStats(data);
    } catch (err: any) {
      setStatsError(
        err.response?.status === 401 || err.response?.status === 404
          ? "Please login again"
          : "Failed to load stats",
      );
      console.error(err);
    }
  }, [period]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    let active = true;
    async function fetchItems() {
      try {
        const { data } = await api.get("/inventory/items");
        if (active) setItems(Array.isArray(data) ? data : []);
      } catch (err: any) {
        if (active) {
          setItemsError(
            err.response?.status === 401 || err.response?.status === 404
              ? "Please login again"
              : "Failed to load inventory",
          );
        }
        console.error(err);
      } finally {
        if (active) setLoadingItems(false);
      }
    }
    void fetchItems();
    return () => {
      active = false;
    };
  }, []);

  const unsoldItems = items.filter((item) => item.status !== "sold");
  const listedCount = items.filter((item) => item.status === "listed").length;
  const inventoryCost = unsoldItems.reduce(
    (total, item) => total + Number(item.price_bought ?? 0),
    0,
  );
  const latestItems = [...items]
    .sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    .slice(0, 4);

  const [displayName, setDisplayName] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/me") // match the URL to wherever the router is
      .then(({ data }) => {
        if (active) setDisplayName(data.username || "");
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  const dash = (v: string) => (loadingItems ? "…" : v);

  return (
    <div className="w-full">
      <div className="pt-24">
        {/* Header */}
        <div className="bg-green-primary text-center px-8 py-8 border-b border-border">
          <h1
            className={`lg:text-6xl text-5xl font-extrabold relative z-1 ${style.chrome}`}
          >
            Dashboard
          </h1>
          <p className="text-silver-primary text-sm mt-2">
            Overview of all actvity
          </p>
        </div>
      </div>
      <div className="max-w-7xl mx-auto pt-8 lg:pt-16">
        <div className="mt-20 flex flex-col gap-10">
          {/* Header */}
          <div>
            <h1 className="text-text-primary text-5xl font-bold mb-10">
              {displayName ? `Welcome back, ${displayName}` : "Welcome back"}
            </h1>
            {error && (
              <div className="mt-6 text-center text-red-400 text-lg">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
              {ADD_ACTIONS.map((a) => (
                <Link
                  key={a.to}
                  to={a.to}
                  className="flex items-center gap-4 bg-card border border-border rounded-2xl p-5 transition-all hover:border-green-primary/60 hover:bg-green-primary/5"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-primary/10 text-2xl text-green-primary">
                    →
                  </span>
                  <span className="min-w-0">
                    <span className="block text-text-primary font-semibold">
                      {a.title}
                    </span>
                    <span className="block text-text-muted text-xs mt-1">
                      {a.sub}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <section>
            <SectionHeader title="Monthly goal" />
            <GoalCard />
          </section>

          {/* Performance */}
          <section>
            <SectionHeader title="Performance" />
            <div className="mb-4">
              <PeriodFilter value={period} onChange={setPeriod} />
            </div>

            {statsError && (
              <div className="mb-4 flex items-center justify-between border border-border rounded-xl p-4 text-sm text-red-400">
                <span>{statsError}</span>
                <button
                  onClick={() => void fetchStats()}
                  className="text-text-muted hover:text-text-primary underline"
                >
                  Retry
                </button>
              </div>
            )}

            <div className=" text-3xl font-bold flex flex-wrap gap-y-4 mt-10">
              <Stat
                label="Profit"
                value={stats ? money(stats.total_profit) : "…"}
                color={
                  stats && stats.total_profit < 0
                    ? "text-red-400"
                    : "text-status-sold"
                }
              />
              <Stat
                label="Revenue"
                value={stats ? money(stats.total_revenue) : "…"}
              />
              <Stat
                label="Items sold"
                value={stats ? String(stats.items_sold) : "…"}
              />
              <Stat
                label="Avg sell time"
                value={
                  !stats
                    ? "…"
                    : stats.avg_sell_days == null
                      ? "—"
                      : `${stats.avg_sell_days}d`
                }
              />
            </div>
          </section>

          {/* Inventory */}
          <section>
            <SectionHeader title="Inventory" />
            {itemsError && (
              <p className="mb-3 text-sm text-red-400">{itemsError}</p>
            )}
            <div className="grid grid-cols-3 gap-3 text-2xl">
              <Stat label="In stock" value={dash(String(unsoldItems.length))} />
              <Stat label="Listed" value={dash(String(listedCount))} />
              <Stat label="Cost tied up" value={dash(money(inventoryCost))} />
            </div>
          </section>

          {/* Recent */}
          <section>
            <SectionHeader title="Recently added" />
            {loadingItems ? (
              <p className="text-text-muted text-sm">Loading...</p>
            ) : latestItems.length === 0 ? (
              <div className="border border-border rounded-2xl p-10 text-center">
                <p className="text-text-muted">No items yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {latestItems.map((item) => (
                  <ItemCard key={item.id} item={item} actions={menu(item)} />
                ))}
              </div>
            )}
          </section>
        </div>
        {modal}
      </div>
    </div>
  );
}

export default Dashboard;
