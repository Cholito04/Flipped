import { PERIODS, type Period } from "./periods";

export default function PeriodFilter({
  value,
  onChange,
}: {
  value: Period;
  onChange: (p: Period) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Time period">
      {PERIODS.map((p) => (
        <button
          key={p.value}
          type="button"
          onClick={() => onChange(p.value)}
          aria-pressed={value === p.value}
          className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
            value === p.value
              ? "border-green-hover bg-green-primary text-silver-primary"
              : "border-border bg-card text-text-muted hover:border-green-hover hover:text-text-primary"
          }`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
