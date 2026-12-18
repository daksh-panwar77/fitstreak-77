import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  GENDERS,
  validateProfile,
  type Errors,
  type Profile,
  type ProfileField,
  type ProfileInput,
} from "@/lib/fitness";
import { Field } from "./Field";

export function ProfileForm({
  initial,
  submitLabel,
  onSave,
}: {
  initial: Profile | null;
  submitLabel: string;
  onSave: (p: Profile) => void;
}) {
  const [input, setInput] = useState<ProfileInput>({
    name: initial?.name ?? "",
    weightKg: initial ? String(initial.weightKg) : "",
    heightCm: initial ? String(initial.heightCm) : "",
    age: initial ? String(initial.age) : "",
    gender: initial?.gender ?? "",
    mobile: initial?.mobile ?? "",
  });
  const [errors, setErrors] = useState<Errors<ProfileField>>({});

  const set = (key: ProfileField, value: string) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateProfile(input);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    onSave(result.value);
  };

  const text = (key: ProfileField, extra: Record<string, string | number> = {}) => ({
    id: `profile-${key}`,
    className: "field",
    value: input[key],
    "aria-invalid": errors[key] ? ("true" as const) : ("false" as const),
    onChange: (e: { target: { value: string } }) => set(key, e.target.value),
    ...extra,
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {Object.keys(errors).length > 0 ? (
        <p role="status" className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
          This is not acceptable. Please fix the marked fields.
        </p>
      ) : null}
      <Field id="profile-name" label="Name" error={errors.name}>
        <input {...text("name")} type="text" autoComplete="given-name" maxLength={60} placeholder="Your name" />
      </Field>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field id="profile-age" label="Age" hint="years" error={errors.age}>
          <input {...text("age")} type="number" inputMode="numeric" placeholder="e.g. 15" />
        </Field>
        <Field id="profile-gender" label="Gender" error={errors.gender}>
          <select {...text("gender")}>
            <option value="">Choose</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </Field>
        <Field id="profile-weightKg" label="Weight" hint="kg" error={errors.weightKg}>
          <input {...text("weightKg")} type="number" inputMode="decimal" placeholder="e.g. 52" />
        </Field>
        <Field id="profile-heightCm" label="Height" hint="cm" error={errors.heightCm}>
          <input {...text("heightCm")} type="number" inputMode="decimal" placeholder="e.g. 160" />
        </Field>
      </div>
      <Field id="profile-mobile" label="Mobile number" hint="optional" error={errors.mobile}>
        <input {...text("mobile")} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="e.g. +91 98765 43210" />
      </Field>
      <Button type="submit" className="h-11 w-full rounded-xl sm:w-auto sm:px-8">
        {submitLabel}
      </Button>
    </form>
  );
}
