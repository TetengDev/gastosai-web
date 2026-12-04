import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatMonth, manilaMonth } from "../../lib/formatters";

/** `yyyy-mm` moved by whole months. Calendar arithmetic on the key, not on any amount. */
function shiftMonth(yyyyMM: string, delta: number): string {
  const [y, m] = yyyyMM.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

const STEP_CLASS =
  "grid h-10 w-10 cursor-pointer place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink-hi focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent";

/** Steps a `yyyy-mm` month back and forward, never past the current Manila month. */
export default function MonthStepper({ month, onChange }: { month: string; onChange: (next: string) => void }) {
  const atCurrentMonth = month >= manilaMonth();
  return (
    <div className="flex items-center rounded-full border border-edge-input bg-surface p-0.5">
      <button
        type="button"
        aria-label="Previous month"
        onClick={() => onChange(shiftMonth(month, -1))}
        className={STEP_CLASS}
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
      </button>
      <span aria-live="polite" className="px-1 text-center text-sm font-medium text-ink-hi sm:min-w-[9rem]">
        {formatMonth(month)}
      </span>
      <button
        type="button"
        aria-label="Next month"
        // aria-disabled, not disabled: a disabled button drops focus the moment the
        // step that reached the current month lands.
        onClick={() => { if (!atCurrentMonth) onChange(shiftMonth(month, 1)); }}
        aria-disabled={atCurrentMonth}
        className={STEP_CLASS}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
