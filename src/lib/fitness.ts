// Pure activity logic for Fit Streak: validation, weekly stats, alerts, streaks, milestones, coach.
// "This week" always means the last 7 days: today and the 6 days before it.

export const ACTIVITIES = [
  "Walking",
  "Running",
  "Cycling",
  "Sports",
  "Dancing",
  "Yoga",
  "Swimming",
  "Gym",
  "Other",
] as const;
export type Activity = (typeof ACTIVITIES)[number];

export const GENDERS = ["Female", "Male", "Other", "Prefer not to say"] as const;
export type Gender = (typeof GENDERS)[number];

export interface Entry {
  id: string;
  date: string; // YYYY-MM-DD (local)
  activity: Activity;
  minutes: number;
  energy: number; // 1-5
  createdAt: number;
}

export interface Profile {
  name: string;
  weightKg: number;
  heightCm: number;
  age: number;
  gender: Gender;
  mobile: string; // optional, "" when not given
}

export const DEFAULT_GOAL = 150;
export const MAX_GOAL = 5000;
const DAY_MS = 86_400_000;

/* ---------- dates ---------- */

export function toISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Returns a UTC-midnight timestamp for a real calendar date, or null for impossible ones. */
export function parseISO(s: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
    return null;
  }
  return t;
}

export function addDays(iso: string, n: number): string {
  const t = parseISO(iso);
  if (t === null) return iso;
  return new Date(t + n * DAY_MS).toISOString().slice(0, 10);
}

/** Whole days from a to b (b - a). */
export function daysBetween(a: string, b: string): number {
  const ta = parseISO(a);
  const tb = parseISO(b);
  if (ta === null || tb === null) return 0;
  return Math.round((tb - ta) / DAY_MS);
}

/** The 7 dates of "this week", oldest first, ending today. */
export function lastSevenDays(today: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
}

export function formatDate(iso: string): string {
  const t = parseISO(iso);
  if (t === null) return iso;
  return new Date(t).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function weekdayShort(iso: string): string {
  const t = parseISO(iso);
  if (t === null) return iso;
  return new Date(t).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
}

/* ---------- validation ---------- */

export type Errors<K extends string> = Partial<Record<K, string>>;
export type Result<T, K extends string> =
  | { ok: true; value: T }
  | { ok: false; errors: Errors<K> };

export interface EntryInput {
  date: string;
  activity: string;
  minutes: string;
  energy: string;
}
export type EntryField = keyof EntryInput;
export type EntryValue = Pick<Entry, "date" | "activity" | "minutes" | "energy">;

/**
 * @param otherMinutesThatDay minutes already logged on that date by other records
 */
export function validateEntry(
  input: EntryInput,
  today: string,
  otherMinutesThatDay = 0,
): Result<EntryValue, EntryField> {
  const errors: Errors<EntryField> = {};

  const date = input.date.trim();
  if (!date) errors.date = "Not acceptable: please choose a date.";
  else if (parseISO(date) === null) errors.date = "Not acceptable: this date does not exist.";
  else if (date > today) errors.date = "Not acceptable: the date cannot be in the future.";
  else if (date < "2000-01-01") errors.date = "Not acceptable: the date is too far in the past.";

  const activity = input.activity.trim();
  if (!activity) errors.activity = "Not acceptable: please choose an activity.";
  else if (!(ACTIVITIES as readonly string[]).includes(activity))
    errors.activity = "Not acceptable: choose an activity from the list.";

  const minutesRaw = input.minutes.trim();
  const minutes = Number(minutesRaw);
  if (!minutesRaw) errors.minutes = "Not acceptable: please enter the active minutes.";
  else if (!Number.isFinite(minutes)) errors.minutes = "Not acceptable: minutes must be a number.";
  else if (minutes <= 0) errors.minutes = "Not acceptable: minutes must be more than zero.";
  else if (!Number.isInteger(minutes))
    errors.minutes = "Not acceptable: use whole minutes, such as 25.";
  else if (minutes > 1440)
    errors.minutes = "Not acceptable: a day only has 1,440 minutes.";
  else if (minutes + otherMinutesThatDay > 1440)
    errors.minutes = `Not acceptable: that day already has ${otherMinutesThatDay} minutes logged, and a day only has 1,440.`;

  const energyRaw = input.energy.trim();
  const energy = Number(energyRaw);
  if (!energyRaw) errors.energy = "Not acceptable: please rate your energy from 1 to 5.";
  else if (!Number.isInteger(energy) || energy < 1 || energy > 5)
    errors.energy = "Not acceptable: energy must be a whole number from 1 to 5.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { date, activity: activity as Activity, minutes, energy } };
}

export interface ProfileInput {
  name: string;
  weightKg: string;
  heightCm: string;
  age: string;
  gender: string;
  mobile: string;
}
export type ProfileField = keyof ProfileInput;

function numberIn(
  raw: string,
  label: string,
  min: number,
  max: number,
  unit: string,
  whole = false,
): { value: number } | { error: string } {
  const s = raw.trim();
  if (!s) return { error: `Not acceptable: please enter your ${label}.` };
  const n = Number(s);
  if (!Number.isFinite(n)) return { error: `Not acceptable: ${label} must be a number.` };
  if (n <= 0) return { error: `Not acceptable: ${label} must be more than zero.` };
  if (whole && !Number.isInteger(n))
    return { error: `Not acceptable: ${label} must be a whole number.` };
  if (n < min || n > max)
    return { error: `Not acceptable: ${label} must be between ${min} and ${max} ${unit}.` };
  return { value: n };
}

export function validateProfile(input: ProfileInput): Result<Profile, ProfileField> {
  const errors: Errors<ProfileField> = {};

  const name = input.name.trim();
  if (!name) errors.name = "Not acceptable: please enter your name.";
  else if (name.length < 2) errors.name = "Not acceptable: the name is too short.";
  else if (name.length > 60) errors.name = "Not acceptable: the name must be under 60 characters.";
  else if (!/^[\p{L}][\p{L}\p{M} .'-]*$/u.test(name))
    errors.name = "Not acceptable: a name can only contain letters and spaces.";

  const weight = numberIn(input.weightKg, "weight", 15, 300, "kg");
  if ("error" in weight) errors.weightKg = weight.error;
  const height = numberIn(input.heightCm, "height", 80, 250, "cm");
  if ("error" in height) errors.heightCm = height.error;
  const age = numberIn(input.age, "age", 5, 100, "years", true);
  if ("error" in age) errors.age = age.error;

  const gender = input.gender.trim();
  if (!gender) errors.gender = "Not acceptable: please choose an option.";
  else if (!(GENDERS as readonly string[]).includes(gender))
    errors.gender = "Not acceptable: choose an option from the list.";

  const mobile = input.mobile.trim();
  if (mobile) {
    const digits = mobile.replace(/[\s()-]/g, "");
    if (!/^\+?\d{7,15}$/.test(digits))
      errors.mobile = "Not acceptable: enter 7 to 15 digits, or leave this empty.";
  }

  if (
    Object.keys(errors).length > 0 ||
    "error" in weight ||
    "error" in height ||
    "error" in age
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      name,
      weightKg: weight.value,
      heightCm: height.value,
      age: age.value,
      gender: gender as Gender,
      mobile,
    },
  };
}

export function validateGoal(raw: string): Result<number, "goal"> {
  const s = raw.trim();
  const n = Number(s);
  let error: string | null = null;
  if (!s) error = "Not acceptable: please enter a weekly goal.";
  else if (!Number.isFinite(n)) error = "Not acceptable: the goal must be a number.";
  else if (n <= 0) error = "Not acceptable: the goal must be more than zero.";
  else if (!Number.isInteger(n)) error = "Not acceptable: use whole minutes.";
  else if (n > MAX_GOAL) error = `Not acceptable: the goal cannot be above ${MAX_GOAL} minutes.`;
  return error ? { ok: false, errors: { goal: error } } : { ok: true, value: n };
}

/* ---------- weekly stats ---------- */

export interface WeekStats {
  total: number;
  activeDays: number;
  byActivity: { activity: Activity; minutes: number }[];
  byDay: { date: string; label: string; minutes: number }[];
  remaining: number;
  percent: number;
  goalMet: boolean;
}

export function weekEntries(entries: Entry[], today: string): Entry[] {
  const start = addDays(today, -6);
  return entries.filter((e) => e.date >= start && e.date <= today);
}

export function weekStats(entries: Entry[], today: string, goal: number): WeekStats {
  const week = weekEntries(entries, today);
  const total = week.reduce((s, e) => s + e.minutes, 0);
  const perDay = new Map<string, number>();
  const perActivity = new Map<Activity, number>();
  for (const e of week) {
    perDay.set(e.date, (perDay.get(e.date) ?? 0) + e.minutes);
    perActivity.set(e.activity, (perActivity.get(e.activity) ?? 0) + e.minutes);
  }
  const byDay = lastSevenDays(today).map((date) => ({
    date,
    label: date === today ? "Today" : weekdayShort(date),
    minutes: perDay.get(date) ?? 0,
  }));
  const byActivity = [...perActivity.entries()]
    .map(([activity, minutes]) => ({ activity, minutes }))
    .sort((a, b) => b.minutes - a.minutes);
  const remaining = Math.max(0, goal - total);
  return {
    total,
    activeDays: perDay.size,
    byActivity,
    byDay,
    remaining,
    percent: goal > 0 ? Math.min(100, Math.round((total / goal) * 100)) : 0,
    goalMet: goal > 0 && total >= goal,
  };
}

/* ---------- streaks ---------- */

export function currentStreak(entries: Entry[], today: string): number {
  const days = new Set(entries.map((e) => e.date));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function bestStreak(entries: Entry[]): number {
  const days = [...new Set(entries.map((e) => e.date))].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of days) {
    run = prev !== null && daysBetween(prev, d) === 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return best;
}

/** Days since the most recent logged activity on or before today; null when nothing is logged. */
export function daysSinceLastActivity(entries: Entry[], today: string): number | null {
  let last: string | null = null;
  for (const e of entries) {
    if (e.date <= today && (last === null || e.date > last)) last = e.date;
  }
  return last === null ? null : daysBetween(last, today);
}

/* ---------- smart alerts ---------- */

export interface SmartAlert {
  id: string;
  tone: "warn" | "info" | "success";
  title: string;
  body: string;
}

export const QUOTES = [
  "Small steps every day add up to big results.",
  "You don't have to be extreme, just consistent.",
  "The body achieves what the mind believes.",
  "A little progress each day adds up to big results.",
  "Energy flows where movement goes.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "Take care of your body. It's the only place you have to live.",
  "Motion is the best lotion for a tired mind.",
  "Champions keep playing until they get it right.",
  "Believe you can and you're halfway there.",
];

export function quoteFor(today: string, offset = 0): string {
  const t = parseISO(today) ?? 0;
  const i = (Math.round(t / DAY_MS) + offset) % QUOTES.length;
  return QUOTES[(i + QUOTES.length) % QUOTES.length] ?? QUOTES[0]!;
}

export function smartAlerts(entries: Entry[], today: string, goal: number): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const stats = weekStats(entries, today, goal);
  const since = daysSinceLastActivity(entries, today);

  if (since === null) {
    alerts.push({
      id: "start",
      tone: "info",
      title: "Everything starts at zero",
      body: "Log your first activity to start your streak.",
    });
  } else if (since >= 3) {
    alerts.push({
      id: "inactive",
      tone: "warn",
      title: `No activity logged for ${since} days — time to move!`,
      body: "Even a 10-minute walk counts. Start small today.",
    });
  }

  if (stats.goalMet) {
    alerts.push({
      id: "goal-met",
      tone: "success",
      title: `Weekly goal reached: ${stats.total} of ${goal} minutes!`,
      body: `"${quoteFor(today)}"`,
    });
  } else {
    alerts.push({
      id: "goal-short",
      tone: since === null ? "info" : "warn",
      title: `You are ${stats.remaining} minutes short of this week's goal.`,
      body:
        stats.total === 0
          ? `Your goal is ${goal} active minutes in 7 days.`
          : `You have ${stats.total} of ${goal} minutes in the last 7 days.`,
    });
  }

  const streak = currentStreak(entries, today);
  const loggedToday = entries.some((e) => e.date === today);
  if (streak >= 2 && !loggedToday) {
    alerts.push({
      id: "streak-risk",
      tone: "info",
      title: `Keep your ${streak}-day streak alive`,
      body: "Log any activity today so the streak doesn't reset.",
    });
  } else if (streak >= 3 && loggedToday) {
    alerts.push({
      id: "streak-on",
      tone: "success",
      title: `${streak} days in a row!`,
      body: "You're building a real habit. Come back tomorrow.",
    });
  }

  return alerts;
}

/* ---------- badges and milestones ---------- */

export interface Award {
  id: string;
  kind: "streak" | "milestone";
  label: string;
  description: string;
  earned: boolean;
  current: number;
  target: number;
}

export function awards(entries: Entry[], today: string, goal: number): Award[] {
  const best = bestStreak(entries);
  const totalMinutes = entries.reduce((s, e) => s + e.minutes, 0);
  const types = new Set(entries.map((e) => e.activity)).size;
  const weekTotal = weekStats(entries, today, goal).total;
  const longest = entries.reduce((m, e) => Math.max(m, e.minutes), 0);

  const make = (
    id: string,
    kind: Award["kind"],
    label: string,
    description: string,
    current: number,
    target: number,
  ): Award => ({
    id,
    kind,
    label,
    description,
    current: Math.min(current, target),
    target,
    earned: current >= target,
  });

  return [
    make("streak-3", "streak", "Spark", "3 active days in a row", best, 3),
    make("streak-7", "streak", "On Fire", "7 active days in a row", best, 7),
    make("streak-14", "streak", "Unstoppable", "14 active days in a row", best, 14),
    make("streak-30", "streak", "Legend", "30 active days in a row", best, 30),
    make("first", "milestone", "First Move", "Log your first activity", entries.length, 1),
    make("min-100", "milestone", "100 Club", "100 active minutes in total", totalMinutes, 100),
    make("min-500", "milestone", "500 Strong", "500 active minutes in total", totalMinutes, 500),
    make("min-1000", "milestone", "1,000 Hero", "1,000 active minutes in total", totalMinutes, 1000),
    make("variety", "milestone", "All-Rounder", "Try 4 different activities", types, 4),
    make("long", "milestone", "Power Hour", "One session of 60 minutes", longest, 60),
    make("goal", "milestone", "Goal Getter", "Reach your weekly goal", weekTotal, Math.max(1, goal)),
  ];
}

/* ---------- body numbers ---------- */

const MET: Record<Activity, number> = {
  Walking: 3.5,
  Running: 8,
  Cycling: 6.5,
  Sports: 7,
  Dancing: 5,
  Yoga: 2.8,
  Swimming: 6,
  Gym: 5,
  Other: 4,
};

/** Rough energy used, in kcal: MET x weight (kg) x hours. */
export function estimateCalories(entries: Entry[], weightKg: number): number {
  return Math.round(entries.reduce((s, e) => s + MET[e.activity] * weightKg * (e.minutes / 60), 0));
}

/** Recommended weekly minutes for the age: 60 a day up to 17, 150 a week for adults. */
export function recommendedGoal(age: number): number {
  return age <= 17 ? 420 : 150;
}

/* ---------- coach ---------- */

export interface CoachTip {
  id: string;
  title: string;
  body: string;
}

export function coachTips(
  entries: Entry[],
  profile: Profile | null,
  goal: number,
  today: string,
): CoachTip[] {
  const tips: CoachTip[] = [];
  const stats = weekStats(entries, today, goal);
  const first = profile?.name.split(" ")[0] ?? "there";

  if (entries.length === 0) {
    tips.push({
      id: "first",
      title: `Hi ${first}, let's start small`,
      body: "Try a 10-minute walk after school today and log it. One entry is enough to start your streak.",
    });
    if (profile) {
      tips.push({
        id: "rec",
        title: "A goal that fits your age",
        body: `At ${profile.age}, about ${recommendedGoal(profile.age)} active minutes a week is recommended. Your goal is ${goal} — change it any time in your profile.`,
      });
    }
    tips.push({
      id: "screens",
      title: "Break up long sitting",
      body: "After every hour of study or screen time, stand up and move for 5 minutes. Use the timer to track it.",
    });
    return tips;
  }

  // 1. Goal pacing
  if (stats.goalMet) {
    tips.push({
      id: "pace",
      title: "Goal reached — now keep the rhythm",
      body: `You have ${stats.total} minutes in the last 7 days, above your ${goal}-minute goal. If this feels easy, raise the goal by 10%.`,
    });
  } else {
    const perDay = Math.ceil(stats.remaining / 3);
    tips.push({
      id: "pace",
      title: `${stats.remaining} minutes to go`,
      body: `Spread it out: about ${perDay} minutes on each of the next 3 days gets you to ${goal}. Short sessions before or after tuition work well.`,
    });
  }

  // 2. Rest days in the week
  const restDays = stats.byDay.filter((d) => d.minutes === 0);
  if (restDays.length >= 4) {
    tips.push({
      id: "days",
      title: "Move on more days",
      body: `You were active on ${stats.activeDays} of the last 7 days. Add one more active day this week — 15 minutes is enough to count.`,
    });
  } else if (stats.activeDays >= 5) {
    tips.push({
      id: "days",
      title: "Great consistency",
      body: `Active on ${stats.activeDays} of the last 7 days. Keep one lighter day for rest, such as yoga or an easy walk.`,
    });
  }

  // 3. Energy by activity
  const energy = new Map<Activity, { sum: number; n: number }>();
  for (const e of entries) {
    const cur = energy.get(e.activity) ?? { sum: 0, n: 0 };
    energy.set(e.activity, { sum: cur.sum + e.energy, n: cur.n + 1 });
  }
  const ranked = [...energy.entries()]
    .map(([activity, v]) => ({ activity, avg: v.sum / v.n }))
    .sort((a, b) => b.avg - a.avg);
  const top = ranked[0];
  const low = ranked[ranked.length - 1];
  if (top) {
    tips.push({
      id: "energy",
      title: `${top.activity} gives you the most energy`,
      body: `Your average energy after ${top.activity.toLowerCase()} is ${top.avg.toFixed(1)} out of 5. Plan it before a heavy study session.`,
    });
  }
  if (low && top && low.activity !== top.activity && low.avg <= 2.5) {
    tips.push({
      id: "low-energy",
      title: `Go easier on ${low.activity.toLowerCase()}`,
      body: `You rate your energy ${low.avg.toFixed(1)} out of 5 after it. Try shorter sessions, drink water, and eat a light snack before.`,
    });
  }

  // 4. Variety
  if (energy.size === 1 && top) {
    const other = ACTIVITIES.find((a) => a !== top.activity && a !== "Other") ?? "Cycling";
    tips.push({
      id: "variety",
      title: "Mix it up",
      body: `All your records are ${top.activity.toLowerCase()}. Add one ${other.toLowerCase()} session this week to use different muscles.`,
    });
  }

  // 5. Session length
  const avgLen = Math.round(entries.reduce((s, e) => s + e.minutes, 0) / entries.length);
  if (avgLen < 20) {
    tips.push({
      id: "length",
      title: "Stretch your sessions a little",
      body: `Your average session is ${avgLen} minutes. Add 5 minutes to the next one — it adds up fast.`,
    });
  }

  // 6. Body numbers
  if (profile) {
    const kcal = estimateCalories(weekEntries(entries, today), profile.weightKg);
    if (kcal > 0) {
      tips.push({
        id: "kcal",
        title: `About ${kcal} kcal this week`,
        body: `Estimated from your weight of ${profile.weightKg} kg and your activities. Refuel with water and a proper meal, not just snacks.`,
      });
    }
  }

  return tips;
}

/* ---------- history filters ---------- */

export interface HistoryFilter {
  search: string;
  activity: string; // "" = all
  from: string;
  to: string;
}

export function sortNewestFirst(entries: Entry[]): Entry[] {
  return [...entries].sort((a, b) =>
    a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1,
  );
}

export function filterEntries(entries: Entry[], f: HistoryFilter): Entry[] {
  const q = f.search.trim().toLowerCase();
  return sortNewestFirst(entries).filter((e) => {
    if (f.activity && e.activity !== f.activity) return false;
    if (f.from && e.date < f.from) return false;
    if (f.to && e.date > f.to) return false;
    if (q) {
      const hay = `${e.activity} ${e.date} ${formatDate(e.date)} ${e.minutes} min energy ${e.energy}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

/* ---------- per-activity estimates (only for finished, saved activities) ---------- */

export interface ActivityMetrics {
  /** null when counting steps makes no sense for the activity (e.g. cycling, swimming). */
  steps: number | null;
  /** null when the activity does not cover a distance (e.g. yoga, gym). */
  km: number | null;
  /** Estimated average heartbeat in beats per minute. */
  heartRate: number;
  kcal: number;
}

// Typical speed in km/h; activities without a distance are left out.
const SPEED_KMH: Partial<Record<Activity, number>> = {
  Walking: 5,
  Running: 9,
  Cycling: 15,
  Swimming: 2,
  Sports: 4,
};
// Stride length as a share of height, for activities done on foot.
const STRIDE_OF_HEIGHT: Partial<Record<Activity, number>> = { Walking: 0.414, Running: 0.65, Sports: 0.5 };
const DANCE_STEPS_PER_MIN = 100;
// Share of the maximum heartbeat a typical session reaches.
const EFFORT: Record<Activity, number> = {
  Walking: 0.55,
  Running: 0.78,
  Cycling: 0.68,
  Sports: 0.72,
  Dancing: 0.65,
  Yoga: 0.45,
  Swimming: 0.7,
  Gym: 0.62,
  Other: 0.55,
};

/** Estimates for one finished activity, from its type, its minutes and the person's body details. */
export function activityMetrics(
  activity: Activity,
  minutes: number,
  profile: Pick<Profile, "weightKg" | "heightCm" | "age">,
): ActivityMetrics {
  const speed = SPEED_KMH[activity];
  const distance = speed === undefined ? null : (speed * minutes) / 60;
  const stride = STRIDE_OF_HEIGHT[activity];
  let steps: number | null = null;
  if (distance !== null && stride !== undefined) {
    steps = Math.round((distance * 1000) / ((profile.heightCm / 100) * stride));
  } else if (activity === "Dancing") {
    steps = Math.round(minutes * DANCE_STEPS_PER_MIN);
  }
  const maxHeartRate = 208 - 0.7 * profile.age;
  return {
    steps,
    km: distance === null ? null : Math.round(distance * 10) / 10,
    heartRate: Math.round(maxHeartRate * EFFORT[activity]),
    kcal: Math.round(MET[activity] * profile.weightKg * (minutes / 60)),
  };
}

/** Steps and km added up over a set of finished activities. */
export function totalMetrics(
  entries: Entry[],
  profile: Pick<Profile, "weightKg" | "heightCm" | "age">,
): { steps: number; km: number } {
  let steps = 0;
  let km = 0;
  for (const e of entries) {
    const m = activityMetrics(e.activity, e.minutes, profile);
    steps += m.steps ?? 0;
    km += m.km ?? 0;
  }
  return { steps, km: Math.round(km * 10) / 10 };
}
