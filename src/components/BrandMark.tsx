export function BrandMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="h-5 w-5 shrink-0"
    >
      <rect
        x="2.5"
        y="3"
        width="19"
        height="18"
        rx="3.5"
        className="fill-[var(--ink-primary)]"
      />
      <path
        d="M7 9.25H13.5"
        className="stroke-[var(--bg-surface)]"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M7 13.25H11"
        className="stroke-[var(--bg-surface)]"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M13.25 14.5L15.1 16.35L18.25 12.6"
        className="stroke-[var(--right-ink)]"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
