import Link from "next/link";
import Image from "next/image";
import { MapPin, Hash } from "lucide-react";
import { InventoryIcon } from "./inventory-icon";
import { ExpiryBadge } from "./expiry-badge";
import { formatCurrency } from "@/lib/utils";

export interface InventoryCardItem {
  id: string;
  name: string;
  brand?: string | null;
  location?: string | null;
  quantity: number;
  unit?: string | null;
  purchasePrice?: string | null;
  expiryDate?: Date | string | null;
  warrantyUntil?: Date | string | null;
  status: string;
  category: { id: string; name: string; icon: string | null; color: string | null };
  images: { id: string; url: string; thumbnailUrl: string | null }[];
  _count?: { images: number };
}

export function InventoryCard({ item }: { item: InventoryCardItem }) {
  const primary = item.images[0];
  const imageUrl = primary?.thumbnailUrl || primary?.url;

  return (
    <Link
      href={`/dashboard/inventory/${item.id}`}
      className="group block overflow-hidden rounded-2xl border bg-card transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.99]"
    >
      <div
        className="relative aspect-square w-full overflow-hidden bg-gradient-to-br from-muted/60 to-muted"
        style={{
          backgroundColor: item.category.color ? `${item.category.color}15` : undefined,
        }}
      >
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <InventoryIcon
              name={item.category.icon}
              className="h-12 w-12 opacity-40"
            />
          </div>
        )}

        <div className="absolute right-2 top-2">
          <ExpiryBadge
            expiryDate={item.expiryDate}
            warrantyUntil={item.warrantyUntil}
            status={item.status}
          />
        </div>

        {item._count && item._count.images > 1 && (
          <div className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
            +{item._count.images - 1}
          </div>
        )}
      </div>

      <div className="p-3 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-sm font-semibold leading-tight">{item.name}</h3>
            {item.brand && (
              <p className="truncate text-xs text-muted-foreground">{item.brand}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ background: item.category.color ?? "#94a3b8" }}
          />
          <span className="truncate">{item.category.name}</span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
          {item.location && (
            <span className="flex items-center gap-1 truncate">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{item.location}</span>
            </span>
          )}
          <span className="flex items-center gap-1 whitespace-nowrap">
            <Hash className="h-3 w-3" />
            {item.quantity}
            {item.unit ? ` ${item.unit}` : ""}
          </span>
        </div>

        {item.purchasePrice && (
          <p className="pt-1 text-xs font-semibold">
            {formatCurrency(item.purchasePrice)}
          </p>
        )}
      </div>
    </Link>
  );
}
