import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const createLabTestSchema = z
  .object({
    code: z.string().trim().min(2).max(30),

    name: z.string().trim().min(2).max(150),

    category: z.enum([
      "HEMATOLOGY",
      "BIOCHEMISTRY",
      "MICROBIOLOGY",
      "PATHOLOGY",
      "IMMUNOLOGY",
      "OTHER",
    ]),

    specimenType: z.enum([
      "BLOOD",
      "URINE",
      "STOOL",
      "SWAB",
      "SPUTUM",
      "TISSUE",
      "OTHER",
    ]),

    description: z.string().trim().max(1000).optional(),

    preparationInstructions: z.string().trim().max(1000).optional(),

    turnaroundHours: z.coerce.number().int().min(1).max(720).default(24),

    price: z.coerce.number().min(0),
  })
  .strict();

export const updateLabTestSchema = z
  .object({
    code: z.string().trim().min(2).max(30).optional(),

    name: z.string().trim().min(2).max(150).optional(),

    category: z
      .enum([
        "HEMATOLOGY",
        "BIOCHEMISTRY",
        "MICROBIOLOGY",
        "PATHOLOGY",
        "IMMUNOLOGY",
        "OTHER",
      ])
      .optional(),

    specimenType: z
      .enum(["BLOOD", "URINE", "STOOL", "SWAB", "SPUTUM", "TISSUE", "OTHER"])
      .optional(),

    description: z.string().trim().max(1000).optional(),

    preparationInstructions: z.string().trim().max(1000).optional(),

    turnaroundHours: z.coerce.number().int().min(1).max(720).optional(),

    price: z.coerce.number().min(0).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const updateLabTestStatusSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();

export const labTestListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(100).optional(),

    category: z
      .enum([
        "HEMATOLOGY",
        "BIOCHEMISTRY",
        "MICROBIOLOGY",
        "PATHOLOGY",
        "IMMUNOLOGY",
        "OTHER",
      ])
      .optional(),
  })
  .strict();

export const createLabOrderSchema = z
  .object({
    appointmentId: objectIdSchema,

    medicalRecordId: objectIdSchema.optional(),

    testIds: z
      .array(objectIdSchema)
      .min(1)
      .max(30)
      .refine(
        (ids) => new Set(ids).size === ids.length,
        "Duplicate laboratory tests are not allowed",
      ),

    priority: z.enum(["ROUTINE", "URGENT", "STAT"]).default("ROUTINE"),

    clinicalNotes: z.string().trim().max(2000).optional(),
  })
  .strict();

export const labOrderListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    status: z
      .enum([
        "ORDERED",
        "SAMPLE_COLLECTED",
        "PROCESSING",
        "PARTIALLY_COMPLETED",
        "COMPLETED",
        "VERIFIED",
        "CANCELLED",
      ])
      .optional(),

    patientId: objectIdSchema.optional(),

    search: z.string().trim().max(100).optional(),
  })
  .strict();

export const collectSampleSchema = z
  .object({
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export const enterLabResultSchema = z
  .object({
    resultValue: z.string().trim().min(1).max(500),

    unit: z.string().trim().max(40).optional(),

    referenceRange: z.string().trim().max(100).optional(),

    interpretation: z
      .enum(["NORMAL", "LOW", "HIGH", "ABNORMAL", "CRITICAL", "NOT_APPLICABLE"])
      .default("NOT_APPLICABLE"),

    remarks: z.string().trim().max(1000).optional(),

    reportText: z.string().trim().max(5000).optional(),
  })
  .strict();

export const cancelLabOrderSchema = z
  .object({
    cancellationReason: z.string().trim().min(5).max(500),
  })
  .strict();

export const labTestParamsSchema = z.object({
  testId: objectIdSchema,
});

export const labOrderParamsSchema = z.object({
  orderId: objectIdSchema,
});

export const labOrderItemParamsSchema = z.object({
  orderId: objectIdSchema,
  itemId: objectIdSchema,
});
