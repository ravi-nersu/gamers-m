import { Badge } from "@/components/ui/badge";

interface ExpiryBadgeProps {
  expiryDate?: Date | string | null;
  warrantyUntil?: Date | string | null;
  status?: string;
}

function daysUntil(date: Date): number {
  const ms = date.getTime() - Date.now();
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

export function ExpiryBadge({ expiryDate, warrantyUntil, status }: ExpiryBadgeProps) {
  if (status === "CONSUMED")
    return <Badge variant="secondary" className="text-[10px]">Consumed</Badge>;
  if (status === "DISCARDED")
    return <Badge variant="secondary" className="text-[10px]">Discarded</Badge>;
  if (status === "LOST")
    return <Badge variant="secondary" className="text-[10px]">Lost</Badge>;

  if (expiryDate) {
    const d = typeof expiryDate === "string" ? new Date(expiryDate) : expiryDate;
    const days = daysUntil(d);
    if (days < 0) return <Badge variant="destructive" className="text-[10px]">Expired {Math.abs(days)}d ago</Badge>;
    if (days === 0) return <Badge variant="destructive" className="text-[10px]">Expires today</Badge>;
    if (days <= 3) return <Badge variant="destructive" className="text-[10px]">Expires in {days}d</Badge>;
    if (days <= 7) return <Badge variant="warning" className="text-[10px]">Expires in {days}d</Badge>;
    if (days <= 30) return <Badge variant="info" className="text-[10px]">Expires in {days}d</Badge>;
  }

  if (warrantyUntil) {
    const d = typeof warrantyUntil === "string" ? new Date(warrantyUntil) : warrantyUntil;
    const days = daysUntil(d);
    if (days < 0) return <Badge variant="outline" className="text-[10px]">Warranty over</Badge>;
    if (days <= 30) return <Badge variant="warning" className="text-[10px]">Warranty {days}d</Badge>;
    return <Badge variant="success" className="text-[10px]">In warranty</Badge>;
  }

  if (status === "EXPIRED")
    return <Badge variant="destructive" className="text-[10px]">Expired</Badge>;

  return null;
}
