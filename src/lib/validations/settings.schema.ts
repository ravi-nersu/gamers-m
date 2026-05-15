import { z } from "zod";

export const familySettingsSchema = z.object({
  approvalThreshold: z
    .number()
    .positive("Threshold must be positive")
    .max(9999999, "Threshold too large"),
  majorPurchaseThreshold: z
    .number()
    .positive("Threshold must be positive")
    .max(9999999, "Threshold too large"),
  currency: z.string().length(3, "Currency code must be 3 characters"),
  timezone: z.string().min(1, "Timezone is required"),
  notificationsEnabled: z.boolean(),
  emailNotifications: z.boolean(),
  dailyReconciliation: z.boolean(),
});

export const budgetSchema = z.object({
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2050),
  amount: z
    .number()
    .positive("Budget amount must be positive")
    .max(99999999.99, "Amount too large"),
  category: z.string().optional(),
});

export type FamilySettingsInput = z.infer<typeof familySettingsSchema>;
export type BudgetInput = z.infer<typeof budgetSchema>;
