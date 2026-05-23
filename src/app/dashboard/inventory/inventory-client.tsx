"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Package,
  Search,
  SlidersHorizontal,
  AlertTriangle,
  Clock,
  Sparkles,
  Shield,
  Plus,
  X,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { InventoryCard, type InventoryCardItem } from "@/components/inventory/inventory-card";
import { InventoryIcon } from "@/components/inventory/inventory-icon";
import { cn } from "@/lib/utils";
import { getInventoryListAction } from "@/server/actions/inventory.actions";
import type { PaginatedResult } from "@/types";

interface Stats {
  total: number;
  active: number;
  expiringSoon: number;
  expired: number;
  addedThisWeek: number;
  warrantyEndingSoon: number;
  byCategory: { categoryId: string; categoryName: string; color: string; icon: string; count: number }[];
}

interface InventoryClientProps {
  initialData: PaginatedResult<InventoryCardItem>;
  stats: Stats;
  categories: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
    color: string | null;
    defaultShelfLifeDays: number | null;
  }[];
}

type ViewFilter = "all" | "expiring" | "expired" | "warranty";

export function InventoryClient({ initialData, stats, categories }: InventoryClientProps) {
  const [, startTransition] = useTransition();
  const [items, setItems] = useState<InventoryCardItem[]>(initialData.data);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<ViewFilter>("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const filteredLocal = useMemo(() => {
    let result = items;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.brand?.toLowerCase().includes(q) ||
          i.location?.toLowerCase().includes(q) ||
          i.category.name.toLowerCase().includes(q)
      );
    }
    if (activeCategory) {
      result = result.filter((i) => i.category.id === activeCategory);
    }
    return result;
  }, [items, search, activeCategory]);

  function refetch(view: ViewFilter, categoryId: string | null) {
    setIsRefreshing(true);
    startTransition(async () => {
      const res = await getInventoryListAction({
        page: 1,
        pageSize: 48,
        view: view === "warranty" ? "active" : view,
        warrantyEndingWithinDays: view === "warranty" ? 30 : undefined,
        categoryId: categoryId ?? undefined,
      });
      setItems(res.data);
      setIsRefreshing(false);
    });
  }

  function handleView(view: ViewFilter) {
    setActiveView(view);
    refetch(view, activeCategory);
  }

  function handleCategory(id: string | null) {
    setActiveCategory(id);
    refetch(activeView, id);
    setFilterOpen(false);
  }

  return (
    <div className="space-y-6 pb-4">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Home Inventory</h1>
          <p className="text-sm text-muted-foreground">
            Everything we own — track what is fresh, what is running out, and what is under warranty.
          </p>
        </div>
        <div className="hidden sm:flex">
          <Button asChild>
            <Link href="/dashboard/inventory/new">
              <Plus className="h-4 w-4" /> Add item
            </Link>
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile
          label="Total items"
          value={stats.total}
          icon={<Package className="h-4 w-4" />}
          gradient="from-violet-500 to-indigo-500"
        />
        <StatTile
          label="Expiring in 7 days"
          value={stats.expiringSoon}
          icon={<Clock className="h-4 w-4" />}
          gradient="from-amber-500 to-orange-500"
          tone={stats.expiringSoon > 0 ? "alert" : undefined}
          onClick={() => handleView("expiring")}
          active={activeView === "expiring"}
        />
        <StatTile
          label="Expired"
          value={stats.expired}
          icon={<AlertTriangle className="h-4 w-4" />}
          gradient="from-rose-500 to-red-500"
          tone={stats.expired > 0 ? "alert" : undefined}
          onClick={() => handleView("expired")}
          active={activeView === "expired"}
        />
        <StatTile
          label="Warranty in 30d"
          value={stats.warrantyEndingSoon}
          icon={<Shield className="h-4 w-4" />}
          gradient="from-sky-500 to-cyan-500"
          onClick={() => handleView("warranty")}
          active={activeView === "warranty"}
        />
      </div>

      {/* Filters + search */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search items, brand, location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Mobile filter sheet trigger */}
        <Sheet open={filterOpen} onOpenChange={setFilterOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="shrink-0">
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-3xl pb-8">
            <SheetHeader>
              <SheetTitle>Filter by category</SheetTitle>
            </SheetHeader>
            <div className="grid grid-cols-3 gap-2 px-6 pt-4 sm:grid-cols-4">
              <CategoryChip
                label="All"
                active={activeCategory === null}
                onClick={() => handleCategory(null)}
                color="#94a3b8"
                icon="Package"
              />
              {categories.map((c) => (
                <CategoryChip
                  key={c.id}
                  label={c.name}
                  active={activeCategory === c.id}
                  onClick={() => handleCategory(c.id)}
                  color={c.color ?? "#94a3b8"}
                  icon={c.icon ?? "Package"}
                />
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Active view chip */}
      {(activeView !== "all" || activeCategory) && (
        <div className="flex flex-wrap items-center gap-2">
          {activeView !== "all" && (
            <Badge variant="info" className="gap-1 pl-2 pr-1">
              View: {viewLabel(activeView)}
              <button onClick={() => handleView("all")} className="ml-1 rounded-full hover:bg-black/10 p-0.5">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {activeCategory && (
            <Badge variant="secondary" className="gap-1 pl-2 pr-1">
              {categories.find((c) => c.id === activeCategory)?.name}
              <button onClick={() => handleCategory(null)} className="ml-1 rounded-full hover:bg-black/10 p-0.5">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      )}

      {/* Recently added strip */}
      {stats.addedThisWeek > 0 && activeView === "all" && !activeCategory && !search && (
        <div className="flex items-center gap-2 rounded-xl border bg-gradient-to-br from-violet-500/5 to-indigo-500/5 p-3">
          <Sparkles className="h-4 w-4 text-violet-500" />
          <span className="text-sm">
            <span className="font-semibold">{stats.addedThisWeek}</span> item
            {stats.addedThisWeek !== 1 ? "s" : ""} added this week
          </span>
        </div>
      )}

      {/* Items grid */}
      {isRefreshing ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[3/4] animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : filteredLocal.length === 0 ? (
        <Card>
          <CardContent className="p-12">
            <EmptyState
              icon={<Package className="h-10 w-10" />}
              title="No items here yet"
              description={
                search || activeCategory || activeView !== "all"
                  ? "Try clearing filters or searching for something else."
                  : "Start logging your home inventory — groceries, gadgets, furniture, anything."
              }
            />
            <div className="flex justify-center mt-4">
              <Button asChild>
                <Link href="/dashboard/inventory/new">
                  <Plus className="h-4 w-4" /> Add your first item
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredLocal.map((item) => (
            <InventoryCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {/* Top category breakdown (desktop only) */}
      {stats.byCategory.length > 0 && (
        <div className="hidden lg:block">
          <h3 className="text-sm font-semibold mb-3">By category</h3>
          <div className="flex flex-wrap gap-2">
            {stats.byCategory.slice(0, 10).map((c) => (
              <button
                key={c.categoryId}
                onClick={() => handleCategory(activeCategory === c.categoryId ? null : c.categoryId)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-all",
                  activeCategory === c.categoryId
                    ? "border-primary bg-primary/10 text-primary"
                    : "hover:bg-accent"
                )}
              >
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: c.color }} />
                <span>{c.categoryName}</span>
                <span className="text-muted-foreground">{c.count}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function viewLabel(v: ViewFilter): string {
  return v === "expiring"
    ? "Expiring soon"
    : v === "expired"
    ? "Expired"
    : v === "warranty"
    ? "Warranty ending"
    : "All";
}

interface StatTileProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  gradient: string;
  tone?: "alert";
  onClick?: () => void;
  active?: boolean;
}

function StatTile({ label, value, icon, gradient, tone, onClick, active }: StatTileProps) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card p-3 text-left transition-all duration-200",
        onClick && "hover:shadow-md active:scale-[0.98]",
        active && "ring-2 ring-primary"
      )}
    >
      <div className={cn("absolute -right-4 -top-4 h-16 w-16 rounded-full bg-gradient-to-br opacity-10 transition-opacity group-hover:opacity-20", gradient)} />
      <div className="flex items-center justify-between">
        <span className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</span>
        <span className={cn("rounded-lg p-1.5 bg-gradient-to-br text-white", gradient)}>{icon}</span>
      </div>
      <p className={cn("mt-2 text-2xl font-bold tabular-nums", tone === "alert" && value > 0 && "text-destructive")}>
        {value}
      </p>
    </Comp>
  );
}

function CategoryChip({
  label,
  active,
  onClick,
  color,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color: string;
  icon: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-2 rounded-2xl border p-3 transition-all duration-200 active:scale-95",
        active ? "border-primary bg-primary/10" : "hover:bg-accent"
      )}
    >
      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${color}25`, color }}
      >
        <InventoryIcon name={icon} className="h-5 w-5" />
      </div>
      <span className="text-[11px] font-medium text-center leading-tight">{label}</span>
    </button>
  );
}
