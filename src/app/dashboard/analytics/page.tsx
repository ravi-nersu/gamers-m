import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getCategoryBreakdownAction, getMonthlyTrendsAction, getMemberSpendingAction } from "@/server/actions/analytics.actions";
import { ExpenseChart } from "@/components/dashboard/expense-chart";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatCurrency, getInitials } from "@/lib/utils";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage() {
  const session = await auth();
  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "EARNING_MEMBER")) {
    redirect("/dashboard");
  }

  const isAdmin = session.user.role === "ADMIN";
  const [categories, trends, members] = await Promise.all([
    getCategoryBreakdownAction(),
    getMonthlyTrendsAction(),
    isAdmin ? getMemberSpendingAction() : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-muted-foreground">Deep dive into your financial data</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <ExpenseChart data={trends} />
        <CategoryChart data={categories} />
      </div>

      {isAdmin && members.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Member Spending Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {members.map((m) => (
                <div key={m.userId} className="flex items-center gap-4 rounded-lg border p-4">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs">{getInitials(m.userName)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{m.userName}</p>
                    <p className="text-xs text-muted-foreground">{m.expenseCount} expenses</p>
                    <p className="text-lg font-bold mt-1">{formatCurrency(m.totalSpent)}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Spending categories table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Category Breakdown</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Category</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Total</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Count</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">%</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.categoryId} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-3 w-3 rounded-full" style={{ background: cat.categoryColor }} />
                      <span className="text-sm font-medium">{cat.categoryName}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm font-semibold">{formatCurrency(cat.total)}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{cat.count}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 max-w-[100px] rounded-full bg-muted">
                        <div className="h-2 rounded-full" style={{ width: `${cat.percentage}%`, background: cat.categoryColor }} />
                      </div>
                      <span className="text-xs text-muted-foreground">{cat.percentage}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
