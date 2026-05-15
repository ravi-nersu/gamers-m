"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { createIncomeAction } from "@/server/actions/income.actions";
import { formatCurrency, formatDate } from "@/lib/utils";

interface IncomeEntry {
  id: string;
  amount: string;
  source: string;
  description: string | null;
  date: Date;
  isRecurring: boolean;
  user: { id: string; name: string; avatarUrl: string | null };
}

export function IncomeClient({ initialData, isAdmin }: { initialData: IncomeEntry[]; isAdmin: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState("");

  const filtered = search
    ? initialData.filter((i) => i.source.toLowerCase().includes(search.toLowerCase()))
    : initialData;

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await createIncomeAction(formData);
      if (result.success) { toast.success("Income recorded"); setShowAdd(false); router.refresh(); }
      else toast.error(result.error);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Income</h1>
          <p className="text-muted-foreground">Track your income sources</p>
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4" /> Add Income
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search income..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Source</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Amount</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Date</th>
                  {isAdmin && <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">By</th>}
                  <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Description</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={isAdmin ? 5 : 4} className="px-4 py-12 text-center">
                    <Wallet className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                    <p className="text-sm text-muted-foreground">No income records</p>
                  </td></tr>
                )}
                {filtered.map((inc) => (
                  <tr key={inc.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 text-sm font-medium">{inc.source}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-emerald-600 dark:text-emerald-400">{formatCurrency(inc.amount)}</td>
                    <td className="px-4 py-3 text-sm text-muted-foreground">{formatDate(inc.date)}</td>
                    {isAdmin && <td className="px-4 py-3 text-sm text-muted-foreground">{inc.user.name}</td>}
                    <td className="px-4 py-3 text-sm text-muted-foreground">{inc.description || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Income</DialogTitle>
            <DialogDescription>Record a new income entry</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="inc-amount">Amount (₹)</Label>
                <Input id="inc-amount" name="amount" type="number" step="0.01" min="0.01" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="inc-date">Date</Label>
                <Input id="inc-date" name="date" type="date" required defaultValue={new Date().toISOString().split("T")[0]} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="inc-source">Source</Label>
              <Input id="inc-source" name="source" required placeholder="e.g. Salary, Freelance" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inc-desc">Description (optional)</Label>
              <Input id="inc-desc" name="description" placeholder="Additional details" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : "Save"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
