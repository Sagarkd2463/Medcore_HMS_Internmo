import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

export const dateSchema = z.coerce.date();

const dateRangeFields = {
  from: dateSchema.optional(),

  to: dateSchema.optional(),
};

export const dashboardQuerySchema = z.object({
  from: dateSchema.optional(),

  to: dateSchema.optional(),
});

export const analyticsQuerySchema = z.object({
  ...dateRangeFields,

  groupBy: z.enum(["day", "month", "year"]).default("month"),
});

export const auditLogQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  actorId: objectIdSchema.optional(),

  action: z.string().trim().max(100).optional(),

  resourceType: z.string().trim().max(100).optional(),

  from: dateSchema.optional(),

  to: dateSchema.optional(),
});

export const auditLogIdParamsSchema = z.object({
  logId: objectIdSchema,
});
