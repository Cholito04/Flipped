export const COLORS = {
  sold: "#4ade80",
  listed: "#f5c563",
  unlisted: "#f16c6c",
  grid: "#3A3D40",
  tick: "#9ca1a6",
  card: "#1D1F21",
  neutral: "#9BA1A7",
};

export const tickStyle = { fill: COLORS.tick, fontSize: 12 };

export const tooltipStyle = {
  contentStyle: {
    background: COLORS.card,
    border: `1px solid ${COLORS.grid}`,
    borderRadius: 12,
  },
  labelStyle: { color: COLORS.tick },
  itemStyle: { color: "#F2F3F3" },
};

export const money = (value: unknown) => `$${Number(value ?? 0).toFixed(2)}`;
