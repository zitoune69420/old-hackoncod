export default function DashboardLoading() {
  return (
    <div className="flex flex-1 flex-col gap-4 py-4 md:gap-6 md:py-6 px-4 md:px-6 animate-in fade-in duration-150">
      <div className="h-8 w-48 rounded-md bg-muted animate-pulse" />
      <div className="flex-1 space-y-4">
        <div className="h-[200px] rounded-lg border bg-muted/50 animate-pulse" />
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-32 rounded-lg border bg-muted/50 animate-pulse" />
          <div className="h-32 rounded-lg border bg-muted/50 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
