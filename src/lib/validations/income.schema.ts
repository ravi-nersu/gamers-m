import { z } from "zod";

export const createIncomeSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be positive")
    .max(99999999.99, "Amount too large"),
  source: z
    .string()
    .min(2, "Source must be at least 2 characters")
    .max(200, "Source too long"),
  description: z.string().max(500, "Description too long").optional(),
  date: z.coerce.date(),
  isRecurring: z.boolean().default(false),
});

export const incomeFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  userId: z.string().optional(),
  sortBy: z.enum(["date", "amount", "createdAt"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type IncomeFilterInput = z.infer<typeof incomeFilterSchema>;
