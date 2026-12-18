import { Award as AwardIcon, Flame, Lock } from "lucide-react";
import type { Award } from "@/lib/fitness";

function AwardCard({ award }: { award: Award }) {
  const pct = Math.round((award.current / award.target) * 100);
  return (
    <li className={`panel ${award.earned ? "" : "opacity-80"}`} data-earned={award.earned}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${
            award.earned ? "bg-flame text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}
        >
          {award.earned ? award.kind === "streak" ? <Flame className="size-6" /> : <AwardIcon className="size-6" /> : <Lock className="size-5" />}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-bold">{award.label}</p>
          <p className="text-sm text-muted-foreground">{award.description}</p>
        </div>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label={`${award.label} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className={`h-full rounded-full ${award.earned ? "bg-success" : "bg-primary"}`} style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-xs font-medium text-muted-foreground">
        {award.earned ? "Earned" : `${award.current} / ${award.target}`}
      </p>
    </li>
  );
}

export function Awards({ list, streak, best }: { list: Award[]; streak: number; best: number }) {
  const earned = list.filter((a) => a.earned).length;
  const streaks = list.filter((a) => a.kind === "streak");
  const milestones = list.filter((a) => a.kind === "milestone");
  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">
          {earned} of {list.length} earned
        </p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Badges & milestones</h1>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="rounded-3xl bg-flame p-5 text-primary-foreground sm:p-6">
          <p className="text-sm opacity-90">Current streak</p>
          <p className="font-display text-5xl font-extrabold" data-testid="current-streak">{streak}</p>
          <p className="text-sm opacity-90">{streak === 1 ? "day" : "days"} in a row</p>
        </div>
        <div className="rounded-3xl bg-ink p-5 text-ink-foreground sm:p-6">
          <p className="text-sm opacity-75">Best streak</p>
          <p className="font-display text-5xl font-extrabold text-lime">{best}</p>
          <p className="text-sm opacity-75">{best === 1 ? "day" : "days"}</p>
        </div>
      </section>

      <section aria-label="Streak badges">
        <h2 className="mb-3 text-xl font-bold">Streak badges</h2>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {streaks.map((a) => (
            <AwardCard key={a.id} award={a} />
          ))}
        </ul>
      </section>

      <section aria-label="Personal milestones">
        <h2 className="mb-3 text-xl font-bold">Personal milestones</h2>
        <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {milestones.map((a) => (
            <AwardCard key={a.id} award={a} />
          ))}
        </ul>
      </section>
    </div>
  );
}
