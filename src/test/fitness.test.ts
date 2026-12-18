import { describe, expect, it } from "vitest";
import {
  type Entry,
  currentStreak,
  filterEntries,
  smartAlerts,
  validateEntry,
  validateProfile,
  weekStats,
} from "@/lib/fitness";

const today = "2026-12-18";
let n = 0;
const entry = (date: string, minutes: number, activity: Entry["activity"] = "Walking"): Entry => ({
  id: String(++n),
  date,
  activity,
  minutes,
  energy: 3,
  createdAt: n,
});

describe("this week = today and the 6 days before it", () => {
  it("counts the 6th day before today and ignores the 7th", () => {
    const s = weekStats([entry("2026-12-12", 20), entry("2026-12-11", 50), entry(today, 10)], today, 150);
    expect(s.total).toBe(30);
    expect(s.activeDays).toBe(2);
    expect(s.byDay).toHaveLength(7);
  });

  it("sums minutes by activity type", () => {
    const s = weekStats(
      [entry(today, 10, "Cycling"), entry("2026-12-17", 25, "Cycling"), entry(today, 5, "Yoga")],
      today,
      150,
    );
    expect(s.byActivity).toEqual([
      { activity: "Cycling", minutes: 35 },
      { activity: "Yoga", minutes: 5 },
    ]);
  });
});

describe("smart alerts", () => {
  it("says how many minutes are left to the weekly goal", () => {
    const a = smartAlerts([entry(today, 30)], today, 150);
    expect(a.map((x) => x.title)).toContain("You are 120 minutes short of this week's goal.");
  });

  it("warns after 3 days without activity, not after 2", () => {
    const three = smartAlerts([entry("2026-12-15", 30)], today, 150);
    expect(three.map((x) => x.title)).toContain("No activity logged for 3 days — time to move!");
    const two = smartAlerts([entry("2026-12-16", 30)], today, 150);
    expect(two.some((x) => x.id === "inactive")).toBe(false);
  });

  it("celebrates when the goal is reached", () => {
    const a = smartAlerts([entry(today, 150)], today, 150);
    expect(a.some((x) => x.id === "goal-met")).toBe(true);
    expect(a.some((x) => x.id === "goal-short")).toBe(false);
  });

  it("starts from zero with nothing logged", () => {
    const s = weekStats([], today, 150);
    expect([s.total, s.activeDays, s.percent, s.remaining]).toEqual([0, 0, 0, 150]);
  });
});

describe("entry validation rejects invalid values", () => {
  const good = { date: today, activity: "Walking", minutes: "30", energy: "4" };
  it("accepts a correct record", () => {
    expect(validateEntry(good, today).ok).toBe(true);
  });
  it.each([
    ["blank date", { ...good, date: "" }, "date"],
    ["impossible date", { ...good, date: "2026-02-30" }, "date"],
    ["future date", { ...good, date: "2026-12-19" }, "date"],
    ["blank activity", { ...good, activity: "" }, "activity"],
    ["blank minutes", { ...good, minutes: "" }, "minutes"],
    ["negative minutes", { ...good, minutes: "-5" }, "minutes"],
    ["zero minutes", { ...good, minutes: "0" }, "minutes"],
    ["more than a day", { ...good, minutes: "1500" }, "minutes"],
    ["energy 6", { ...good, energy: "6" }, "energy"],
    ["energy 0", { ...good, energy: "0" }, "energy"],
  ] as const)("%s", (_name, input, field) => {
    const r = validateEntry(input, today);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[field]).toMatch(/^Not acceptable/);
  });
});

describe("profile validation", () => {
  const good = { name: "Asha", weightKg: "52", heightCm: "160", age: "15", gender: "Female", mobile: "" };
  it("accepts a profile without a mobile number", () => {
    expect(validateProfile(good).ok).toBe(true);
  });
  it("rejects impossible body values and bad phone numbers", () => {
    const r = validateProfile({ ...good, weightKg: "-4", heightCm: "900", age: "0", mobile: "abc" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["age", "heightCm", "mobile", "weightKg"]);
  });
});

describe("streak and history", () => {
  it("counts consecutive days ending today or yesterday", () => {
    expect(currentStreak([entry("2026-12-17", 5), entry("2026-12-16", 5)], today)).toBe(2);
    expect(currentStreak([entry("2026-12-15", 5)], today)).toBe(0);
  });
  it("lists newest first and filters by activity and date range", () => {
    const all = [entry("2026-12-10", 5), entry("2026-12-17", 5, "Yoga"), entry("2026-12-14", 5)];
    expect(filterEntries(all, { search: "", activity: "", from: "", to: "" }).map((e) => e.date)).toEqual([
      "2026-12-17",
      "2026-12-14",
      "2026-12-10",
    ]);
    expect(
      filterEntries(all, { search: "", activity: "Walking", from: "2026-12-12", to: "2026-12-18" }).map((e) => e.date),
    ).toEqual(["2026-12-14"]);
    expect(filterEntries(all, { search: "yoga", activity: "", from: "", to: "" })).toHaveLength(1);
  });
});
