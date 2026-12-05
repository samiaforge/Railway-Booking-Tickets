const items = [
  {
    label: "Available",
    swatchClassName: "border-track-mist bg-white",
  },
  {
    label: "Selected",
    swatchClassName: "border-signal-navy bg-signal-navy",
  },
  {
    label: "Held",
    swatchClassName: "border-[#E6C97A] bg-[#FBF3DC]",
  },
  {
    label: "Booked",
    swatchClassName: "border-[#9BCDBF] bg-[#EAF5F1]",
  },
] as const;

export function SeatLegend() {
  return (
    <div
      aria-label="Seat status legend"
      className="flex flex-wrap gap-x-4 gap-y-2 text-[0.72rem] text-[#61747B]"
    >
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-2">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded-sm border ${item.swatchClassName}`}
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
