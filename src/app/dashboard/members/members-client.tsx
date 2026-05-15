"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, UserCog, UserX, UserCheck, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addMemberAction, toggleMemberStatusAction } from "@/server/actions/member.actions";
import { ROLE_LABELS } from "@/lib/constants";
import { formatDate, getInitials } from "@/lib/utils";

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  avatarUrl: string | null;
  phone: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export function MembersClient({ members }: { members: Member[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showAdd, setShowAdd] = useState(false);

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await addMemberAction(formData);
      if (result.success) { toast.success("Member added"); setShowAdd(false); router.refresh(); }
      else toast.error(result.error);
    });
  }

  function handleToggle(id: string) {
    startTransition(async () => {
      const result = await toggleMemberStatusAction(id);
      if (result.success) { toast.success("Status updated"); router.refresh(); }
      else toast.error(result.error);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Members</h1>
          <p className="text-muted-foreground">Manage your family members</p>
        </div>
        <Button onClick={() => setShowAdd(true)}><Plus className="h-4 w-4" /> Add Member</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m) => (
          <Card key={m.id}>
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <Avatar className="h-12 w-12">
                  <AvatarFallback className="bg-gradient-to-br from-violet-600 to-indigo-600 text-white">{getInitials(m.name)}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{m.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="secondary" className="text-xs">{ROLE_LABELS[m.role] ?? m.role}</Badge>
                    <Badge variant={m.status === "ACTIVE" ? "success" : "destructive"} className="text-xs">{m.status}</Badge>
                  </div>
                  {m.lastLoginAt && <p className="text-xs text-muted-foreground mt-2">Last seen: {formatDate(m.lastLoginAt)}</p>}
                </div>
              </div>
              {m.role !== "ADMIN" && (
                <div className="mt-4 pt-4 border-t">
                  <Button
                    variant={m.status === "ACTIVE" ? "destructive" : "default"}
                    size="sm"
                    className="w-full"
                    onClick={() => handleToggle(m.id)}
                    disabled={isPending}
                  >
                    {m.status === "ACTIVE" ? <><UserX className="h-4 w-4" /> Suspend</> : <><UserCheck className="h-4 w-4" /> Activate</>}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {members.length === 0 && (
        <Card className="flex flex-col items-center justify-center py-16">
          <Users className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">No members yet</p>
        </Card>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Family Member</DialogTitle>
            <DialogDescription>They&apos;ll receive a temporary password: Welcome@123</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mem-name">Name</Label>
              <Input id="mem-name" name="name" required minLength={2} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mem-email">Email</Label>
              <Input id="mem-email" name="email" type="email" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mem-role">Role</Label>
              <select id="mem-role" name="role" required className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm">
                <option value="EARNING_MEMBER">Earning Member</option>
                <option value="FAMILY_MEMBER">Family Member</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="mem-phone">Phone (optional)</Label>
              <Input id="mem-phone" name="phone" type="tel" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button type="submit" disabled={isPending}>{isPending ? "Adding..." : "Add Member"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
