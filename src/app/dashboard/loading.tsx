export default function DashboardLoading() {
  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 md:px-6">
      <div className="space-y-6 min-h-[200px]">
        <div className="space-y-2">
          <div className="h-8 w-64 rounded-md bg-muted/60 animate-pulse" />
          <div className="h-4 w-96 max-w-full rounded bg-muted/40 animate-pulse" />
        </div>
        <div className="h-[180px] rounded-lg border bg-muted/30 animate-pulse" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-28 rounded-lg border bg-muted/30 animate-pulse" />
          <div className="h-28 rounded-lg border bg-muted/30 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
