"use server";

import { prisma } from "@/server/db/prisma";
import { auth } from "@/lib/auth";
import {
  createInventoryItemSchema,
  updateInventoryItemSchema,
  inventoryFilterSchema,
  addInventoryImagesSchema,
  type InventoryFilterInput,
} from "@/lib/validations/inventory.schema";
import type { ActionResult } from "@/lib/errors";
import { createSuccessResult, createErrorResult } from "@/lib/errors";
import { Prisma, type InventoryStatus } from "@prisma/client";
import { getCloudinary } from "@/lib/cloudinary";
import { revalidatePath } from "next/cache";

async function getSessionOrThrow() {
  const session = await auth();
  if (!session?.user) throw new Error("Unauthorized");
  return session.user;
}

function parseDate(value: FormDataEntryValue | null): Date | undefined {
  if (!value || typeof value !== "string" || !value.trim()) return undefined;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

function parseNumber(value: FormDataEntryValue | null): number | undefined {
  if (value === null || value === "") return undefined;
  const n = Number(value);
  return Number.isNaN(n) ? undefined : n;
}

function parseString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim();
  return v.length === 0 ? undefined : v;
}

export async function createInventoryItemAction(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await getSessionOrThrow();

    const raw = {
      name: parseString(formData.get("name")),
      description: parseString(formData.get("description")),
      categoryId: parseString(formData.get("categoryId")),
      brand: parseString(formData.get("brand")),
      modelNumber: parseString(formData.get("modelNumber")),
      quantity: parseNumber(formData.get("quantity")) ?? 1,
      unit: parseString(formData.get("unit")),
      location: parseString(formData.get("location")),
      purchasePrice: parseNumber(formData.get("purchasePrice")),
      purchaseDate: parseDate(formData.get("purchaseDate")),
      expiryDate: parseDate(formData.get("expiryDate")),
      warrantyUntil: parseDate(formData.get("warrantyUntil")),
      notes: parseString(formData.get("notes")),
    };

    const parsed = createInventoryItemSchema.safeParse(raw);
    if (!parsed.success) {
      return createErrorResult(parsed.error.issues[0]?.message ?? "Validation failed");
    }

    const data = parsed.data;

    const item = await prisma.$transaction(async (tx) => {
      const created = await tx.inventoryItem.create({
        data: {
          familyId: user.familyId,
          addedById: user.id,
          name: data.name,
          description: data.description,
          categoryId: data.categoryId,
          brand: data.brand,
          modelNumber: data.modelNumber,
          quantity: data.quantity,
          unit: data.unit,
          location: data.location,
          purchasePrice:
            data.purchasePrice !== undefined ? new Prisma.Decimal(data.purchasePrice) : null,
          purchaseDate: data.purchaseDate,
          expiryDate: data.expiryDate,
          warrantyUntil: data.warrantyUntil,
          notes: data.notes,
        },
      });

      await tx.inventoryHistory.create({
        data: {
          itemId: created.id,
          actorId: user.id,
          event: "CREATED",
          message: `Added "${created.name}"`,
        },
      });

      return created;
    });

    revalidatePath("/dashboard/inventory");
    return createSuccessResult({ id: item.id });
  } catch (error) {
    console.error("Create inventory item error:", error);
    return createErrorResult("Failed to add item");
  }
}

export async function updateInventoryItemAction(
  id: string,
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await getSessionOrThrow();

    const existing = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existing) return createErrorResult("Item not found");
    if (existing.familyId !== user.familyId) return createErrorResult("Unauthorized");

    const raw = {
      name: parseString(formData.get("name")),
      description: parseString(formData.get("description")),
      categoryId: parseString(formData.get("categoryId")),
      brand: parseString(formData.get("brand")),
      modelNumber: parseString(formData.get("modelNumber")),
      quantity: parseNumber(formData.get("quantity")),
      unit: parseString(formData.get("unit")),
      location: parseString(formData.get("location")),
      purchasePrice: parseNumber(formData.get("purchasePrice")),
      purchaseDate: parseDate(formData.get("purchaseDate")),
      expiryDate: parseDate(formData.get("expiryDate")),
      warrantyUntil: parseDate(formData.get("warrantyUntil")),
      notes: parseString(formData.get("notes")),
    };

    const parsed = updateInventoryItemSchema.safeParse(raw);
    if (!parsed.success) {
      return createErrorResult(parsed.error.issues[0]?.message ?? "Validation failed");
    }
    const data = parsed.data;

    await prisma.$transaction(async (tx) => {
      await tx.inventoryItem.update({
        where: { id },
        data: {
          name: data.name,
          description: data.description,
          categoryId: data.categoryId,
          brand: data.brand,
          modelNumber: data.modelNumber,
          quantity: data.quantity,
          unit: data.unit,
          location: data.location,
          purchasePrice:
            data.purchasePrice !== undefined ? new Prisma.Decimal(data.purchasePrice) : undefined,
          purchaseDate: data.purchaseDate,
          expiryDate: data.expiryDate,
          warrantyUntil: data.warrantyUntil,
          notes: data.notes,
        },
      });

      await tx.inventoryHistory.create({
        data: {
          itemId: id,
          actorId: user.id,
          event: "UPDATED",
          message: `Updated item details`,
        },
      });
    });

    revalidatePath("/dashboard/inventory");
    revalidatePath(`/dashboard/inventory/${id}`);
    return createSuccessResult({ id });
  } catch (error) {
    console.error("Update inventory item error:", error);
    return createErrorResult("Failed to update item");
  }
}

export async function deleteInventoryItemAction(id: string): Promise<ActionResult<void>> {
  try {
    const user = await getSessionOrThrow();
    const item = await prisma.inventoryItem.findUnique({
      where: { id },
      include: { images: true },
    });
    if (!item) return createErrorResult("Item not found");
    if (item.familyId !== user.familyId) return createErrorResult("Unauthorized");

    // Best-effort: delete Cloudinary assets
    if (item.images.length > 0) {
      const cloud = getCloudinary();
      const publicIds = item.images.map((i) => i.cloudinaryPublicId);
      try {
        await cloud.api.delete_resources(publicIds);
      } catch (err) {
        console.warn("Cloudinary cleanup failed:", err);
      }
    }

    await prisma.inventoryItem.delete({ where: { id } });
    revalidatePath("/dashboard/inventory");
    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Delete inventory item error:", error);
    return createErrorResult("Failed to delete item");
  }
}

export async function changeInventoryStatusAction(
  id: string,
  status: InventoryStatus
): Promise<ActionResult<void>> {
  try {
    const user = await getSessionOrThrow();
    const item = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!item) return createErrorResult("Item not found");
    if (item.familyId !== user.familyId) return createErrorResult("Unauthorized");

    await prisma.$transaction(async (tx) => {
      await tx.inventoryItem.update({ where: { id }, data: { status } });
      await tx.inventoryHistory.create({
        data: {
          itemId: id,
          actorId: user.id,
          event: "STATUS_CHANGED",
          message: `Status changed to ${status}`,
          payload: { from: item.status, to: status },
        },
      });
    });

    revalidatePath("/dashboard/inventory");
    revalidatePath(`/dashboard/inventory/${id}`);
    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Change inventory status error:", error);
    return createErrorResult("Failed to update status");
  }
}

export async function addInventoryImagesAction(
  input: unknown
): Promise<ActionResult<{ added: number }>> {
  try {
    const user = await getSessionOrThrow();
    const parsed = addInventoryImagesSchema.safeParse(input);
    if (!parsed.success) {
      return createErrorResult(parsed.error.issues[0]?.message ?? "Invalid images");
    }
    const { itemId, images } = parsed.data;

    const item = await prisma.inventoryItem.findUnique({ where: { id: itemId } });
    if (!item) return createErrorResult("Item not found");
    if (item.familyId !== user.familyId) return createErrorResult("Unauthorized");

    await prisma.$transaction(async (tx) => {
      for (const img of images) {
        await tx.inventoryImage.create({
          data: {
            itemId,
            uploadedById: user.id,
            url: img.url,
            thumbnailUrl: img.thumbnailUrl,
            cloudinaryPublicId: img.cloudinaryPublicId,
            width: img.width,
            height: img.height,
            bytes: img.bytes,
            format: img.format,
            caption: img.caption,
            capturedAt: img.capturedAt ?? new Date(),
          },
        });
      }
      await tx.inventoryHistory.create({
        data: {
          itemId,
          actorId: user.id,
          event: "IMAGE_ADDED",
          message: `Added ${images.length} image${images.length > 1 ? "s" : ""}`,
        },
      });
    });

    revalidatePath(`/dashboard/inventory/${itemId}`);
    revalidatePath("/dashboard/inventory");
    return createSuccessResult({ added: images.length });
  } catch (error) {
    console.error("Add inventory images error:", error);
    return createErrorResult("Failed to add images");
  }
}

export async function deleteInventoryImageAction(
  imageId: string
): Promise<ActionResult<void>> {
  try {
    const user = await getSessionOrThrow();
    const image = await prisma.inventoryImage.findUnique({
      where: { id: imageId },
      include: { item: true },
    });
    if (!image) return createErrorResult("Image not found");
    if (image.item.familyId !== user.familyId) return createErrorResult("Unauthorized");

    try {
      const cloud = getCloudinary();
      await cloud.uploader.destroy(image.cloudinaryPublicId);
    } catch (err) {
      console.warn("Cloudinary delete failed:", err);
    }

    await prisma.$transaction(async (tx) => {
      await tx.inventoryImage.delete({ where: { id: imageId } });
      await tx.inventoryHistory.create({
        data: {
          itemId: image.itemId,
          actorId: user.id,
          event: "IMAGE_REMOVED",
          message: "Removed an image",
        },
      });
    });

    revalidatePath(`/dashboard/inventory/${image.itemId}`);
    return createSuccessResult(undefined);
  } catch (error) {
    console.error("Delete inventory image error:", error);
    return createErrorResult("Failed to remove image");
  }
}

export async function getInventoryListAction(filters: Partial<InventoryFilterInput> = {}) {
  try {
    const user = await getSessionOrThrow();
    const parsed = inventoryFilterSchema.safeParse(filters);
    if (!parsed.success) {
      return {
        data: [],
        pagination: { page: 1, pageSize: 24, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
      };
    }
    const f = parsed.data;

    const now = new Date();
    const where: Prisma.InventoryItemWhereInput = { familyId: user.familyId };

    if (f.categoryId) where.categoryId = f.categoryId;
    if (f.status) where.status = f.status;
    if (f.location) where.location = { contains: f.location, mode: "insensitive" };
    if (f.search) {
      where.OR = [
        { name: { contains: f.search, mode: "insensitive" } },
        { brand: { contains: f.search, mode: "insensitive" } },
        { description: { contains: f.search, mode: "insensitive" } },
        { location: { contains: f.search, mode: "insensitive" } },
      ];
    }

    if (f.view === "expired") {
      where.OR = [
        ...(Array.isArray(where.OR) ? where.OR : []),
      ];
      where.expiryDate = { lt: now };
    } else if (f.view === "expiring") {
      const limit = new Date(now.getTime() + (f.expiringWithinDays ?? 7) * 86400000);
      where.expiryDate = { gte: now, lte: limit };
      where.status = "ACTIVE";
    } else if (f.view === "active") {
      where.status = "ACTIVE";
    }

    if (f.expiringWithinDays && f.view === "all") {
      const limit = new Date(now.getTime() + f.expiringWithinDays * 86400000);
      where.expiryDate = { gte: now, lte: limit };
    }

    const [items, total] = await Promise.all([
      prisma.inventoryItem.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true, icon: true, color: true } },
          addedBy: { select: { id: true, name: true, avatarUrl: true } },
          images: {
            select: { id: true, url: true, thumbnailUrl: true, capturedAt: true },
            orderBy: { capturedAt: "desc" },
            take: 1,
          },
          _count: { select: { images: true } },
        },
        orderBy: { [f.sortBy]: f.sortOrder },
        skip: (f.page - 1) * f.pageSize,
        take: f.pageSize,
      }),
      prisma.inventoryItem.count({ where }),
    ]);

    return {
      data: items.map((i) => ({
        ...i,
        purchasePrice: i.purchasePrice ? i.purchasePrice.toString() : null,
      })),
      pagination: {
        page: f.page,
        pageSize: f.pageSize,
        total,
        totalPages: Math.ceil(total / f.pageSize),
        hasNext: f.page * f.pageSize < total,
        hasPrev: f.page > 1,
      },
    };
  } catch (error) {
    console.error("Get inventory list error:", error);
    return {
      data: [],
      pagination: { page: 1, pageSize: 24, total: 0, totalPages: 0, hasNext: false, hasPrev: false },
    };
  }
}

export async function getInventoryItemAction(id: string) {
  try {
    const user = await getSessionOrThrow();
    const item = await prisma.inventoryItem.findUnique({
      where: { id },
      include: {
        category: true,
        addedBy: { select: { id: true, name: true, avatarUrl: true } },
        images: {
          orderBy: { capturedAt: "desc" },
          include: {
            uploadedBy: { select: { id: true, name: true } },
          },
        },
        history: {
          orderBy: { createdAt: "desc" },
          take: 50,
          include: { actor: { select: { id: true, name: true, avatarUrl: true } } },
        },
      },
    });
    if (!item || item.familyId !== user.familyId) return null;
    return {
      ...item,
      purchasePrice: item.purchasePrice ? item.purchasePrice.toString() : null,
    };
  } catch (error) {
    console.error("Get inventory item error:", error);
    return null;
  }
}

export async function getInventoryStatsAction() {
  try {
    const user = await getSessionOrThrow();
    const now = new Date();
    const in7 = new Date(now.getTime() + 7 * 86400000);
    const in30 = new Date(now.getTime() + 30 * 86400000);
    const last7 = new Date(now.getTime() - 7 * 86400000);

    const baseWhere = { familyId: user.familyId } as const;

    const [
      total,
      active,
      expiringSoon,
      expired,
      addedThisWeek,
      warrantyEndingSoon,
      byCategoryRaw,
    ] = await Promise.all([
      prisma.inventoryItem.count({ where: baseWhere }),
      prisma.inventoryItem.count({ where: { ...baseWhere, status: "ACTIVE" } }),
      prisma.inventoryItem.count({
        where: {
          ...baseWhere,
          status: "ACTIVE",
          expiryDate: { gte: now, lte: in7 },
        },
      }),
      prisma.inventoryItem.count({
        where: { ...baseWhere, expiryDate: { lt: now }, status: "ACTIVE" },
      }),
      prisma.inventoryItem.count({
        where: { ...baseWhere, createdAt: { gte: last7 } },
      }),
      prisma.inventoryItem.count({
        where: {
          ...baseWhere,
          status: "ACTIVE",
          warrantyUntil: { gte: now, lte: in30 },
        },
      }),
      prisma.inventoryItem.groupBy({
        by: ["categoryId"],
        where: { ...baseWhere, status: "ACTIVE" },
        _count: { _all: true },
      }),
    ]);

    const categories = await prisma.inventoryCategory.findMany({
      where: { id: { in: byCategoryRaw.map((r) => r.categoryId) } },
      select: { id: true, name: true, color: true, icon: true },
    });

    const byCategory = byCategoryRaw
      .map((r) => {
        const cat = categories.find((c) => c.id === r.categoryId);
        return {
          categoryId: r.categoryId,
          categoryName: cat?.name ?? "Unknown",
          color: cat?.color ?? "#94a3b8",
          icon: cat?.icon ?? "Package",
          count: r._count._all,
        };
      })
      .sort((a, b) => b.count - a.count);

    return {
      total,
      active,
      expiringSoon,
      expired,
      addedThisWeek,
      warrantyEndingSoon,
      byCategory,
    };
  } catch (error) {
    console.error("Get inventory stats error:", error);
    return {
      total: 0,
      active: 0,
      expiringSoon: 0,
      expired: 0,
      addedThisWeek: 0,
      warrantyEndingSoon: 0,
      byCategory: [],
    };
  }
}

export async function getInventoryCategoriesAction() {
  return prisma.inventoryCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      slug: true,
      icon: true,
      color: true,
      defaultShelfLifeDays: true,
    },
  });
}
