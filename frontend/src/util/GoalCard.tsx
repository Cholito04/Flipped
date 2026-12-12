import { useEffect, useState } from "react";
import api from "./axios";

interface Goal {
  target: number | null;
  status: "no_goal" | "met" | "needs_data" | "active";
  profit_so_far: number;
  remaining: number;
  progress_pct: number;
  days_left: number;
  unsold_stock: number;
  items_to_sell: number | null;
  items_to_add: number | null;
  per_week: number | null;
  basis_avg_profit: number | null;
  basis_sell_through: number | null;
}

const money = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function GoalCard() {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get("/inventory/goal")
      .then(({ data }) => setGoal(data))
      .catch(() => setError("Failed to load goal"));
  }, []);

  async function save() {
    setError(null);
    const value = Number(input);
    if (!(value > 0)) return setError("Enter an amount above 0");
    try {
      const { data } = await api.put("/inventory/goal", {
        monthly_profit: value.toFixed(2),
      });
      setGoal(data);
      setEditing(false);
    } catch {
      setError("Failed to save goal");
    }
  }

  if (!goal)
    return error ? <p className="text-sm text-red-400">{error}</p> : null;

  const cell = (label: string, value: string) => (
    <div className="text-center">
      <p className="text-text-muted text-xs uppercase tracking-widest">
        {label}
      </p>
      <p className="text-text-primary text-2xl font-black mt-1">{value}</p>
    </div>
  );

  return (
    <div className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-4">
      {editing || goal.status === "no_goal" ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-text-muted text-sm">
            Profit goal this month: $
          </span>
          <input
            type="number"
            min="1"
            step="1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="500"
            className="bg-bg border border-border text-text-primary rounded-full px-4 py-2 w-32 focus:outline-none focus:border-green-hover"
          />
          <button
            onClick={save}
            className="px-4 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest bg-green-primary text-silver-primary border border-green-hover"
          >
            Save
          </button>
          {goal.status !== "no_goal" && (
            <button
              onClick={() => setEditing(false)}
              className="text-xs text-text-muted hover:text-text-primary"
            >
              Cancel
            </button>
          )}
          {error && <span className="text-sm text-red-400">{error}</span>}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-text-primary font-semibold">
              {money(goal.profit_so_far)}{" "}
              <span className="text-text-muted font-normal">
                of {money(goal.target!)}
              </span>
            </p>
            <button
              onClick={() => {
                setInput(String(goal.target));
                setEditing(true);
              }}
              className="text-xs text-green-primary hover:text-green-hover"
            >
              Edit goal
            </button>
          </div>
          <div className="h-2 rounded-full bg-border overflow-hidden">
            <div
              className="h-full bg-status-sold transition-all"
              style={{ width: `${goal.progress_pct}%` }}
            />
          </div>

          {goal.status === "met" && (
            <p className="text-status-sold text-sm">
              Goal reached. Anything more is a bonus.
            </p>
          )}
          {goal.status === "needs_data" && (
            <p className="text-text-muted text-sm">
              Sell a few more priced items and I can project what you need to
              hit this goal.
            </p>
          )}
          {goal.status === "active" && (
            <>
              <div className="grid grid-cols-3 gap-3">
                {cell("To sell", String(goal.items_to_sell))}
                {cell("To add", String(goal.items_to_add))}
                {cell("Per week", String(goal.per_week))}
              </div>
              <p className="text-text-muted text-xs text-center">
                {goal.days_left} days left · based on{" "}
                {money(goal.basis_avg_profit ?? 0)} avg profit and{" "}
                {goal.basis_sell_through}% sell-through over 3 months · you
                already hold {goal.unsold_stock} unsold
              </p>
            </>
          )}
        </>
      )}
    </div>
  );
}
