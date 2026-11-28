export default function ProfileLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-8" role="status">
      <span className="sr-only">Loading profile...</span>
      <div className="space-y-2">
        <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-5 w-64 animate-pulse rounded-md bg-muted" />
      </div>
      <div className="h-56 animate-pulse rounded-lg bg-muted" />
      <div className="h-72 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}