import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ID");

export const createMedicineSchema = z
  .object({
    name: z.string().trim().min(2).max(150),

    genericName: z.string().trim().max(150).optional(),

    brandName: z.string().trim().max(150).optional(),

    category: z.enum([
      "ANTIBIOTIC",
      "ANALGESIC",
      "ANTACID",
      "ANTIHISTAMINE",
      "ANTIDIABETIC",
      "CARDIOVASCULAR",
      "VITAMIN",
      "OTHER",
    ]),

    strength: z.string().trim().min(1).max(50),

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

    manufacturer: z.string().trim().max(150).optional(),

    unit: z.enum([
      "TABLET",
      "CAPSULE",
      "ML",
      "VIAL",
      "BOTTLE",
      "TUBE",
      "PACK",
      "OTHER",
    ]),

    purchasePrice: z.coerce.number().min(0),

    sellingPrice: z.coerce.number().min(0),

    reorderLevel: z.coerce.number().int().min(0).default(10),

    requiresPrescription: z.boolean().default(true),
  })
  .strict();

export const updateMedicineSchema = createMedicineSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const medicineListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    search: z.string().trim().max(100).optional(),

    category: z.string().optional(),

    lowStock: z.enum(["true", "false"]).optional(),
  })
  .strict();

export const createSupplierSchema = z
  .object({
    name: z.string().trim().min(2).max(150),

    contactPerson: z.string().trim().max(100).optional(),

    email: z.string().email().optional().or(z.literal("")),

    phone: z.string().trim().min(7).max(20),

    address: z.string().trim().max(500).optional(),

    gstNumber: z.string().trim().max(20).optional(),
  })
  .strict();

export const purchaseOrderItemSchema = z
  .object({
    medicineId: objectIdSchema,

    orderedQuantity: z.coerce.number().int().min(1),

    unitCost: z.coerce.number().min(0),
  })
  .strict();

export const createPurchaseOrderSchema = z
  .object({
    supplierId: objectIdSchema,

    items: z.array(purchaseOrderItemSchema).min(1).max(100),

    notes: z.string().trim().max(1000).optional(),
  })
  .strict();

export const receivePurchaseOrderItemSchema = z
  .object({
    purchaseOrderItemId: objectIdSchema,

    batchNumber: z.string().trim().min(1).max(50),

    expiryDate: z.coerce.date(),

    receivedQuantity: z.coerce.number().int().min(1),

    sellingPrice: z.coerce.number().min(0),
  })
  .strict();

export const receivePurchaseOrderSchema = z
  .object({
    items: z.array(receivePurchaseOrderItemSchema).min(1).max(100),
  })
  .strict();

export const stockAdjustmentSchema = z
  .object({
    direction: z.enum(["INCREASE", "DECREASE"]),

    quantity: z.coerce.number().int().min(1),

    reason: z.string().trim().min(5).max(500),
  })
  .strict();

export const dispenseItemSchema = z
  .object({
    prescriptionItemId: objectIdSchema,

    medicineId: objectIdSchema,

    quantity: z.coerce.number().int().min(1),
  })
  .strict();

export const dispensePrescriptionSchema = z
  .object({
    items: z.array(dispenseItemSchema).min(1).max(30),
  })
  .strict()
  .refine(
    (data) =>
      new Set(data.items.map((item) => item.prescriptionItemId)).size ===
      data.items.length,
    { message: "Duplicate prescription items are not allowed" },
  );

export const purchaseOrderListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    status: z
      .enum(["DRAFT", "ORDERED", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"])
      .optional(),
  })
  .strict();

export const inventoryListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    medicineId: objectIdSchema.optional(),

    status: z.enum(["ACTIVE", "DEPLETED", "EXPIRED", "RECALLED"]).optional(),

    expiringWithinDays: z.coerce.number().int().min(1).max(365).optional(),
  })
  .strict();

export const medicineParamsSchema = z.object({
  medicineId: objectIdSchema,
});

export const supplierParamsSchema = z.object({
  supplierId: objectIdSchema,
});

export const purchaseOrderParamsSchema = z.object({
  purchaseOrderId: objectIdSchema,
});

export const batchParamsSchema = z.object({
  batchId: objectIdSchema,
});

export const prescriptionParamsSchema = z.object({
  prescriptionId: objectIdSchema,
});
