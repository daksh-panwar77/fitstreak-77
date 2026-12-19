import { Metrics } from "./Metrics";
import { activityMetrics, type Profile } from "@/lib/fitness";
import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ACTIVITIES, type Activity } from "@/lib/fitness";
import type { TimerState } from "@/lib/store";
import { EnergyPicker } from "./Field";

function elapsedMs(t: TimerState, now: number): number {
  return t.accumulatedMs + (t.startedAt !== null ? Math.max(0, now - t.startedAt) : 0);
}

function clock(ms: number): string {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function MoveTimer({
  timer,
  profile,
  onChange,
  onFinish,
}: {
  timer: TimerState;
  profile: Profile;
  onChange: (t: TimerState) => void;
  /** Returns an error message when the session cannot be saved. */
  onFinish: (activity: Activity, minutes: number, energy: number) => string | null;
}) {
  const [now, setNow] = useState(() => Date.now());
  const [finishing, setFinishing] = useState(false);
  const [energy, setEnergy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const running = timer.startedAt !== null;

  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [running]);

  const ms = elapsedMs(timer, now);
  const minutes = Math.max(1, Math.round(ms / 60000));
  const started = ms > 0 || running;

  const start = () => onChange({ ...timer, startedAt: Date.now() });
  const pause = () => onChange({ ...timer, startedAt: null, accumulatedMs: elapsedMs(timer, Date.now()) });
  const reset = () => {
    onChange({ ...timer, startedAt: null, accumulatedMs: 0 });
    setFinishing(false);
    setEnergy("");
    setError(null);
  };
  const finish = () => {
    pause();
    setFinishing(true);
    setError(null);
  };
  const save = () => {
    const n = Number(energy);
    if (!Number.isInteger(n) || n < 1 || n > 5) {
      setError("Not acceptable: please rate your energy from 1 to 5.");
      return;
    }
    const problem = onFinish(timer.activity, minutes, n);
    if (problem) {
      setError(problem);
      return;
    }
    reset();
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Track a session as it happens</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Movement timer</h1>
      </div>

      <section className="rounded-3xl bg-ink p-6 text-center text-ink-foreground sm:p-10">
        <label className="mx-auto block max-w-xs text-left text-sm font-semibold">
          Activity
          <select
            className="field mt-1.5 font-normal"
            value={timer.activity}
            disabled={finishing}
            onChange={(e) => onChange({ ...timer, activity: e.target.value as Activity })}
          >
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </label>

        <p
          role="timer"
          aria-label="Elapsed time"
          data-testid="timer-clock"
          className="mt-8 font-display text-7xl font-extrabold tabular-nums leading-none text-lime sm:text-8xl"
        >
          {clock(ms)}
        </p>
        <p className="mt-3 text-sm opacity-75">
          {running ? "Running — keeps counting even if you close this page." : started ? "Paused" : "Starts at zero. Press start when you move."}
        </p>

        {!finishing ? (
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {running ? (
              <Button onClick={pause} variant="secondary" className="h-12 rounded-xl px-6">
                <Pause className="size-4" /> Pause
              </Button>
            ) : (
              <Button onClick={start} className="h-12 rounded-xl px-6">
                <Play className="size-4" /> {started ? "Resume" : "Start"}
              </Button>
            )}
            {started ? (
              <>
                <Button onClick={finish} className="h-12 rounded-xl bg-lime px-6 text-lime-foreground hover:bg-lime/90">
                  <Save className="size-4" /> Finish
                </Button>
                <Button onClick={reset} variant="ghost" className="h-12 rounded-xl px-4 text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground">
                  <RotateCcw className="size-4" /> Reset
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </section>

      {finishing ? (
        <section className="panel space-y-4" aria-label="Save session">
          <div>
            <h2 className="text-lg font-bold">
              Save {minutes} min of {timer.activity.toLowerCase()}
            </h2>
            <p className="text-sm text-muted-foreground">Session finished. Estimated results:</p>
            <Metrics m={activityMetrics(timer.activity, minutes, profile)} className="mt-2" />
            <p className="mt-3 text-sm text-muted-foreground">How is your energy after this session?</p>
          </div>
          <EnergyPicker value={energy} onChange={(v) => { setEnergy(v); setError(null); }} invalid={error !== null} />
          {error ? (
            <p role="alert" className="text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" className="h-11 rounded-xl" onClick={() => setFinishing(false)}>
              Back to timer
            </Button>
            <Button className="h-11 rounded-xl px-6" onClick={save}>
              Save to history
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
