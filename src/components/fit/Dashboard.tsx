import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, CalendarCheck, Flame, Footprints, Info, Route, PartyPopper, Plus, Target, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SmartAlert, WeekStats } from "@/lib/fitness";

const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "var(--card)",
  color: "var(--foreground)",
  fontSize: 13,
};

function AlertCard({ alert }: { alert: SmartAlert }) {
  const tone = {
    warn: { cls: "border-warning/40 bg-warning/10", icon: <AlertTriangle className="size-5 text-warning" /> },
    info: { cls: "border-border bg-secondary", icon: <Info className="size-5 text-muted-foreground" /> },
    success: { cls: "border-success/40 bg-success/10", icon: <PartyPopper className="size-5 text-success" /> },
  }[alert.tone];
  return (
    <li className={`grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border p-4 ${tone.cls}`}>
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {tone.icon}
      </span>
      <div className="min-w-0">
        <p className="font-semibold leading-snug">{alert.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{alert.body}</p>
      </div>
    </li>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-muted-foreground">
      {text}
    </div>
  );
}

export function Dashboard({
  name,
  stats,
  alerts,
  goal,
  streak,
  kcal,
  steps,
  km,
  onAdd,
}: {
  name: string;
  stats: WeekStats;
  alerts: SmartAlert[];
  goal: number;
  streak: number;
  kcal: number;
  steps: number;
  km: number;
  onAdd: () => void;
}) {
  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Last 7 days, including today</p>
          <h1 className="truncate text-3xl font-extrabold sm:text-4xl">Hi {name.split(" ")[0]}</h1>
        </div>
        <Button onClick={onAdd} className="h-11 shrink-0 rounded-xl px-4">
          <Plus className="size-4" /> Add activity
        </Button>
      </div>

      <section aria-label="Smart alerts">
        <ul className="grid gap-3 md:grid-cols-2">
          {alerts.map((a) => (
            <AlertCard key={a.id} alert={a} />
          ))}
        </ul>
      </section>

      <section aria-label="Weekly goal" className="rounded-3xl bg-ink p-5 text-ink-foreground sm:p-7">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <p className="text-sm opacity-70">Active minutes this week</p>
            <p className="mt-1 font-display text-6xl font-extrabold leading-none text-lime sm:text-7xl" data-testid="week-total">
              {stats.total}
            </p>
            <p className="mt-2 text-sm opacity-80">
              of {goal} min goal ·{" "}
              <span data-testid="week-remaining">
                {stats.goalMet ? "goal reached" : `${stats.remaining} min to go`}
              </span>
            </p>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-flame px-3 py-1.5 text-sm font-bold text-primary-foreground">
            <Flame className="size-4" aria-hidden="true" /> {streak}-day streak
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Progress towards weekly goal"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={stats.percent}
          className="mt-5 h-4 overflow-hidden rounded-full bg-ink-foreground/15"
        >
          <div className="h-full rounded-full bg-lime transition-[width] duration-500" style={{ width: `${stats.percent}%` }} />
        </div>
        <p className="mt-2 text-right text-sm font-semibold">{stats.percent}%</p>
      </section>

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {[
          { icon: <Zap className="size-5" />, label: "Active minutes", value: stats.total, id: "stat-minutes" },
          { icon: <CalendarCheck className="size-5" />, label: "Active days", value: `${stats.activeDays}/7`, id: "stat-days" },
          { icon: <Target className="size-5" />, label: "Weekly goal", value: `${goal} min`, id: "stat-goal" },
          { icon: <Footprints className="size-5" />, label: "Est. steps", value: steps.toLocaleString("en-IN"), id: "stat-steps" },
          { icon: <Route className="size-5" />, label: "Est. distance", value: `${km} km`, id: "stat-km" },
          { icon: <Flame className="size-5" />, label: "Est. energy used", value: `${kcal} kcal`, id: "stat-kcal" },
        ].map((s) => (
          <div key={s.id} className="panel">
            <span className="flex size-9 items-center justify-center rounded-xl bg-accent text-primary" aria-hidden="true">
              {s.icon}
            </span>
            <p className="mt-3 font-display text-2xl font-bold sm:text-3xl" data-testid={s.id}>
              {s.value}
            </p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
        <p className="col-span-full text-sm text-muted-foreground">
          Steps, distance, heartbeat and energy are estimates, counted only from finished activities in the last 7 days.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2 sm:gap-6">
        <section className="panel" aria-label="Minutes by activity type">
          <h2 className="text-lg font-bold">Minutes by activity</h2>
          <p className="mb-4 text-sm text-muted-foreground">Last 7 days</p>
          {stats.byActivity.length === 0 ? (
            <Empty text="No minutes yet. Add an activity to see your chart." />
          ) : (
            <div className="h-56" data-testid="activity-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byActivity} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="activity" tickLine={false} axisLine={false} fontSize={12} interval={0} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={tooltipStyle} formatter={(v) => [`${String(v)} min`, "Minutes"]} />
                  <Bar dataKey="minutes" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {stats.byActivity.map((row, i) => (
                      <Cell key={row.activity} fill={CHART_COLORS[i % CHART_COLORS.length] ?? "var(--chart-1)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          {stats.byActivity.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2 text-sm">
              {stats.byActivity.map((row, i) => (
                <li key={row.activity} className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1">
                  <span className="size-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  {row.activity}: <strong>{row.minutes} min</strong>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        <section className="panel" aria-label="Minutes per day">
          <h2 className="text-lg font-bold">Day by day</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Active on {stats.activeDays} of the last 7 days
          </p>
          {stats.total === 0 ? (
            <Empty text="Your week is empty. Every day starts at zero." />
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.byDay} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} interval={0} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} allowDecimals={false} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} contentStyle={tooltipStyle} formatter={(v) => [`${String(v)} min`, "Minutes"]} />
                  <Bar dataKey="minutes" radius={[8, 8, 0, 0]} maxBarSize={40} fill="var(--chart-2)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
