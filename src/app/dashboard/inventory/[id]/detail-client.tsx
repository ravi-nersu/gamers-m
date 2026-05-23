"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  MapPin,
  Calendar,
  ShieldCheck,
  PackageX,
  Tag,
  User as UserIcon,
  Sparkles,
  History,
  ImageIcon,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import type {
  InventoryItem,
  InventoryImage,
  InventoryHistory,
  InventoryCategory,
} from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { InventoryIcon } from "@/components/inventory/inventory-icon";
import { ExpiryBadge } from "@/components/inventory/expiry-badge";
import { ImageGallery } from "@/components/inventory/image-gallery";
import {
  ImageUploader,
  type UploadedImage,
} from "@/components/inventory/image-uploader";
import {
  addInventoryImagesAction,
  changeInventoryStatusAction,
  deleteInventoryImageAction,
  deleteInventoryItemAction,
} from "@/server/actions/inventory.actions";
import { formatCurrency, formatDate, formatRelativeDate, getInitials } from "@/lib/utils";

type ItemWithRelations = Omit<InventoryItem, "purchasePrice"> & {
  purchasePrice: string | null;
  category: InventoryCategory;
  addedBy: { id: string; name: string; avatarUrl: string | null };
  images: (InventoryImage & { uploadedBy: { id: string; name: string } })[];
  history: (InventoryHistory & { actor: { id: string; name: string; avatarUrl: string | null } })[];
};

const eventLabels: Record<string, string> = {
  CREATED: "Added",
  UPDATED: "Updated",
  IMAGE_ADDED: "Image added",
  IMAGE_REMOVED: "Image removed",
  STATUS_CHANGED: "Status changed",
  MOVED: "Moved",
  NOTE_ADDED: "Note added",
};

export function InventoryDetailClient({ item }: { item: ItemWithRelations }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function handleUploaded(uploaded: UploadedImage) {
    const res = await addInventoryImagesAction({
      itemId: item.id,
      images: [
        {
          url: uploaded.url,
          thumbnailUrl: uploaded.thumbnailUrl,
          cloudinaryPublicId: uploaded.cloudinaryPublicId,
          width: uploaded.width,
          height: uploaded.height,
          bytes: uploaded.bytes,
          format: uploaded.format,
          capturedAt: new Date(),
        },
      ],
    });
    if (res.success) {
      toast.success("Photo added");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  async function handleDeleteImage(imageId: string) {
    const res = await deleteInventoryImageAction(imageId);
    if (res.success) {
      toast.success("Photo removed");
      router.refresh();
    } else {
      toast.error(res.error);
    }
  }

  function handleStatusChange(status: "CONSUMED" | "DISCARDED" | "ACTIVE" | "LOST") {
    startTransition(async () => {
      const res = await changeInventoryStatusAction(item.id, status);
      if (res.success) {
        toast.success(`Marked as ${status.toLowerCase()}`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      const res = await deleteInventoryItemAction(item.id);
      if (res.success) {
        toast.success("Item deleted");
        router.push("/dashboard/inventory");
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto pb-4">
      {/* Top bar */}
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="ghost" size="icon">
          <Link href="/dashboard/inventory">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex items-center gap-1.5">
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/inventory/${item.id}/edit`}>
              <Pencil className="h-4 w-4" /> <span className="hidden sm:inline">Edit</span>
            </Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={isPending}>
                <span className="hidden sm:inline">Status</span>
                <span className="sm:hidden">…</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem onClick={() => handleStatusChange("ACTIVE")}>
                <Check className="h-4 w-4" /> Mark active
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("CONSUMED")}>
                <Sparkles className="h-4 w-4" /> Mark consumed
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("DISCARDED")}>
                <PackageX className="h-4 w-4" /> Mark discarded
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleStatusChange("LOST")}>
                <PackageX className="h-4 w-4" /> Mark lost
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setConfirmDelete(true)}
                className="text-destructive"
              >
                <Trash2 className="h-4 w-4" /> Delete item
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Hero */}
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <div>
          <div
            className="flex items-center gap-3 rounded-2xl p-4"
            style={{
              background: `linear-gradient(135deg, ${item.category.color ?? "#94a3b8"}25, transparent)`,
            }}
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              style={{
                background: `${item.category.color ?? "#94a3b8"}35`,
                color: item.category.color ?? "#475569",
              }}
            >
              <InventoryIcon name={item.category.icon} className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl truncate">{item.name}</h1>
                <ExpiryBadge
                  expiryDate={item.expiryDate}
                  warrantyUntil={item.warrantyUntil}
                  status={item.status}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                {item.brand ? `${item.brand} · ` : ""}{item.category.name}
              </p>
            </div>
          </div>

          {/* Quick facts */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Fact icon={<Tag className="h-3.5 w-3.5" />} label="Quantity">
              {item.quantity}
              {item.unit ? ` ${item.unit}` : ""}
            </Fact>
            <Fact icon={<MapPin className="h-3.5 w-3.5" />} label="Location">
              {item.location || "—"}
            </Fact>
            <Fact icon={<UserIcon className="h-3.5 w-3.5" />} label="Added by">
              {item.addedBy.name}
            </Fact>
            <Fact icon={<Calendar className="h-3.5 w-3.5" />} label="Purchased">
              {item.purchaseDate ? formatDate(item.purchaseDate) : "—"}
            </Fact>
            <Fact icon={<Calendar className="h-3.5 w-3.5" />} label="Expires">
              {item.expiryDate ? formatDate(item.expiryDate) : "—"}
            </Fact>
            <Fact icon={<ShieldCheck className="h-3.5 w-3.5" />} label="Warranty">
              {item.warrantyUntil ? formatDate(item.warrantyUntil) : "—"}
            </Fact>
          </div>

          {item.purchasePrice && (
            <Card className="mt-4">
              <CardContent className="p-3 flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-wide text-muted-foreground">Purchase price</span>
                <span className="text-lg font-bold">{formatCurrency(item.purchasePrice)}</span>
              </CardContent>
            </Card>
          )}

          {(item.description || item.notes) && (
            <Card className="mt-4">
              <CardContent className="p-4 space-y-2">
                {item.description && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Description</p>
                    <p className="text-sm whitespace-pre-line">{item.description}</p>
                  </div>
                )}
                {item.notes && (
                  <div>
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Notes</p>
                    <p className="text-sm whitespace-pre-line">{item.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* History rail (desktop) */}
        <Card className="hidden lg:block">
          <CardContent className="p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold mb-3">
              <History className="h-4 w-4" /> Activity
            </h3>
            <HistoryList history={item.history} />
          </CardContent>
        </Card>
      </div>

      {/* Photos */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <ImageIcon className="h-4 w-4" /> Photos
            <Badge variant="secondary">{item.images.length}</Badge>
          </h2>
        </div>
        <ImageGallery
          images={item.images.map((img) => ({
            id: img.id,
            url: img.url,
            thumbnailUrl: img.thumbnailUrl,
            capturedAt: img.capturedAt,
            caption: img.caption,
            uploadedBy: img.uploadedBy,
          }))}
          onDelete={handleDeleteImage}
        />
        <Card>
          <CardContent className="p-4">
            <ImageUploader itemId={item.id} onUploaded={handleUploaded} mode="immediate" />
          </CardContent>
        </Card>
      </section>

      {/* History (mobile) */}
      <section className="lg:hidden">
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-3">
          <History className="h-4 w-4" /> Activity
        </h2>
        <Card>
          <CardContent className="p-4">
            <HistoryList history={item.history} />
          </CardContent>
        </Card>
      </section>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this item?"
        description="The item and all its photos will be permanently removed."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={handleDelete}
        isPending={isPending}
      />
    </div>
  );
}

function Fact({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card p-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        {icon} {label}
      </div>
      <p className="mt-1 text-sm font-medium truncate">{children}</p>
    </div>
  );
}

function HistoryList({
  history,
}: {
  history: (InventoryHistory & { actor: { id: string; name: string; avatarUrl: string | null } })[];
}) {
  if (history.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {history.map((h) => (
        <li key={h.id} className="flex gap-3">
          <Avatar className="h-7 w-7 shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-[10px]">
              {getInitials(h.actor.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm">
              <span className="font-medium">{h.actor.name}</span>{" "}
              <span className="text-muted-foreground">— {eventLabels[h.event] || h.event}</span>
            </p>
            {h.message && <p className="text-xs text-muted-foreground">{h.message}</p>}
            <p className="text-[11px] text-muted-foreground">
              {formatRelativeDate(h.createdAt)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
