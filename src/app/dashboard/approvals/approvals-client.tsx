"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { approvalDecisionAction } from "@/server/actions/approval.actions";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import { useState } from "react";

interface ApprovalItem {
  id: string;
  status: string;
  createdAt: Date;
  rejectionNotes: string | null;
  expense: {
    id: string;
    amount: string;
    description: string;
    date: Date;
    category: { name: string; icon: string | null; color: string | null };
    justification: { whyNeeded: string; advantages: string; disadvantages: string; alternativesConsidered: string } | null;
  };
  requester: { name: string; avatarUrl: string | null };
  decider: { name: string } | null;
}

export function ApprovalsClient({ approvals, isAdmin }: { approvals: ApprovalItem[]; isAdmin: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [rejectionNotes, setRejectionNotes] = useState<Record<string, string>>({});

  function handleDecision(approvalId: string, status: "APPROVED" | "REJECTED") {
    const formData = new FormData();
    formData.set("approvalId", approvalId);
    formData.set("status", status);
    if (status === "REJECTED") formData.set("rejectionNotes", rejectionNotes[approvalId] || "");

    startTransition(async () => {
      const result = await approvalDecisionAction(formData);
      if (result.success) { toast.success(`Expense ${status.toLowerCase()}`); router.refresh(); }
      else toast.error(result.error);
    });
  }

  const pending = approvals.filter((a) => a.status === "PENDING");
  const decided = approvals.filter((a) => a.status !== "PENDING");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Approvals</h1>
        <p className="text-muted-foreground">{isAdmin ? "Review and manage expense approvals" : "Track your approval requests"}</p>
      </div>

      {pending.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold flex items-center gap-2"><Clock className="h-5 w-5 text-amber-500" /> Pending ({pending.length})</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {pending.map((a) => (
              <Card key={a.id} className="border-amber-200 dark:border-amber-800/50">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">{getInitials(a.requester.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-sm">{a.requester.name}</CardTitle>
                        <p className="text-xs text-muted-foreground">{formatDate(a.createdAt)}</p>
                      </div>
                    </div>
                    <Badge variant="warning">Pending</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-2.5 w-2.5 rounded-full" style={{ background: a.expense.category.color ?? "#6b7280" }} />
                      <span className="text-sm">{a.expense.category.name}</span>
                    </div>
                    <span className="text-lg font-bold">{formatCurrency(a.expense.amount)}</span>
                  </div>
                  <p className="text-sm">{a.expense.description}</p>

                  {a.expense.justification && (
                    <div className="rounded-lg bg-amber-50 dark:bg-amber-900/20 p-3 space-y-2 text-xs">
                      <div className="flex items-center gap-1 font-medium text-amber-700 dark:text-amber-400">
                        <AlertTriangle className="h-3 w-3" /> Major Purchase Justification
                      </div>
                      <p><strong>Why:</strong> {a.expense.justification.whyNeeded}</p>
                      <p><strong>Pros:</strong> {a.expense.justification.advantages}</p>
                      <p><strong>Cons:</strong> {a.expense.justification.disadvantages}</p>
                      <p><strong>Alternatives:</strong> {a.expense.justification.alternativesConsidered}</p>
                    </div>
                  )}

                  {isAdmin && (
                    <div className="space-y-3 pt-2 border-t">
                      <Textarea
                        placeholder="Rejection reason (if rejecting)"
                        value={rejectionNotes[a.id] || ""}
                        onChange={(e) => setRejectionNotes((p) => ({ ...p, [a.id]: e.target.value }))}
                        rows={2}
                        className="text-sm"
                      />
                      <div className="flex gap-2">
                        <Button size="sm" className="flex-1 bg-emerald-600 hover:bg-emerald-700" onClick={() => handleDecision(a.id, "APPROVED")} disabled={isPending}>
                          <CheckCircle className="h-4 w-4" /> Approve
                        </Button>
                        <Button size="sm" variant="destructive" className="flex-1" onClick={() => handleDecision(a.id, "REJECTED")} disabled={isPending}>
                          <XCircle className="h-4 w-4" /> Reject
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {decided.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">History</h2>
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Requester</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Expense</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Decided By</th>
                    </tr>
                  </thead>
                  <tbody>
                    {decided.map((a) => (
                      <tr key={a.id} className="border-b last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-3 text-sm">{a.requester.name}</td>
                        <td className="px-4 py-3 text-sm">{a.expense.description}</td>
                        <td className="px-4 py-3 text-sm font-semibold">{formatCurrency(a.expense.amount)}</td>
                        <td className="px-4 py-3">
                          <Badge variant={a.status === "APPROVED" ? "success" : "destructive"}>
                            {a.status === "APPROVED" ? "Approved" : "Rejected"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{a.decider?.name || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {approvals.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-16">
          <CheckCircle className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">No approval requests yet</p>
        </Card>
      )}
    </div>
  );
}
