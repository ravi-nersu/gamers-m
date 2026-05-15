"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Bell, BellOff, CheckCheck, Info, AlertTriangle, CheckCircle, XCircle, Users, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { markNotificationReadAction, markAllNotificationsReadAction } from "@/server/actions/notification.actions";
import { formatRelativeDate, cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: Date;
}

const typeIcons: Record<string, React.ReactNode> = {
  EXPENSE_CREATED: <Wallet className="h-4 w-4 text-blue-500" />,
  APPROVAL_REQUIRED: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  APPROVAL_GRANTED: <CheckCircle className="h-4 w-4 text-emerald-500" />,
  APPROVAL_REJECTED: <XCircle className="h-4 w-4 text-red-500" />,
  MAJOR_PURCHASE: <AlertTriangle className="h-4 w-4 text-orange-500" />,
  MEMBER_ADDED: <Users className="h-4 w-4 text-violet-500" />,
  BUDGET_ALERT: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  SYSTEM: <Info className="h-4 w-4 text-muted-foreground" />,
};

export function NotificationsClient({ notifications }: { notifications: Notification[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function markRead(id: string) {
    startTransition(async () => {
      await markNotificationReadAction(id);
      router.refresh();
    });
  }

  function markAllRead() {
    startTransition(async () => {
      await markAllNotificationsReadAction();
      toast.success("All notifications marked as read");
      router.refresh();
    });
  }

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground">{unread > 0 ? `${unread} unread` : "All caught up!"}</p>
        </div>
        {unread > 0 && (
          <Button variant="outline" onClick={markAllRead} disabled={isPending}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <Card className="flex flex-col items-center justify-center py-16">
          <BellOff className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">No notifications</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={cn(
                "cursor-pointer transition-all",
                !n.isRead && "border-primary/30 bg-primary/5"
              )}
              onClick={() => !n.isRead && markRead(n.id)}
            >
              <CardContent className="flex items-start gap-4 p-4">
                <div className="mt-0.5">{typeIcons[n.type] || <Bell className="h-4 w-4 text-muted-foreground" />}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{n.title}</p>
                    {!n.isRead && <Badge className="h-2 w-2 rounded-full p-0" />}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatRelativeDate(n.createdAt)}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
