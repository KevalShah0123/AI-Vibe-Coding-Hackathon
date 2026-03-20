export function AuthLogo({ className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 ring-1 ring-accent/40">
        <svg className="h-5 w-5 text-accent" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v3M8 21h8"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <span className="font-display text-xl font-bold tracking-tight text-white">CallCoach</span>
    </div>
  );
}
