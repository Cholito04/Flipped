import type { ReactNode } from "react";

export default function ChartCard({
  title,
  subtitle,
  height = 288,
  children,
}: {
  title: string;
  subtitle?: string;
  height?: number;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
      <h3 className="text-base font-semibold text-text-primary">{title}</h3>
      {subtitle && <p className="mt-1 text-sm text-text-muted">{subtitle}</p>}
      <div className="mt-5" style={{ height }}>
        {children}
      </div>
    </div>
  );
}
