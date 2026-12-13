import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Time must be in HH:mm format");

export const scheduleSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),

    startTime: timeSchema,

    endTime: timeSchema,

    slotDurationMinutes: z.number().int().min(5).max(240).default(30),

    isAvailable: z.boolean().default(true),
  })
  .strict()
  .refine((schedule) => schedule.startTime < schedule.endTime, {
    message: "End time must be later than start time",
    path: ["endTime"],
  });

export const weeklyScheduleSchema = z.array(scheduleSchema).max(7).default([]);

export const createDoctorSchema = z
  .object({
    userId: objectIdSchema,

    departmentId: objectIdSchema,

    specialization: z.string().trim().min(2).max(120),

    qualification: z.array(z.string().trim().min(2).max(120)).min(1).max(20),

    licenseNumber: z.string().trim().min(3).max(100),

    experienceYears: z.number().int().min(0).max(70).default(0),

    consultationFee: z.number().min(0).max(10000000),

    bio: z.string().trim().max(2000).default(""),

    languages: z.array(z.string().trim().min(2).max(50)).max(30).default([]),

    weeklySchedule: weeklyScheduleSchema,

    isAvailable: z.boolean().default(true),
  })
  .strict();

export const updateDoctorSchema = createDoctorSchema
  .omit({
    userId: true,
  })
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const doctorIdParamSchema = z
  .object({
    doctorId: objectIdSchema,
  })
  .strict();

export const doctorQuerySchema = z
  .object({
    search: z.string().trim().max(120).optional(),

    departmentId: objectIdSchema.optional(),

    specialization: z.string().trim().max(120).optional(),

    isAvailable: z.enum(["true", "false"]).optional(),

    isVerified: z.enum(["true", "false"]).optional(),

    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(10),

    sortBy: z
      .enum([
        "createdAt",
        "updatedAt",
        "specialization",
        "experienceYears",
        "consultationFee",
      ])
      .default("createdAt"),

    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .strict();
