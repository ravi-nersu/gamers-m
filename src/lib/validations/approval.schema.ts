import { z } from "zod";

export const approvalDecisionSchema = z.object({
  approvalId: z.string().cuid(),
  status: z.enum(["APPROVED", "REJECTED"]),
  rejectionNotes: z.string().max(1000).optional(),
});

export type ApprovalDecisionInput = z.infer<typeof approvalDecisionSchema>;
