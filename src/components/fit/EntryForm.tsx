import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  ACTIVITIES,
  validateEntry,
  type Entry,
  type EntryField,
  type EntryInput,
  type EntryValue,
  type Errors,
} from "@/lib/fitness";
import { EnergyPicker, Field } from "./Field";

export function EntryForm({
  initial,
  today,
  entries,
  onSave,
  onCancel,
}: {
  initial?: Entry | undefined;
  today: string;
  entries: Entry[];
  onSave: (value: EntryValue) => void;
  onCancel: () => void;
}) {
  const [input, setInput] = useState<EntryInput>({
    date: initial?.date ?? today,
    activity: initial?.activity ?? "",
    minutes: initial ? String(initial.minutes) : "",
    energy: initial ? String(initial.energy) : "",
  });
  const [errors, setErrors] = useState<Errors<EntryField>>({});

  const set = (key: EntryField, value: string) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const others = entries
      .filter((x) => x.date === input.date.trim() && x.id !== initial?.id)
      .reduce((s, x) => s + x.minutes, 0);
    const result = validateEntry(input, today, others);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    onSave(result.value);
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {hasErrors ? (
        <p role="status" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
          This is not acceptable. Please fix the marked fields.
        </p>
      ) : null}
      <Field id="entry-date" label="Date" error={errors.date}>
        <input
          id="entry-date"
          type="date"
          className="field"
          max={today}
          value={input.date}
          aria-invalid={errors.date ? "true" : "false"}
          onChange={(e) => set("date", e.target.value)}
        />
      </Field>
      <Field id="entry-activity" label="Activity" error={errors.activity}>
        <select
          id="entry-activity"
          className="field"
          value={input.activity}
          aria-invalid={errors.activity ? "true" : "false"}
          onChange={(e) => set("activity", e.target.value)}
        >
          <option value="">Choose an activity</option>
          {ACTIVITIES.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </Field>
      <Field id="entry-minutes" label="Active minutes" error={errors.minutes}>
        <input
          id="entry-minutes"
          type="number"
          inputMode="numeric"
          min={1}
          max={1440}
          step={1}
          placeholder="e.g. 30"
          className="field"
          value={input.minutes}
          aria-invalid={errors.minutes ? "true" : "false"}
          onChange={(e) => set("minutes", e.target.value)}
        />
      </Field>
      <Field id="entry-energy" label="Energy after" hint="1 = drained, 5 = energised" error={errors.energy}>
        <EnergyPicker value={input.energy} onChange={(v) => set("energy", v)} invalid={!!errors.energy} />
      </Field>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" className="h-11 rounded-xl" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="h-11 rounded-xl px-6">
          {initial ? "Save changes" : "Save activity"}
        </Button>
      </div>
    </form>
  );
}
