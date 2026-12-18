import type { ReactNode } from "react";

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
        {hint ? <span className="ml-1.5 font-normal text-muted-foreground">{hint}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const ENERGY_LABELS = ["Drained", "Tired", "Okay", "Good", "Energised"];

export function EnergyPicker({
  value,
  onChange,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  invalid?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Energy after"
      aria-invalid={invalid ? "true" : "false"}
      className="grid grid-cols-5 gap-2"
    >
      {ENERGY_LABELS.map((label, i) => {
        const n = String(i + 1);
        const active = value === n;
        return (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Energy ${n}: ${label}`}
            onClick={() => onChange(n)}
            className={`flex flex-col items-center rounded-xl border px-1 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-ring ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-card hover:bg-accent"
            }`}
          >
            <span className="font-display text-lg font-bold leading-none">{n}</span>
            <span className="mt-1 text-[0.65rem] leading-none">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
