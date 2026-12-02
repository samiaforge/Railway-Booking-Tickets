type BrandMarkProps = {
  className?: string;
};

export function BrandMark({ className = "h-9 w-9" }: BrandMarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className={["shrink-0", className].join(" ")}
      fill="none"
    >
      <rect width="40" height="40" rx="10" fill="#F2CE2E" />
      <path
        d="M12 28C12 28 14.5 20 20 20C25.5 20 28 12 28 12"
        stroke="#153B50"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M13 13H19"
        stroke="#153B50"
        strokeOpacity="0.35"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M21 27H27"
        stroke="#153B50"
        strokeOpacity="0.35"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="12" cy="28" r="2.7" fill="#153B50" />
      <circle cx="28" cy="12" r="3.2" fill="#153B50" />
      <circle cx="28" cy="12" r="1.35" fill="#F2CE2E" />
    </svg>
  );
}
