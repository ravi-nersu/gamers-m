"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Receipt, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createExpenseAction, deleteExpenseAction } from "@/server/actions/expense.actions";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { ExpenseWithRelations } from "@/types";
import type { PaginatedResult } from "@/types";

interface ExpensesClientProps {
  initialData: PaginatedResult<ExpenseWithRelations>;
  categories: { id: string; name: string; slug: string; color: string | null }[];
  isAdmin: boolean;
}

const statusVariant: Record<string, "default" | "warning" | "success" | "destructive"> = {
  DRAFT: "default",
  PENDING_APPROVAL: "warning",
  APPROVED: "success",
  REJECTED: "destructive",
};

const statusLabel: Record<string, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function ExpensesClient({ initialData, categories, isAdmin }: ExpensesClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [search, setSearch] = useState("");

  const expenses = initialData.data;
  const filtered = search
    ? expenses.filter((e) =>
        e.description.toLowerCase().includes(search.toLowerCase()) ||
        e.category.name.toLowerCase().includes(search.toLowerCase())
      )
    : expenses;

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await createExpenseAction(formData);
      if (result.success) {
        toast.success("Expense created");
        setShowAddDialog(false);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const result = await deleteExpenseAction(id);
      if (result.success) {
        toast.success("Expense deleted");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-muted-foreground">Track and manage your expenses</p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="h-4 w-4" /> Add Expense
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search expenses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Expenses table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Description</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
                  {isAdmin && <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">By</th>}
                  <th className="px-4 py-3 text-right text-xs font-medium text-muted-foreground uppercase">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={isAdmin ? 7 : 6} className="px-4 py-12 text-center">
                      <Receipt className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                      <p className="text-sm text-muted-foreground">No expenses found</p>
                    </td>
                  </tr>
                )}
                {filtered.map((expense) => (
                  <tr key={expense.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium">{expense.description}</p>
                      {expense.notes && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{expense.notes}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2.5 w-2.5 rounded-full" style={{ background: expense.category.color ?? "#6b7280" }} />
                        <span className="text-sm">{expense.category.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold">{formatCurrency(expense.amount)}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{formatDate(expense.date)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant[expense.status]}>{statusLabel[expense.status]}</Badge>
                    </td>
                    {isAdmin && (
                      <td className="px-4 py-3 text-sm text-muted-foreground">{expense.user.name}</td>
                    )}
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(expense.id)} disabled={isPending}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Pagination info */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>Showing {filtered.length} of {initialData.pagination.total} expenses</span>
        <span>Page {initialData.pagination.page} of {initialData.pagination.totalPages || 1}</span>
      </div>

      {/* Add expense dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
            <DialogDescription>Record a new expense entry</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="exp-amount">Amount (₹)</Label>
                <Input id="exp-amount" name="amount" type="number" step="0.01" min="0.01" required placeholder="0.00" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="exp-date">Date</Label>
                <Input id="exp-date" name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-desc">Description</Label>
              <Input id="exp-desc" name="description" required minLength={3} placeholder="What was this expense for?" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-cat">Category</Label>
              <select id="exp-cat" name="categoryId" required className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="exp-notes">Notes (optional)</Label>
              <Textarea id="exp-notes" name="notes" placeholder="Additional details..." rows={2} />
            </div>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isFamilyExpense" value="true" className="rounded" />
                Family expense
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isRecurring" value="true" className="rounded" />
                Recurring
              </label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>Cancel</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Saving..." : "Save Expense"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
