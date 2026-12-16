/** A neutral page placeholder: a heading line and a content block, for layouts that check the login */
export function PageSkeleton() {
  return (
    <div className="space-y-6" role="status">
      <span className="sr-only">Loading...</span>
      <div className="h-9 w-56 max-w-full animate-pulse rounded-md bg-muted" />
      <div className="h-64 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
