import type { Period } from "../../types/work";

const PERIODS: { days: Period; label: string }[] = [
  { days: 1, label: "Today" },
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 0, label: "All time" },
];

export function PeriodPicker({
  value,
  onPick,
}: {
  value: Period;
  onPick: (days: Period) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Period">
      {PERIODS.map(({ days, label }) => (
        <button
          key={days}
          type="button"
          aria-pressed={value === days}
          onClick={() => onPick(days)}
          className={`min-h-11 rounded-full border px-4 font-semibold ${
            value === days
              ? "border-brand bg-brand-soft text-brand"
              : "border-line bg-white text-body"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
