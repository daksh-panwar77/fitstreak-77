import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { recommendedGoal, validateGoal, type Profile } from "@/lib/fitness";
import { Field } from "./Field";
import { ProfileForm } from "./ProfileForm";

export function Me({
  profile,
  goal,
  onSaveProfile,
  onSaveGoal,
}: {
  profile: Profile;
  goal: number;
  onSaveProfile: (p: Profile) => void;
  onSaveGoal: (g: number) => void;
}) {
  const [goalInput, setGoalInput] = useState(String(goal));
  const [goalError, setGoalError] = useState<string | undefined>(undefined);
  const rec = recommendedGoal(profile.age);

  const submitGoal = (e: FormEvent) => {
    e.preventDefault();
    const r = validateGoal(goalInput);
    if (!r.ok) {
      setGoalError(r.errors.goal);
      return;
    }
    setGoalError(undefined);
    onSaveGoal(r.value);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Saved only in this browser</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Goal & profile</h1>
      </div>

      <section className="panel" aria-label="Weekly goal">
        <h2 className="text-lg font-bold">Weekly goal</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Active minutes to reach in 7 days. For your age, about {rec} minutes a week is recommended.
        </p>
        <form onSubmit={submitGoal} noValidate className="space-y-3">
          <Field id="goal-minutes" label="Active minutes per week" error={goalError}>
            <input
              id="goal-minutes"
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              className="field sm:max-w-xs"
              value={goalInput}
              aria-invalid={goalError ? "true" : "false"}
              onChange={(e) => {
                setGoalInput(e.target.value);
                setGoalError(undefined);
              }}
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="h-11 rounded-xl px-6">
              Save goal
            </Button>
            <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={() => { setGoalInput(String(rec)); setGoalError(undefined); }}>
              Use {rec}
            </Button>
          </div>
        </form>
      </section>

      <section className="panel" aria-label="Your details">
        <h2 className="mb-4 text-lg font-bold">Your details</h2>
        <ProfileForm initial={profile} submitLabel="Save details" onSave={onSaveProfile} />
      </section>
    </div>
  );
}
