import { useState } from "react";
import { Quote, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { quoteFor, type CoachTip } from "@/lib/fitness";

export function Coach({ tips, today, goalMet }: { tips: CoachTip[]; today: string; goalMet: boolean }) {
  const [offset, setOffset] = useState(0);
  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Suggestions built from your own records</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Your coach</h1>
      </div>

      <section className="rounded-3xl bg-ink p-5 text-ink-foreground sm:p-7" aria-label="Thought of the day">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <Quote className="size-6 shrink-0 text-lime" aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-sm opacity-70">{goalMet ? "Goal reached — a thought for you" : "Thought of the day"}</p>
            <p className="mt-1 font-display text-xl font-bold leading-snug sm:text-2xl" data-testid="quote">
              {quoteFor(today, offset)}
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="mt-4 text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground" onClick={() => setOffset((o) => o + 1)}>
          <RefreshCw className="size-4" /> Another thought
        </Button>
      </section>

      <ul className="grid gap-3 sm:gap-4 md:grid-cols-2" aria-label="Coach suggestions">
        {tips.map((t) => (
          <li key={t.id} className="panel grid grid-cols-[auto_minmax(0,1fr)] gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent text-primary" aria-hidden="true">
              <Sparkles className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg font-bold leading-snug">{t.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{t.body}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        These suggestions are worked out on your device from what you log. They are general tips, not medical advice.
      </p>
    </div>
  );
}
