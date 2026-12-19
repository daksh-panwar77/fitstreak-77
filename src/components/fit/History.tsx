import { Metrics } from "./Metrics";
import { activityMetrics, type Profile } from "@/lib/fitness";
import { useState } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ACTIVITIES, filterEntries, formatDate, type Entry, type HistoryFilter } from "@/lib/fitness";

const NO_FILTER: HistoryFilter = { search: "", activity: "", from: "", to: "" };

export function History({
  entries,
  profile,
  today,
  onAdd,
  onEdit,
  onDelete,
}: {
  entries: Entry[];
  profile: Profile;
  today: string;
  onAdd: () => void;
  onEdit: (e: Entry) => void;
  onDelete: (id: string) => void;
}) {
  const [filter, setFilter] = useState<HistoryFilter>(NO_FILTER);
  const [pendingDelete, setPendingDelete] = useState<Entry | null>(null);
  const set = (key: keyof HistoryFilter, value: string) => setFilter((f) => ({ ...f, [key]: value }));

  const rangeInvalid = filter.from !== "" && filter.to !== "" && filter.from > filter.to;
  const shown = rangeInvalid ? [] : filterEntries(entries, filter);
  const filtering = Object.values(filter).some((v) => v !== "");

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Newest first</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">History</h1>
        </div>
        <Button onClick={onAdd} className="h-11 shrink-0 rounded-xl px-4">
          <Plus className="size-4" /> Add activity
        </Button>
      </div>

      <section className="panel space-y-4" aria-label="Find records">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search records"
            placeholder="Search activity, date or minutes"
            className="field pl-10"
            maxLength={60}
            value={filter.search}
            onChange={(e) => set("search", e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <label className="block text-sm font-semibold">
            Activity
            <select className="field mt-1.5 font-normal" value={filter.activity} onChange={(e) => set("activity", e.target.value)}>
              <option value="">All activities</option>
              {ACTIVITIES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            From
            <input type="date" className="field mt-1.5 font-normal" max={today} value={filter.from} onChange={(e) => set("from", e.target.value)} />
          </label>
          <label className="block text-sm font-semibold">
            To
            <input type="date" className="field mt-1.5 font-normal" max={today} value={filter.to} onChange={(e) => set("to", e.target.value)} />
          </label>
        </div>
        {rangeInvalid ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            Not acceptable: the "From" date is after the "To" date.
          </p>
        ) : null}
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span data-testid="history-count">
            {shown.length} of {entries.length} records
          </span>
          {filtering ? (
            <Button variant="ghost" size="sm" onClick={() => setFilter(NO_FILTER)}>
              <X className="size-4" /> Clear filters
            </Button>
          ) : null}
        </div>
      </section>

      {shown.length === 0 ? (
        <div className="panel text-center text-muted-foreground">
          <p className="font-semibold text-foreground">
            {entries.length === 0 ? "Nothing logged yet" : "No records match"}
          </p>
          <p className="mt-1 text-sm">
            {entries.length === 0
              ? "Your history starts at zero. Add your first activity."
              : "Try a different search or clear the filters."}
          </p>
        </div>
      ) : (
        <ul className="space-y-3" aria-label="Saved records">
          {shown.map((e) => (
            <li key={e.id} className="panel grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-bold">{e.activity}</p>
                <p className="text-sm text-muted-foreground">{formatDate(e.date)}</p>
                <p className="mt-2 flex flex-wrap gap-2 text-sm">
                  <span className="rounded-full bg-accent px-2.5 py-0.5 font-semibold">{e.minutes} min</span>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5">Energy {e.energy}/5</span>
                </p>
                <Metrics m={activityMetrics(e.activity, e.minutes, profile)} className="mt-2 text-muted-foreground" />
              </div>
              <div className="flex shrink-0 gap-1.5">
                <Button variant="outline" size="icon" className="size-10 rounded-xl" aria-label={`Edit ${e.activity} on ${formatDate(e.date)}`} onClick={() => onEdit(e)}>
                  <Pencil className="size-4" />
                </Button>
                <Button variant="outline" size="icon" className="size-10 rounded-xl text-destructive" aria-label={`Delete ${e.activity} on ${formatDate(e.date)}`} onClick={() => setPendingDelete(e)}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this record?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete
                ? `${pendingDelete.activity}, ${pendingDelete.minutes} min on ${formatDate(pendingDelete.date)}. This cannot be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingDelete) onDelete(pendingDelete.id);
                setPendingDelete(null);
              }}
            >
              Delete record
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
