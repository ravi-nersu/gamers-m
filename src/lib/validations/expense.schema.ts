import { z } from "zod";

export const createExpenseSchema = z.object({
  amount: z
    .number()
    .positive("Amount must be positive")
    .max(99999999.99, "Amount too large"),
  description: z
    .string()
    .min(3, "Description must be at least 3 characters")
    .max(500, "Description too long"),
  notes: z.string().max(1000, "Notes too long").optional(),
  date: z.coerce.date(),
  categoryId: z.string().cuid("Invalid category"),
  isFamilyExpense: z.boolean().default(false),
  isRecurring: z.boolean().default(false),
});

export const updateExpenseSchema = createExpenseSchema.partial().extend({
  id: z.string().cuid(),
});

export const majorPurchaseJustificationSchema = z.object({
  whyNeeded: z
    .string()
    .min(10, "Please explain why this purchase is needed")
    .max(2000),
  advantages: z.string().min(10, "Please list advantages").max(2000),
  disadvantages: z.string().min(10, "Please list disadvantages").max(2000),
  alternativesConsidered: z
    .string()
    .min(10, "Please describe alternatives considered")
    .max(2000),
});

export const expenseFilterSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().optional(),
  categoryId: z.string().optional(),
  status: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "REJECTED"]).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  userId: z.string().optional(),
  sortBy: z.enum(["date", "amount", "createdAt"]).default("date"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type MajorPurchaseJustificationInput = z.infer<typeof majorPurchaseJustificationSchema>;
export type ExpenseFilterInput = z.infer<typeof expenseFilterSchema>;
