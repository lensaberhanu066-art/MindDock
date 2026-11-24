export default function SessionSkeleton({ variant = "app" }: { variant?: "app" | "minimal" }) {
  if (variant === "minimal") {
    return (
      <div className="session-skeleton session-skeleton--minimal" role="status" aria-live="polite" aria-label="Checking your session">
        <div className="skeleton-card mx-auto w-full max-w-md space-y-4 p-8">
          <div className="skeleton-block mx-auto h-12 w-12 rounded-2xl" />
          <div className="skeleton-block mx-auto h-7 w-40" />
          <div className="skeleton-block h-12 w-full rounded-2xl" />
          <div className="skeleton-block h-12 w-full rounded-2xl" />
          <div className="skeleton-block h-12 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="session-skeleton" role="status" aria-live="polite" aria-label="Checking your session">
      <aside className="session-skeleton-sidebar" aria-hidden="true">
        <div className="skeleton-block h-12 w-40" />
        <div className="mt-8 space-y-3">
          <div className="skeleton-block h-11 w-full rounded-2xl" />
          <div className="skeleton-block h-11 w-full rounded-2xl" />
          <div className="skeleton-block h-11 w-full rounded-2xl" />
          <div className="skeleton-block h-11 w-full rounded-2xl" />
        </div>
        <div className="mt-auto space-y-3">
          <div className="skeleton-block h-16 w-full rounded-2xl" />
          <div className="skeleton-block h-12 w-full rounded-2xl" />
        </div>
      </aside>
      <div className="session-skeleton-main">
        <div className="skeleton-block h-10 w-48" />
        <div className="skeleton-block mt-3 h-5 w-72 max-w-full" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="skeleton-card h-36" />
          <div className="skeleton-card h-36" />
          <div className="skeleton-card h-36" />
        </div>
        <div className="mt-6 space-y-3">
          <div className="skeleton-card h-20" />
          <div className="skeleton-card h-20" />
          <div className="skeleton-card h-20" />
        </div>
      </div>
    </div>
  );
}
