export default function SuccessLoading() {
  return (
    <div className="mx-auto max-w-xl space-y-4" role="status">
      <span className="sr-only">Confirming your payment...</span>
      <div className="mx-auto size-12 animate-pulse rounded-full bg-muted" />
      <div className="mx-auto h-9 w-2/3 animate-pulse rounded bg-muted" />
      <div className="h-40 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
