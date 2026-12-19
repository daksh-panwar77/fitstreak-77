import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award as AwardIcon, Flame, History as HistoryIcon, LayoutDashboard, Sparkles, Timer, User, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Awards } from "@/components/fit/Awards";
import { Coach } from "@/components/fit/Coach";
import { Dashboard } from "@/components/fit/Dashboard";
import { EntryForm } from "@/components/fit/EntryForm";
import { History } from "@/components/fit/History";
import { Me } from "@/components/fit/Me";
import { MoveTimer } from "@/components/fit/MoveTimer";
import { ProfileForm } from "@/components/fit/ProfileForm";
import {
  awards,
  bestStreak,
  coachTips,
  currentStreak,
  activityMetrics,
  estimateCalories,
  totalMetrics,
  quoteFor,
  smartAlerts,
  validateEntry,
  weekEntries,
  weekStats,
  type Entry,
  type EntryValue,
} from "@/lib/fitness";
import { newId, updateData, useAppData, useHydrated, useToday } from "@/lib/store";

const TABS = [
  { id: "home", label: "Home", icon: LayoutDashboard },
  { id: "history", label: "History", icon: HistoryIcon },
  { id: "timer", label: "Timer", icon: Timer },
  { id: "badges", label: "Badges", icon: AwardIcon },
  { id: "coach", label: "Coach", icon: Sparkles },
  { id: "me", label: "Me", icon: User },
] as const;
type TabId = (typeof TABS)[number]["id"];

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): { tab?: TabId | undefined } => {
    const tab = TABS.find((t) => t.id === search["tab"]);
    return tab && tab.id !== "home" ? { tab: tab.id } : {};
  },
  head: () => ({
    meta: [
      { title: "Fit Streak — daily activity tracker for students" },
      {
        name: "description",
        content:
          "Log your active minutes, see your last 7 days, keep a streak and get practical tips. Works offline, no sign-up.",
      },
      { property: "og:title", content: "Fit Streak — daily activity tracker for students" },
      {
        property: "og:description",
        content: "Log your active minutes, see your last 7 days, keep a streak and get practical tips.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function useOnline(): boolean {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

function warnIfNotSaved(saved: boolean) {
  if (!saved) toast.error("This browser could not save your change. Check that storage is allowed.");
}

function Index() {
  const hydrated = useHydrated();
  const data = useAppData();
  const today = useToday();
  const online = useOnline();
  const { tab = "home" } = Route.useSearch();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Entry | undefined>(undefined);

  const { entries, goal, profile, timer } = data;
  const stats = useMemo(() => weekStats(entries, today, goal), [entries, today, goal]);
  const alerts = useMemo(() => smartAlerts(entries, today, goal), [entries, today, goal]);
  const streak = useMemo(() => currentStreak(entries, today), [entries, today]);

  // Celebrate the moment the weekly goal is reached.
  const wasMet = useRef<boolean | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    if (wasMet.current === false && stats.goalMet) {
      toast.success("Weekly goal reached!", { description: quoteFor(today), duration: 7000 });
    }
    wasMet.current = stats.goalMet;
  }, [hydrated, stats.goalMet, today]);

  if (!hydrated) {
    return <div className="min-h-screen bg-background" aria-busy="true" />;
  }

  if (!profile) {
    return (
      <main className="mx-auto min-h-screen max-w-xl px-4 py-8 sm:px-6 sm:py-14">
        <div className="mb-6 flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-flame text-primary-foreground" aria-hidden="true">
            <Flame className="size-5" />
          </span>
          <span className="font-display text-2xl font-extrabold">Fit Streak</span>
        </div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Make your movement visible</h1>
        <p className="mt-2 text-muted-foreground">
          Tell us a little about you to start. Everything stays in this browser — no account, no sign-up.
        </p>
        <section className="panel mt-6" aria-label="Your details">
          <ProfileForm
            initial={null}
            submitLabel="Start tracking"
            onSave={(p) => warnIfNotSaved(updateData((d) => ({ ...d, profile: p })))}
          />
        </section>
      </main>
    );
  }

  const openAdd = () => {
    setEditing(undefined);
    setFormOpen(true);
  };
  const openEdit = (e: Entry) => {
    setEditing(e);
    setFormOpen(true);
  };
  const saveEntry = (value: EntryValue) => {
    const target = editing;
    const saved = updateData((d) => ({
      ...d,
      entries: target
        ? d.entries.map((e) => (e.id === target.id ? { ...e, ...value } : e))
        : [...d.entries, { ...value, id: newId(), createdAt: Date.now() }],
    }));
    setFormOpen(false);
    if (saved) {
      const m = activityMetrics(value.activity, value.minutes, profile);
      const parts = [
        m.steps !== null ? `${m.steps.toLocaleString("en-IN")} steps` : null,
        m.km !== null ? `${m.km} km` : null,
        `about ${m.heartRate} bpm`,
        `${m.kcal} kcal`,
      ].filter((x) => x !== null);
      toast.success(target ? "Record updated" : "Activity added", { description: `Estimated: ${parts.join(" · ")}` });
    }
    else warnIfNotSaved(false);
  };
  const deleteEntry = (id: string) => {
    const saved = updateData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));
    if (saved) toast.success("Record deleted");
    else warnIfNotSaved(false);
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-10">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-sm">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" search={{ tab: undefined }} activeOptions={{ exact: true, includeSearch: true, explicitUndefined: true }} className="flex min-w-0 items-center gap-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-flame text-primary-foreground" aria-hidden="true">
              <Flame className="size-5" />
            </span>
            <span className="truncate font-display text-xl font-extrabold">Fit Streak</span>
          </Link>
          <nav aria-label="Sections" className="hidden gap-1 md:flex">
            {TABS.map((t) => (
              <Link
                key={t.id}
                to="/"
                search={{ tab: t.id === "home" ? undefined : t.id }}
                activeOptions={{ exact: true, includeSearch: true, explicitUndefined: true }}
                aria-current={tab === t.id ? "page" : undefined}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                  tab === t.id ? "bg-ink text-ink-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <t.icon className="size-4" aria-hidden="true" /> {t.label}
              </Link>
            ))}
          </nav>
        </div>
        {!online ? (
          <p role="status" className="flex items-center justify-center gap-2 bg-ink px-4 py-1.5 text-center text-sm text-ink-foreground">
            <WifiOff className="size-4 shrink-0" aria-hidden="true" /> You are offline. Fit Streak keeps working and saving.
          </p>
        ) : null}
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === "home" ? (
          <Dashboard
            name={profile.name}
            stats={stats}
            alerts={alerts}
            goal={goal}
            streak={streak}
            kcal={estimateCalories(weekEntries(entries, today), profile.weightKg)}
            {...totalMetrics(weekEntries(entries, today), profile)}
            onAdd={openAdd}
          />
        ) : null}
        {tab === "history" ? (
          <History entries={entries} profile={profile} today={today} onAdd={openAdd} onEdit={openEdit} onDelete={deleteEntry} />
        ) : null}
        {tab === "timer" ? (
          <MoveTimer
            timer={timer}
            profile={profile}
            onChange={(t) => warnIfNotSaved(updateData((d) => ({ ...d, timer: t })))}
            onFinish={(activity, minutes, energy) => {
              const day = new Date();
              const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
              const others = entries.filter((e) => e.date === iso).reduce((s, e) => s + e.minutes, 0);
              const r = validateEntry(
                { date: iso, activity, minutes: String(minutes), energy: String(energy) },
                iso,
                others,
              );
              if (!r.ok) return Object.values(r.errors)[0] ?? "Not acceptable: this session cannot be saved.";
              const saved = updateData((d) => ({
                ...d,
                entries: [...d.entries, { ...r.value, id: newId(), createdAt: Date.now() }],
              }));
              if (!saved) return "This browser could not save the session. Check that storage is allowed.";
              toast.success(`${minutes} min of ${activity} saved`);
              return null;
            }}
          />
        ) : null}
        {tab === "badges" ? (
          <Awards list={awards(entries, today, goal)} streak={streak} best={bestStreak(entries)} />
        ) : null}
        {tab === "coach" ? (
          <Coach tips={coachTips(entries, profile, goal, today)} today={today} goalMet={stats.goalMet} />
        ) : null}
        {tab === "me" ? (
          <Me
            profile={profile}
            goal={goal}
            onSaveProfile={(p) => {
              const saved = updateData((d) => ({ ...d, profile: p }));
              if (saved) toast.success("Details saved");
              else warnIfNotSaved(false);
            }}
            onSaveGoal={(g) => {
              const saved = updateData((d) => ({ ...d, goal: g }));
              if (saved) toast.success(`Weekly goal set to ${g} minutes`);
              else warnIfNotSaved(false);
            }}
          />
        ) : null}
      </main>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-sm md:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-6 px-1 pb-[env(safe-area-inset-bottom)]">
          {TABS.map((t) => (
            <li key={t.id} className="min-w-0">
              <Link
                to="/"
                search={{ tab: t.id === "home" ? undefined : t.id }}
                activeOptions={{ exact: true, includeSearch: true, explicitUndefined: true }}
                aria-current={tab === t.id ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${
                  tab === t.id ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <t.icon className="size-5" aria-hidden="true" />
                <span className="truncate">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-2xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{editing ? "Edit record" : "Add activity"}</DialogTitle>
            <DialogDescription>
              {editing ? "Correct anything that was logged wrongly." : "Log the active minutes for a day."}
            </DialogDescription>
          </DialogHeader>
          <EntryForm
            key={editing?.id ?? "new"}
            initial={editing}
            today={today}
            entries={entries}
            onSave={saveEntry}
            onCancel={() => setFormOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
