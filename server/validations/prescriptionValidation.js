import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const prescriptionItemSchema = z.object({
  medicineName: z.string().trim().min(2).max(150),

  genericName: z.string().trim().max(150).optional(),

  strength: z.string().trim().max(50).optional(),

  dosageForm: z.enum([
    "TABLET",
    "CAPSULE",
    "SYRUP",
    "INJECTION",
    "CREAM",
    "DROPS",
    "INHALER",
    "OTHER",
  ]),

  dose: z.string().trim().min(1).max(100),

  route: z.enum([
    "ORAL",
    "TOPICAL",
    "INHALATION",
    "INJECTION",
    "OPHTHALMIC",
    "OTIC",
    "OTHER",
  ]),

  frequency: z.string().trim().min(1).max(100),

  durationDays: z.coerce.number().int().min(1).max(365),

  quantity: z.coerce.number().int().min(1),

  instructions: z.string().trim().max(500).optional(),

  refillsAllowed: z.coerce.number().int().min(0).max(12).default(0),
});

export const createPrescriptionSchema = z.object({
  medicalRecordId: objectIdSchema,

  items: z.array(prescriptionItemSchema).min(1).max(30),

  notes: z.string().trim().max(1000).optional(),

  validUntil: z.coerce.date().optional(),
});

export const updatePrescriptionSchema = z
  .object({
    items: z.array(prescriptionItemSchema).min(1).max(30).optional(),

    notes: z.string().trim().max(1000).optional(),

    validUntil: z.coerce.date().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const cancelPrescriptionSchema = z.object({
  cancellationReason: z.string().trim().min(5).max(500),
});

export const prescriptionParamsSchema = z.object({
  prescriptionId: objectIdSchema,
});

export const prescriptionListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    status: z.enum(["DRAFT", "ISSUED", "CANCELLED"]).optional(),

    patientId: objectIdSchema.optional(),

    doctorId: objectIdSchema.optional(),

    search: z.string().trim().max(100).optional(),
  })
  .strict();
