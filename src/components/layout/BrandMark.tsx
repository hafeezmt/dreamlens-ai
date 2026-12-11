export function BrandMark({ className = "size-10" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="48" height="48" rx="12" fill="#10203a" />
      <path
        d="M8 24c4.2-7 9.6-10.5 16-10.5S35.8 17 40 24c-4.2 7-9.6 10.5-16 10.5S12.2 31 8 24Z"
        stroke="#7fb2ff"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="24" r="5" fill="#7fb2ff" />
      <path
        d="M6 33.5c2.4 2.2 5.2 3.3 8.4 3.3M32.2 36.8c3.1 0 5.9-1.1 8.3-3.3"
        stroke="#4d8dff"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M11.5 39.5c2.9 1.6 6.4 2.4 10.5 2.4 4.1 0 7.6-.8 10.5-2.4"
        stroke="#2f6fe4"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
