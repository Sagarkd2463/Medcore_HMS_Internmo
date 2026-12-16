import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid notification ID");

export const notificationIdParamsSchema = z.object({
  notificationId: objectIdSchema,
});

export const notificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),

  unreadOnly: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),

  type: z
    .enum([
      "APPOINTMENT",
      "APPOINTMENT_REMINDER",
      "LAB_RESULT",
      "PRESCRIPTION",
      "PAYMENT",
      "MEDICAL_RECORD",
      "SYSTEM",
      "SECURITY",
    ])
    .optional(),
});

export const notificationPreferenceSchema = z.object({
  channels: z
    .object({
      inApp: z.boolean().optional(),
      email: z.boolean().optional(),
    })
    .optional(),

  types: z
    .object({
      appointment: z.boolean().optional(),

      appointmentReminder: z.boolean().optional(),

      labResult: z.boolean().optional(),

      prescription: z.boolean().optional(),

      payment: z.boolean().optional(),

      medicalRecord: z.boolean().optional(),

      system: z.boolean().optional(),

      security: z.boolean().optional(),
    })
    .optional(),
});
