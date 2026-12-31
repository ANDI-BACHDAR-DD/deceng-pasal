/** A page with a folded corner whose lines are three verdicts: risky, worth a question, fair. The same drawing makes the app icons, in scripts/build-icons.mjs. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className}>
      <path d="M48 14h72l44 44v112a16 16 0 0 1-16 16H48a16 16 0 0 1-16-16V30a16 16 0 0 1 16-16Z" fill="#EAB308" />
      <path d="M120 14l44 44h-32a12 12 0 0 1-12-12Z" fill="#8A6400" />
      <rect x="54" y="80" width="88" height="19" rx="9.5" fill="#D41F44" />
      <rect x="54" y="112" width="60" height="19" rx="9.5" fill="#FFF3CF" />
      <rect x="54" y="144" width="74" height="19" rx="9.5" fill="#06694B" />
    </svg>
  );
}
