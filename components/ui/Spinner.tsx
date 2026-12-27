export function Spinner({ className = "size-4" }: { className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin ${className}`} />;
}

export function LoadingStatus({ label = "Loading…" }: { label?: string }) {
  return <span role="status" className="inline-flex items-center gap-2 text-sm text-navy-500 dark:text-navy-300"><Spinner /><span>{label}</span></span>;
}
