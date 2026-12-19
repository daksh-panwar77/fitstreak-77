import { Flame, Footprints, HeartPulse, Route } from "lucide-react";
import type { ActivityMetrics } from "@/lib/fitness";

/** Estimated results of one finished activity. Steps and km appear only where they make sense. */
export function Metrics({ m, className = "" }: { m: ActivityMetrics; className?: string }) {
  const chip = "flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-secondary-foreground";
  return (
    <ul className={`flex flex-wrap gap-2 text-sm ${className}`} aria-label="Estimated results">
      {m.steps !== null ? (
        <li className={chip}>
          <Footprints className="size-3.5 shrink-0" aria-hidden="true" /> {m.steps.toLocaleString("en-IN")} steps
        </li>
      ) : null}
      {m.km !== null ? (
        <li className={chip}>
          <Route className="size-3.5 shrink-0" aria-hidden="true" /> {m.km} km
        </li>
      ) : null}
      <li className={chip}>
        <HeartPulse className="size-3.5 shrink-0" aria-hidden="true" /> about {m.heartRate} bpm
      </li>
      <li className={chip}>
        <Flame className="size-3.5 shrink-0" aria-hidden="true" /> {m.kcal} kcal
      </li>
    </ul>
  );
}
