import { z } from "zod";

const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format");

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Time must be in HH:mm format");

// CREATE APPOINTMENT
export const createAppointmentSchema = z
  .object({
    patientId: objectIdSchema.optional(),

    doctorId: objectIdSchema,

    appointmentDate: dateSchema,

    startTime: timeSchema,

    appointmentType: z.enum(["IN_PERSON", "VIDEO"]).default("IN_PERSON"),

    reason: z.string().trim().max(1000).default(""),
  })
  .strict();

// LIST APPOINTMENTS
export const appointmentQuerySchema = z
  .object({
    doctorId: objectIdSchema.optional(),

    patientId: objectIdSchema.optional(),

    status: z
      .enum([
        "BOOKED",
        "CONFIRMED",
        "CHECKED_IN",
        "IN_CONSULTATION",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ])
      .optional(),

    fromDate: dateSchema.optional(),

    toDate: dateSchema.optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    sortOrder: z.enum(["asc", "desc"]).default("asc"),
  })
  .strict()
  .refine(
    (data) => !data.fromDate || !data.toDate || data.fromDate <= data.toDate,
    {
      message: "fromDate cannot be after toDate",
      path: ["toDate"],
    },
  );

// APPOINTMENT ID
export const appointmentIdParamSchema = z
  .object({
    appointmentId: objectIdSchema,
  })
  .strict();

// CANCEL APPOINTMENT
export const cancelAppointmentSchema = z
  .object({
    cancellationReason: z.string().trim().max(500).default(""),
  })
  .strict();

// UPDATE APPOINTMENT STATUS
export const updateAppointmentStatusSchema = z
  .object({
    status: z.enum([
      "CONFIRMED",
      "CHECKED_IN",
      "IN_CONSULTATION",
      "COMPLETED",
      "NO_SHOW",
    ]),
  })
  .strict();
