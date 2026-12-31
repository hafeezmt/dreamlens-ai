export function BrandMark({ className = "size-10" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="dl-bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#17345f" />
          <stop offset="1" stopColor="#0b1628" />
        </linearGradient>
        <linearGradient id="dl-accent" x1="14" y1="14" x2="34" y2="34" gradientUnits="userSpaceOnUse">
          <stop stopColor="#9bc7ff" />
          <stop offset="1" stopColor="#4f8dff" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#dl-bg)" />
      <rect x="0.75" y="0.75" width="46.5" height="46.5" rx="13.25" stroke="#7fb2ff" strokeOpacity="0.18" strokeWidth="1.5" />
      <path
        d="M9 24c4.1-6.7 9.3-10 15-10s10.9 3.3 15 10c-4.1 6.7-9.3 10-15 10S13.1 30.7 9 24Z"
        stroke="url(#dl-accent)"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="5.2" fill="url(#dl-accent)" />
      <circle cx="25.8" cy="22.2" r="1.3" fill="#eef6ff" fillOpacity="0.9" />
      <path
        d="M34.5 19.2c1.5 1.4 2.4 3 2.4 4.8 0 1.8-.9 3.4-2.4 4.8M37.8 16.4c2.2 2.1 3.5 4.7 3.5 7.6 0 2.9-1.3 5.5-3.5 7.6"
        stroke="#6fa6ff"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
