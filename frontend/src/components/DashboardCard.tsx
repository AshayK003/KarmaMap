interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
}

export function DashboardCard({ title, value, subtitle, icon }: DashboardCardProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white p-6 shadow-xs dark:border-slate-700 dark:bg-slate-800 dark:shadow-none transition-[color,background-color,border-color,opacity,transform] duration-300 ease-out">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{title}</p>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-slate-100">
            {value}
          </p>
        </div>
        {icon && (
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400 shrink-0">
            {icon}
          </div>
        )}
      </div>

      {subtitle && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {subtitle}
        </p>
      )}
    </div>
  );
}
