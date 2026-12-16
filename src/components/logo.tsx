export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="8 8 48 48" className={className} fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="20" stroke="currentColor" strokeWidth="3.5" />
      <path d="M14.5 39.5 25 33l7 6 17-17" stroke="var(--up)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
