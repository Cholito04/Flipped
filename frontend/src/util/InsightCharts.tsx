import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import ChartCard from "./ChartCard";
import { COLORS, tickStyle, tooltipStyle, money } from "./ChartTheme";

export interface GroupStat {
  name: string;
  sold: number;
  avg_days: number | null;
  total_profit: number;
  avg_profit: number | null;
}

interface Groups {
  brand: GroupStat[];
  category: GroupStat[];
  platform: GroupStat[];
}

interface Row {
  name: string;
  value: number;
  sold: number;
}

const short = (s: string) => (s.length > 12 ? `${s.slice(0, 11)}…` : s);

function HBar({
  title,
  subtitle,
  rows,
  unit,
  color,
}: {
  title: string;
  subtitle?: string;
  rows: Row[];
  unit: "money" | "days";
  color: string;
}) {
  const axis = (v: number) => (unit === "money" ? `$${v}` : `${v}d`);
  const tip = (v: number) => (unit === "money" ? money(v) : `${v} days`);

  return (
    <ChartCard
      title={title}
      subtitle={subtitle}
      height={Math.max(rows.length * 40 + 30, 110)}
    >
      {rows.length === 0 ? (
        <p className="text-sm text-text-muted">Not enough sales yet.</p>
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            layout="vertical"
            margin={{ left: 10, right: 16 }}
          >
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
              tickFormatter={(v) => axis(Number(v))}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={tickStyle}
              axisLine={false}
              tickLine={false}
              width={90}
              tickFormatter={short}
            />
            <Tooltip
              {...tooltipStyle}
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              formatter={(value, _name, item) => [
                `${tip(Number(value))} · ${item.payload.sold} sold`,
                unit === "money" ? "Profit" : "Avg. time",
              ]}
            />
            <Bar dataKey="value" radius={[0, 6, 6, 0]}>
              {rows.map((r) => (
                <Cell
                  key={r.name}
                  fill={r.value < 0 ? COLORS.unlisted : color}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </ChartCard>
  );
}

const profitRows = (list: GroupStat[]): Row[] =>
  [...list]
    .sort((a, b) => b.total_profit - a.total_profit)
    .slice(0, 6)
    .map((g) => ({ name: g.name, value: g.total_profit, sold: g.sold }));

// Fastest first. Long lists keep both ends so you still see the slowest.
const daysRows = (list: GroupStat[]): Row[] => {
  const sorted = list
    .filter((g) => g.avg_days != null)
    .sort((a, b) => a.avg_days! - b.avg_days!);
  const shown =
    sorted.length > 8 ? [...sorted.slice(0, 4), ...sorted.slice(-4)] : sorted;
  return shown.map((g) => ({ name: g.name, value: g.avg_days!, sold: g.sold }));
};

export function ProfitCharts({ insights }: { insights: Groups }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <HBar
        title="Profit by platform"
        subtitle="Total profit from sales in this period"
        rows={profitRows(insights.platform)}
        unit="money"
        color={COLORS.sold}
      />
      <HBar
        title="Profit by brand"
        subtitle="Top 6 by total profit"
        rows={profitRows(insights.brand)}
        unit="money"
        color={COLORS.sold}
      />
    </div>
  );
}

export function DaysCharts({ insights }: { insights: Groups }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      <HBar
        title="By category"
        rows={daysRows(insights.category)}
        unit="days"
        color={COLORS.neutral}
      />
      <HBar
        title="By platform"
        rows={daysRows(insights.platform)}
        unit="days"
        color={COLORS.neutral}
      />
      <HBar
        title="By brand"
        rows={daysRows(insights.brand)}
        unit="days"
        color={COLORS.neutral}
      />
    </div>
  );
}
