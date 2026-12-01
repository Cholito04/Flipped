import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import api from "./axios";

export type StatsPeriod = "week" | "month" | "3months" | "year" | "all";

interface Item {
  id: number;
  category: string;
  status: string;
  price_bought: string;
  price_sold: string | null;
  created_at: string;
  sold_at: string | null;
}

interface ChartPoint {
  key: string;
  label: string;
  spent: number;
  earned: number;
  profit: number;
  cumulative: number;
}

const COLORS = {
  sold: "#4ade80",
  listed: "#f5c563",
  unlisted: "#f16c6c",
  grid: "#3A3D40",
  tick: "#9ca1a6",
  card: "#1D1F21",
};

const tickStyle = { fill: COLORS.tick, fontSize: 12 };

const tooltipStyle = {
  contentStyle: {
    background: COLORS.card,
    border: `1px solid ${COLORS.grid}`,
    borderRadius: 12,
  },
  labelStyle: { color: COLORS.tick },
  itemStyle: { color: "#F2F3F3" },
};

const money = (value: unknown) => `$${Number(value ?? 0).toFixed(2)}`;

function dayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function periodStart(period: StatsPeriod, now: Date): Date | null {
  switch (period) {
    case "week": {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const daysSinceMonday = (start.getDay() + 6) % 7;
      start.setDate(start.getDate() - daysSinceMonday);
      return start;
    }
    case "month":
      return new Date(now.getFullYear(), now.getMonth(), 1);
    case "3months":
      return new Date(now.getFullYear(), now.getMonth() - 2, 1);
    case "year":
      return new Date(now.getFullYear(), 0, 1);
    case "all":
      return null;
  }
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
      <div className="mt-5 h-72">{children}</div>
    </div>
  );
}

function StatsCharts({ period }: { period: StatsPeriod }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function fetchItems() {
      setLoading(true);
      setError(false);

      try {
        const { data } = await api.get("/inventory/items");
        if (!cancelled) setItems(data);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchItems();

    return () => {
      cancelled = true;
    };
  }, []);

  const monthly = useMemo(() => {
    const now = new Date();
    const start = periodStart(period, now);
    const daily = period === "week" || period === "month";

    // All-time charts begin at the earliest recorded purchase or sale.
    let firstDate = start;

    if (period === "all") {
      const dates = items.flatMap((item) =>
        [item.created_at, item.sold_at]
          .filter((value): value is string => Boolean(value))
          .map((value) => new Date(value))
          .filter((date) => !Number.isNaN(date.getTime())),
      );

      firstDate = dates.length
        ? new Date(Math.min(...dates.map((date) => date.getTime())))
        : new Date(now.getFullYear(), now.getMonth(), 1);

      firstDate = daily
        ? firstDate
        : new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
    }

    const bucketStart =
      firstDate ?? new Date(now.getFullYear(), now.getMonth(), 1);
    const buckets: ChartPoint[] = [];

    if (daily) {
      const cursor = new Date(
        bucketStart.getFullYear(),
        bucketStart.getMonth(),
        bucketStart.getDate(),
      );

      while (cursor <= now) {
        buckets.push({
          key: dayKey(cursor),
          label: cursor.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          spent: 0,
          earned: 0,
          profit: 0,
          cumulative: 0,
        });
        cursor.setDate(cursor.getDate() + 1);
      }
    } else {
      const cursor = new Date(
        bucketStart.getFullYear(),
        bucketStart.getMonth(),
        1,
      );

      while (cursor <= now) {
        buckets.push({
          key: monthKey(cursor),
          label: cursor.toLocaleDateString("en-US", {
            month: "short",
            year: "2-digit",
          }),
          spent: 0,
          earned: 0,
          profit: 0,
          cumulative: 0,
        });
        cursor.setMonth(cursor.getMonth() + 1);
      }
    }

    const bucketMap = new Map(buckets.map((bucket) => [bucket.key, bucket]));

    for (const item of items) {
      const boughtDate = new Date(item.created_at);
      const boughtKey = daily ? dayKey(boughtDate) : monthKey(boughtDate);
      const boughtBucket = bucketMap.get(boughtKey);

      // Purchases are recorded on the date the item was acquired.
      if (boughtBucket) {
        boughtBucket.spent += Number(item.price_bought || 0);
      }

      // Revenue and profit are recorded on the date the item was sold.
      if (item.status === "sold" && item.price_sold != null && item.sold_at) {
        const soldDate = new Date(item.sold_at);
        const soldKey = daily ? dayKey(soldDate) : monthKey(soldDate);
        const soldBucket = bucketMap.get(soldKey);

        if (soldBucket) {
          const cost = Number(item.price_bought || 0);
          const revenue = Number(item.price_sold);
          soldBucket.earned += revenue;
          soldBucket.profit += revenue - cost;
        }
      }
    }

    let runningProfit = 0;

    for (const bucket of buckets) {
      runningProfit += bucket.profit;
      bucket.spent = Number(bucket.spent.toFixed(2));
      bucket.earned = Number(bucket.earned.toFixed(2));
      bucket.profit = Number(bucket.profit.toFixed(2));
      bucket.cumulative = Number(runningProfit.toFixed(2));
    }

    return buckets;
  }, [items, period]);

  const byCategory = useMemo(() => {
    const now = new Date();
    const start = periodStart(period, now);
    const groups: Record<string, { total: number; count: number }> = {};

    for (const item of items) {
      if (item.status !== "sold" || item.price_sold == null || !item.sold_at) {
        continue;
      }

      const soldDate = new Date(item.sold_at);
      if (start && soldDate < start) continue;
      if (soldDate > now) continue;

      const category = item.category || "Uncategorized";
      const group = (groups[category] ??= { total: 0, count: 0 });

      group.total += Number(item.price_sold) - Number(item.price_bought || 0);
      group.count += 1;
    }

    return Object.entries(groups)
      .map(([category, group]) => ({
        category,
        avg: Number((group.total / group.count).toFixed(2)),
        count: group.count,
      }))
      .sort((a, b) => b.avg - a.avg)
      .slice(0, 8);
  }, [items, period]);

  // Inventory status is a current snapshot, so it intentionally ignores period.
  const statusData = useMemo(
    () =>
      [
        {
          name: "Sold",
          value: items.filter((item) => item.status === "sold").length,
          color: COLORS.sold,
        },
        {
          name: "Listed",
          value: items.filter((item) => item.status === "listed").length,
          color: COLORS.listed,
        },
        {
          name: "Not listed",
          value: items.filter((item) => item.status === "not_listed").length,
          color: COLORS.unlisted,
        },
      ].filter((status) => status.value > 0),
    [items],
  );

  if (loading) {
    return <p className="text-sm text-text-muted">Loading charts…</p>;
  }

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-400">
        Could not load chart data. Please refresh and try again.
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        Add some items to see your trends.
      </p>
    );
  }

  const profitLabel =
    period === "all"
      ? "Cumulative profit across all recorded sales"
      : "Cumulative profit from sales in the selected period";

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
      <ChartCard title="Profit over time" subtitle={profitLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={monthly}>
            <defs>
              <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={COLORS.sold} stopOpacity={0.35} />
                <stop offset="100%" stopColor={COLORS.sold} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              stroke={COLORS.grid}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={tickStyle}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={tickStyle}
              axisLine={false}
              tickLine={false}
              width={58}
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip
              {...tooltipStyle}
              formatter={(value) => [money(value), "Profit"]}
            />
            <Area
              type="monotone"
              dataKey="cumulative"
              name="Cumulative profit"
              stroke={COLORS.sold}
              strokeWidth={2}
              fill="url(#profitFill)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Spent vs. earned"
        subtitle="Purchases by acquisition date; revenue by sale date"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={monthly} barGap={4}>
            <CartesianGrid
              stroke={COLORS.grid}
              strokeDasharray="3 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={tickStyle}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={tickStyle}
              axisLine={false}
              tickLine={false}
              width={58}
              tickFormatter={(value) => `$${value}`}
            />
            <Tooltip
              {...tooltipStyle}
              formatter={(value, name) => [money(value), name]}
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
            />
            <Bar
              dataKey="spent"
              name="Spent"
              fill={COLORS.listed}
              radius={[6, 6, 0, 0]}
            />
            <Bar
              dataKey="earned"
              name="Revenue"
              fill={COLORS.sold}
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard
        title="Average profit by category"
        subtitle="Per sold item in this period"
      >
        {byCategory.length === 0 ? (
          <p className="text-sm text-text-muted">
            No sales in this period yet.
          </p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid
                stroke={COLORS.grid}
                strokeDasharray="3 3"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={tickStyle}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) => `$${value}`}
              />
              <YAxis
                type="category"
                dataKey="category"
                tick={tickStyle}
                axisLine={false}
                tickLine={false}
                width={90}
              />
              <Tooltip
                {...tooltipStyle}
                formatter={(value, _name, payload) => [
                  `${money(value)} · ${payload.payload.count} sold`,
                  "Avg. profit",
                ]}
              />
              <Bar dataKey="avg" name="Average profit" radius={[0, 6, 6, 0]}>
                {byCategory.map((category) => (
                  <Cell
                    key={category.category}
                    fill={category.avg >= 0 ? COLORS.sold : COLORS.unlisted}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartCard>

      <ChartCard
        title="Current inventory status"
        subtitle="A snapshot of all your items, regardless of selected period"
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={statusData}
              dataKey="value"
              nameKey="name"
              innerRadius="55%"
              outerRadius="80%"
              paddingAngle={3}
              stroke="none"
            >
              {statusData.map((status) => (
                <Cell key={status.name} fill={status.color} />
              ))}
            </Pie>
            <Tooltip {...tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>

        <div className="-mt-6 flex flex-wrap justify-center gap-4 text-xs text-text-muted">
          {statusData.map((status) => (
            <span key={status.name} className="flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: status.color }}
              />
              {status.name} · {status.value}
            </span>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}

export default StatsCharts;
