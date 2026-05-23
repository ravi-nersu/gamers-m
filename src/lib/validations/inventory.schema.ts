import { z } from "zod";

export const createInventoryItemSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(200),
  description: z.string().max(2000).optional(),
  categoryId: z.string().cuid("Invalid category"),
  brand: z.string().max(100).optional(),
  modelNumber: z.string().max(100).optional(),
  quantity: z.coerce.number().int().min(1).max(100000).default(1),
  unit: z.string().max(30).optional(),
  location: z.string().max(100).optional(),
  purchasePrice: z.coerce.number().nonnegative().max(99999999.99).optional(),
  purchaseDate: z.coerce.date().optional(),
  expiryDate: z.coerce.date().optional(),
  warrantyUntil: z.coerce.date().optional(),
  notes: z.string().max(2000).optional(),
});

export const updateInventoryItemSchema = createInventoryItemSchema.partial();

export const inventoryFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(24),
  search: z.string().optional(),
  categoryId: z.string().optional(),
  status: z.enum(["ACTIVE", "CONSUMED", "DISCARDED", "EXPIRED", "LOST"]).optional(),
  location: z.string().optional(),
  // Items expiring within N days (food etc.)
  expiringWithinDays: z.coerce.number().int().positive().max(365).optional(),
  // Items whose warranty ends within N days
  warrantyEndingWithinDays: z.coerce.number().int().positive().max(3650).optional(),
  // "all" | "expired-only" | "expiring-soon"
  view: z.enum(["all", "expired", "expiring", "active"]).default("all"),
  sortBy: z.enum(["createdAt", "name", "expiryDate", "purchaseDate", "warrantyUntil"]).default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export const addInventoryImagesSchema = z.object({
  itemId: z.string().cuid(),
  images: z
    .array(
      z.object({
        url: z.string().url(),
        thumbnailUrl: z.string().url().optional(),
        cloudinaryPublicId: z.string().min(1),
        width: z.number().int().positive().optional(),
        height: z.number().int().positive().optional(),
        bytes: z.number().int().nonnegative().optional(),
        format: z.string().optional(),
        caption: z.string().max(200).optional(),
        capturedAt: z.coerce.date().optional(),
      })
    )
    .min(1)
    .max(10),
});

export type CreateInventoryItemInput = z.infer<typeof createInventoryItemSchema>;
export type UpdateInventoryItemInput = z.infer<typeof updateInventoryItemSchema>;
export type InventoryFilterInput = z.infer<typeof inventoryFilterSchema>;
export type AddInventoryImagesInput = z.infer<typeof addInventoryImagesSchema>;
