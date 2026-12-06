export type Period = "week" | "month" | "3months" | "year" | "all";

export const PERIODS: { value: Period; label: string; longLabel: string }[] = [
  { value: "week", label: "Week", longLabel: "This week" },
  { value: "month", label: "Month", longLabel: "This month" },
  { value: "3months", label: "3 Months", longLabel: "Last 3 months" },
  { value: "year", label: "Year", longLabel: "This year" },
  { value: "all", label: "All", longLabel: "All time" },
];

export const periodLabel = (p: Period) =>
  PERIODS.find((o) => o.value === p)?.longLabel ?? "This month";