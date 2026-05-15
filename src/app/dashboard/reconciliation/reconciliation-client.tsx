"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Scale, CalendarDays, CheckCircle2, AlertCircle } from "lucide-react";
import { formatCurrency, getInitials } from "@/lib/utils";

interface ReconciliationExpense {
  id: string;
  amount: string;
  description: string;
  date: Date;
  status: string;
  user: { id: string; name: string; avatarUrl: string | null };
  category: { name: string; color: string | null };
}

interface Member {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export function ReconciliationClient({
  todaysExpenses,
  members,
}: {
  todaysExpenses: ReconciliationExpense[];
  members: Member[];
}) {
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const totalToday = todaysExpenses.reduce(
    (sum, e) => sum + parseFloat(e.amount),
    0
  );

  // Group expenses by member
  const byMember = members.map((m) => {
    const memberExpenses = todaysExpenses.filter((e) => e.user.id === m.id);
    const total = memberExpenses.reduce(
      (sum, e) => sum + parseFloat(e.amount),
      0
    );
    return { member: m, expenses: memberExpenses, total };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daily Reconciliation</h1>
        <p className="text-muted-foreground">Compare and verify daily expense entries</p>
      </div>

      {/* Today's summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Today</p>
              <p className="text-sm font-medium">{today}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Expenses</p>
              <p className="text-lg font-bold">{formatCurrency(totalToday)}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-4 p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
              {todaysExpenses.length > 0 ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <AlertCircle className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Entries</p>
              <p className="text-lg font-bold">{todaysExpenses.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* By member breakdown */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">By Member</h2>
        {byMember.length === 0 ? (
          <Card className="py-12 text-center">
            <CardContent>
              <Scale className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No members found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {byMember.map(({ member, expenses, total }) => (
              <Card key={member.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {getInitials(member.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-sm">{member.name}</CardTitle>
                      <CardDescription className="text-xs">
                        {expenses.length} entries · {formatCurrency(total)}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {expenses.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic text-center py-3">
                      No expenses logged today
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {expenses.map((exp) => (
                        <div
                          key={exp.id}
                          className="flex items-center justify-between text-sm py-1 border-b last:border-0"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              className="h-2 w-2 rounded-full shrink-0"
                              style={{ background: exp.category.color ?? "#6b7280" }}
                            />
                            <span className="truncate">{exp.description}</span>
                          </div>
                          <span className="font-medium shrink-0 ml-2">
                            {formatCurrency(exp.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* All today's expenses table */}
      {todaysExpenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">All Today&apos;s Entries</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                      Member
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                      Description
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                      Category
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                      Amount
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {todaysExpenses.map((exp) => (
                    <tr key={exp.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 text-sm">{exp.user.name}</td>
                      <td className="px-4 py-3 text-sm">{exp.description}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: exp.category.color ?? "#6b7280" }}
                          />
                          <span className="text-sm">{exp.category.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold">
                        {formatCurrency(exp.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            exp.status === "APPROVED" ? "success" : exp.status === "PENDING_APPROVAL" ? "warning" : "default"
                          }
                          className="text-xs"
                        >
                          {exp.status === "APPROVED" ? "Approved" : exp.status === "PENDING_APPROVAL" ? "Pending" : exp.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
