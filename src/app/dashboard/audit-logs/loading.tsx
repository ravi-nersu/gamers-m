import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";

export default function AuditLogsLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Card>
        <CardContent className="p-0">
          <div className="flex items-center gap-4 border-b bg-muted/50 px-4 py-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-3 w-16" />
            ))}
          </div>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 border-b px-4 py-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-28 rounded-full" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-3 w-20 font-mono" />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
