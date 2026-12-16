import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

export const safePriceSchema = z
  .number()
  .int()
  .min(0)
  .max(Number.MAX_SAFE_INTEGER);

export const positivePriceSchema = safePriceSchema.min(1);

export const invoiceItemSchema = z.object({
  type: z.enum(["CONSULTATION", "LABORATORY", "PHARMACY", "OTHER"]),

  description: z.string().trim().min(2).max(250),

  quantity: z.number().int().min(1).max(10000),

  unitPricePrice: positivePriceSchema,

  discountPrice: safePriceSchema.default(0),

  taxRateBps: z.number().int().min(0).max(10000).default(0),

  sourceId: objectIdSchema.optional().nullable(),
});

export const createInvoiceSchema = z.object({
  patientId: objectIdSchema,

  appointmentId: objectIdSchema.optional().nullable(),

  items: z.array(invoiceItemSchema).min(1).max(100),

  dueDate: z.coerce.date().optional().nullable(),
});

export const invoiceIdParamsSchema = z.object({
  invoiceId: objectIdSchema,
});

export const invoiceListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  status: z
    .enum(["DRAFT", "ISSUED", "PARTIALLY_PAID", "PAID", "VOID", "REFUNDED"])
    .optional(),

  patientId: objectIdSchema.optional(),

  search: z.string().trim().max(100).optional(),
});

export const createPaymentSchema = z.object({
  amountPrice: positivePriceSchema,

  method: z.enum(["CASH", "CARD", "UPI", "BANK_TRANSFER"]),

  transactionReference: z.string().trim().max(150).optional(),

  idempotencyKey: z.string().trim().min(8).max(100),
});

export const paymentIdParamsSchema = z.object({
  paymentId: objectIdSchema,
});

export const paymentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(10),

  invoiceId: objectIdSchema.optional(),

  patientId: objectIdSchema.optional(),

  status: z
    .enum(["PENDING", "SUCCESS", "FAILED", "PARTIALLY_REFUNDED", "REFUNDED"])
    .optional(),
});

export const createRefundSchema = z.object({
  amountPrice: positivePriceSchema,

  reason: z.string().trim().min(5).max(500),
});
