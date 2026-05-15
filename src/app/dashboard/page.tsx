import { auth } from "@/lib/auth";
import { getDashboardStatsAction, getCategoryBreakdownAction, getMonthlyTrendsAction, getMemberSpendingAction } from "@/server/actions/analytics.actions";
import { formatCurrency } from "@/lib/utils";
import { StatCard } from "@/components/dashboard/stat-card";
import { HealthScore } from "@/components/dashboard/health-score";
import { ExpenseChart } from "@/components/dashboard/expense-chart";
import { CategoryChart } from "@/components/dashboard/category-chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Wallet, Receipt, PiggyBank, Clock, Users, TrendingUp } from "lucide-react";
import { getInitials } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";

  const [stats, categories, trends, members] = await Promise.all([
    getDashboardStatsAction(),
    getCategoryBreakdownAction(),
    getMonthlyTrendsAction(),
    isAdmin ? getMemberSpendingAction() : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, {session?.user?.name?.split(" ")[0]}
        </h1>
        <p className="text-muted-foreground">
          {isAdmin ? "Here's your family's financial overview" : "Here's your financial overview"}
        </p>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Income"
          value={formatCurrency(stats.totalIncome)}
          change={stats.monthlyComparison.incomeChange}
          changeLabel="vs last month"
          icon={<Wallet className="h-6 w-6" />}
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(stats.totalExpenses)}
          change={stats.monthlyComparison.expenseChange}
          changeLabel="vs last month"
          icon={<Receipt className="h-6 w-6" />}
        />
        <StatCard
          title="Net Savings"
          value={formatCurrency(stats.totalSavings)}
          icon={<PiggyBank className="h-6 w-6" />}
        />
        <StatCard
          title={isAdmin ? "Pending Approvals" : "Savings Ratio"}
          value={isAdmin ? String(stats.pendingApprovals) : `${stats.savingsRatio}%`}
          icon={isAdmin ? <Clock className="h-6 w-6" /> : <TrendingUp className="h-6 w-6" />}
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ExpenseChart data={trends} />
        <CategoryChart data={categories} />
      </div>

      {/* Bottom row: Health Score + Member Spending (admin) */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <HealthScore score={stats.healthScore} />

        {isAdmin && members.length > 0 && (
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" /> Member Spending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {members.map((m) => (
                  <div key={m.userId} className="flex items-center gap-4">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {getInitials(m.userName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{m.userName}</p>
                      <p className="text-xs text-muted-foreground">
                        {m.expenseCount} expenses · Top: {m.topCategory}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatCurrency(m.totalSpent)}</p>
                      <Badge variant="secondary" className="text-xs">{m.expenseCount}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
