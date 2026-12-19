import { describe, expect, it } from "vitest";
import { activityMetrics, totalMetrics, type Entry } from "@/lib/fitness";

const body = { weightKg: 52, heightCm: 160, age: 15 };

describe("estimates for a finished activity", () => {
  it("gives steps, km, heartbeat and calories for walking", () => {
    const m = activityMetrics("Walking", 60, body);
    expect(m.km).toBe(5);
    expect(m.steps).toBeGreaterThan(7000);
    expect(m.steps).toBeLessThan(8000);
    expect(m.heartRate).toBeGreaterThan(90);
    expect(m.heartRate).toBeLessThan(130);
    expect(m.kcal).toBeGreaterThan(0);
  });

  it("does not count steps where they make no sense", () => {
    expect(activityMetrics("Cycling", 60, body).steps).toBeNull();
    expect(activityMetrics("Cycling", 60, body).km).toBe(15);
    expect(activityMetrics("Swimming", 30, body).steps).toBeNull();
  });

  it("gives no distance for activities done on the spot", () => {
    const m = activityMetrics("Yoga", 30, body);
    expect(m.km).toBeNull();
    expect(m.steps).toBeNull();
    expect(m.kcal).toBeGreaterThan(0);
  });

  it("starts at zero with no finished activities", () => {
    expect(totalMetrics([], body)).toEqual({ steps: 0, km: 0 });
  });

  it("adds up km over finished activities", () => {
    const e = (activity: Entry["activity"], minutes: number): Entry => ({
      id: activity, date: "2026-12-19", activity, minutes, energy: 3, createdAt: 0,
    });
    expect(totalMetrics([e("Walking", 60), e("Cycling", 60), e("Yoga", 60)], body).km).toBe(20);
  });
});
