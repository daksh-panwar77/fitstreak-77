// Browser-only storage for Fit Streak. Everything lives in localStorage; there is no server.
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  ACTIVITIES,
  DEFAULT_GOAL,
  GENDERS,
  MAX_GOAL,
  parseISO,
  toISO,
  type Activity,
  type Entry,
  type Profile,
} from "./fitness";

const KEY = "fitstreak:v1";

export interface TimerState {
  activity: Activity;
  startedAt: number | null; // epoch ms while running
  accumulatedMs: number; // time counted before the last pause
}

export interface AppData {
  entries: Entry[];
  goal: number;
  profile: Profile | null;
  timer: TimerState;
}

const EMPTY: AppData = {
  entries: [],
  goal: DEFAULT_GOAL,
  profile: null,
  timer: { activity: "Walking", startedAt: null, accumulatedMs: 0 },
};

function isActivity(v: unknown): v is Activity {
  return typeof v === "string" && (ACTIVITIES as readonly string[]).includes(v);
}

function sanitize(raw: unknown): AppData {
  if (typeof raw !== "object" || raw === null) return EMPTY;
  const r = raw as Record<string, unknown>;
  const entries: Entry[] = [];
  if (Array.isArray(r["entries"])) {
    for (const item of r["entries"] as unknown[]) {
      if (typeof item !== "object" || item === null) continue;
      const e = item as Record<string, unknown>;
      const { id, date, activity, minutes, energy, createdAt } = e;
      if (
        typeof id === "string" &&
        typeof date === "string" &&
        parseISO(date) !== null &&
        isActivity(activity) &&
        typeof minutes === "number" &&
        minutes > 0 &&
        typeof energy === "number" &&
        energy >= 1 &&
        energy <= 5
      ) {
        entries.push({
          id,
          date,
          activity,
          minutes,
          energy,
          createdAt: typeof createdAt === "number" ? createdAt : 0,
        });
      }
    }
  }
  const goal =
    typeof r["goal"] === "number" && r["goal"] > 0 && r["goal"] <= MAX_GOAL ? r["goal"] : DEFAULT_GOAL;

  let profile: Profile | null = null;
  const p = r["profile"];
  if (typeof p === "object" && p !== null) {
    const q = p as Record<string, unknown>;
    const { name, weightKg, heightCm, age, gender, mobile } = q;
    if (
      typeof name === "string" &&
      typeof weightKg === "number" &&
      typeof heightCm === "number" &&
      typeof age === "number" &&
      typeof gender === "string" &&
      (GENDERS as readonly string[]).includes(gender)
    ) {
      profile = {
        name,
        weightKg,
        heightCm,
        age,
        gender: gender as Profile["gender"],
        mobile: typeof mobile === "string" ? mobile : "",
      };
    }
  }

  let timer = EMPTY.timer;
  const t = r["timer"];
  if (typeof t === "object" && t !== null) {
    const q = t as Record<string, unknown>;
    timer = {
      activity: isActivity(q["activity"]) ? q["activity"] : "Walking",
      startedAt: typeof q["startedAt"] === "number" ? q["startedAt"] : null,
      accumulatedMs: typeof q["accumulatedMs"] === "number" && q["accumulatedMs"] >= 0 ? q["accumulatedMs"] : 0,
    };
  }
  return { entries, goal, profile, timer };
}

let cache: AppData | null = null;
const listeners = new Set<() => void>();

function read(): AppData {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? sanitize(JSON.parse(raw)) : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

export function updateData(fn: (d: AppData) => AppData): boolean {
  const next = fn(read());
  cache = next;
  let saved = true;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    saved = false;
  }
  listeners.forEach((l) => l());
  return saved;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useAppData(): AppData {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

const noop = () => () => {};
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** Today's local date, refreshed when the tab wakes up or midnight passes. */
export function useToday(): string {
  const [today, setToday] = useState(() => toISO(new Date()));
  useEffect(() => {
    const tick = () => setToday(toISO(new Date()));
    const id = window.setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return today;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
